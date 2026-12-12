import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateCombatMetric, type CombatHealingMetricEvaluation } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

const weaponByCharacter = {
  Barbara: "FavoniusCodex",
  Bennett: "DullBlade",
  KukiShinobu: "FavoniusSword",
  Yaoyao: "TheCatch"
} as const

type FixtureCharacterId = keyof typeof weaponByCharacter

function build(characterId: FixtureCharacterId, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `healing-batch-3.${characterId}.c${constellation}`,
    characterId,
    constellation,
    label: `${characterId} C${constellation} healing batch 3 fixture`,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function healingMetric(
  source: CharacterBuild,
  metricId: string,
  recipient: CharacterBuild,
  onFieldBuildId?: string,
  activeEffectIds: readonly string[] = []
): CombatHealingMetricEvaluation {
  const result = evaluateCombatMetric({
    build: source,
    context: {
      activeEffectIds: [...activeEffectIds],
      ...(activeEffectIds.length === 0 ? {} : {
        activeEffectSourceBuildIds: Object.fromEntries(activeEffectIds.map((id) => [id, source.buildId]))
      }),
      ...(onFieldBuildId ? { onFieldBuildId } : {}),
      recipient: { buildId: recipient.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
      source: { currentHpFraction: 0.6 },
      teammates: recipient.buildId === source.buildId ? [] : [recipient]
    },
    gameData,
    metricId
  })
  if (result.kind !== "healing") throw new Error(`Expected healing metric ${metricId}`)
  return result
}

function damageScenario(
  primary: CharacterBuild,
  targetActionId: string,
  activeEffectIds: readonly string[] = []
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      activeEffectIds: [...activeEffectIds],
      ...(activeEffectIds.length === 0 ? {} : {
        activeEffectSourceBuildIds: Object.fromEntries(activeEffectIds.map((id) => [id, primary.buildId]))
      }),
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId
    },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates: []
  }
}

describe("Kuki Shinobu, Yaoyao and Barbara cumulative constellation semantics", () => {
  it("owns all six ranks without losing lower-rank talent or selected-effect execution", () => {
    for (const characterId of ["KukiShinobu", "Yaoyao", "Barbara"]) {
      const coverage = getCharacterCombatDefinition(characterId)!
      const definitions = coverage.constellations!
      const audit = auditCombatConstellations(coverage, definitions)
      expect(definitions.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(audit.complete).toBe(true)
    }
  })

  it("applies Kuki Shinobu C6 low-HP mastery to A4 healing instead of only Hyperbloom", () => {
    const source = build("KukiShinobu", 6)
    const effectId = "kuki_shinobu.constellation.6.to_ward_weakness.low_hp.elemental_mastery"
    const metricId = "kuki_shinobu.skill.sanctifying_ring.grass_ring.heal_tick"
    const baseline = healingMetric(source, metricId, source, source.buildId)
    const selected = healingMetric(source, metricId, source, source.buildId, [effectId])

    expect(selected.sourceValue - baseline.sourceValue).toBeCloseTo(150 * 0.75)
    expect(selected.value - baseline.value).toBeCloseTo(112.5)
    expect(selected.formula).toEqual(expect.objectContaining({ value: selected.value }))
  })

  it("caps Yaoyao C4's post-skill or post-burst self mastery at 120 and retains it at C6", () => {
    const withHighHp = (constellation: number): CharacterBuild => ({
      ...build("Yaoyao", constellation),
      artifacts: [{
        id: `healing-batch-3.yaoyao.c${constellation}.hp`,
        level: 20,
        mainStat: { stat: "hp", value: 50_000 },
        rarity: 5,
        setId: "TestNoArtifactSet",
        slot: "flower",
        substats: []
      }]
    })
    const c3 = withHighHp(3)
    const c4 = withHighHp(4)
    const c6 = withHighHp(6)
    const effectId = "yaoyao.constellation.4.lovely.after_skill_or_burst.final_hp_to_elemental_mastery"
    for (const actionId of [
      "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion",
      "yaoyao.burst.moonjade_descent.initial_aoe"
    ]) {
      const before = evaluateScenario(damageScenario(c3, actionId), gameData)
      const after = evaluateScenario(damageScenario(c4, actionId), gameData)
      const cumulative = evaluateScenario(damageScenario(c6, actionId), gameData)
      expect(after.stats.elementalMastery - before.stats.elementalMastery).toBeCloseTo(120)
      expect(cumulative.stats.elementalMastery).toBeCloseTo(after.stats.elementalMastery)
      expect(after.appliedEffects).toContainEqual(expect.objectContaining({ id: effectId, value: 120 }))
    }

    const megaRadishEffectId =
      "yaoyao.constellation.6.bountiful.white_jade_radish.mega_radish.additional_damage"
    const c5Damage = evaluateScenario(damageScenario(withHighHp(5),
      "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion"), gameData)
    const c6Damage = evaluateScenario(damageScenario(c6,
      "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion", [megaRadishEffectId]), gameData)
    expect(c6Damage.rotation.events).toHaveLength(c5Damage.rotation.events.length + 1)
    expect(c6Damage.appliedEffects).toContainEqual(expect.objectContaining({ id: megaRadishEffectId, value: 0.75 }))
  })

  it("evaluates Barbara's three Melody Loop heals with real foreground gating and cumulative C5 levels", () => {
    const c4 = build("Barbara", 4)
    const c5 = build("Barbara", 5)
    const c6 = build("Barbara", 6)
    const recipient = build("Bennett")
    const periodicId = "barbara.skill.let_the_show_begin.melody_loop.periodic_healing"
    const normalId = "barbara.skill.let_the_show_begin.melody_loop.normal_attack_hit.party_healing"
    const chargedId = "barbara.skill.let_the_show_begin.melody_loop.charged_attack_hit.party_healing"

    const c4Periodic = healingMetric(c4, periodicId, recipient, recipient.buildId)
    const c5Periodic = healingMetric(c5, periodicId, recipient, recipient.buildId)
    const c6Periodic = healingMetric(c6, periodicId, recipient, recipient.buildId)
    const c5Normal = healingMetric(c5, normalId, recipient, c5.buildId)
    const c5Charged = healingMetric(c5, chargedId, recipient, c5.buildId)

    expect(c4Periodic.talentLevel).toBe(10)
    expect(c5Periodic).toMatchObject({ talentLevel: 13, percentage: 0.085, flatAmount: 1059.36 })
    expect(c6Periodic.value).toBeCloseTo(c5Periodic.value)
    expect(c5Normal).toMatchObject({ talentLevel: 13, percentage: 0.015938, flatAmount: 198.63 })
    expect(c5Charged).toMatchObject({ talentLevel: 13, percentage: 0.063752, flatAmount: 794.52 })
    expect(c5Charged.value).toBeCloseTo(c5Normal.value * 4)

    for (const result of [
      healingMetric(c5, periodicId, recipient),
      healingMetric(c5, normalId, recipient),
      healingMetric(c5, normalId, recipient, recipient.buildId)
    ]) {
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions).toContainEqual(expect.objectContaining({
        kind: "source_healing_capability",
        satisfied: false
      }))
    }

    const coverage = getCharacterCombatDefinition("Barbara")!
    expect(coverage.capabilities).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "barbara.kit.skill-cast", skillCast: { cooldownParameterIndex: 6 } }),
      expect.objectContaining({
        id: "barbara.constellation.2.vitality-burst.kit.skill-cast",
        minimumSourceConstellation: 2,
        skillCast: { cooldownMultiplier: 0.85, cooldownParameterIndex: 6 }
      })
    ]))
  })
})
