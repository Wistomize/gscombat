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
afterAll(() => gameData.close())

const actions = {
  illugaBurst: "illuga.burst.song_of_the_nightbird.cast_damage",
  linneaHammer: "linnea.skill.lumi.enhanced_hammer.lunar_crystallize",
  zibaiSkill: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"
} as const
const c4DefenseId = "illuga.constellation.4.active_character.defense"
const c6Prefix = "illuga.constellation.6.lightkeepers_oath."
const sourceBuffPrefix = "illuga.burst.song_of_the_nightbird.single_"
const a4Prefix = "illuga.passive.hunters_dusk."
const weaponByCharacter = { Illuga: "KitainCrossSpear", Linnea: "HuntersBow", Zibai: "DullBlade" } as const

function build(characterId: keyof typeof weaponByCharacter, constellation = 0, ascension = 6): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension,
    buildId: `illuga-constellations.${characterId}.c${constellation}.a${ascension}`,
    characterId,
    constellation,
    level: ascension === 0 ? 20 : 90,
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
      activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {})
    },
    externalBuffs: [], primary, targetActionId, teammates
  }
}

describe("Illuga cumulative constellation semantics", () => {
  it("owns every rank, explicitly omits C2, and applies cumulative C3/C5 once", () => {
    const coverage = getCharacterCombatDefinition("Illuga")!
    expect(coverage.constellations?.map((entry) => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!))
      .toMatchObject({ complete: true, errors: [], pending: [] })
    expect(coverage.constellations?.[1]?.clauses[0]).toMatchObject({ status: "out_of_scope" })
    expect(gameData.getCharacterConstellations("Illuga")[1]?.description).toContain("400%与防御力的200%")
    expect(coverage.talentLevelConstellationBonuses).toEqual([
      { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 },
      { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
    ])
    const recipient = build("Zibai")
    const scalar = (constellation: number) => evaluateCombatMetric({
      build: build("Illuga", constellation), gameData,
      metricId: "illuga.burst.song_of_the_nightbird.single_geo_damage_bonus",
      context: {
        onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: [recipient]
      }
    })
    const before = scalar(2)
    const after = scalar(3)
    const cumulative = scalar(6)
    if (before.kind !== "scalar" || after.kind !== "scalar" || cumulative.kind !== "scalar") {
      throw new Error("Expected Illuga source-EM scalar metrics")
    }
    expect(before.ratio).toBeCloseTo(0.6048)
    expect(after.ratio).toBeGreaterThan(before.ratio)
    expect(cumulative.ratio).toBe(after.ratio)
  })

  it("grants C4 to Illuga himself or the actual foreground, never to an off-field recipient", () => {
    const before = build("Illuga", 3)
    const source = build("Illuga", 4)
    const beforeSelf = evaluateScenario(scenario(before, actions.illugaBurst, []), gameData)
    const self = evaluateScenario(scenario(source, actions.illugaBurst, []), gameData)
    expect(self.stats.effectiveDefense - beforeSelf.stats.effectiveDefense).toBeCloseTo(200)
    expect(self.appliedEffects).toContainEqual(expect.objectContaining({ id: c4DefenseId, value: 200 }))
    expect(self.appliedEffects.some((effect) => effect.id.startsWith(c6Prefix))).toBe(false)

    const recipient = build("Zibai")
    const linnea = build("Linnea")
    const foreground = evaluateScenario(scenario(recipient, actions.zibaiSkill, [source], recipient.buildId), gameData)
    const background = evaluateScenario(
      scenario(linnea, actions.linneaHammer, [source, recipient], recipient.buildId), gameData)
    const unknown = evaluateScenario(scenario(linnea, actions.linneaHammer, [source]), gameData)
    expect(foreground.appliedEffects).toContainEqual(expect.objectContaining({ id: c4DefenseId, value: 200 }))
    for (const result of [background, unknown]) {
      expect(result.appliedEffects.some((effect) => effect.id === c4DefenseId)).toBe(false)
      expect(result.appliedEffects.some((effect) => effect.id.startsWith(sourceBuffPrefix))).toBe(false)
      expect(result.appliedEffects.some((effect) => effect.id.startsWith(a4Prefix))).toBe(false)
    }
  })

  it("retains teammates' C6 oath off field but requires A1, and keeps ordinary and Lunar A4 pools separate", () => {
    const source = build("Illuga", 6)
    const recipient = build("Zibai")
    const linnea = build("Linnea")
    const evaluateBackground = (illuga: CharacterBuild) => evaluateScenario(
      scenario(linnea, actions.linneaHammer, [illuga, recipient], recipient.buildId), gameData)
    const background = evaluateBackground(source)
    expect(background.appliedEffects.filter((effect) => effect.id.startsWith(c6Prefix)))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ target: "critRate", value: 0.05 }),
        expect.objectContaining({ target: "critDamage", value: 0.2 }),
        expect.objectContaining({ target: "elementalMastery", value: 30 })
      ]))
    expect(background.stats.elementalMastery - resolveCoreCombatStats(linnea, gameData).elementalMastery).toBeCloseTo(80)
    const lockedA1 = evaluateBackground(build("Illuga", 6, 0))
    expect(lockedA1.appliedEffects.some((effect) => effect.id.startsWith(c6Prefix))).toBe(false)

    const ordinary = evaluateScenario(scenario(source, actions.illugaBurst, [recipient, linnea]), gameData)
    const lunar = evaluateScenario(scenario(recipient, actions.zibaiSkill, [source, linnea]), gameData)
    const sourceMastery = ordinary.stats.elementalMastery
    expect(ordinary.appliedEffects.find((effect) => effect.id === `${a4Prefix}geo.three_or_more_characters`)?.value)
      .toBeCloseTo(sourceMastery * 0.24)
    expect(ordinary.appliedEffects.some((effect) => effect.id.startsWith(`${a4Prefix}lunar_crystallize`))).toBe(false)
    expect(lunar.appliedEffects.find((effect) => effect.id === `${a4Prefix}lunar_crystallize.three_or_more_characters`)?.value)
      .toBeCloseTo(resolveCoreCombatStats(source, gameData).elementalMastery * 1.6)
    expect(lunar.appliedEffects.some((effect) => effect.id.startsWith(`${a4Prefix}geo`))).toBe(false)
    expect(lunar.rotation.events[0]?.trace.find((entry) =>
      entry.kind === "special_reaction" && entry.stage === "flat_damage_addition"))
      .toMatchObject({
        formula: {
          kind: "special_reaction_flat_damage_addition",
          flatDamageAddition: lunar.appliedEffects.filter((effect) => effect.target === "specialReactionFlatDamageAddition")
            .reduce((total, effect) => total + effect.value, 0)
        }
      })
  })

  it("shows the same Q plus A4 source contribution in support metrics and damage, without inventing a foreground", () => {
    const source = build("Illuga", 6)
    const recipient = build("Zibai")
    const linnea = build("Linnea")
    const support = (
      kind: "geo_damage_bonus" | "lunar_crystallize_bonus",
      target: CharacterBuild,
      teammates: CharacterBuild[],
      onFieldBuildId?: string
    ) => evaluateCombatMetric({
      build: source, gameData,
      metricId: `${sourceBuffPrefix}${kind}`,
      context: {
        ...(onFieldBuildId ? { onFieldBuildId } : {}),
        recipient: { buildId: target.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates
      }
    })
    for (const teammates of [[], [recipient]]) {
      const ordinary = evaluateScenario(scenario(source, actions.illugaBurst, teammates, source.buildId), gameData)
      const scalar = support("geo_damage_bonus", source, teammates, source.buildId)
      const applied = ordinary.appliedEffects.filter((effect) =>
        effect.sourceId === source.buildId && effect.target === "baseDamageFlat")
      expect(scalar.value).toBeCloseTo(applied.reduce((total, effect) => total + effect.value, 0))
      expect(scalar.value).toBeGreaterThan(0)
    }
    for (const [kind, targetActionId, target] of [
      ["geo_damage_bonus", "zibai.burst.tri_sphere_eminence.first_hit", "baseDamageFlat"],
      ["lunar_crystallize_bonus", actions.zibaiSkill, "specialReactionFlatDamageAddition"]
    ] as const) {
      const damage = evaluateScenario(scenario(recipient, targetActionId, [source, linnea], recipient.buildId), gameData)
      const scalar = support(kind, recipient, [recipient, linnea], recipient.buildId)
      const contribution = damage.appliedEffects.filter((effect) => effect.sourceId === source.buildId && effect.target === target)
        .reduce((total, effect) => total + effect.value, 0)
      expect(scalar.value).toBeCloseTo(contribution)
      expect(scalar.value).toBeGreaterThan(0)
      expect(support(kind, linnea, [recipient, linnea], recipient.buildId).value).toBe(0)
      expect(support(kind, linnea, [recipient, linnea]).value).toBe(0)
    }
  })
})
