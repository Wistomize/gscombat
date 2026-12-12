import { getCombatActionDefinition, getCombatMetricDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { normalizeScenarioEffectSelections } from "../../src/effects/effect-selection.js"
import { resolveScenarioSourceStatMaps } from "../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"
import { resolveTeamState } from "../../src/scenario/team-state.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `source-hp-stages.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 70, ascension: 4, refinement: 1 }
  }
}

function scenario(primary: CharacterBuild, teammates: CharacterBuild[]): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    primary,
    teammates,
    conditions: {
      activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId
    },
    externalBuffs: [],
    targetActionId: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged"
  }
}

function sourceMaps(input: EvaluationScenario, onFieldBuildId: string | null) {
  const team = resolveTeamState(input.primary, input.teammates, gameData)
  const action = getCombatActionDefinition(input.targetActionId)!
  const fieldContext = { actionOwnerBuildId: input.primary.buildId, onFieldBuildId }
  const normalized = normalizeScenarioEffectSelections(input, gameData, team, action, fieldContext)
  return resolveScenarioSourceStatMaps({
    action,
    activeEffectIds: normalized.conditions.activeEffectIds,
    buffs: [],
    enemyCount: 1,
    fieldContext,
    gameData,
    moonsignLevel: team.moonsign.level,
    primary: input.primary,
    teammates: input.teammates
  })
}

describe("non-recursive source HP conversion stages", () => {
  it("does not duplicate a selected own-equipment stat while keeping complete prerequisite selections", () => {
    const source = build("Aloy", "Predator")
    const input = { ...scenario(source, []), targetActionId: "aloy.burst.prophecies_of_dawn.explosion" }
    input.conditions.activeEffectIds = ["weapon.predator.playstation.aloy.flat-attack"]
    const after = sourceMaps(input, source.buildId)
    const result = evaluateScenario(input, gameData)
    expect(result.appliedEffects.filter((effect) => effect.id === "weapon.predator.playstation.aloy.flat-attack"))
      .toEqual([expect.objectContaining({ value: 66 })])
    expect(after.sourceFinalAttackByBuildId.get(source.buildId)).toBeCloseTo(result.stats.effectiveAttack)
  })

  it("includes an HP-derived party ATK contribution exactly once before downstream source ATK conversions", () => {
    const source = build("Ineffa", "BeginnersProtector", 1)
    const support = build("Vodyanitsa", "ApprenticesNotes", 1)
    const before = evaluateScenario(scenario(source, [{ ...support, constellation: 0 }]), gameData)
    const after = evaluateScenario(scenario(source, [support]), gameData)
    const attackAddition = resolveCoreCombatStats(support, gameData).hp * 0.008
    expect(after.stats.effectiveAttack - before.stats.effectiveAttack).toBeCloseTo(attackAddition)

    const masteryId = "ineffa.passive.total_phase_reconfiguration_protocol.elemental_mastery"
    const beforeMastery = before.appliedEffects.find((effect) => effect.id === masteryId)!
    const afterMastery = after.appliedEffects.find((effect) => effect.id === masteryId)!
    expect(afterMastery.value - beforeMastery.value).toBeCloseTo(attackAddition * 0.06)
    expect(after.stats.elementalMastery - before.stats.elementalMastery).toBeCloseTo(attackAddition * 0.06)

    expect(after.appliedEffects.filter((effect) => effect.id === "vodyanitsa.constellation.1.attack"))
      .toEqual([expect.objectContaining({ value: attackAddition })])
    expect(after.appliedEffects.find((effect) => effect.id === "ineffa.constellation.1.lunar_charged_damage_bonus")?.value)
      .toBeCloseTo(Math.min(after.stats.effectiveAttack * 0.00025, 0.5))
  })

  it("retains the chosen full-Moonsign parent branch through Columbina HP to Ineffa ATK to EM", () => {
    const source = build("Ineffa", "BeginnersProtector", 1)
    const support = build("Columbina", "ApprenticesNotes", 2)
    const otherBranch = build("Linnea", "HuntersBow")
    const input = scenario(source, [support, otherBranch])
    input.conditions.activeEffectIds = ["columbina.constellation.1.gravity_branch.lunar_charged"]
    const beforeInput = { ...input,
      teammates: [{ ...support, constellation: 1 }, otherBranch] }
    const before = evaluateScenario(beforeInput, gameData)
    const after = evaluateScenario(input, gameData)
    const baseHp = resolveCoreCombatStats(support, gameData)
    const finalHp = baseHp.hp + baseHp.baseHp * 0.4
    const attackAddition = finalHp * 0.01

    expect(after.appliedEffects).toContainEqual(expect.objectContaining({
      id: "columbina.constellation.2.radiant_moon.lunar_charged.flat_attack", value: attackAddition
    }))
    expect(after.stats.effectiveAttack - before.stats.effectiveAttack).toBeCloseTo(attackAddition)
    expect(after.stats.elementalMastery - before.stats.elementalMastery).toBeCloseTo(attackAddition * 0.06)
    const beforeMaps = sourceMaps(beforeInput, source.buildId)
    const afterMaps = sourceMaps(input, source.buildId)
    expect(afterMaps.sourceFinalHpByBuildId.get(support.buildId)).toBeCloseTo(finalHp)
    expect(afterMaps.sourceFinalAttackByBuildId.get(source.buildId)! -
      beforeMaps.sourceFinalAttackByBuildId.get(source.buildId)!).toBeCloseTo(attackAddition)
    expect(afterMaps.sourceFinalElementalMasteryByBuildId.get(source.buildId)! -
      beforeMaps.sourceFinalElementalMasteryByBuildId.get(source.buildId)!).toBeCloseTo(attackAddition * 0.06)
    for (const foreground of [support.buildId, null]) {
      const backgroundBefore = sourceMaps(beforeInput, foreground)
      const backgroundAfter = sourceMaps(input, foreground)
      expect(backgroundAfter.sourceFinalAttackByBuildId.get(source.buildId))
        .toBeCloseTo(backgroundBefore.sourceFinalAttackByBuildId.get(source.buildId)!)
    }
  })

  it("makes the selected full-Moonsign HP to DEF branch available to Linnea's later DEF to EM conversion", () => {
    const source = build("Linnea", "HuntersBow")
    const support = build("Columbina", "ApprenticesNotes", 2)
    const otherBranch = build("Ineffa", "BeginnersProtector", 1)
    const input = {
      ...scenario(source, [support, otherBranch]),
      targetActionId: "linnea.skill.lumi.million_ton_hammer.lunar_crystallize"
    }
    input.conditions.activeEffectIds = ["columbina.constellation.1.gravity_branch.lunar_crystallize"]
    const beforeInput = { ...input,
      teammates: [{ ...support, constellation: 1 }, otherBranch] }
    const before = evaluateScenario(beforeInput, gameData)
    const after = evaluateScenario(input, gameData)
    const baseHp = resolveCoreCombatStats(support, gameData)
    const defenseAddition = (baseHp.hp + baseHp.baseHp * 0.4) * 0.01
    expect(after.appliedEffects).toContainEqual(expect.objectContaining({
      id: "columbina.constellation.2.radiant_moon.lunar_crystallize.defense_flat", value: defenseAddition
    }))
    expect(after.stats.effectiveDefense - before.stats.effectiveDefense).toBeCloseTo(defenseAddition)
    expect(after.stats.elementalMastery - before.stats.elementalMastery).toBeCloseTo(defenseAddition * 0.05)
    const beforeMaps = sourceMaps(beforeInput, source.buildId)
    const afterMaps = sourceMaps(input, source.buildId)
    expect(afterMaps.sourceFinalDefenseByBuildId.get(source.buildId)! -
      beforeMaps.sourceFinalDefenseByBuildId.get(source.buildId)!).toBeCloseTo(defenseAddition)
    expect(afterMaps.sourceFinalElementalMasteryByBuildId.get(source.buildId)! -
      beforeMaps.sourceFinalElementalMasteryByBuildId.get(source.buildId)!).toBeCloseTo(defenseAddition * 0.05)
    for (const foreground of [support.buildId, null]) {
      const backgroundBefore = sourceMaps(beforeInput, foreground)
      const backgroundAfter = sourceMaps(input, foreground)
      expect(backgroundAfter.sourceFinalDefenseByBuildId.get(source.buildId))
        .toBeCloseTo(backgroundBefore.sourceFinalDefenseByBuildId.get(source.buildId)!)
    }
  })

  it("uses the same HP-derived foreground ATK, DEF and EM in support metrics as in the source maps", () => {
    for (const fixture of [
      { source: build("Linnea", "HuntersBow"), metricId: "linnea.burst.continuous_healing_tick",
        others: [build("Ineffa", "BeginnersProtector")], branch: "lunar_crystallize", stat: "defense" },
      { source: build("Jean", "DullBlade"), metricId: "jean.burst.dandelion_breeze.party_healing",
        others: [build("Ineffa", "BeginnersProtector")], branch: "lunar_charged", stat: "attack" },
      { source: build("Lauma", "ApprenticesNotes", 1), metricId: "lauma.constellation.1.thread_of_life.single_healing",
        others: [], branch: "lunar_bloom", stat: "elementalMastery" },
      { source: build("Lauma", "ApprenticesNotes", 1), metricId: "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition",
        others: [], branch: "lunar_bloom", stat: "elementalMastery" }
    ] as const) {
      const support = build("Columbina", "ApprenticesNotes", 2)
      const metric = getCombatMetricDefinition(fixture.metricId)!
      for (const foreground of [fixture.source.buildId, support.buildId, null]) {
        const values = [1, 2].map(constellation => {
          const teammates = [{ ...support, constellation }, ...fixture.others]
          const activeEffectIds = [`columbina.constellation.1.gravity_branch.${fixture.branch}`]
          const input = { ...scenario(fixture.source, teammates), targetActionId: metric.sourceActionId }
          input.conditions.activeEffectIds = activeEffectIds
          const maps = sourceMaps(input, foreground)
          const result = evaluateCombatMetric({
            build: fixture.source, metricId: fixture.metricId, gameData,
            context: {
              activeEffectIds, teammates,
              ...(foreground === null ? {} : { onFieldBuildId: foreground }),
              recipient: { buildId: fixture.source.buildId, incomingHealingBonus: 0, isWithinSourceArea: true }
            }
          })
          if ((result.kind !== "healing" && result.kind !== "scalar") || result.scalingValue === undefined) {
            throw new Error("Expected a scaled support metric")
          }
          const sourceStat = (fixture.stat === "defense"
            ? maps.sourceFinalDefenseByBuildId : fixture.stat === "attack"
              ? maps.sourceFinalAttackByBuildId : maps.sourceFinalElementalMasteryByBuildId).get(fixture.source.buildId)!
          expect(result.scalingValue).toBeCloseTo(sourceStat)
          return { result, scalingValue: result.scalingValue, hp: maps.sourceFinalHpByBuildId.get(support.buildId)! }
        })
        const before = values[0]!
        const after = values[1]!
        if (foreground === fixture.source.buildId) {
          expect(after.scalingValue - before.scalingValue)
            .toBeCloseTo(after.hp * (fixture.stat === "elementalMastery" ? 0.0035 : 0.01))
          expect(after.result.value).toBeGreaterThan(before.result.value)
        } else {
          expect(after.scalingValue).toBeCloseTo(before.scalingValue)
        }
      }
    }
  })
})
