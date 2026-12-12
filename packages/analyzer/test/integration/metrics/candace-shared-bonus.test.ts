import {
  getCharacterCombatDefinition, getCombatActionEffectDefinition, getCombatMetricDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario, type CombatScalarMetricDefinition
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { isScalarReferencedEffectCompatible } from "../../../src/metrics/scalar-effect-references.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const bonusId = "candace.burst.sacred_rite_wagtails_tide.prayer_of_the_crimson_crown.elemental_normal_damage_bonus"
const a4Id = "candace.passive.celestial_dome_of_sand.elemental_normal_damage_bonus"
const c2Id = "candace.constellation.2.moon_piercing_brilliance.after_skill_hit.hp_percent"
const normalId = "nahida.normal.auto.first_hit"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `candace-bonus.${characterId}`,
    level: 90, ascension: 6, artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, teammates: CharacterBuild[], targetActionId: string,
  onFieldBuildId: string, activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

function bonus(source: CharacterBuild, recipient: CharacterBuild, onFieldBuildId?: string,
  activeEffectIds: string[] = [], teammates: CharacterBuild[] = []) {
  return evaluateCombatMetric({ build: source, metricId: bonusId, gameData, context: {
    teammates: [recipient, ...teammates], recipient: { buildId: recipient.buildId }, activeEffectIds,
    ...(onFieldBuildId === undefined ? {} : { onFieldBuildId })
  } })
}

describe("source-owned elemental normal bonus references", () => {
  it("shares Q and A4 with actual damage, including cumulative C2 and source HP from equipment and resonance", () => {
    const recipient = build("Nahida", "ApprenticesNotes")
    for (const constellation of [0, 2, 6]) {
      const source = build("Candace", constellation === 6 ? "BlackTassel" : "BeginnersProtector", constellation)
      const teammates = constellation === 6 ? [build("Yelan", "HuntersBow", 4), build("Fischl", "HuntersBow")] : []
      const active = constellation >= 2 ? [c2Id] : []
      const stats = resolveCoreCombatStats(source, gameData)
      const hp = stats.hp + stats.baseHp * ((constellation >= 2 ? 0.2 : 0) + (teammates.length ? 0.25 + 0.4 : 0))
      const scalar = bonus(source, recipient, recipient.buildId, active, teammates)
      const damage = evaluateScenario(scenario(recipient, [source, ...teammates], normalId, recipient.buildId, active), gameData)
      expect(scalar.value).toBeCloseTo(0.2 + hp * 0.000005, 10)
      const effects = damage.appliedEffects.filter(effect => effect.id === bonusId || effect.id === a4Id)
      expect(effects).toHaveLength(2)
      expect(effects.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(scalar.value, 10)
      expect(effects.every(effect => effect.sourceId === source.buildId)).toBe(true)
      expect(JSON.stringify(scalar.formula)).toContain('"stat":"hp"')
      expect(JSON.stringify(scalar.formula)).toContain("漫沙陨穹")
      const lowerHpRecipient = { ...recipient, level: 1, ascension: 0 }
      expect(bonus(source, lowerHpRecipient, recipient.buildId, active, teammates).value).toBeCloseTo(scalar.value, 10)
      if (constellation === 6) {
        expect(bonus(source, recipient, recipient.buildId, [], teammates).value)
          .toBeCloseTo(scalar.value - stats.baseHp * 0.2 * 0.000005, 10)
        // Legacy explicit Q selections must not duplicate the now-automatic contribution.
        expect(bonus(source, recipient, recipient.buildId, [...active, bonusId], teammates).value).toBeCloseTo(scalar.value, 10)
        const wave = evaluateScenario(scenario(source, [recipient, ...teammates],
          "candace.constellation.6.the_overflow.hydro_wave.no_reaction", recipient.buildId, active), gameData)
        expect(wave.stats.effectiveHp).toBeCloseTo(hp, 8)
      }
    }
  })

  it("keeps base Q below A4 and requires the actual foreground for both shared effects", () => {
    const recipient = build("Nahida", "ApprenticesNotes")
    const source = { ...build("Candace", "BeginnersProtector", 6), level: 60, ascension: 3 }
    for (const active of [[], [c2Id]]) {
      expect(bonus(source, recipient, recipient.buildId, active).value).toBeCloseTo(0.2)
      const damage = evaluateScenario(scenario(recipient, [source], normalId, recipient.buildId, active), gameData)
      expect(damage.appliedEffects.filter(effect => effect.id === bonusId || effect.id === a4Id))
        .toEqual([expect.objectContaining({ id: bonusId, value: 0.2 })])
      for (const onField of [source.buildId, undefined]) {
        expect(bonus(source, recipient, onField, active).value).toBe(0)
        expect(bonus({ ...source, ascension: 4 }, recipient, onField, active).value).toBe(0)
      }
    }
    expect(bonus({ ...source, ascension: 4 }, recipient, recipient.buildId).value).toBeGreaterThan(0.2)
  })

  it("does not apply elemental normal bonuses to physical, charged, skill or burst damage", () => {
    const source = build("Candace", "BeginnersProtector", 6)
    const cases = [
      [build("Fischl", "HuntersBow"), "fischl.normal.auto.first_hit"],
      [build("Neuvillette", "ApprenticesNotes"), "neuvillette.normal.charged_attack.equitable_judgment.single_tick"],
      [build("Sucrose", "ApprenticesNotes"), "sucrose.skill.astable_anemohypostasis_creation_6308"]
    ] as const
    for (const [recipient, actionId] of cases) {
      const result = evaluateScenario(scenario(recipient, [source], actionId, recipient.buildId), gameData)
      expect(result.appliedEffects.some(effect => effect.id === bonusId || effect.id === a4Id)).toBe(false)
    }
    const foreground = build("Sucrose", "ApprenticesNotes")
    const wave = evaluateScenario(scenario(source, [foreground],
      "candace.constellation.6.the_overflow.hydro_wave.no_reaction", foreground.buildId, [c2Id]), gameData)
    expect(wave.actionExpectedDamage).toBeGreaterThan(0)
    expect(wave.appliedEffects.some(effect => effect.id === bonusId || effect.id === a4Id)).toBe(false)
  })

  it("audits matching references and refuses wrong units, damage categories, or element-limited effects", () => {
    const metric = getCombatMetricDefinition(bonusId) as CombatScalarMetricDefinition
    const effect = getCombatActionEffectDefinition(bonusId)!
    if (effect.target === "additionalDamageEvent" || effect.target === "matchedActionAdditiveDamageTerm") {
      throw new Error("Fixture must be a stat effect")
    }
    expect(isScalarReferencedEffectCompatible(metric, effect)).toBe(true)
    const validIssues: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration(getCharacterCombatDefinition("Candace")!, metric, gameData, new Set(), validIssues)
    expect(validIssues).toEqual([])
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, targetFilter: { elements: ["hydro"] } })).toBe(false)
    const source = build("Candace", "BeginnersProtector", 6)
    const recipient = build("Nahida", "ApprenticesNotes")
    for (const invalid of [{ ...metric, appliesTo: ["charged"] as const }, { ...metric, unit: "attack" as const }]) {
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(getCharacterCombatDefinition("Candace")!, invalid, gameData, new Set(), issues)
      expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression" }))
      expect(() => evaluateScalarMetric(invalid, { build: source, metricId: metric.id, gameData, context: {
        teammates: [recipient], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId
      } })).toThrow(/incompatible post-cap effect/)
    }
  })
})
