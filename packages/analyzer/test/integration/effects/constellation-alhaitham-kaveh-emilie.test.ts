import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const projection = "alhaitham.skill.particular_field_fetters_of_phenomena.chisel_light_mirror_projection_attack.spread"
const mirrorChoices = [0, 1, 2, 3].map(count => `alhaitham.constellation.4.burst_consumed_mirrors.${count}`)
const alhC2 = "alhaitham.constellation.2.debate.max_stacks.elemental_mastery"
const alhC6 = ["crit_rate", "crit_damage"].map(stat => `alhaitham.constellation.6.structuration.excess_mirror.${stat}`)
const kavehNormal = "kaveh.burst.painted_dome.normal_attack.first_hit"
const kavehA4 = "kaveh.passive.a_craftsman_curious_conceptions.full_stack.elemental_mastery"
const emilieCase = "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack"
const dew = "emilie.passive.lingering_fragrance.cleardew_cologne.single_hit"
const emilieC6 = "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit"
const emilieQ = "emilie.burst.aromatic_explication.lumidouce_case.stage_three_attack.single_hit"
const emilieC1 = "emilie.constellation.1.light_fragrance_leaching.skill_and_cleardew.damage_bonus"
const emilieC2 = "emilie.fragrance.c2.dendro_resistance_shred"
const emilieA4 = "emilie.passive.rectification.burning_target.damage_bonus"
const barbaraAction = getCharacterCombatCoverage("Barbara")!.actions.find(action => action.kind === "damage")!.id

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch23.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null,
  activeEffectIds: string[] = []) {
  const action = getCombatActionDefinition(actionId)!
  const fieldContext = { actionOwnerBuildId: primary.buildId, onFieldBuildId }
  const input = { action, primary, teammates, fieldContext, activeEffectIds,
    baseEnergyRecharge: 1, enemyCount: 1, gameData: db }
  const snapshots = resolveScenarioSourceStatMaps({ ...input, buffs: [] })
  return resolveCombatActionEffects({ ...input, ...snapshots })
}

describe("batch 23 cumulative roles through shared selection, field and recipient pipelines", () => {
  it("owns six ranks and exposes declined or deferred mechanisms as gaps instead of successful coverage", () => {
    for (const [id, metricCount, missing] of [
      ["Alhaitham", 1, ["alhaitham.c1.projection-skill-cooldown"]],
      ["Kaveh", 1, ["kaveh.c4.own-dendro-core-burst-damage", "kaveh.c6.dendro-core-detonation"]],
      ["Emilie", 4, []]
    ] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending.map(entry => entry.clauseId)).toEqual(missing)
      expect(coverage.metrics).toHaveLength(metricCount)
    }
  })

  it("links one C4 mirror choice to source Dendro and other recipients' EM, with C6 replacing generated mirrors", () => {
    const ally = build("Barbara", "ApprenticesNotes")
    for (const constellation of [4, 5, 6]) for (const consumed of [0, 1, 2, 3]) {
      const alh = build("Alhaitham", "DullBlade", constellation)
      const selected = [mirrorChoices[consumed]!]
      const result = evaluateScenario(scenario(alh, projection, [ally], { activeEffectIds: selected }), db)
      const dendroBonus = result.appliedEffects.filter(effect => effect.id.startsWith("alhaitham.constellation.") &&
        effect.target === "damageBonus").reduce((sum, effect) => sum + effect.value, 0)
      expect(dendroBonus).toBeCloseTo(constellation === 6 ? 0.3 : (3 - consumed) / 10)
      expect(result.appliedEffects.filter(effect => effect.id.includes("party_mastery"))).toEqual([])
      const teammateResult = evaluateScenario(scenario(ally, barbaraAction, [alh], { activeEffectIds: selected }), db)
      expect(teammateResult.appliedEffects.filter(effect => effect.id.includes("party_mastery"))
        .reduce((sum, effect) => sum + effect.value, 0)).toBe(consumed * 30)
      for (const onFieldBuildId of [alh.buildId, ally.buildId, null]) {
        const recipient = scoped(ally, barbaraAction, [alh], onFieldBuildId, selected)
        expect(recipient.appliedEffects.filter(effect => effect.id.includes("party_mastery"))
          .reduce((sum, effect) => sum + effect.value, 0)).toBe(consumed * 30)
        expect(recipient.appliedEffects.some(effect => effect.id === alhC2)).toBe(false)
      }
    }
    const alh = build("Alhaitham", "DullBlade", 4)
    const automatic = evaluateScenario(scenario(alh, projection), db)
    const zero = evaluateScenario(scenario(alh, projection, [], { activeEffectIds: [mirrorChoices[0]!] }), db)
    expect(automatic.actionExpectedDamage).toBeCloseTo(zero.actionExpectedDamage)
    const legacyDefault = "alhaitham.constellation.4.elucidation.burst_generated_three_mirrors.dendro_damage_bonus"
    expect(evaluateScenario(scenario(alh, projection, [], { activeEffectIds: [legacyDefault] }), db).actionExpectedDamage)
      .toBeCloseTo(automatic.actionExpectedDamage)
    expect(() => evaluateScenario(scenario(alh, projection, [], {
      activeEffectIds: [legacyDefault, mirrorChoices[1]!]
    }), db)).toThrow(/cannot stack/)
    const unbound = evaluateScenario(scenario(ally, barbaraAction, [alh], { activeEffectIds: [mirrorChoices[1]!] }), db)
    const bound = evaluateScenario(scenario(ally, barbaraAction, [alh], {
      activeEffectIds: [mirrorChoices[1]!], activeEffectSourceBuildIds: { [mirrorChoices[1]!]: alh.buildId }
    }), db)
    expect(unbound.appliedEffects).toEqual(bound.appliedEffects)
    expect(unbound.actionExpectedDamage).toBeCloseTo(bound.actionExpectedDamage)
    expect(() => evaluateScenario(scenario(ally, barbaraAction, [alh], {
      activeEffectIds: [mirrorChoices[1]!], activeEffectSourceBuildIds: { [mirrorChoices[1]!]: ally.buildId }
    }), db)).toThrow(/source/i)
    expect(() => evaluateScenario(scenario(alh, projection, [], { activeEffectIds: mirrorChoices.slice(1, 3) }), db))
      .toThrow(/cannot stack/)
    expect(evaluateScenario(scenario({ ...alh, constellation: 3 }, projection), db).appliedEffects
      .some(effect => effect.id.startsWith("alhaitham.constellation.4"))).toBe(false)
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(barbaraAction)!, "catalyst")
      .filter(option => mirrorChoices.includes(option.id))
    expect(options).toHaveLength(4)
    expect(new Set(options.map(option => option.exclusiveGroup)).size).toBe(1)
    expect(options.find(option => option.id === mirrorChoices[0])?.automaticPreparation).toBe(true)
  })

  it("automatically prepares Alhaitham C2 and same-source C6 without admitting an off-field projection", () => {
    const alh = build("Alhaitham", "DullBlade", 6)
    const ally = build("Barbara", "ApprenticesNotes")
    const result = evaluateScenario(scenario(alh, projection, [ally]), db)
    expect(result.appliedEffects.find(effect => effect.id === alhC2)?.value).toBe(200)
    expect(result.appliedEffects.find(effect => effect.id === alhC6[0])?.value).toBe(0.1)
    expect(result.appliedEffects.find(effect => effect.id === alhC6[1])?.value).toBe(0.7)
    expect(evaluateScenario(scenario(alh, projection, [ally], { activeEffectIds: alhC6 }), db).actionExpectedDamage)
      .toBeCloseTo(result.actionExpectedDamage)
    const retained = scoped(alh, projection, [ally], ally.buildId)
    expect(retained.appliedEffects.find(effect => effect.id === alhC2)?.value).toBe(200)
    expect(retained.appliedEffects.find(effect => effect.id === alhC6[1])?.value).toBe(0.7)
    expect(() => evaluateScenario(scenario(alh, projection, [ally], { onFieldBuildId: ally.buildId }), db))
      .toThrow(/on.field|foreground|前台/i)
    expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(projection)!, "sword")
      .some(option => alhC6.includes(option.id))).toBe(false)
    expect(getCharacterCombatCoverage("Alhaitham")!.metrics![0]!.label).toContain("光幕攻击单段")
    expect(result.rotation.events).toHaveLength(1)
  })

  it("keeps Kaveh Q mastery and C6 on field, while incoming healing belongs to Kaveh rather than the healer", () => {
    const kaveh = build("Kaveh", "WasterGreatsword", 6)
    const barbara = build("Barbara", "ApprenticesNotes")
    const hit = evaluateScenario(scenario(kaveh, kavehNormal, [barbara]), db)
    expect(hit.appliedEffects.find(effect => effect.id === kavehA4)?.value).toBe(100)
    expect(hit.rotation.events).toHaveLength(2)
    expect(evaluateScenario(scenario({ ...kaveh, constellation: 5 }, kavehNormal, [barbara]), db).rotation.events).toHaveLength(1)
    expect(scoped(kaveh, kavehNormal, [barbara], barbara.buildId).appliedEffects
      .some(effect => effect.id === kavehA4 || effect.target === "additionalDamageEvent")).toBe(false)
    expect(evaluateScenario(scenario({ ...kaveh, level: 60, ascension: 3 }, kavehNormal), db).appliedEffects
      .some(effect => effect.id === kavehA4)).toBe(false)
    const heal = (constellation: number, recipientBuildId: string) => {
      const result = evaluateCombatMetric({ build: barbara,
        metricId: "barbara.burst.shining_miracle.party_member_healing", gameData: db,
        context: { teammates: [{ ...kaveh, constellation }], onFieldBuildId: kaveh.buildId,
          recipient: { buildId: recipientBuildId } } })
      if (!("incomingHealingBonus" in result)) throw new Error("Expected a healing result")
      return result
    }
    expect(heal(1, kaveh.buildId).incomingHealingBonus).toBeCloseTo(0.25)
    expect(heal(0, kaveh.buildId).incomingHealingBonus).toBeCloseTo(0)
    expect(heal(6, barbara.buildId).incomingHealingBonus).toBeCloseTo(0)
    expect(heal(1, kaveh.buildId).value).toBeGreaterThan(heal(0, kaveh.buildId).value)
  })

  it("calculates one fixed Clear Dew passive hit, applies C1 once and keeps cumulative E/Q levels separate", () => {
    const pyro = build("Bennett", "DullBlade")
    for (const constellation of [0, 1, 2, 3, 5, 6]) {
      const emilie = build("Emilie", "BeginnersProtector", constellation)
      const result = evaluateScenario(scenario(emilie, dew, [pyro], { onFieldBuildId: pyro.buildId }), db)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling", coefficient: 6,
        after: expect.closeTo(result.stats.effectiveAttack * 6) })
      expect(result.appliedEffects.find(effect => effect.id === emilieC1)?.value ?? 0).toBe(constellation >= 1 ? 0.2 : 0)
      expect(result.appliedEffects.find(effect => effect.id === emilieC2)?.value ?? 0).toBe(constellation >= 2 ? 0.3 : 0)
      const e = evaluateScenario(scenario(emilie, emilieCase, [pyro]), db)
      // The summary coefficient is per hit; the timeline carries the separate two-hit count.
      expect(e.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Emilie", "skill", 2,
        constellation >= 3 ? 13 : 10)!)
      expect(e.rotation.events[0]!.hitCount).toBe(2)
      const q = evaluateScenario(scenario(emilie, emilieQ, [pyro]), db)
      expect(q.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Emilie", "burst", 0,
        constellation >= 5 ? 13 : 10)!)
      expect(q.appliedEffects.some(effect => effect.id === emilieC1)).toBe(false)
    }
  })

  it("shares Emilie A4 with every own hit only for a Pyro-capable party and separates off-field skill equipment", () => {
    const pyro = build("Bennett", "DullBlade", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    const emilie = build("Emilie", "BeginnersProtector", 6)
    for (const actionId of [dew, emilieCase, emilieC6, emilieQ]) {
      const result = evaluateScenario(scenario(emilie, actionId, [pyro]), db)
      expect(result.appliedEffects.find(effect => effect.id === emilieA4)?.value)
        .toBeCloseTo(Math.min(result.stats.effectiveAttack * 0.00015, 0.36))
      const noPyro = evaluateScenario(scenario(emilie, actionId, [hydro], { activeEffectIds: [emilieA4] }), db)
      expect(noPyro.appliedEffects.some(effect => effect.id === emilieA4)).toBe(false)
    }
    const troupe = { ...emilie, artifacts: raidenNationalBuiltinBuild.artifacts.slice(0, 4)
      .map(artifact => ({ ...structuredClone(artifact), setId: "GoldenTroupe" })) }
    for (const actionId of [dew, emilieCase]) {
      const result = evaluateScenario(scenario(troupe, actionId, [pyro]), db)
      const equipment = result.appliedEffects.filter(effect => effect.id.includes("golden-troupe") && effect.target === "damageBonus")
      expect(equipment.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(actionId === dew ? 0 : 0.7)
    }
    const teammateDendro = build("Alhaitham", "DullBlade")
    expect(evaluateScenario(scenario(teammateDendro, projection, [emilie]), db).appliedEffects
      .find(effect => effect.id === emilieC2)?.value).toBe(0.3)
    expect(getCombatActionDefinition(emilieCase)!.timeline!.damageEvents[0]!.snapshot).toBe("hit")
  })

  it("rejects incompatible field/constellation requests and generates no passive hit below ascension one", () => {
    const emilie = build("Emilie", "BeginnersProtector", 6)
    const pyro = build("Bennett", "DullBlade")
    const low = { ...emilie, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const locked = evaluateScenario(scenario(low, dew, [pyro]), db)
    expect(locked.rotation.events).toEqual([])
    expect(locked.actionExpectedDamage).toBe(0)
    expect(() => evaluateScenario(scenario(emilie, dew, [pyro], { onFieldBuildId: emilie.buildId }), db))
      .toThrow(/off.field|background|后台/i)
    expect(() => evaluateScenario(scenario(emilie, emilieC6, [pyro], { onFieldBuildId: pyro.buildId }), db))
      .toThrow(/on.field|foreground|前台/i)
    expect(() => evaluateScenario(scenario({ ...emilie, constellation: 5 }, emilieC6, [pyro]), db))
      .toThrow(/constellation 6/)
  })
})
