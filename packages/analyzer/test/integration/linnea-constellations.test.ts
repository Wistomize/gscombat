import {
  auditCombatConstellations,
  getCombatActionDefinition,
  getCharacterCombatDefinition,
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
  enhancedHammer: "linnea.skill.lumi.enhanced_hammer.lunar_crystallize",
  millionTonHammer: "linnea.skill.lumi.million_ton_hammer.lunar_crystallize",
  zibaiSkill: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"
} as const

const effectIds = {
  a1BaseResistance: "linnea.passive.geo_resistance_reduction.base",
  a1FullResistance: "linnea.passive.geo_resistance_reduction.full_moonsign",
  a4Mastery: "linnea.passive.defense_to_elemental_mastery",
  c1MillionTon: "linnea.constellation.1.chronicle.million_ton_hammer.flat_damage_addition",
  c2PartyCritDamage: "linnea.constellation.2.lunar_cage_chord.hydro_geo_crit_damage",
  c2MillionTonCritDamage: "linnea.constellation.2.million_ton_hammer.crit_damage",
  c4OnFieldDefense: "linnea.constellation.4.lunar_cage_chord.active_linnea.defense_percent",
  c4SelfDefense: "linnea.constellation.4.lunar_cage_chord.linnea.defense_percent",
  c6Elevation: "linnea.constellation.6.full_moonsign.lunar_crystallize_elevation",
  c6MillionTon: "linnea.constellation.6.chronicle.million_ton_hammer.extra_flat_damage_addition"
} as const

const weaponByCharacter = {
  Aino: "WasterGreatsword",
  Bennett: "DullBlade",
  Gorou: "FavoniusWarbow",
  Linnea: "FavoniusWarbow",
  Zibai: "DullBlade"
} as const

type FixtureCharacterId = keyof typeof weaponByCharacter

function build(characterId: FixtureCharacterId, constellation = 0, ascension = 6): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension,
    buildId: `linnea-constellations.${characterId}.c${constellation}.a${ascension}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[],
  onFieldBuildId?: string
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      activeEffectIds: [],
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId === undefined ? {} : { onFieldBuildId })
    },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates
  }
}

describe("Linnea cumulative constellation semantics", () => {
  it("owns all six ranks and gates both A1 Geo resistance reductions behind Ascension 1", () => {
    const coverage = getCharacterCombatDefinition("Linnea")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    const sourceRows = gameData.getCharacterConstellations("Linnea")

    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit).toMatchObject({ complete: true, errors: [], pending: [] })
    expect(sourceRows).toHaveLength(6)
    expect(sourceRows[0]?.description).toContain("75%")
    expect(sourceRows[3]?.description).toContain("25%")
    expect(sourceRows[5]?.description).toContain("擢升**25%")
    expect(sourceRows[5]?.source.commit).toBe("49a6544a6c6ae36089cb42fa591fc46f01de8bcf")

    const beforeA1 = build("Linnea", 0, 0)
    const afterA1 = build("Linnea", 0, 1)
    const before = evaluateScenario(
      scenario(beforeA1, actionIds.millionTonHammer, [build("Aino")], beforeA1.buildId),
      gameData
    )
    const after = evaluateScenario(
      scenario(afterA1, actionIds.millionTonHammer, [build("Aino")], afterA1.buildId),
      gameData
    )
    for (const effectId of [effectIds.a1BaseResistance, effectIds.a1FullResistance]) {
      expect(before.appliedEffects.some((effect) => effect.id === effectId)).toBe(false)
      expect(after.appliedEffects).toContainEqual(expect.objectContaining({ id: effectId, value: 0.15 }))
    }
  })

  it("heals only the real foreground and lets Linnea C4 raise an actual foreground Gorou healing source", () => {
    const linnea = build("Linnea", 4)
    const gorou = build("Gorou", 4)
    const evaluateTick = (onFieldBuildId?: string) => evaluateCombatMetric({
      build: linnea,
      context: {
        ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
        recipient: { buildId: gorou.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: [gorou]
      },
      gameData,
      metricId: "linnea.burst.continuous_healing_tick"
    })
    const foregroundTick = evaluateTick(gorou.buildId)
    expect(foregroundTick.value).toBeGreaterThan(0)
    for (const result of [evaluateTick(linnea.buildId), evaluateTick()]) {
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions).toContainEqual(expect.objectContaining({
        capabilityId: "linnea.kit.continuous-healing",
        kind: "source_healing_capability",
        satisfied: false
      }))
    }

    const gorouHealing = (sourceLinnea: CharacterBuild) => evaluateCombatMetric({
      build: gorou,
      context: {
        onFieldBuildId: gorou.buildId,
        recipient: { buildId: gorou.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: [sourceLinnea]
      },
      gameData,
      metricId: "gorou.constellation.4.general_glory.single_healing"
    })
    const beforeC4 = gorouHealing(build("Linnea", 3))
    const afterC4 = gorouHealing(linnea)
    if (beforeC4.kind !== "healing" || afterC4.kind !== "healing") {
      throw new Error("Expected Gorou C4 healing metrics")
    }
    expect(afterC4.scalingValue - beforeC4.scalingValue)
      .toBeCloseTo(resolveCoreCombatStats(gorou, gameData).baseDefense * 0.25)
    expect(afterC4.value).toBeGreaterThan(beforeC4.value)
  })

  it("routes A4 by the configured foreground Moonsign identity and snapshots C4 Defense", () => {
    const linnea = build("Linnea", 4, 4)
    const zibai = build("Zibai")
    const bennett = build("Bennett")
    const moonsignForeground = evaluateScenario(
      scenario(zibai, actionIds.zibaiSkill, [linnea], zibai.buildId),
      gameData
    )
    const moonsignEffect = moonsignForeground.appliedEffects.find((effect) => effect.id === effectIds.a4Mastery)
    expect(moonsignEffect).toBeDefined()
    expect(moonsignForeground.stats.elementalMastery).toBeCloseTo(
      resolveCoreCombatStats(zibai, gameData).elementalMastery + moonsignEffect!.value
    )
    const sourceMasteryMap = (
      primary: CharacterBuild,
      actionId: string,
      teammates: CharacterBuild[],
      onFieldBuildId: string | null
    ) => resolveScenarioSourceStatMaps({
      action: getCombatActionDefinition(actionId)!,
      activeEffectIds: [],
      buffs: [],
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
      gameData,
      primary,
      teammates
    }).sourceFinalElementalMasteryByBuildId
    const moonsignMastery = sourceMasteryMap(zibai, actionIds.zibaiSkill, [linnea], zibai.buildId)
    expect(moonsignMastery.get(zibai.buildId)).toBeCloseTo(
      resolveCoreCombatStats(zibai, gameData).elementalMastery + moonsignEffect!.value
    )
    expect(moonsignMastery.get(linnea.buildId)).toBeCloseTo(resolveCoreCombatStats(linnea, gameData).elementalMastery)

    const ordinaryForeground = evaluateScenario(
      scenario(linnea, actionIds.enhancedHammer, [bennett], bennett.buildId),
      gameData
    )
    const selfEffect = ordinaryForeground.appliedEffects.find((effect) => effect.id === effectIds.a4Mastery)
    expect(selfEffect).toBeDefined()
    expect(selfEffect!.value).toBeCloseTo(ordinaryForeground.stats.effectiveDefense * 0.05)
    expect(ordinaryForeground.stats.elementalMastery).toBeCloseTo(
      resolveCoreCombatStats(linnea, gameData).elementalMastery + selfEffect!.value
    )
    expect(ordinaryForeground.appliedEffects).toContainEqual(expect.objectContaining({ id: effectIds.c4SelfDefense, value: 0.25 }))
    expect(ordinaryForeground.appliedEffects.some((effect) => effect.id === effectIds.c4OnFieldDefense)).toBe(false)
    const ordinaryMastery = sourceMasteryMap(linnea, actionIds.enhancedHammer, [bennett], bennett.buildId)
    expect(ordinaryMastery.get(linnea.buildId)).toBeCloseTo(
      resolveCoreCombatStats(linnea, gameData).elementalMastery + selfEffect!.value
    )
    expect(ordinaryMastery.get(bennett.buildId)).toBeCloseTo(resolveCoreCombatStats(bennett, gameData).elementalMastery)

    const unknownForeground = evaluateScenario(scenario(linnea, actionIds.enhancedHammer, [bennett]), gameData)
    expect(unknownForeground.appliedEffects.some((effect) => effect.id === effectIds.a4Mastery)).toBe(false)
    const unknownMastery = sourceMasteryMap(linnea, actionIds.enhancedHammer, [bennett], null)
    expect(unknownMastery.get(linnea.buildId)).toBeCloseTo(resolveCoreCombatStats(linnea, gameData).elementalMastery)
    expect(unknownMastery.get(bennett.buildId)).toBeCloseTo(resolveCoreCombatStats(bennett, gameData).elementalMastery)
  })

  it("keeps C1-C6 cumulative on Million-Ton Hammer and applies C3/C5 talent levels", () => {
    const linnea = build("Linnea", 6)
    const aino = build("Aino")
    const damage = evaluateScenario(scenario(linnea, actionIds.millionTonHammer, [aino], linnea.buildId), gameData)

    expect(damage.teamState.moonsign.level).toBe("ascendant_gleam")
    expect(damage.appliedEffects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: effectIds.c2PartyCritDamage, value: 0.4 }),
      expect.objectContaining({ id: effectIds.c2MillionTonCritDamage, value: 1.5 }),
      expect.objectContaining({ id: effectIds.c4SelfDefense, value: 0.25 }),
      expect.objectContaining({ id: effectIds.c4OnFieldDefense, value: 0.25 }),
      expect.objectContaining({ id: effectIds.c6Elevation, value: 0.25 })
    ]))
    expect(damage.appliedEffects.find((effect) => effect.id === effectIds.c1MillionTon)?.value)
      .toBeCloseTo(damage.stats.effectiveDefense * 7.5)
    expect(damage.appliedEffects.find((effect) => effect.id === effectIds.c6MillionTon)?.value)
      .toBeCloseTo(damage.stats.effectiveDefense * 3.75)
    const baseDamage = damage.rotation.events[0]?.trace.find((entry) =>
      entry.kind === "special_reaction" && entry.stage === "base_damage"
    )
    expect(baseDamage).toMatchObject({
      formula: {
        kind: "special_reaction_base_damage",
        terms: [expect.objectContaining({ coefficient: 8.5, stat: "defense" })]
      }
    })

    const healing = evaluateCombatMetric({
      build: { ...linnea, constellation: 5 },
      context: {
        onFieldBuildId: linnea.buildId,
        recipient: { buildId: linnea.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: []
      },
      gameData,
      metricId: "linnea.burst.initial_team_healing"
    })
    expect(healing).toMatchObject({ flatAmount: 2118.72, percentage: 3.4, scalingStat: "defense" })
  })
})
