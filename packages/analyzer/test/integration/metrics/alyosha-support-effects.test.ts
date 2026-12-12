import { auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition,
  getCombatActionEffectDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatScalarMetricDefinition } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateCombatRegistryIntegrity } from "../../../src/audit/registry-integrity.js"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { isScalarReferencedEffectCompatible } from "../../../src/metrics/scalar-effect-references.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const attackId = "alyosha.skill.hunters_precision.attack_percent"
const stellarId = "alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus"
const masteryId = "alyosha.constellation.6.hunters_precision.elemental_mastery"
const healId = "alyosha.passive.tugarin.active_character.healing"
const c4HealId = "alyosha.constellation.4.tugarin.lowest_hp_party_member.healing"
const rayId = "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"
const coverage = getCharacterCombatDefinition("Alyosha")!

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `alyosha-support.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(source: CharacterBuild, recipient: CharacterBuild, metricId: string, onFieldBuildId?: string) {
  return evaluateCombatMetric({ build: source, metricId, gameData: db, context: {
    teammates: [recipient], recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
    ...(onFieldBuildId === undefined ? {} : { onFieldBuildId })
  } })
}

describe("Alyosha automatic support effects and shared scalar references", () => {
  it("uses the same cumulative E-level attack, Radiance bonus and EM for support and teammate damage", () => {
    const recipient = build("Sandrone", "WasterGreatsword")
    for (const constellation of [0, 2, 3, 4, 5, 6]) {
      const source = build("Alyosha", "BeginnersProtector", constellation)
      const expectedAttack = db.getCharacterSkillParameter("Alyosha", "skill", 4, constellation >= 3 ? 13 : 10)! *
        (constellation >= 6 ? 2 : 1)
      const damage = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: recipient, teammates: [source],
        externalBuffs: [], targetActionId: rayId, conditions: { activeEffectIds: [], enemyCount: 1,
          equipmentEffectMode: "maximum_reachable", onFieldBuildId: recipient.buildId }
      }, db)
      const contributions = damage.appliedEffects.filter(effect => effect.id.startsWith("alyosha."))
      for (const [metricId, target, expected] of [[attackId, "attackPercent", expectedAttack],
        [stellarId, "specialReactionDamageBonus", constellation >= 6 ? 0.4 : 0.2],
        ...(constellation >= 6 ? [[masteryId, "elementalMastery", 100] as const] : [])] as const) {
        const result = evaluate(source, recipient, metricId, recipient.buildId)
        expect(result.value).toBeCloseTo(expected)
        expect(contributions.filter(effect => effect.target === target).reduce((sum, effect) => sum + effect.value, 0))
          .toBeCloseTo(result.value)
        expect(result.formula).toBeDefined()
      }
    }
    expect(evaluate(build("Alyosha", "BeginnersProtector", 6), recipient, attackId, recipient.buildId).value)
      .toBeCloseTo(0.50032)
    expect(validateCombatRegistryIntegrity({ registry: [coverage], gameData: db }).issues).toEqual([])
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
  })

  it("keeps real foreground, source Radiance and constellation gates separate without hand-selected stacks", () => {
    const source = build("Alyosha", "BeginnersProtector", 6)
    const recipient = build("Sandrone", "WasterGreatsword")
    for (const foreground of [source.buildId, undefined]) {
      for (const metricId of [attackId, stellarId, masteryId]) {
        expect(evaluate(source, recipient, metricId, foreground).value).toBe(0)
      }
      const effects = resolveCombatActionEffects({ action: getCombatActionDefinition(rayId)!, primary: recipient,
        teammates: [source], gameData: db, baseEnergyRecharge: 1, activeEffectIds: [], enemyCount: 1,
        fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId: foreground ?? null } })
      expect(effects.appliedEffects.some(effect => effect.id.startsWith("alyosha."))).toBe(false)
    }
    // Ordinary superconduct access alone is not a Polar Field / Radiance enabler.
    const kaeya = build("Kaeya", "DullBlade")
    expect(evaluate(source, kaeya, stellarId, kaeya.buildId).value).toBe(0)
    expect(evaluate(source, kaeya, attackId, kaeya.buildId).value).toBeCloseTo(0.50032)
    expect(evaluate(source, kaeya, masteryId, kaeya.buildId).value).toBe(100)
    expect(() => evaluate({ ...source, constellation: 5 }, recipient, masteryId, recipient.buildId)).toThrow(/constellation|C6/)
    expect(coverage.actions.every(action => !action.scenarioParameters?.length)).toBe(true)
    const snapshot = structuredClone(source)
    // The generic scalar path ignores unreferenced temporary context; no character-specific compatibility branch.
    expect(evaluateCombatMetric({ build: source, metricId: attackId, gameData: db,
      context: { teammates: [recipient], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId,
        actionParameters: { "hunters-precision-stacks": 1 } }
    }).value).toBeCloseTo(0.50032)
    expect(source).toEqual(snapshot)
  })

  it("isolates foreground A1 and chosen-lowest-HP C4 healing and does not inflate background source ATK", () => {
    const source = build("Alyosha", "BeginnersProtector", 6)
    const recipient = build("Kaeya", "DullBlade")
    const a1 = evaluate(source, recipient, healId, recipient.buildId)
    const c4 = evaluate(source, recipient, c4HealId, recipient.buildId)
    if (a1.kind !== "healing" || c4.kind !== "healing") throw new Error("Expected separate healing metrics")
    expect(a1.value).toBeCloseTo(a1.scalingValue * 1.2)
    expect(c4.value).toBeCloseTo(a1.scalingValue * 0.6)
    for (const foreground of [source.buildId, undefined]) {
      expect(evaluate(source, recipient, healId, foreground).value).toBe(0)
      const other = evaluate(source, recipient, c4HealId, foreground)
      if (other.kind !== "healing") throw new Error("Expected C4 healing")
      // C4 can heal a selected background recipient; only Alyosha himself gets foreground attack.
      expect(other.value).toBeCloseTo(other.scalingValue * 0.6)
      expect(other.scalingValue / a1.scalingValue).toBeCloseTo(foreground === source.buildId ? 1.50032 : 1)
    }
    const low = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluate(low, recipient, healId, recipient.buildId).value).toBe(0)
    expect(evaluate(low, recipient, c4HealId, recipient.buildId).value).toBeGreaterThan(0)
    expect(() => evaluate({ ...source, constellation: 3 }, recipient, c4HealId, recipient.buildId)).toThrow(/constellation|C4/)
  })

  it("rejects mismatched units, scaling and reaction references in both the authoring audit and runtime", () => {
    const source = build("Alyosha", "BeginnersProtector", 6)
    const recipient = build("Sandrone", "WasterGreatsword")
    const mastery = coverage.metrics!.find(metric => metric.id === masteryId)! as CombatScalarMetricDefinition
    const stellar = coverage.metrics!.find(metric => metric.id === stellarId)! as CombatScalarMetricDefinition
    for (const invalid of [
      { ...mastery, unit: "ratio" as const }, { ...mastery, scalingStat: "elementalMastery" as const },
      { ...stellar, postCapActionEffectIds: [attackId] },
      { ...stellar, sourceActionId: mastery.sourceActionId }
    ]) {
      const effect = getCombatActionEffectDefinition(invalid.postCapActionEffectIds![0]!)!
      if (effect.target === "additionalDamageEvent" || effect.target === "matchedActionAdditiveDamageTerm") {
        throw new Error("Expected stat effect")
      }
      expect(isScalarReferencedEffectCompatible(invalid, effect)).toBe(false)
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(coverage, invalid, db, new Set(), issues)
      expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression",
        message: expect.stringContaining("incompatible post-cap effect") }))
      expect(() => evaluateScalarMetric(invalid, { build: source, metricId: invalid.id, gameData: db,
        context: { teammates: [recipient], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId }
      })).toThrow(/incompatible post-cap effect/)
    }
    const stellarEffect = getCombatActionEffectDefinition(stellarId)!
    if (stellarEffect.target !== "specialReactionDamageBonus") throw new Error("Expected reaction bonus")
    const wrongReaction = { ...stellarEffect, targetFilter: { specialReactionKinds: ["stellar_swirl" as const] } }
    expect(isScalarReferencedEffectCompatible(stellar, wrongReaction)).toBe(false)
    const issues: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration({ ...coverage, actionEffects: coverage.actionEffects!.map(effect =>
      effect.id === stellarId ? wrongReaction : effect) }, stellar, db, new Set(), issues)
    expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression",
      message: expect.stringContaining("incompatible post-cap effect") }))
  })
})
