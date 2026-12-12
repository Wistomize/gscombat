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

import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const graceMetricId = "nicole.skill.sacred_word_revelation.unseen_light.grace_of_kenosis.attack_bonus"
const shieldMetricId = "nicole.skill.sacred_word_revelation.unseen_light.blazing_light_shield.initial_absorption"
const c1ProjectionId = "nicole.constellation.1.foreseen_destiny.arcane_projection.active_character_attack_addition"
const burstProjectionId = "nicole.burst.pilgrimage_of_the_heavenly_path.arcane_projection.coordinated_damage"
const c2HydroResistanceId =
  "nicole.constellation.2.guided_path.hydro_resistance_reduction.a1_other_on_field"
const c6HydroResistanceId =
  "nicole.constellation.2.guided_path.hydro_resistance_reduction.c6_persistent_party"
const c6OffFieldC4Id =
  "nicole.constellation.4.guiding_blessing.c6_off_field_teammate.skill_or_burst.base_damage_flat"
const c6OffFieldDefenseIgnoreId =
  "nicole.constellation.6.correct_path.divine_blessing.enemy_defense_ignore.c6_off_field_teammate"

afterAll(() => gameData.close())

const weapons: Readonly<Record<string, string>> = {
  Bennett: "DullBlade",
  Fischl: "HuntersBow",
  Nicole: "ApprenticesNotes",
  Xiangling: "BeginnersProtector",
  Xingqiu: "DullBlade",
  Yelan: "HuntersBow"
}

function build(characterId: keyof typeof weapons, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `nicole-constellations.${characterId}.c${constellation}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weapons[characterId]! }
  }
}

function supportMetric(
  metricId: string,
  nicoleConstellation: number,
  recipient: CharacterBuild,
  onField: CharacterBuild
) {
  const nicole = build("Nicole", nicoleConstellation)
  const teammates = [recipient, onField].filter((member, index, party) =>
    member.buildId !== nicole.buildId && party.findIndex((candidate) => candidate.buildId === member.buildId) === index)
  return evaluateCombatMetric({
    build: nicole,
    context: {
      onFieldBuildId: onField.buildId,
      recipient: { buildId: recipient.buildId },
      teammates
    },
    gameData,
    metricId
  })
}

function scalarMetric(
  metricId: string,
  nicoleConstellation: number,
  recipient: CharacterBuild,
  onField: CharacterBuild
) {
  const result = supportMetric(metricId, nicoleConstellation, recipient, onField)
  if (result.kind !== "scalar") throw new Error(`Expected Nicole scalar metric ${metricId}`)
  return result
}

function scenario(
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

describe("Nicole cumulative Guidance and constellations", () => {
  it("owns all six ranks and records cross-action refresh outside the implemented eight-charge metric scope", () => {
    const coverage = getCharacterCombatDefinition("Nicole")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)

    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit.errors).toEqual([])
    expect(audit.pending).toEqual([])
    expect(coverage.constellations?.[3]?.clauses).toContainEqual(expect.objectContaining({
      id: "nicole.c4.guiding-blessing-quota", status: "out_of_scope"
    }))
    expect(coverage.talentLevelConstellationBonuses).toEqual([
      { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
      { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
    ])

    const c4 = coverage.actionEffects?.find((effect) => effect.id === c6OffFieldC4Id)
    expect(c4?.value).toMatchObject({ kind: "source_final_attack", sourceAttackSnapshot: "after_share" })
    const overlappingC4Families = ["weapon_attacks", "skill_or_burst"].map((family) =>
      coverage.actionEffects?.find((effect) =>
        effect.id === `nicole.constellation.4.guiding_blessing.a1_other_on_field.${family}.base_damage_flat`))
    expect(overlappingC4Families.every((effect) => effect !== undefined)).toBe(true)
    expect(new Set(overlappingC4Families.map((effect) => effect!.exclusivity?.group)).size).toBe(1)
    expect(overlappingC4Families.map((effect) => effect!.exclusivity?.automaticPriority)).toEqual([1, 1])
    for (const id of [c1ProjectionId, burstProjectionId]) {
      const effect = coverage.actionEffects?.find((candidate) => candidate.id === id)
      expect(effect).toMatchObject({ requiresRecipientOnField: true })
      expect(effect?.value).toMatchObject({ kind: "additional_damage_event", sourceAttackSnapshot: "after_share" })
    }
  })

  it("adds Guidance and C2 Attack only after the Grace cap, while the shield reads after-share Attack", () => {
    const xiangling = build("Xiangling")
    const bennett = build("Bennett")
    const c0OffField = scalarMetric(graceMetricId, 0, xiangling, bennett)
    const c0OnField = scalarMetric(graceMetricId, 0, xiangling, xiangling)
    const c2OffField = scalarMetric(graceMetricId, 2, xiangling, bennett)
    const c2OnField = scalarMetric(graceMetricId, 2, xiangling, xiangling)
    const c6OffField = scalarMetric(graceMetricId, 6, xiangling, bennett)
    const postCap = (result: typeof c0OffField) =>
      result.value - Math.min(result.uncappedValue, result.maximumValue ?? Number.POSITIVE_INFINITY)
    expect(postCap(c0OffField)).toBeCloseTo(0)
    expect(postCap(c0OnField)).toBeCloseTo(300)
    expect(postCap(c2OffField)).toBeCloseTo(300)
    expect(postCap(c2OnField)).toBeCloseTo(600)
    expect(postCap(c6OffField)).toBeCloseTo(600)

    const c0Shield = scalarMetric(shieldMetricId, 0, bennett, bennett)
    const c2Shield = scalarMetric(shieldMetricId, 2, bennett, bennett)
    expect(c2Shield.scalingValue! - c0Shield.scalingValue!).toBeCloseTo(300)
    expect(c2Shield.value - c0Shield.value).toBeCloseTo(300 * c2Shield.ratio)
  })

  it("derives C2 resistance from the actual Guidance holder, not the background damage owner's native element", () => {
    const nicole = build("Nicole", 2)
    const foreground = build("Xingqiu")
    const sameElement = evaluateScenario(scenario(build("Yelan"), "yelan.burst.exquisite_throw.single_wave",
      [nicole, foreground], foreground.buildId), gameData)
    expect(sameElement.appliedEffects.filter((effect) => effect.id === c2HydroResistanceId)).toEqual([
      expect.objectContaining({ id: c2HydroResistanceId, sourceId: nicole.buildId, value: 0.25 })
    ])

    const primary = build("Fischl")
    const action = getCombatActionDefinition("fischl.skill.nightrider.oz.level_one_bolt")
    if (!action) throw new Error("Missing Fischl off-field fixture")
    expect(action.fieldPresence).toBe("off_field")

    // Exercise the declared effective-element input while preserving a real off-field action owner and foreground holder.
    const result = resolveCombatActionEffects({
      action,
      activeEffectIds: [],
      baseEnergyRecharge: 1,
      effectiveElements: ["hydro"],
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: foreground.buildId },
      gameData,
      primary,
      primaryElement: "electro",
      teammates: [nicole, foreground]
    })
    expect(result.appliedEffects.filter((effect) => effect.target === "enemyResistanceReduction")).toEqual([
      expect.objectContaining({ id: c2HydroResistanceId, sourceId: nicole.buildId, value: 0.25 })
    ])
  })

  it("retains C2, C4, and C6 Guidance consequences for a real background teammate after Nicole ascends", () => {
    const primary = build("Yelan")
    const foreground = build("Xingqiu")
    expect(getCombatActionDefinition("yelan.burst.exquisite_throw.single_wave")?.fieldPresence).toBe("off_field")
    const c5 = evaluateScenario(scenario(primary, "yelan.burst.exquisite_throw.single_wave",
      [build("Nicole", 5), foreground],
      foreground.buildId), gameData)
    const c6 = evaluateScenario(scenario(primary, "yelan.burst.exquisite_throw.single_wave",
      [build("Nicole", 6), foreground],
      foreground.buildId), gameData)
    const relevantIds = [c6HydroResistanceId, c6OffFieldC4Id, c6OffFieldDefenseIgnoreId]

    expect(c5.appliedEffects.filter((effect) => relevantIds.includes(effect.id))).toEqual([])
    const applied = c6.appliedEffects.filter((effect) => relevantIds.includes(effect.id))
    expect(applied).toHaveLength(3)
    expect(applied).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: c6HydroResistanceId, target: "enemyResistanceReduction", value: 0.25 }),
      expect.objectContaining({ id: c6OffFieldC4Id, target: "baseDamageFlat" }),
      expect.objectContaining({ id: c6OffFieldDefenseIgnoreId, target: "enemyDefenseIgnore", value: 0.4 })
    ]))
    expect(c6.appliedEffects.find((effect) => effect.id === c6OffFieldC4Id)!.value).toBeGreaterThan(0)
  })

  it("emits Arcane Projection events only for the real foreground attack owner", () => {
    const nicole = build("Nicole", 1)
    const foreground = build("Xingqiu")
    const activeOwner = build("Xiangling")
    const backgroundOwner = build("Yelan")
    const active = evaluateScenario(scenario(activeOwner, "xiangling.normal.auto.first_hit", [nicole, foreground],
      activeOwner.buildId), gameData)
    const background = evaluateScenario(scenario(backgroundOwner, "yelan.burst.exquisite_throw.single_wave",
      [nicole, foreground],
      foreground.buildId), gameData)
    const projectionIds = [c1ProjectionId, burstProjectionId]

    expect(active.appliedEffects.filter((effect) => projectionIds.includes(effect.id)).map((effect) => effect.id).sort())
      .toEqual([...projectionIds].sort())
    expect(background.appliedEffects.filter((effect) => projectionIds.includes(effect.id))).toEqual([])
  })
})
