import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  getCombatActionDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { resolveScenarioSourceStatMaps } from "../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

const actionIds = {
  passive: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
  c2: "ineffa.constellation.2.punishment_edict.lunar_charged",
  c6: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
  skill: "ineffa.skill.cleaning_mode_carrier_frequency.initial_hit",
  burst: "ineffa.burst.supreme_instruction_cyclonic_exterminator.initial_hit"
} as const
const masteryEffectId = "ineffa.passive.total_phase_reconfiguration_protocol.elemental_mastery"
const c1EffectId = "ineffa.constellation.1.lunar_charged_damage_bonus"

const weapons = {
  Ineffa: "BeginnersProtector",
  Fischl: "HuntersBow",
  Xiangling: "BeginnersProtector",
  SangonomiyaKokomi: "ApprenticesNotes"
} as const

function build(characterId: keyof typeof weapons, constellation = 0, ascension = 6): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension,
    buildId: `ineffa-review.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: weapons[characterId], refinement: 1, level: 70, ascension: 4 }
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[] = [],
  onFieldBuildId = primary.buildId
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates
  }
}

describe("Ineffa cumulative constellation semantics", () => {
  it("owns every rank and uses cumulative C3/C5 for existing skill, shield and burst outputs", () => {
    const coverage = getCharacterCombatDefinition("Ineffa")!
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!))
      .toMatchObject({ complete: true, errors: [], pending: [] })
    const rows = gameData.getCharacterConstellations("Ineffa")
    expect(rows).toHaveLength(6)
    expect(rows[1]?.description).toContain("300%")
    expect(rows[5]?.description).toContain("135%")
    expect(rows[5]?.source.commit).toBe("49a6544a6c6ae36089cb42fa591fc46f01de8bcf")

    const source = build("Ineffa", 6)
    for (const [actionId, groupId] of [[actionIds.skill, "skill"], [actionIds.burst, "burst"]] as const) {
      const result = evaluateScenario(scenario(source, actionId), gameData)
      const c0 = evaluateScenario(scenario({ ...source, constellation: 0 }, actionId), gameData)
      expect(result.actionExpectedDamage / c0.actionExpectedDamage).toBeCloseTo(
        gameData.getCharacterSkillParameter("Ineffa", groupId, 0, 13)!
          / gameData.getCharacterSkillParameter("Ineffa", groupId, 0, 10)!
      )
      expect(result.appliedEffects.some((effect) => effect.id === c1EffectId)).toBe(false)
    }
    const shield = evaluateCombatMetric({
      build: source,
      context: {
        onFieldBuildId: source.buildId,
        recipient: { buildId: source.buildId, incomingHealingBonus: 0 },
        teammates: []
      },
      gameData,
      metricId: "ineffa.skill.cleaning_mode_carrier_frequency.optical_flow_shield.initial_absorption"
    })
    const attack = resolveCoreCombatStats(source, gameData).attack
    expect(shield.value).toBeCloseTo(
      attack * gameData.getCharacterSkillParameter("Ineffa", "skill", 1, 13)!
        + gameData.getCharacterSkillParameter("Ineffa", "skill", 2, 13)!
    )
    expect(coverage.capabilities).toContainEqual(expect.objectContaining({
      id: "ineffa.constellation.2.burst-optical-flow-shield",
      minimumSourceConstellation: 2,
      recipient: "on_field"
    }))
  })

  it("shares A4 mastery only with Ineffa and the one actual foreground, including source snapshots", () => {
    const source = build("Ineffa", 6)
    const teammates = [build("SangonomiyaKokomi"), build("Fischl"), build("Xiangling")]
    const party = [source, ...teammates]
    const action = getCombatActionDefinition(actionIds.passive)!
    for (const onFieldBuildId of [teammates[0]!.buildId, source.buildId, null]) {
      const maps = resolveScenarioSourceStatMaps({
        action,
        activeEffectIds: [],
        buffs: [],
        enemyCount: 1,
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId },
        gameData,
        primary: source,
        teammates
      })
      const sharingValue = maps.sourceFinalAttackByBuildId.get(source.buildId)! * 0.06
      for (const member of party) {
        const qualifies = member.buildId === source.buildId || member.buildId === onFieldBuildId
        expect(maps.sourceFinalElementalMasteryByBuildId.get(member.buildId)).toBeCloseTo(
          resolveCoreCombatStats(member, gameData).elementalMastery + (qualifies ? sharingValue : 0)
        )
      }
    }

    const background = evaluateScenario(scenario(source, actionIds.passive, teammates, teammates[0]!.buildId), gameData)
    const foreground = evaluateScenario(scenario(source, actionIds.passive, teammates), gameData)
    for (const result of [background, foreground]) {
      const shared = result.appliedEffects.filter((effect) => effect.id === masteryEffectId)
      expect(shared).toHaveLength(1)
      expect(shared[0]?.value).toBeCloseTo(result.stats.effectiveAttack * 0.06)
    }
    const beforeA4 = evaluateScenario(scenario({ ...source, ascension: 3 }, actionIds.passive, teammates), gameData)
    expect(beforeA4.appliedEffects.some((effect) => effect.id === masteryEffectId)).toBe(false)
  })

  it("keeps 65%, C2 300% and C6 135% as separate single Lunar-Charged events with inherited C1", () => {
    const source = build("Ineffa", 6)
    const foreground = build("SangonomiyaKokomi")
    const results = [
      [actionIds.passive, 0.65],
      [actionIds.c2, 3],
      [actionIds.c6, 1.35]
    ] as const
    const passive = evaluateScenario(scenario(source, actionIds.passive, [foreground], foreground.buildId), gameData)
    expect(gameData.getCharacterSkillParameterValue("Ineffa", "constellation2", [0])).toBe(3)
    expect(gameData.getCharacterSkillParameterValue("Ineffa", "constellation6", [0])).toBe(1.35)
    for (const [actionId, coefficient] of results) {
      const result = evaluateScenario(scenario(source, actionId, [foreground], foreground.buildId), gameData)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]?.hitCount).toBe(1)
      expect(result.rotation.events[0]?.trace.find((entry) =>
        entry.kind === "special_reaction" && entry.stage === "base_damage"
      )).toMatchObject({ formula: { value: result.stats.effectiveAttack * coefficient } })
      expect(result.result.expectedDamage / passive.result.expectedDamage).toBeCloseTo(coefficient / 0.65)
      expect(result.appliedEffects.filter((effect) => effect.id === c1EffectId)).toEqual([
        expect.objectContaining({ target: "specialReactionDamageBonus", value: Math.min(result.stats.effectiveAttack * 0.00025, 0.5) })
      ])
    }
    for (const [actionId, rank] of [[actionIds.c2, 2], [actionIds.c6, 6]] as const) {
      expect(() => evaluateScenario(scenario({ ...source, constellation: rank - 1 }, actionId), gameData))
        .toThrow(new RegExp(`requires source constellation ${rank}`))
    }
    const c0 = evaluateScenario(scenario({ ...source, constellation: 0 }, actionIds.passive), gameData)
    expect(c0.appliedEffects.some((effect) => effect.id === c1EffectId)).toBe(false)
  })
})
