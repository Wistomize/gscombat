import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { ArtifactPiece, CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

const metricIds = {
  c1Healing: "lauma.constellation.1.thread_of_life.single_healing",
  c6Normal: "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.normal_attack_conversion.lunar_bloom",
  c6Sanctuary:
    "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.frostgrove_sanctuary.lunar_bloom"
} as const

const fullMoonsignEffectIds = [
  "lauma.passive.light_for_the_frosty_night.lunar_bloom_crit_damage",
  "lauma.passive.light_for_the_frosty_night.lunar_bloom_crit_rate",
  "lauma.constellation.2.twine_warnings_and_tales_from_the_north.lunar_bloom_damage_bonus",
  "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.lunar_bloom_elevation"
] as const

const weaponByCharacter = {
  Aino: "WasterGreatsword",
  Bennett: "DullBlade",
  Furina: "DullBlade",
  Lauma: "FavoniusCodex"
} as const

type FixtureCharacterId = keyof typeof weaponByCharacter

function build(characterId: FixtureCharacterId, constellation = 0): CharacterBuild {
  const masteryArtifact: ArtifactPiece = {
    id: `lauma-constellations.${characterId}.mastery`,
    level: 20,
    mainStat: { stat: "elemental_mastery", value: characterId === "Lauma" ? 800 : 0 },
    rarity: 5,
    setId: "TestNoArtifactSet",
    slot: "flower",
    substats: []
  }
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [masteryArtifact],
    ascension: 6,
    buildId: `lauma-constellations.${characterId}.c${constellation}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function damageScenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[],
  onFieldBuildId: string
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      activeEffectIds: [],
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable",
      onFieldBuildId
    },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates
  }
}

describe("Lauma cumulative constellation semantics", () => {
  it("owns all six ranks and locks the reviewed 7.1 constellation and talent parameters", () => {
    const coverage = getCharacterCombatDefinition("Lauma")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    const sourceRows = gameData.getCharacterConstellations("Lauma")

    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit).toMatchObject({ complete: true, errors: [], pending: [] })
    expect(sourceRows).toHaveLength(6)
    expect(sourceRows[0]?.description).toContain("500%")
    expect(sourceRows[5]?.description).toContain("185%")
    expect(sourceRows[5]?.description).toContain("150%")
    expect(sourceRows[5]?.source.commit).toBe("49a6544a6c6ae36089cb42fa591fc46f01de8bcf")
    expect(gameData.getCharacterSkillParameter("Lauma", "burst", 3, 13)).toBeCloseTo(4.7226)
    expect(gameData.getCharacterSkillParameter("Lauma", "passive1", 1, 1)).toBeCloseTo(1)
    expect(gameData.getCharacterSkillParameter("Lauma", "passive2", 1, 1)).toBeCloseTo(0.32)
  })

  it("heals only the real foreground recipient in a party qualified to trigger Lunar-Bloom", () => {
    const source = build("Lauma", 1)
    const furina = build("Furina")
    const bennett = build("Bennett")
    const evaluate = (recipient: CharacterBuild, onFieldBuildId?: string) => evaluateCombatMetric({
      build: source,
      context: {
        ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
        recipient: { buildId: recipient.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: [recipient]
      },
      gameData,
      metricId: metricIds.c1Healing
    })

    const qualified = evaluate(furina, furina.buildId)
    if (qualified.kind !== "healing") throw new Error("Expected Lauma C1 healing metric")
    expect(qualified).toMatchObject({ percentage: 5, scalingStat: "elementalMastery" })
    expect(qualified.sourceValue).toBeCloseTo(qualified.scalingValue * 5 * (1 + qualified.healingBonus))
    expect(qualified.value).toBeCloseTo(qualified.sourceValue * (1 + qualified.incomingHealingBonus))
    expect(qualified.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "lauma.constellation.1.thread_of_life.on_field_healing",
      kind: "source_healing_capability",
      satisfied: true
    }))

    for (const result of [evaluate(furina), evaluate(bennett, bennett.buildId)]) {
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions).toContainEqual(expect.objectContaining({
        kind: "source_healing_capability",
        satisfied: false
      }))
    }
  })

  it("evaluates each C6 Lunar-Bloom metric as one hit with cumulative C2 and C3", () => {
    const source = build("Lauma", 6)
    const furina = build("Furina")
    const cases = [
      { coefficient: 1.85, metricId: metricIds.c6Sanctuary, onFieldBuildId: furina.buildId },
      { coefficient: 1.5, metricId: metricIds.c6Normal, onFieldBuildId: source.buildId }
    ] as const

    expect(() => evaluateScenario(damageScenario(
      { ...source, constellation: 5 }, metricIds.c6Sanctuary, [furina], furina.buildId
    ), gameData)).toThrow(/requires source constellation 6/)

    for (const { coefficient, metricId, onFieldBuildId } of cases) {
      expect(() => evaluateScenario(damageScenario(
        { ...source, constellation: 5 }, metricId, [furina], onFieldBuildId
      ), gameData)).toThrow(/requires source constellation 6/)
      const result = evaluateScenario(damageScenario(source, metricId, [furina], onFieldBuildId), gameData)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]?.hitCount).toBe(1)
      const base = result.rotation.events[0]?.trace.find((entry) =>
        entry.kind === "special_reaction" && entry.stage === "base_damage"
      )
      const flat = result.rotation.events[0]?.trace.find((entry) =>
        entry.kind === "special_reaction" && entry.stage === "flat_damage_addition"
      )
      expect(base).toMatchObject({
        formula: {
          kind: "special_reaction_base_damage",
          terms: [expect.objectContaining({ coefficient, stat: "elementalMastery" })],
          value: result.stats.elementalMastery * coefficient
        }
      })
      expect(flat).toMatchObject({
        formula: {
          flatDamageAddition: result.stats.elementalMastery * (4.7226 + 4),
          kind: "special_reaction_flat_damage_addition"
        }
      })
    }
  })

  it("derives full Moonsign from the real party and never applies full-state effects at Initial Gleam", () => {
    const source = build("Lauma", 6)
    const furina = build("Furina")
    const aino = build("Aino")
    const initial = evaluateScenario(damageScenario(source, metricIds.c6Sanctuary, [furina], furina.buildId), gameData)
    const full = evaluateScenario(damageScenario(source, metricIds.c6Sanctuary, [furina, aino], furina.buildId), gameData)
    const initialEffects = initial.appliedEffects.map((effect) => effect.id)
    const fullEffects = full.appliedEffects.map((effect) => effect.id)

    expect(initial.teamState.moonsign.level).toBe("nascent_gleam")
    expect(full.teamState.moonsign.level).toBe("ascendant_gleam")
    for (const effectId of fullMoonsignEffectIds) {
      expect(initialEffects).not.toContain(effectId)
      expect(fullEffects).toContain(effectId)
    }
    const reactionBonus = full.rotation.events[0]?.trace.find((entry) =>
      entry.kind === "special_reaction" && entry.stage === "reaction_damage_bonus"
    )
    const elevation = full.rotation.events[0]?.trace.find((entry) =>
      entry.kind === "special_reaction" && entry.stage === "ascension"
    )
    const c2DamageBonus = full.appliedEffects.find((effect) =>
      effect.id === "lauma.constellation.2.twine_warnings_and_tales_from_the_north.lunar_bloom_damage_bonus"
    )
    const resolvedReactionDamageBonus = full.appliedEffects
      .filter((effect) => effect.target === "specialReactionDamageBonus")
      .reduce((total, effect) => total + effect.value, 0) + full.appliedBuffs
      .filter((buff) => buff.stat === "special_reaction_damage_bonus")
      .reduce((total, buff) => total + buff.value, 0)
    expect(c2DamageBonus).toMatchObject({ target: "specialReactionDamageBonus", value: 0.4 })
    expect(reactionBonus).toMatchObject({
      formula: expect.objectContaining({
        bonus: expect.closeTo(resolvedReactionDamageBonus),
        kind: "special_reaction_damage_bonus"
      })
    })
    expect(elevation).toMatchObject({
      formula: { ascensionBonus: 0.25, kind: "special_reaction_ascension", multiplier: 1.25 }
    })
  })
})
