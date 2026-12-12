import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const castHealingId = "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing"
const fieldHealingId = "charlotte.burst.still_photo_comprehensive_confirmation.newsflash_field.heal_tick"
const c6ActionId = "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction"
const c6HealingId = "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.healing"
const c6HealingCapabilityId =
  "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.on_field_healing"
const c4C6DamageBonusId =
  "charlotte.constellation.4.a_responsibility_to_oversee.c6_focused_impression.damage_bonus"
const a4HealingEffectId = "charlotte.passive.diversity-survey.fontaine-teammates.healing-bonus"
const a4CryoEffectId = "charlotte.passive.diversity-survey.non-fontaine-teammates.cryo-damage-bonus"

afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `charlotte-constellations.${characterId}.c${constellation}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function scenario(
  charlotte: CharacterBuild,
  teammates: CharacterBuild[],
  onFieldBuildId?: string
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      actionParameters: { "c6-monsieur-verite-trigger-count": 1 },
      activeEffectIds: [],
      enemyCount: 3,
      equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {})
    },
    externalBuffs: [],
    primary: charlotte,
    targetActionId: c6ActionId,
    teammates
  }
}

describe("Charlotte cumulative constellations", () => {
  it("owns all six ranks and cumulatively applies C2 enemy stacks plus C3 Burst levels", () => {
    const coverage = getCharacterCombatDefinition("Charlotte")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(coverage.actions.find((action) => action.id === c6ActionId)?.fieldPresence).toBe("any")
    expect(audit.errors).toEqual([])
    expect(audit.pending).toEqual([])

    const recipient = build("Bennett", "DullBlade")
    const evaluate = (constellation: number) => evaluateCombatMetric({
      build: build("Charlotte", "ApprenticesNotes", constellation),
      context: {
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
        source: { enemyCount: 3 },
        teammates: [recipient]
      },
      gameData,
      metricId: castHealingId
    })
    const c0 = evaluate(0)
    const c2 = evaluate(2)
    const c3 = evaluate(3)
    if (c0.kind !== "healing" || c2.kind !== "healing" || c3.kind !== "healing") {
      throw new Error("Expected Charlotte healing metrics")
    }
    const core = resolveCoreCombatStats(build("Charlotte", "ApprenticesNotes", 2), gameData)
    expect(c2.scalingValue - c0.scalingValue).toBeCloseTo(core.baseAttack * 0.3)
    expect(c3.talentLevel).toBe(13)
    expect(c3.percentage).toBeGreaterThan(c2.percentage)
  })

  it("binds Newsflash Field and C6 healing to the actual foreground recipient", () => {
    const charlotte = build("Charlotte", "ApprenticesNotes", 6)
    const recipient = build("Bennett", "DullBlade")
    const evaluate = (metricId: string, onFieldBuildId: string) => evaluateCombatMetric({
      build: charlotte,
      context: {
        onFieldBuildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
        source: { enemyCount: 3 },
        teammates: [recipient]
      },
      gameData,
      metricId
    })

    for (const metricId of [fieldHealingId, c6HealingId]) {
      const foreground = evaluate(metricId, recipient.buildId)
      const background = evaluate(metricId, charlotte.buildId)
      expect(foreground).toMatchObject({ kind: "healing", recipient: { buildId: recipient.buildId } })
      expect(foreground.value).toBeGreaterThan(0)
      expect(background).toMatchObject({ kind: "healing", value: 0 })
      expect(background.potentialValue).toBeGreaterThan(0)
    }

    const c6Healing = evaluate(c6HealingId, recipient.buildId)
    expect(c6Healing.conditions).toContainEqual(expect.objectContaining({
      capabilityId: c6HealingCapabilityId,
      kind: "source_healing_capability",
      satisfied: true
    }))
  })

  it("uses actual mixed-region teammates for A4 and requires a real foreground normal or charged hit for C6", () => {
    const charlotte = build("Charlotte", "ApprenticesNotes", 6)
    const bennett = build("Bennett", "DullBlade")
    const freminet = build("Freminet", "WasterGreatsword")
    const healing = evaluateCombatMetric({
      build: charlotte,
      context: {
        recipient: { buildId: bennett.buildId, isWithinSourceArea: true },
        source: { enemyCount: 3 },
        teammates: [bennett, freminet]
      },
      gameData,
      metricId: castHealingId
    })
    if (healing.kind !== "healing") throw new Error("Expected Charlotte cast healing")
    expect(healing.healingBonus).toBeCloseTo(0.05)

    const triggered = evaluateScenario(scenario(charlotte, [bennett, freminet], bennett.buildId), gameData)
    expect(triggered.actionExpectedDamage).toBeGreaterThan(0)
    expect(triggered.appliedEffects).toContainEqual(expect.objectContaining({
      id: a4CryoEffectId,
      target: "damageBonus",
      value: 0.05
    }))
    expect(triggered.appliedEffects).toContainEqual(expect.objectContaining({
      id: c4C6DamageBonusId,
      target: "damageBonus",
      value: 0.1
    }))
    expect(triggered.appliedEffects.some((effect) => effect.id === a4HealingEffectId)).toBe(false)

    const selfForeground = evaluateScenario(scenario(charlotte, [bennett, freminet], charlotte.buildId), gameData)
    const defaultForeground = evaluateScenario(scenario(charlotte, [bennett, freminet]), gameData)
    expect(selfForeground.actionExpectedDamage).toBeGreaterThan(0)
    expect(defaultForeground.actionExpectedDamage).toBeCloseTo(selfForeground.actionExpectedDamage)
  })
})
