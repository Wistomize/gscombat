import {
  getCharacterCombatDefinition, getCombatActionEffectDefinition, getCombatMetricDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionStatEffect, type CombatScalarMetricDefinition
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveTeamUniqueElementCount } from "../../../src/core/build-variant.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { isScalarReferencedEffectCompatible } from "../../../src/metrics/scalar-effect-references.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const flagId = "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase"
const a4Prefix = "yun_jin.passive.breaking_conventions.unique_element_"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `yun-jin-shared.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function support(source: CharacterBuild, recipient: CharacterBuild, others: CharacterBuild[] = [], activeEffectIds: string[] = []) {
  const result = evaluateCombatMetric({ build: source, metricId: flagId, gameData, context: {
    teammates: [recipient, ...others], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId, activeEffectIds
  } })
  if (result.kind !== "scalar") throw new Error("Expected a flag-formation scalar")
  return result
}

function scenario(source: CharacterBuild, recipient: CharacterBuild, others: CharacterBuild[],
  actionId: string): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary: recipient, teammates: [source, ...others],
    targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1,
      onFieldBuildId: recipient.buildId } }
}

describe("shared party-element facts and source-defense contributions", () => {
  it("keeps Q and A4 identical between support and damage across all four tiers and cumulative ranks", () => {
    const fischl = build("Fischl", "HuntersBow"), noelle = build("Noelle", "WasterGreatsword")
    const nahida = build("Nahida", "ApprenticesNotes"), kaeya = build("Kaeya", "DullBlade")
    const teams = [
      { recipient: noelle, others: [], actionId: "noelle.normal.auto.first_hit" },
      { recipient: fischl, others: [], actionId: "fischl.normal.auto.first_hit" },
      { recipient: fischl, others: [nahida], actionId: "fischl.normal.auto.first_hit" },
      { recipient: fischl, others: [nahida, kaeya], actionId: "fischl.normal.auto.first_hit" }
    ]
    for (const constellation of [0, 3, 4, 6]) {
      const source = build("YunJin", "BeginnersProtector", constellation)
      const naked = resolveCoreCombatStats(source, gameData)
      for (const [index, team] of teams.entries()) {
        const scalar = support(source, team.recipient, team.others)
        const result = evaluateScenario(scenario(source, team.recipient, team.others, team.actionId), gameData)
        const defense = naked.defense + (constellation >= 4 && index > 0 ? naked.baseDefense * 0.2 : 0)
        const q = gameData.getCharacterSkillParameter("YunJin", "burst", 1, constellation >= 3 ? 13 : 10)!
        const passive = gameData.getCharacterSkillParameter("YunJin", "passive2", index, 1)!
        expect(scalar.value).toBeCloseTo(defense * (q + passive), 8)
        expect(scalar.scalingValue).toBeCloseTo(defense, 8)
        const effects = result.appliedEffects.filter(effect => effect.id === flagId || effect.id.startsWith(a4Prefix))
        expect(effects.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(scalar.value, 8)
        expect(effects.every(effect => effect.sourceId === source.buildId && effect.target === "baseDamageFlat")).toBe(true)
        expect(JSON.stringify(scalar.formula)).toContain("莫从恒蹊")
        expect(JSON.stringify(scalar.formula)).toContain('"stat":"defense"')
        const lowerDefenseRecipient = { ...team.recipient, level: 1, ascension: 0 }
        expect(support(source, lowerDefenseRecipient, team.others).value).toBeCloseTo(scalar.value, 8)
      }
    }
  })

  it("uses actual distinct party elements including Traveler, keeps order irrelevant and respects A4 ascension", () => {
    const source = build("YunJin", "BeginnersProtector", 6)
    const recipient = build("Noelle", "WasterGreatsword")
    const traveler: CharacterBuild = { ...build("Traveler", "DullBlade"),
      variant: { kind: "traveler", element: "geo", gender: "female" } }
    const same = support(source, recipient, [traveler])
    expect(resolveTeamUniqueElementCount([source, recipient, traveler], gameData)).toBe(1)
    expect(same.value).toBeCloseTo(support(source, recipient).value, 8)
    const anemoTraveler: CharacterBuild = { ...traveler, variant: { ...traveler.variant!, element: "anemo" } }
    expect(resolveTeamUniqueElementCount([anemoTraveler, recipient, source], gameData)).toBe(2)
    const different = support(source, recipient, [anemoTraveler])
    expect(different.value - same.value).toBeCloseTo(same.scalingValue! * 0.025, 8)
    expect(support(source, recipient, [anemoTraveler], [flagId]).value).toBeCloseTo(different.value, 8)
    const scene = scenario(source, recipient, [anemoTraveler], "noelle.normal.auto.first_hit")
    expect(evaluateScenario({ ...scene, teammates: [...scene.teammates].reverse() }, gameData))
      .toEqual(evaluateScenario(scene, gameData))

    const low = { ...source, ascension: 3, level: 60 }
    const scalar = support(low, recipient, [anemoTraveler])
    const q = gameData.getCharacterSkillParameter("YunJin", "burst", 1, 13)!
    expect(scalar.value).toBeCloseTo(resolveCoreCombatStats(low, gameData).defense * q, 8)
    expect(JSON.stringify(scalar.formula)).not.toContain("莫从恒蹊")
    const ningguang = build("Ningguang", "ApprenticesNotes")
    for (const actionId of ["ningguang.normal.charged_attack.with_star_jades", "ningguang.burst.starshatter.full"]) {
      const damage = evaluateScenario(scenario(source, ningguang, [anemoTraveler], actionId), gameData)
      expect(damage.appliedEffects.some(effect => effect.id === flagId || effect.id.startsWith(a4Prefix))).toBe(false)
    }
  })

  it("rejects incompatible referenced stats, targets and hit scopes without weakening ordinary effects", () => {
    const metric = getCombatMetricDefinition(flagId) as CombatScalarMetricDefinition
    const effect = getCombatActionEffectDefinition(flagId) as CombatActionStatEffect
    expect(isScalarReferencedEffectCompatible(metric, effect)).toBe(true)
    const valid: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration(getCharacterCombatDefinition("YunJin")!, metric, gameData, new Set(), valid)
    expect(valid).toEqual([])
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, target: "damageBonus" })).toBe(false)
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, value: { kind: "fixed", value: 100 } })).toBe(false)
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, targetFilter: { attackKinds: ["charged"] } })).toBe(false)
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, targetFilter: { attackKinds: ["normal"], elements: ["geo"] } })).toBe(false)
    const source = build("YunJin", "BeginnersProtector"), recipient = build("Fischl", "HuntersBow")
    for (const invalid of [{ ...metric, scalingStat: "attack" as const }, { ...metric, unit: "ratio" as const }]) {
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(getCharacterCombatDefinition("YunJin")!, invalid, gameData, new Set(), issues)
      expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression" }))
      expect(() => evaluateScalarMetric(invalid, { build: source, metricId: flagId, gameData, context: {
        teammates: [recipient], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId
      } })).toThrow(/incompatible post-cap effect/)
    }
  })
})
