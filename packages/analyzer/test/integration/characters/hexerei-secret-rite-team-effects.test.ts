import { raidenNationalBuiltinScenario, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

function makeBuild(characterId: string, buildId: string): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({
      ...artifact,
      setId: "TestNoArtifactSet"
    })),
    buildId,
    characterId,
    constellation: 0,
    label: `${characterId} 魔导秘仪集成测试`,
    talents: { burst: 10, normal: 10, skill: 10 }
  }
}

function makeScenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[]
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      activeEffectIds: [],
      equipmentEffectMode: "maximum_reachable",
      enemyCount: 1
    },
    primary,
    targetActionId,
    teammates
  }
}

describe("Hexerei Secret Rite team effects", () => {
  it("requires two Hexerei characters and applies Klee and Sucrose locked passives at their maximum state", () => {
    const klee = makeBuild("Klee", "test.hexerei.klee")
    const sucrose = makeBuild("Sucrose", "test.hexerei.sucrose")
    const inactive = evaluateScenario(makeScenario(klee, "klee.normal.charged_attack.single_hit", []), gameData)
    const active = evaluateScenario(makeScenario(klee, "klee.normal.charged_attack.single_hit", [sucrose]), gameData)
    const effectIds = active.appliedEffects.map((effect) => effect.id)

    expect(inactive.teamState.hexereiSecretRite).toBe(false)
    expect(active.teamState.hexereiSecretRite).toBe(true)
    expect(inactive.stats.actionParameters?.["boom-badge-count"]).toBe(0)
    expect(active.stats.actionParameters?.["boom-badge-count"]).toBe(3)
    expect(effectIds).toEqual(
      expect.arrayContaining([
        "sucrose.locked_passive.seven_cycle_theory.small_spirit.party_damage_bonus",
        "sucrose.locked_passive.seven_cycle_theory.large_spirit.hexerei_damage_bonus"
      ])
    )
    expect(active.stats.damageBonus - inactive.stats.damageBonus).toBeCloseTo(0.128572)
    expect(active.actionExpectedDamage).toBeGreaterThan(inactive.actionExpectedDamage * 1.5)
  })

  it("keeps Klee upgraded C1 and C6 independent of the double-Hexerei party condition", () => {
    const actionId = "klee.normal.charged_attack.single_hit"
    const c1EffectId = "klee.constellation.1.chained_reactions.spark_triggered.attack_percent"
    const kleeC0 = makeBuild("Klee", "test.hexerei.klee.c0")
    const kleeC1 = { ...kleeC0, buildId: "test.hexerei.klee.c1", constellation: 1 }
    const kleeC6 = { ...kleeC0, buildId: "test.hexerei.klee.c6", constellation: 6 }
    const sucrose = makeBuild("Sucrose", "test.hexerei.sucrose.for-klee-constellations")
    const xiangling = makeBuild("Xiangling", "test.hexerei.xiangling.for-klee-c6")
    const selectedSoloScenario = makeScenario(kleeC1, actionId, [])
    const selectedHexereiScenario = makeScenario(kleeC1, actionId, [sucrose])
    const c1WithoutHexerei = evaluateScenario(
      {
        ...selectedSoloScenario,
        conditions: { ...selectedSoloScenario.conditions, activeEffectIds: [c1EffectId] }
      },
      gameData
    )
    const c1WithHexerei = evaluateScenario(
      {
        ...selectedHexereiScenario,
        conditions: { ...selectedHexereiScenario.conditions, activeEffectIds: [c1EffectId] }
      },
      gameData
    )
    const soloC0 = evaluateScenario(makeScenario(kleeC0, actionId, []), gameData)
    const soloC6 = evaluateScenario(makeScenario(kleeC6, actionId, []), gameData)
    const hexereiC0 = evaluateScenario(makeScenario(kleeC0, actionId, [sucrose]), gameData)
    const hexereiC6 = evaluateScenario(makeScenario(kleeC6, actionId, [sucrose]), gameData)
    const teammateC0 = evaluateScenario(
      makeScenario(xiangling, "xiangling.skill.guoba.single_flame_breath", [kleeC0]),
      gameData
    )
    const teammateC6 = evaluateScenario(
      makeScenario(xiangling, "xiangling.skill.guoba.single_flame_breath", [kleeC6]),
      gameData
    )

    expect(c1WithoutHexerei.appliedEffects.map((effect) => effect.id)).toContain(c1EffectId)
    expect(c1WithHexerei.appliedEffects.map((effect) => effect.id)).toContain(c1EffectId)
    expect(c1WithoutHexerei.stats.attackPercent - soloC0.stats.attackPercent).toBeCloseTo(0.6)
    expect(c1WithHexerei.stats.attackPercent - hexereiC0.stats.attackPercent).toBeCloseTo(0.6)
    expect(soloC6.stats.damageBonus - soloC0.stats.damageBonus).toBeCloseTo(0.5)
    expect(hexereiC6.stats.damageBonus - hexereiC0.stats.damageBonus).toBeCloseTo(0.5)
    expect(teammateC6.stats.damageBonus - teammateC0.stats.damageBonus).toBeCloseTo(0.1)
  })

  it("keeps Hexerei-only recipient bonuses off non-Hexerei characters while retaining party-wide bonuses", () => {
    const xiangling = makeBuild("Xiangling", "test.hexerei.xiangling")
    const sucrose = makeBuild("Sucrose", "test.hexerei.sucrose.for-xiangling")
    const venti = makeBuild("Venti", "test.hexerei.venti.for-xiangling")
    const evaluation = evaluateScenario(
      makeScenario(xiangling, "xiangling.skill.guoba.single_flame_breath", [sucrose, venti]),
      gameData
    )
    const effectIds = evaluation.appliedEffects.map((effect) => effect.id)

    expect(evaluation.teamState.hexereiSecretRite).toBe(true)
    expect(effectIds).toContain("sucrose.locked_passive.seven_cycle_theory.small_spirit.party_damage_bonus")
    // Xiangling cannot personally trigger Swirl; a capable Sucrose teammate does not substitute for her.
    expect(effectIds).not.toContain("venti.locked_passive.ode_to_time_winds.after_swirl.current_character_damage_bonus")
    expect(effectIds).not.toContain(
      "sucrose.locked_passive.seven_cycle_theory.large_spirit.hexerei_damage_bonus"
    )
  })

  it("stacks Albedo's party-wide and Hexerei-recipient defense conversions only for a Hexerei recipient", () => {
    const klee = makeBuild("Klee", "test.hexerei.klee.with-albedo")
    const albedo = makeBuild("Albedo", "test.hexerei.albedo")
    const evaluation = evaluateScenario(
      makeScenario(klee, "klee.normal.charged_attack.single_hit", [albedo]),
      gameData
    )
    const effects = evaluation.appliedEffects.filter((effect) => effect.id.startsWith("albedo.locked_passive"))

    expect(effects).toHaveLength(2)
    expect(effects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "albedo.locked_passive.white_radiance_book.solar_isotoma.party_damage_bonus",
          sourceId: albedo.buildId,
          target: "damageBonus"
        }),
        expect.objectContaining({
          id: "albedo.locked_passive.white_radiance_book.quicksilver.hexerei_damage_bonus",
          sourceId: albedo.buildId,
          target: "damageBonus"
        })
      ])
    )
  })

  it("keeps Nicole's coordinated hit separate while combining recipient and source final attack", () => {
    const klee = makeBuild("Klee", "test.hexerei.klee.with-nicole")
    const nicole = makeBuild("Nicole", "test.hexerei.nicole")
    const evaluation = evaluateScenario(
      makeScenario(klee, "klee.normal.charged_attack.single_hit", [nicole]),
      gameData
    )
    const projectionEvents = evaluation.rotation.events.filter((event) => event.id.includes("arcane_projection"))
    const effectIds = evaluation.appliedEffects.map((effect) => effect.id)

    expect(effectIds).toEqual(
      expect.arrayContaining([
        "nicole.burst.pilgrimage_of_the_heavenly_path.arcane_projection.coordinated_damage",
        "nicole.locked_passive.light_from_darkness.hexerei_arcane_projection.source_attack_addition"
      ])
    )
    expect(projectionEvents).toHaveLength(2)
    expect(projectionEvents.every((event) => event.element === "pyro")).toBe(true)
    expect(projectionEvents.every((event) => event.trace.some((entry) => entry.kind === "scaling"))).toBe(true)
  })

  it("models Venti's original-damage multiplier and Razor's optional independent overflow hit", () => {
    const venti = makeBuild("Venti", "test.hexerei.venti.stormeye")
    const sucrose = makeBuild("Sucrose", "test.hexerei.sucrose.stormeye")
    const kaeya = makeBuild("Kaeya", "test.hexerei.kaeya.stormeye")
    const ventiScenario = makeScenario(venti, "venti.burst.winds_grand_ode.stormeye.single_tick", [sucrose, kaeya])
    const ventiEvaluation = evaluateScenario(
      { ...ventiScenario, conditions: { ...ventiScenario.conditions, onFieldBuildId: sucrose.buildId } },
      gameData
    )
    const razor = makeBuild("Razor", "test.hexerei.razor.overflow")
    const razorScenario = makeScenario(razor, "razor.burst.lightning_fang.normal.fourth_hit", [venti])
    const overflowEffectId = "razor.locked_passive.surging_thunder.overflowing_electro_sigil.lightning_strike"
    const razorEvaluation = evaluateScenario(
      {
        ...razorScenario,
        conditions: { ...razorScenario.conditions, activeEffectIds: [overflowEffectId] }
      },
      gameData
    )

    expect(ventiEvaluation.rotation.events[0]?.trace.find((entry) => entry.kind === "scaling")).toEqual(
      expect.objectContaining({ coefficient: expect.closeTo(0.6768 * 1.35) })
    )
    expect(razorEvaluation.appliedEffects.map((effect) => effect.id)).toContain(overflowEffectId)
    expect(razorEvaluation.rotation.events.some((event) => event.id.includes(overflowEffectId))).toBe(true)
  })
})
