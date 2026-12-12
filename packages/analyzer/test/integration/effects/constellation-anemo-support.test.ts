import { auditCombatConstellations, getCombatActionDefinition, getCharacterCombatCoverage,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const ventiSkill = "venti.skill.skyward_sonnet.press"
const ventiBurst = "venti.burst.winds_grand_ode.stormeye.single_tick"
const c2Anemo = "venti.skyward_sonnet.c2.anemo_resistance_shred"
const c2Physical = "venti.skyward_sonnet.c2.physical_resistance_shred"
const c4 = "venti.constellation.4.hurricane_of_freedom.anemo_damage_bonus"
const c6Target = "venti.windriders.c6.anemo_resistance_shred"
const c6Critical = "venti.windriders.c6.self_critical_damage"
const ode = "venti.locked_passive.ode_to_time_winds.after_swirl.current_character_damage_bonus"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `anemo-support.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

describe("upgraded Anemo support constellations", () => {
  it("owns each six-rank execution and links upgraded clauses to fixed SQLite descriptions", () => {
    for (const characterId of ["Sucrose", "Venti"]) {
      const coverage = getCharacterCombatCoverage(characterId)!
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(coverage.constellations!.map((entry) => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      for (const record of db.getCharacterConstellations(characterId).filter((record) => record.supplements.length > 0)) {
        expect(coverage.constellations!.find((entry) => entry.source.rank === record.rank)!.clauses
          .some((clause) => clause.sourceSection === "upgraded")).toBe(true)
      }
    }
  })

  it("derives Sucrose C6's Hexerei addition from the same absorbed element, including an off-field recipient", () => {
    const sucrose = build("Sucrose", "ApprenticesNotes", 6)
    const cases = [
      [build("Klee", "ApprenticesNotes"), "klee.normal.auto.first_hit", "pyro", true],
      [build("Diluc", "WasterGreatsword"), "diluc.skill.searing_onslaught.first_hit", "pyro", false],
      [build("Fischl", "HuntersBow"), "fischl.skill.nightrider.oz.level_one_bolt", "electro", true],
      [build("Yelan", "HuntersBow"), "yelan.burst.exquisite_throw.single_wave", "hydro", false]
    ] as const
    for (const [primary, actionId, element, hexerei] of cases) {
      const baseId = `sucrose.constellation.6.chaotic_entropy.${element}_damage_bonus`
      const extraId = `sucrose.constellation.6.chaotic_entropy.hexerei_${element}_damage_bonus`
      const result = evaluateScenario(scenario(primary, actionId, [sucrose], [baseId]), db)
      expect(result.appliedEffects.filter((effect) => effect.id === baseId)).toEqual([
        expect.objectContaining({ value: 0.2, target: "damageBonus" })])
      expect(result.appliedEffects.filter((effect) => effect.id === extraId)).toEqual(hexerei
        ? [expect.objectContaining({ value: 0.0857142, target: "damageBonus" })] : [])
      const withoutSelection = evaluateScenario(scenario(primary, actionId, [sucrose]), db)
      const belowC6 = evaluateScenario(scenario(primary, actionId, [{ ...sucrose, constellation: 5 }]), db)
      for (const control of [withoutSelection, belowC6]) {
        expect(control.appliedEffects.some((effect) => effect.id === baseId || effect.id === extraId)).toBe(false)
      }
      const mismatch = evaluateScenario(scenario(primary, actionId, [sucrose],
        ["sucrose.constellation.6.chaotic_entropy.cryo_damage_bonus"]), db)
      expect(mismatch.appliedEffects.some((effect) => effect.id.includes("sucrose.constellation.6"))).toBe(false)
    }
  })

  it("does not increase a single ordinary Swirl through talent levels or C6 elemental damage bonuses", () => {
    const primary = build("Sucrose", "ApprenticesNotes")
    const actionId = "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl"
    const c0 = evaluateScenario(scenario(primary, actionId), db)
    const c6 = evaluateScenario(scenario({ ...primary, constellation: 6 }, actionId, [],
      ["sucrose.constellation.6.chaotic_entropy.pyro_damage_bonus"]), db)
    expect(c6.actionExpectedDamage).toBeCloseTo(c0.actionExpectedDamage, 8)
  })

  it("uses upgraded C2's single 24% resistance reduction and retains C6's additional 20%", () => {
    const jean = build("Jean", "DullBlade")
    for (const constellation of [2, 4, 6]) {
      const venti = build("Venti", "HuntersBow", constellation)
      for (const [actionId, effectId] of [
        ["jean.skill.gale_blade.press", c2Anemo], ["jean.normal.auto.first_hit", c2Physical]
      ]) {
        const selected = constellation === 6 && effectId === c2Anemo ? [effectId!, c6Target] : [effectId!]
        const result = evaluateScenario(scenario(jean, actionId!, [venti], selected), db)
        expect(result.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([
          expect.objectContaining({ value: 0.24, target: "enemyResistanceReduction" })])
        const resistance = result.rotation.events[0]!.trace.find((step) => step.kind === "resistance")!
        expect(resistance.resistanceReduction).toBeCloseTo(selected.length === 2 ? 0.44 : 0.24)
      }
    }
  })

  it("triples only C2 press E's own coefficient, not the ordinary bonus zone or Citlali's external base addition", () => {
    const citlali = build("Citlali", "SacrificialFragments", 1)
    const c0 = evaluateScenario(scenario(build("Venti", "HuntersBow"), ventiSkill, [citlali]), db)
    const c2 = evaluateScenario(scenario(build("Venti", "HuntersBow", 2), ventiSkill, [citlali]), db)
    const baseTrace = c0.rotation.events[0]!.trace.find((step) => step.kind === "scaling")!
    const enhancedTrace = c2.rotation.events[0]!.trace.find((step) => step.kind === "scaling")!
    const additionId = "citlali.constellation.1.blade_of_the_four_hundred_stars.base_damage"
    const addition = c2.appliedEffects.find((effect) => effect.id === additionId)!.value
    expect(addition).toBeGreaterThan(0)
    expect(baseTrace.flatDamage).toBeCloseTo(addition)
    expect(enhancedTrace.flatDamage).toBeCloseTo(addition)
    expect(enhancedTrace.coefficient).toBeCloseTo(baseTrace.coefficient * 3)
    expect(enhancedTrace.after).toBeCloseTo((baseTrace.after - addition) * 3 + addition)
    expect(c2.stats.damageBonus).toBe(c0.stats.damageBonus)
    expect(c2.appliedEffects).toContainEqual(expect.objectContaining({
      id: "venti.constellation.2.winds_advent.press_original_damage_multiplier", target: "actionParameter", value: 1 }))
    for (const constellation of [0, 2]) {
      const hold = evaluateScenario(scenario(build("Venti", "HuntersBow", constellation),
        "venti.skill.skyward_sonnet.hold", [citlali]), db)
      expect(hold.appliedEffects.some((effect) => effect.id.includes("winds_advent"))).toBe(false)
    }
    for (const constellation of [2, 3, 4, 5, 6]) {
      const result = evaluateScenario(scenario(build("Venti", "HuntersBow", constellation), ventiSkill), db)
      const trace = result.rotation.events[0]!.trace.find((step) => step.kind === "scaling")!
      expect(trace.coefficient).toBeCloseTo(db.getCharacterSkillParameter("Venti", "skill", 0,
        constellation >= 5 ? 13 : 10)! * 3)
    }
  })

  it("retains C4 on Venti's own off-field Q but gives it to other recipients only at the actual foreground", () => {
    const jean = build("Jean", "DullBlade")
    for (const constellation of [3, 4, 6]) {
      const venti = build("Venti", "HuntersBow", constellation)
      for (const actionId of [ventiSkill, ventiBurst]) {
        const result = evaluateScenario(scenario(venti, actionId, [jean]), db)
        expect(result.appliedEffects.filter((effect) => effect.id === c4)).toEqual(constellation >= 4
          ? [expect.objectContaining({ value: 0.25 })] : [])
      }
      // Source-stat/contributor views retain the real action owner; they must not promote each recipient to foreground.
      for (const onFieldBuildId of [jean.buildId, venti.buildId, null]) {
        const result = resolveCombatActionEffects({ action: getCombatActionDefinition("jean.skill.gale_blade.press")!,
          primary: jean, teammates: [venti], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
          fieldContext: { actionOwnerBuildId: venti.buildId, onFieldBuildId } })
        expect(result.appliedEffects.filter((effect) => effect.id === c4)).toEqual(
          constellation >= 4 && onFieldBuildId === jean.buildId ? [expect.objectContaining({ value: 0.25 })] : [])
      }
    }
  })

  it("shares the Q-hit target choice with C6's own critical damage, never granting that critical damage to teammates", () => {
    const venti = build("Venti", "HuntersBow", 6)
    const jean = build("Jean", "DullBlade")
    for (const actionId of [ventiSkill, ventiBurst]) {
      const selected = evaluateScenario(scenario(venti, actionId, [jean], [c6Target]), db)
      const unselected = evaluateScenario(scenario(venti, actionId, [jean]), db)
      expect(selected.appliedEffects.filter((effect) => effect.id === c6Critical)).toEqual([
        expect.objectContaining({ target: "critDamage", value: 1 })])
      expect(selected.stats.critDamage - unselected.stats.critDamage).toBeCloseTo(1)
      expect(unselected.appliedEffects.some((effect) => effect.id === c6Critical)).toBe(false)
    }
    const teammate = evaluateScenario(scenario(jean, "jean.skill.gale_blade.press", [venti], [c6Target]), db)
    expect(teammate.appliedEffects.some((effect) => effect.id === c6Critical)).toBe(false)
    expect(teammate.appliedEffects).toContainEqual(expect.objectContaining({ id: c6Target, value: 0.2 }))
  })

  it("uses the same actual foreground Swirl trigger for Ode's 50% bonus and Stormeye's 135% own coefficient", () => {
    const venti = build("Venti", "HuntersBow", 4)
    const sucrose = build("Sucrose", "ApprenticesNotes")
    const cryo = build("Kaeya", "DullBlade")
    const foreground = evaluateScenario(scenario(venti, ventiSkill, [sucrose, cryo]), db)
    expect(foreground.appliedEffects).toContainEqual(expect.objectContaining({ id: ode, value: 0.5 }))
    const baseTrace = evaluateScenario(scenario(venti, ventiBurst, [sucrose]), db)
      .rotation.events[0]!.trace.find(entry => entry.kind === "scaling")!
    if (baseTrace.kind !== "scaling") throw new Error("Expected Stormeye scaling")
    for (const onFieldBuildId of [sucrose.buildId, cryo.buildId, undefined]) {
      const input = scenario(venti, ventiBurst, [sucrose, cryo])
      const output = evaluateScenario({ ...input, conditions: { ...input.conditions,
        ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) } }, db)
      expect(output.rotation.events[0]?.trace.find(entry => entry.kind === "scaling"))
        .toMatchObject({ coefficient: expect.closeTo(baseTrace.coefficient * (onFieldBuildId === sucrose.buildId ? 1.35 : 1)) })
      expect(output.appliedEffects.some(effect => effect.id === ode)).toBe(false)
      expect(output.appliedEffects).toContainEqual(expect.objectContaining({ id: c4, value: 0.25 }))
    }
    const noAura = evaluateScenario(scenario(venti, ventiSkill, [sucrose]), db)
    expect(noAura.appliedEffects.some(effect => effect.id === ode)).toBe(false)
    const noHexerei = evaluateScenario(scenario(venti, ventiSkill, [cryo]), db)
    expect(noHexerei.appliedEffects.some(effect => effect.id === ode)).toBe(false)
    // A cryo source can deal direct Stellar Swirl but cannot personally trigger the Anemo reaction.
    const sandrone = build("Sandrone", "ApprenticesNotes", 6)
    const directOnly = evaluateScenario(scenario(sandrone,
      "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.stellar_swirl", [venti, sucrose]), db)
    expect(directOnly.appliedEffects.some(effect => effect.id === ode)).toBe(false)
    const parameter = getCombatActionDefinition(ventiBurst)!
    expect(parameter.scenarioParameters?.some(entry => entry.id === "hexerei-stormeye-strengthened") ?? false).toBe(false)
    const request = scenario(venti, ventiBurst, [sucrose])
    expect(() => evaluateScenario({ ...request, conditions: { ...request.conditions,
      actionParameters: { "hexerei-stormeye-strengthened": 1 } } }, db)).toThrow(/Read-only prepared parameter/)
  })
})
