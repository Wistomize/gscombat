import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const baizhuHeal = "baizhu.skill.universal_diagnosis.gossamer_sprite.returning_heal"
const baizhuC2Heal = "baizhu.constellation.2.incisive_discernment.gossamer_sprite_splice.returning_heal"
const qiqiHeal = "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration.heal_tick"
const qiqiC4Heal = "qiqi.constellation.4.divine_suppression.radiance.lowest_hp_party_healing"
const qiqiC6 = "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"

afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `baizhu-qiqi-constellations.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[],
  actionParameters: Readonly<Record<string, number>> = {}
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      actionParameters,
      activeEffectIds: [],
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable"
    },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates
  }
}

describe("Baizhu and Qiqi cumulative constellations", () => {
  it("owns six ranks and gates Baizhu C2's exact 20% return heal by a real foreground hit", () => {
    const coverage = getCharacterCombatDefinition("Baizhu")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit).toMatchObject({ complete: true, errors: [], pending: [] })

    const source = build("Baizhu", "ApprenticesNotes", 6)
    const recipient = build("Fischl", "HuntersBow")
    const evaluate = (metricId: string, onFieldBuildId?: string) => evaluateCombatMetric({
      build: source,
      context: {
        ...(onFieldBuildId ? { onFieldBuildId } : {}),
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
        teammates: [recipient]
      },
      gameData,
      metricId
    })
    const base = evaluate(baizhuHeal, recipient.buildId)
    const splice = evaluate(baizhuC2Heal, recipient.buildId)
    if (base.kind !== "healing" || splice.kind !== "healing") throw new Error("Expected Baizhu healing metrics")
    expect(splice).toMatchObject({ flatAmount: base.flatAmount * 0.2, percentage: base.percentage * 0.2, talentLevel: 13 })
    expect(splice.value).toBeCloseTo(base.value * 0.2)
    expect(splice.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "baizhu.constellation.2.incisive-discernment.gossamer-sprite-splice.party-healing",
      kind: "source_healing_capability",
      satisfied: true
    }))
    const missingForeground = evaluate(baizhuC2Heal)
    expect(missingForeground).toMatchObject({ kind: "healing", value: 0 })
    expect(missingForeground.potentialValue).toBeGreaterThan(0)
  })

  it("applies Qiqi C2 once to her E/C4 healing and requires a qualified foreground C4 trigger", () => {
    const coverage = getCharacterCombatDefinition("Qiqi")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit.errors).toEqual([])
    expect(audit.pending.map((entry) => entry.clauseId)).toEqual([
      "qiqi.c2.cryo-affected-normal-charged-damage"
    ])
    // C6's extra Radiance gate was removed after the explicit source review and user decision.
    expect(coverage.constellations![5]!.clauses.find(clause =>
      clause.id === "qiqi.c6.radiance-foreground-stellar-base-damage")?.status).toBe("implemented")

    const sandrone = build("Sandrone", "WasterGreatsword")
    const fischl = build("Fischl", "HuntersBow")
    const evaluate = (constellation: number, metricId: string, onFieldBuildId?: string) => evaluateCombatMetric({
      build: build("Qiqi", "DullBlade", constellation),
      context: {
        ...(onFieldBuildId ? { onFieldBuildId } : {}),
        recipient: { buildId: fischl.buildId, isWithinSourceArea: true },
        teammates: [sandrone, fischl]
      },
      gameData,
      metricId
    })
    const c1 = evaluate(1, qiqiHeal, fischl.buildId)
    const c2 = evaluate(2, qiqiHeal, fischl.buildId)
    const c4 = evaluate(4, qiqiC4Heal, fischl.buildId)
    if (c1.kind !== "healing" || c2.kind !== "healing" || c4.kind !== "healing") {
      throw new Error("Expected Qiqi healing metrics")
    }
    const core = resolveCoreCombatStats(build("Qiqi", "DullBlade", 2), gameData)
    expect(c2.scalingValue - c1.scalingValue).toBeCloseTo(core.baseAttack * 0.5)
    expect(c4).toMatchObject({ percentage: 1.8, scalingValue: c2.scalingValue })
    expect(c4.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "qiqi.constellation.4.divine-suppression.radiance.lowest-hp-party-healing",
      kind: "source_healing_capability",
      satisfied: true
    }))
    const missingForeground = evaluate(4, qiqiC4Heal)
    expect(missingForeground).toMatchObject({ kind: "healing", value: 0 })
    expect(missingForeground.potentialValue).toBeGreaterThan(0)
  })

  it("limits Qiqi C6's post-EM 600% ATK addition to the actual foreground direct Stellar reaction participant", () => {
    const qiqi = build("Qiqi", "DullBlade", 6)
    const fischl = build("Fischl", "HuntersBow")
    const sandrone = build("Sandrone", "WasterGreatsword")
    const superconduct = evaluateScenario(scenario(
      sandrone,
      "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
      [qiqi, fischl],
      { "stored-elemental-applications": 0 }
    ), gameData)
    const c6Effect = superconduct.appliedEffects.find((effect) => effect.id === qiqiC6)
    const qiqiCore = resolveCoreCombatStats(qiqi, gameData)
    expect(c6Effect).toMatchObject({ sourceId: qiqi.buildId, target: "specialReactionFlatDamageAddition" })
    expect(c6Effect!.value).toBeCloseTo((qiqiCore.attack + qiqiCore.baseAttack * 0.5) * 6)

    const withoutC6 = evaluateScenario(scenario(
      sandrone,
      "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
      [build("Qiqi", "DullBlade", 5), fischl],
      { "stored-elemental-applications": 0 }
    ), gameData)
    const withMastery = evaluateScenario(scenario(
      sandrone,
      "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
      [qiqi, fischl],
      { "stored-elemental-applications": 0 }
    ), gameData, { artifactStatDeltas: { elemental_mastery: 500 } })
    const withoutC6WithMastery = evaluateScenario(scenario(
      sandrone,
      "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
      [build("Qiqi", "DullBlade", 5), fischl],
      { "stored-elemental-applications": 0 }
    ), gameData, { artifactStatDeltas: { elemental_mastery: 500 } })
    expect(withMastery.actionExpectedDamage - withoutC6WithMastery.actionExpectedDamage)
      .toBeCloseTo(superconduct.actionExpectedDamage - withoutC6.actionExpectedDamage)

    const mizuki = build("YumemizukiMizuki", "ApprenticesNotes")
    const directSwirl = evaluateScenario(scenario(
      mizuki,
      "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.radiance_stellar_swirl_combo",
      [qiqi, fischl, sandrone]
    ), gameData)
    expect(directSwirl.appliedEffects).toContainEqual(expect.objectContaining({
      id: qiqiC6,
      sourceId: qiqi.buildId,
      target: "specialReactionFlatDamageAddition"
    }))

    const reactionSwirl = evaluateScenario(scenario(
      mizuki,
      "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl",
      [qiqi, fischl, sandrone]
    ), gameData)
    const aggregate = reactionSwirl.rotation.events[0]!.trace.find((entry) =>
      entry.kind === "stellar_swirl_participant_aggregation")
    if (aggregate?.kind !== "stellar_swirl_participant_aggregation") {
      throw new Error("Missing Stellar-Swirl participant aggregation")
    }
    for (const participant of aggregate.participants) {
      expect(participant.appliedEffectIds).not.toContain(qiqiC6)
    }
    expect(reactionSwirl.appliedEffects.some((effect) => effect.id === qiqiC6)).toBe(false)
  })

  it("does not require Radiance for Qiqi C4 healing, while C2 attack still requires a qualified Stellar team", () => {
    const fischl = build("Fischl", "HuntersBow")
    const vesna = build("Vesna", "DullBlade")
    const sandrone = build("Sandrone", "WasterGreatsword")
    for (const constellation of [4, 6]) {
      const source = build("Qiqi", "DullBlade", constellation)
      const base = resolveCoreCombatStats(source, gameData)
      for (const [teammates, foreground, radiance] of [
        [[fischl], fischl, false],
        [[vesna], vesna, true],
        [[sandrone, fischl], fischl, true]
      ] as const) {
        const result = evaluateCombatMetric({
          build: source, gameData, metricId: qiqiC4Heal,
          context: { teammates: [...teammates], onFieldBuildId: foreground.buildId,
            recipient: { buildId: foreground.buildId, isWithinSourceArea: true } }
        })
        if (result.kind !== "healing") throw new Error("Expected Qiqi C4 healing")
        expect(result.conditions).toContainEqual(expect.objectContaining({
          kind: "source_healing_capability", satisfied: true
        }))
        expect(result.scalingValue).toBeCloseTo(base.attack + (radiance ? base.baseAttack * 0.5 : 0))
        expect(result.value).toBeCloseTo(result.potentialValue)
        expect(result.value).toBeGreaterThan(0)
        expect(result.percentage).toBe(1.8)
      }
    }
  })

  it("retains Qiqi C4 unlock, actual foreground trigger and nearby recipient restrictions", () => {
    const fischl = build("Fischl", "HuntersBow")
    const kaeya = build("Kaeya", "DullBlade")
    const evaluate = (constellation: number, onFieldBuildId?: string, isWithinSourceArea = true) =>
      evaluateCombatMetric({
        build: build("Qiqi", "DullBlade", constellation), gameData, metricId: qiqiC4Heal,
        context: { teammates: [fischl, kaeya],
          ...(onFieldBuildId ? { onFieldBuildId } : {}),
          recipient: { buildId: kaeya.buildId, isWithinSourceArea } }
      })
    expect(() => evaluate(3, fischl.buildId)).toThrow(/constellation/i)
    // The selected lowest-HP recipient may be off field; the trigger still needs a real foreground actor.
    expect(evaluate(4, fischl.buildId).value).toBeGreaterThan(0)
    for (const result of [evaluate(4), evaluate(4, fischl.buildId, false)]) {
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions.some(condition => !condition.satisfied)).toBe(true)
    }
  })
})
