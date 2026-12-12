import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const normal = "klee.normal.auto.first_hit"
const charged = "klee.normal.charged_attack.single_hit"
const c1 = "klee.constellation.1.chained_reactions.spark_triggered.attack_percent"
const c2 = "klee.constellation.2.sparkling_burst.enemy_defense_reduction"
const c4 = "klee.constellation.4.sparkly_explosion"
const spark = "klee.passive.pounding_surprise.explosive_spark.charged_damage_bonus"
const c6Self = "klee.constellation.6.blazing_delight.after_burst.self_pyro_damage_bonus"
const c6Upgrade = "klee.constellation.6.blazing_delight.after_burst.hexerei_self_pyro_damage_bonus"
const c6Party = "klee.constellation.6.blazing_delight.after_burst.party_pyro_damage_bonus"

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponType = db.getCharacter(characterId)!.weaponType
  const weaponId = { sword: "DullBlade", claymore: "WasterGreatsword", polearm: "BeginnersProtector",
    bow: "HuntersBow", catalyst: "ApprenticesNotes" }[weaponType]
  if (!weaponId) throw new Error(`Unsupported fixture weapon type: ${weaponType}`)
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `klee-qualification.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }, db)
}

describe("Klee completed lessons and Secret Rite are distinct qualifications", () => {
  it("prepares A1 and C1 automatically with independent ascension, recipient and attack-kind gates", () => {
    for (const ascension of [0, 1]) {
      const source = { ...build("Klee"), level: 20, ascension, talents: { normal: 1, skill: 1, burst: 1 } }
      const result = evaluate(source, charged)
      expect(result.appliedEffects.find(effect => effect.id === spark)?.value).toBe(ascension === 1 ? 0.5 : undefined)
      expect(evaluate(source, normal).appliedEffects.some(effect => effect.id === spark)).toBe(false)
    }
    expect(evaluate(build("Klee"), normal).appliedEffects.some(effect => effect.id === c1)).toBe(false)
    for (const constellation of [1, 6]) {
      const source = build("Klee", constellation)
      for (const teammates of [[], [build("Sucrose")]]) {
        const baseline = evaluate({ ...source, constellation: 0 }, normal, teammates)
        const prepared = evaluate(source, normal, teammates)
        const legacy = evaluate(source, normal, teammates, { activeEffectIds: [c1] })
        expect(prepared.appliedEffects).toContainEqual(expect.objectContaining({ id: c1, value: 0.6, sourceId: source.buildId }))
        expect(prepared.stats.effectiveAttack).toBeCloseTo(baseline.stats.effectiveAttack * 1.6)
        expect(prepared.actionExpectedDamage).toBeGreaterThan(baseline.actionExpectedDamage)
        expect(legacy.actionExpectedDamage).toBeCloseTo(prepared.actionExpectedDamage)
        expect(legacy.appliedEffects.filter(effect => effect.id === c1)).toHaveLength(1)
      }
    }
  })

  it("prepares one C2 enemy debuff for on/off-field recipients without transferring self attack or spark bonuses", () => {
    const recipient = build("Dehya"), foreground = build("Barbara")
    for (const constellation of [1, 2, 6]) {
      const source = build("Klee", constellation)
      const expected = constellation >= 2 ? 0.23 : undefined
      const own = evaluate(source, normal)
      expect(own.appliedEffects.find(effect => effect.id === c2)?.value).toBe(expected)
      for (const onFieldBuildId of [source.buildId, foreground.buildId, undefined]) {
        const result = evaluate(recipient, "dehya.skill.molten_inferno.fiery_sanctum.coordinated_attack",
          [source, foreground], onFieldBuildId ? { onFieldBuildId } : {})
        expect(result.appliedEffects.find(effect => effect.id === c2)?.value).toBe(expected)
        expect(result.appliedEffects.some(effect => effect.id === c1 || effect.id === spark)).toBe(false)
      }
      const onField = evaluate(foreground, "barbara.normal.auto.first_hit", [source])
      expect(onField.appliedEffects.find(effect => effect.id === c2)?.value).toBe(expected)
    }
    const source = build("Klee", 2)
    const automatic = evaluate(source, charged)
    const legacy = evaluate(source, charged, [], { activeEffectIds: [c2] })
    expect(legacy.actionExpectedDamage).toBeCloseTo(automatic.actionExpectedDamage)
    expect(legacy.appliedEffects.filter(effect => effect.id === c2)).toHaveLength(1)
  })

  it("keeps C4 one foreground independent hit, separate from charged attacks and skill/burst bonuses", () => {
    expect(() => evaluate(build("Klee", 3), c4)).toThrow(/constellation/)
    const coverage = getCharacterCombatCoverage("Klee")!
    const action = coverage.actions.find(action => action.id === c4)!
    expect(action).toMatchObject({ talentSlot: "passive", fieldPresence: "on_field",
      damageParts: [{ scalingTerms: [{ fixedCoefficient: 5.55, stat: "attack" }] }] })
    expect(coverage.metrics?.find(metric => metric.id === c4)?.minimumSourceConstellation).toBe(4)
    for (const constellation of [4, 6]) {
      const source = build("Klee", constellation)
      const result = evaluate(source, c4)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({
        id: `${c4}.on_field.damage_bonus`, target: "damageBonus", value: 1
      }))
      expect(result.appliedEffects.some(effect => effect.id === spark)).toBe(false)
      expect(evaluate(source, charged).appliedEffects.some(effect => effect.id === `${c4}.on_field.damage_bonus`)).toBe(false)
      const teammate = build("Barbara")
      expect(() => evaluate(source, c4, [teammate], { onFieldBuildId: teammate.buildId })).toThrow(/前后台/)
      const pieces = raidenNationalBuiltinBuild.artifacts.slice(0, 2)
      const baseline = { ...source, artifacts: pieces.map(piece => ({ ...piece, setId: "TestNoArtifactSet" })) }
      for (const setId of ["NoblesseOblige", "GoldenTroupe"]) {
        const equipped = { ...source, artifacts: pieces.map(piece => ({ ...piece, setId })) }
        expect(evaluate(equipped, c4).actionExpectedDamage).toBeCloseTo(evaluate(baseline, c4).actionExpectedDamage)
      }
    }
  })

  it("grants C6 50% to herself and only 10% to other members, including retained off-field windows", () => {
    const teammate = build("Dehya")
    const onFieldRecipient = build("Yanfei")
    const foreground = build("Barbara")
    for (const constellation of [5, 6]) {
      const source = build("Klee", constellation)
      const own = evaluate(source, normal, [teammate])
      expect(own.appliedEffects.find(effect => effect.id === c6Self)?.value).toBe(constellation === 6 ? 0.1 : undefined)
      expect(own.appliedEffects.find(effect => effect.id === c6Upgrade)?.value).toBe(constellation === 6 ? 0.4 : undefined)
      expect(own.appliedEffects.some(effect => effect.id === c6Party)).toBe(false)
      const onField = evaluate(onFieldRecipient, "yanfei.skill.signed_edict", [source])
      expect(onField.appliedEffects.find(effect => effect.id === c6Party)?.value).toBe(constellation === 6 ? 0.1 : undefined)
      expect(onField.appliedEffects.some(effect => effect.id === c6Self || effect.id === c6Upgrade || effect.id === c1)).toBe(false)
      for (const onFieldBuildId of [source.buildId, foreground.buildId]) {
        const other = evaluate(teammate, "dehya.skill.molten_inferno.fiery_sanctum.coordinated_attack",
          [source, foreground], { onFieldBuildId })
        expect(other.appliedEffects.find(effect => effect.id === c6Party)?.value).toBe(constellation === 6 ? 0.1 : undefined)
        expect(other.appliedEffects.some(effect => effect.id === c6Self || effect.id === c6Upgrade || effect.id === c1)).toBe(false)
      }
    }
  })

  it("retains the separate double-Hexerei condition for Boom Badges", () => {
    const source = build("Klee", 6)
    const legacyId = "klee.locked_passive.spark_magic.three_boom_badges.original_damage_multiplier"
    const single = evaluate(source, charged, [], { activeEffectIds: [c1] })
    const paired = evaluate(source, charged, [build("Sucrose")], { activeEffectIds: [c1] })
    expect(single.stats.actionParameters?.["boom-badge-count"]).toBe(0)
    expect(paired.stats.actionParameters?.["boom-badge-count"]).toBe(3)
    for (const output of [single, paired]) {
      expect(output.appliedEffects.find(effect => effect.id === c1)?.value).toBe(0.6)
      expect(output.appliedEffects.find(effect => effect.id === c6Upgrade)?.value).toBe(0.4)
    }
    const key = "boom-badge-count"
    for (const teammates of [[], [build("Barbara")], [build("Sucrose")]]) {
      for (const count of [0, 1, 2, 3]) {
        const conditions = { actionParameters: { [key]: count }, activeEffectIds: [legacyId] }
        const result = evaluate(source, charged, teammates, conditions)
        const zero = evaluate(source, charged, teammates, { actionParameters: { [key]: 0 } })
        const eligible = teammates.some(teammate => teammate.characterId === "Sucrose")
        expect(result.stats.actionParameters?.[key], `${teammates.map(teammate => teammate.characterId).join(",")}: ${count}`)
          .toBe(eligible ? count : 0)
        expect(result.actionExpectedDamage / zero.actionExpectedDamage).toBeCloseTo(eligible ? [1, 1.15, 1.3, 1.5][count]! : 1)
        expect(result.appliedEffects.some(effect => effect.id === legacyId)).toBe(false)
        expect(conditions.actionParameters[key]).toBe(count)
        expect(conditions.activeEffectIds).toEqual([legacyId])
      }
      for (const invalid of [-1, 1.5, 4]) {
        expect(() => evaluate(source, charged, teammates, { actionParameters: { [key]: invalid } })).toThrow(/allowed integer/)
      }
    }
  })

  it("accounts for cumulative ranks while preserving the explicit exclusions for random extra attacks", () => {
    const coverage = getCharacterCombatCoverage("Klee")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(audit.errors).toEqual([])
    expect(audit.complete).toBe(true)
    expect(audit.pending).toEqual([])
    expect(coverage.constellations?.[0]?.clauses).toContainEqual(expect.objectContaining({
      id: "klee.c1.review", status: "out_of_scope", reason: expect.stringContaining("未计入")
    }))
    for (let constellation = 0; constellation <= 6; constellation++) {
      const source = build("Klee", constellation)
      expect(resolveEffectiveTalentLevel({ build: source, talentSlot: "skill" }).talentLevel).toBe(constellation >= 3 ? 13 : 10)
      expect(resolveEffectiveTalentLevel({ build: source, talentSlot: "burst" }).talentLevel).toBe(constellation >= 5 ? 13 : 10)
      expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
    }
  })
})
