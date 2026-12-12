import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const sword = "eula.burst.glacial_illumination.lightfall_sword.explosion"
const shattered = "eula.passive.roiling_rime.shattered_lightfall_sword.explosion"
const initial = "eula.burst.glacial_illumination.initial_slash"
const normal = "eula.normal.auto.first_hit"
const stacks = "lightfall-sword-stack-count"
const c1 = "eula.constellation.1.tidal_illusion.after_grimheart_consumption.physical_damage_bonus"
const c4 = "eula.constellation.4.obstinacy_of_ones_inferiors.low_hp_target.lightfall_sword.damage_bonus"
const physicalShred = "eula.skill.icetide_vortex.hold.physical_resistance_reduction"
const cryoShred = "eula.skill.icetide_vortex.hold.cryo_resistance_reduction"
const a4Reset = "eula.passive.wellspring_of_war.skill_reset"
const noblesseBurst = "artifact.noblesse-oblige.2pc.burst-damage-bonus"
const nicoleFlat = "nicole.constellation.4.guiding_blessing.a1_other_on_field.skill_or_burst.base_damage_flat"
type Event = ReturnType<typeof evaluateScenario>["rotation"]["events"][number]

function build(characterId = "Eula", weaponId = "WasterGreatsword", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch18.${characterId}`,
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
  return resolveCombatActionEffects({ action: getCombatActionDefinition(actionId)!, primary, teammates,
    activeEffectIds, baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })
}

function scaling(event: Event) {
  const step = event.trace.find(entry => entry.kind === "scaling")
  if (step?.kind !== "scaling") throw new Error(`Missing single scaling term for ${event.id}`)
  return step
}

function scalingTerms(event: Event) {
  const step = event.trace.find(entry => entry.kind === "scaling_terms")
  if (step?.kind !== "scaling_terms") throw new Error(`Missing sword scaling terms for ${event.id}`)
  return step
}

describe("batch 18 Eula prepared enemy debuffs and independent Lightfall Swords", () => {
  it("owns six ranks and treats C6 input as final stacks rather than adding five or scaling proc chances", () => {
    const coverage = getCharacterCombatCoverage("Eula")!
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect((coverage.metrics ?? []).map(metric => metric.id).sort()).toEqual([sword, shattered].sort())
    const primary = build("Eula", "WasterGreatsword", 6)
    for (const count of [5, 12, 30]) {
      const conditions = { actionParameters: { [stacks]: count } }
      const c6 = evaluateScenario(scenario(primary, sword, [], conditions), db)
      const c5 = evaluateScenario(scenario({ ...primary, constellation: 5 }, sword, [], conditions), db)
      const terms = scalingTerms(c6.rotation.events[0]!).terms
      expect(c6.rotation.events).toHaveLength(1)
      expect(terms).toHaveLength(2)
      expect(terms[0]!.coefficient).toBeCloseTo(db.getCharacterSkillParameter("Eula", "burst", 1, 13)!)
      expect(terms[1]!.coefficient).toBeCloseTo(db.getCharacterSkillParameter("Eula", "burst", 2, 13)! * count)
      expect(c6.actionExpectedDamage).toBeCloseTo(c5.actionExpectedDamage)
    }
    const automatic = evaluateScenario(scenario(primary, sword), db)
    const five = evaluateScenario(scenario(primary, sword, [], { actionParameters: { [stacks]: 5 } }), db)
    expect(automatic.actionExpectedDamage).toBeCloseTo(five.actionExpectedDamage)
    expect(() => evaluateScenario(scenario(primary, sword, [], { actionParameters: { [stacks]: 4 } }), db))
      .toThrow(/lightfall-sword-stack-count/)
  })

  it("automatically prepares C1 once for her own physical hits and retains it without sharing with allies", () => {
    const primary = build("Eula", "WasterGreatsword", 6)
    const kaeya = build("Kaeya", "DullBlade")
    for (const constellation of [0, 1, 6]) {
      const current = { ...primary, constellation }
      const result = evaluateScenario(scenario(current, sword), db)
      expect(result.appliedEffects.filter(effect => effect.id === c1))
        .toEqual(constellation >= 1 ? [expect.objectContaining({ target: "damageBonus", value: 0.3 })] : [])
    }
    for (const onField of [primary.buildId, kaeya.buildId, null]) {
      expect(scoped(primary, sword, [kaeya], onField).appliedEffects)
        .toContainEqual(expect.objectContaining({ id: c1, value: 0.3 }))
      expect(scoped(kaeya, "kaeya.normal.auto.first_hit", [primary], onField).appliedEffects
        .some(effect => effect.id === c1)).toBe(false)
      expect(scoped(primary, initial, [kaeya], onField).appliedEffects.some(effect => effect.id === c1)).toBe(false)
    }
    const baseline = evaluateScenario(scenario(primary, sword), db)
    const legacy = evaluateScenario(scenario(primary, sword, [], { activeEffectIds: [c1] }), db)
    expect(legacy.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
    expect(legacy.appliedEffects.filter(effect => effect.id === c1)).toHaveLength(1)
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(sword)!, "claymore")
    expect(options.some(option => option.id === c1)).toBe(false)
    expect(options.some(option => option.id === c4)).toBe(true)
  })

  it("reads E resistance reduction at the source's cumulative talent level for front/back physical and Cryo allies", () => {
    const kaeya = build("Kaeya", "DullBlade")
    const diluc = build("Diluc", "WasterGreatsword")
    for (const constellation of [0, 5]) {
      const source = { ...build("Eula", "WasterGreatsword", constellation), talents: { normal: 10, skill: 1, burst: 10 } }
      const level = constellation >= 5 ? 4 : 1
      const physical = db.getCharacterSkillParameter("Eula", "skill", 3, level)!
      const cryo = db.getCharacterSkillParameter("Eula", "skill", 4, level)!
      for (const onField of [source.buildId, kaeya.buildId, null]) {
        const physicalEffects = scoped(kaeya, "kaeya.normal.auto.first_hit", [source], onField)
        expect(physicalEffects.appliedEffects).toContainEqual(expect.objectContaining({ id: physicalShred, value: physical }))
        expect(physicalEffects.appliedEffects.some(effect => effect.id === cryoShred)).toBe(false)
        const cryoEffects = scoped(kaeya, "kaeya.skill.frostgnaw", [source], onField)
        expect(cryoEffects.appliedEffects).toContainEqual(expect.objectContaining({ id: cryoShred, value: cryo }))
        expect(cryoEffects.appliedEffects.some(effect => effect.id === physicalShred)).toBe(false)
      }
      const result = evaluateScenario(scenario(kaeya, "kaeya.skill.frostgnaw", [source]), db)
      const resistance = result.rotation.events[0]!.trace.find(step => step.kind === "resistance")
      expect(resistance).toMatchObject({ kind: "resistance", resistanceReduction: cryo })
      const pyro = evaluateScenario(scenario(diluc, "diluc.burst.dawn.initial_slash", [source]), db)
      expect(pyro.appliedEffects.some(effect => [physicalShred, cryoShred].includes(effect.id))).toBe(false)
    }
    const source = build("Eula", "WasterGreatsword", 6)
    const own = evaluateScenario(scenario(source, sword), db)
    expect(own.appliedEffects).toContainEqual(expect.objectContaining({ id: physicalShred,
      value: db.getCharacterSkillParameter("Eula", "skill", 3, 13) }))
    expect(db.getCharacterSkillParameter("Eula", "skill", 3, 13))
      .toBe(db.getCharacterSkillParameter("Eula", "skill", 3, 10))
  })

  it("keeps enemy-low-HP C4 optional and applies it only to the full and shattered swords", () => {
    const primary = build("Eula", "WasterGreatsword", 6)
    for (const id of [sword, shattered, initial, normal]) {
      const plain = evaluateScenario(scenario(primary, id, [], { onFieldCurrentHpFraction: 0.1 }), db)
      expect(plain.appliedEffects.some(effect => effect.id === c4)).toBe(false)
      const selected = evaluateScenario(scenario(primary, id, [], { activeEffectIds: [c4], onFieldCurrentHpFraction: 1 }), db)
      const isSword = id === sword || id === shattered
      expect(selected.appliedEffects.some(effect => effect.id === c4)).toBe(isSword)
      expect(selected.stats.damageBonus - plain.stats.damageBonus).toBeCloseTo(isSword ? 0.25 : 0)
    }
    expect(() => evaluateScenario(scenario({ ...primary, constellation: 3 }, sword, [], { activeEffectIds: [c4] }), db))
      .toThrow()
  })

  it("uses half the effective Q base for A1, preserves burst identity and never halves outside base additions", () => {
    for (const constellation of [0, 3, 6]) {
      const primary = build("Eula", "WasterGreatsword", constellation)
      const result = evaluateScenario(scenario(primary, shattered), db)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.element).toBe("physical")
      expect(scaling(result.rotation.events[0]!).coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Eula", "burst", 1, constellation >= 3 ? 13 : 10)! * 0.5)
      expect(() => evaluateScenario(scenario(primary, shattered, [], { actionParameters: { [stacks]: 30 } }), db))
        .toThrow(/does not declare scenario parameter/)
    }
    const primary = build("Eula", "WasterGreatsword", 3)
    const nicole = build("Nicole", "ApprenticesNotes", 4)
    const small = evaluateScenario(scenario(primary, shattered, [nicole]), db)
    const full = evaluateScenario(scenario(primary, sword, [nicole], { actionParameters: { [stacks]: 0 } }), db)
    const smallBase = scaling(small.rotation.events[0]!)
    const fullBase = scalingTerms(full.rotation.events[0]!)
    expect(small.rotation.events[0]!.appliedEffectIds).toContain(nicoleFlat)
    expect(smallBase.flatDamage).toBeGreaterThan(0)
    expect(smallBase.flatDamage).toBeCloseTo(fullBase.flatDamage!)
    expect(smallBase.coefficient).toBeCloseTo(fullBase.terms[0]!.coefficient * 0.5)
    const equipped = { ...primary, artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts).slice(0, 2)
      .map(piece => ({ ...piece, setId: "NoblesseOblige" })) }
    expect(evaluateScenario(scenario(equipped, shattered), db).rotation.events[0]!.appliedEffectIds).toContain(noblesseBurst)
    const unascended = { ...primary, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const rejected = evaluateScenario(scenario(unascended, shattered, [nicole]), db)
    expect(rejected.rotation.events).toHaveLength(0)
    expect(rejected.actionExpectedDamage).toBe(0)
  })

  it("adds just one ascension-four reset to equipment opportunities without shortening the four-second tap again at C2", () => {
    const hasCasts = (source: CharacterBuild, count: number) => findCapabilityProviders({
      builds: [source], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      activeEffectIds: [], gameData: db,
      fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { seconds: 10, measure: "casts", minimum: count, maximum: count } }
    }).length > 0
    for (const constellation of [0, 2, 6]) {
      const source = build("Eula", "WasterGreatsword", constellation)
      const young = { ...source, level: 60, ascension: 3 }
      expect(hasCasts(young, 3)).toBe(true)
      expect(hasCasts(young, 4)).toBe(false)
      expect(hasCasts(source, 4)).toBe(true)
      expect(hasCasts(source, 5)).toBe(false)
      const reset = findCapabilityProviders({ builds: [source], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
        activeEffectIds: [], gameData: db,
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
        requirement: { kind: "skill_reset", provider: "source", recipient: "source" } })
      expect(reset.map(entry => entry.capability.id)).toEqual([a4Reset])
    }
  })
})
