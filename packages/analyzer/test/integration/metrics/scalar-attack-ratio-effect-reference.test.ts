import {
  getCharacterCombatDefinition, getCombatActionEffectDefinition, raidenNationalBuiltinBuild,
  type CombatScalarMetricDefinition
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it, vi } from "vitest"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import * as effectResolution from "../../../src/effects/action-effects.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { isScalarReferencedEffectCompatible, resolveScalarEffectReferences } from "../../../src/metrics/scalar-effect-references.js"
import type { EvaluateCombatMetricInput } from "../../../src/metrics/types.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const effectId = "ororon.constellation.6.deepest_depths.praise.three_stacks.attack_percent"
const coverage = getCharacterCombatDefinition("Ororon")!
const metric: CombatScalarMetricDefinition = {
  id: "shared.attack-percent-reference", characterId: "Ororon", sourceActionId: coverage.actions[0]!.id,
  kind: "scalar", status: "verified", label: "同源百分比攻击辅助", semantic: "attack_buff", unit: "ratio", flat: 0,
  target: "friendly_recipient", recipientRequirements: [], postCapActionEffectIds: [effectId]
}

function build(characterId: string, constellation: number): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `scalar-ratio.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: characterId === "Ororon" ? "HuntersBow" : "DullBlade", level: 90, ascension: 6, refinement: 1 } }
}

function inputFor(source: CharacterBuild, recipient: CharacterBuild, onFieldBuildId?: string): EvaluateCombatMetricInput {
  return { build: source, metricId: metric.id, gameData, context: {
    teammates: [recipient], recipient: { buildId: recipient.buildId },
    ...(onFieldBuildId === undefined ? {} : { onFieldBuildId })
  } }
}

describe("shared scalar attack-percent effect references", () => {
  it("returns the qualified source's ratio without scaling by recipient attack or changing the foreground", () => {
    const source = build("Ororon", 6)
    const recipient = build("Kaeya", 0)
    const input = inputFor(source, recipient, recipient.buildId)
    const before = structuredClone(input.context)
    const result = evaluateScalarMetric(metric, input)
    expect(result.value).toBeCloseTo(0.3)
    expect(result.unit).toBe("ratio")
    expect(result).not.toHaveProperty("scalingStat")
    expect(result).not.toHaveProperty("scalingValue")
    expect(input.context).toEqual(before)
    const reference = resolveScalarEffectReferences(metric, input, {
      actionOwnerBuildId: source.buildId, onFieldBuildId: recipient.buildId
    })
    expect(reference.postCapEffects).toEqual([expect.objectContaining({
      id: effectId, target: "attackPercent", sourceId: source.buildId, value: 0.3
    })])
    const lowerAttackRecipient = { ...recipient, weapon: { ...recipient.weapon, level: 1, ascension: 0 } }
    expect(evaluateScalarMetric(metric, inputFor(source, lowerAttackRecipient, recipient.buildId)).value).toBeCloseTo(0.3)
    for (const onField of [source.buildId, undefined]) {
      expect(evaluateScalarMetric(metric, inputFor(source, recipient, onField)).value).toBe(0)
    }
    // Recipient C6 cannot satisfy a source-owned constellation threshold.
    expect(evaluateScalarMetric(metric, inputFor({ ...source, constellation: 5 },
      { ...recipient, constellation: 6 }, recipient.buildId)).value).toBe(0)
    const issues: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration(coverage, metric, gameData, new Set(), issues)
    expect(issues).toEqual([])

    // Keep the real effect calculation; inject only diagnostic metadata at this shared boundary.
    const originalResolver = effectResolution.resolveCombatActionEffectsForCandidates
    const resolver = vi.spyOn(effectResolution, "resolveCombatActionEffectsForCandidates").mockImplementation((...args) => {
      const resolved = originalResolver(...args)
      return { ...resolved, appliedEffects: [...resolved.appliedEffects, {
        id: "shared.team.skill-level-provenance", label: "来源天赋等级 +1", sourceId: source.buildId,
        target: "talentLevel" as const, value: 1
      }] }
    })
    try {
      expect(evaluateScalarMetric(metric, input).value).toBeCloseTo(0.3)
      expect(resolveScalarEffectReferences(metric, input, {
        actionOwnerBuildId: source.buildId, onFieldBuildId: recipient.buildId
      }).postCapEffects).toEqual(reference.postCapEffects)
    } finally {
      resolver.mockRestore()
    }
  })

  it("rejects attack-percent references with a flat unit, another semantic, or source-stat scaling in runtime and audit", () => {
    const source = build("Ororon", 6)
    const recipient = build("Kaeya", 0)
    const effect = getCombatActionEffectDefinition(effectId)!
    if (effect.target === "additionalDamageEvent" || effect.target === "matchedActionAdditiveDamageTerm") {
      throw new Error("The fixture must use a stat effect")
    }
    const invalidMetrics: CombatScalarMetricDefinition[] = [
      { ...metric, unit: "attack" },
      { ...metric, semantic: "damage_bonus" },
      { ...metric, scalingStat: "attack", ratio: 1 }
    ]
    for (const invalid of invalidMetrics) {
      expect(isScalarReferencedEffectCompatible(invalid, effect)).toBe(false)
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(coverage, invalid, gameData, new Set(), issues)
      expect(issues).toContainEqual(expect.objectContaining({
        code: "invalid-metric-expression", message: expect.stringContaining("incompatible post-cap effect")
      }))
      expect(() => evaluateScalarMetric(invalid, inputFor(source, recipient, recipient.buildId)))
        .toThrow(/incompatible post-cap effect/)
    }
  })
})
