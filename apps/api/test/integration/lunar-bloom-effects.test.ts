import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { afterAll, describe, expect, it } from "vitest"

import { buildApp } from "../../src/app.js"

const app = buildApp()

function createBuild(characterId: string, buildId: string): CharacterBuild {
  return {
    ...raidenNationalBuiltinBuild,
    buildId,
    characterId,
    constellation: 0,
    label: `${characterId} 月绽放 API 集成配置`,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "FavoniusCodex" }
  }
}

interface LunarBloomEvaluation {
  readonly appliedEffects: readonly {
    readonly id: string
    readonly sourceId: string
    readonly target: string
    readonly value: number
  }[]
  readonly result: { readonly expectedDamage: number }
  readonly rotation: {
    readonly events: readonly {
      readonly id: string
      readonly trace: readonly {
        readonly formula: {
          readonly bonus?: number
          readonly flatDamageAddition?: number
          readonly kind: string
        }
        readonly kind: string
        readonly stage: string
      }[]
    }[]
  }
}

interface SupportMetricResponse {
  readonly metric: {
    readonly id: string
    readonly value: number
  }
}

afterAll(async () => app.close())

describe("Lunar-Bloom effects API integration", () => {
  it("keeps veil eligibility server-owned and uses the same final mastery for damage and Benediction", async () => {
    const actionId = "nefer.skill.senet_strategy.phantom_performance.second_hit"
    const veilId = "a1-veil-stack-count"
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json()
    const parameter = catalog.characters.find((character: { characterId: string }) => character.characterId === "Nefer")
      .primaryActions.find((action: { id: string }) => action.id === actionId).scenarioParameters[0]
    expect(parameter).not.toHaveProperty("effectiveWhen")
    expect(parameter).toMatchObject({ maximumValue: 3, defaultValue: 3,
      rangeBySourceConstellation: [{ minimumSourceConstellation: 2, maximumValue: 5, defaultValue: 5 }] })
    const aino = { ...createBuild("Aino", "api.veil.aino"), artifacts: [],
      weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "WasterGreatsword" } }
    for (const constellation of [0, 2]) {
      const primary = { ...createBuild("Nefer", "api.veil.nefer"), constellation, artifacts: [] }
      const payload = { ...raidenNationalBuiltinScenario, primary, targetActionId: actionId,
        teammates: [aino], externalBuffs: [], conditions: { activeEffectIds: [], enemyCount: 1,
          equipmentEffectMode: "maximum_reachable" } }
      const response = await app.inject({ method: "POST", url: "/v1/analysis", payload })
      expect(response.statusCode, response.body).toBe(200)
      const evaluation = response.json().evaluation
      expect(evaluation.stats.actionParameters[veilId]).toBe(constellation === 0 ? 3 : 5)
      expect(evaluation.stats.elementalMastery).toBe(constellation === 0 ? 200 : 300)
      expect((evaluation.appliedEffects as LunarBloomEvaluation["appliedEffects"])
        .find(effect => effect.id === "nefer.passive.moonsign_benediction.dusklit_eaves.lunar_bloom_base_damage_bonus")?.value)
        .toBeCloseTo(evaluation.stats.elementalMastery * 0.000175)
      const invalid = await app.inject({ method: "POST", url: "/v1/analysis", payload: { ...payload,
        teammates: [], conditions: { ...payload.conditions, actionParameters: { [veilId]: constellation === 0 ? 5 : 6 } } } })
      expect(invalid.statusCode, invalid.body).toBe(400)
    }
  })

  it("evaluates a legacy-version Lauma support metric against the current game-data snapshot", async () => {
    const lauma = { ...createBuild("Lauma", "api.legacy-version.lauma"), gameDataVersion: "6.7" }
    const nefer = { ...createBuild("Nefer", "api.legacy-version.nefer"), gameDataVersion: "6.7" }
    const response = await app.inject({
      method: "POST",
      payload: {
        build: lauma,
        context: {
          recipient: {
            buildId: nefer.buildId,
            currentHpFraction: 1,
            incomingHealingBonus: 0,
            isMoonsign: true,
            isWithinSourceArea: true,
            missingHp: 0
          },
          source: { currentHpFraction: 1 },
          teammates: [nefer]
        },
        metricId: "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition"
      },
      url: "/v1/support-metrics/evaluate"
    })

    expect(response.statusCode, response.body).toBe(200)
    expect((response.json() as SupportMetricResponse).metric.value).toBeGreaterThan(0)
  })

  it("places Lauma's Pale Hymn in the additive base-damage stage without leaking it into the reaction-bonus stage", async () => {
    const nefer = createBuild("Nefer", "api.lunar-bloom.nefer")
    const lauma = createBuild("Lauma", "api.lunar-bloom.lauma")
    const catalogResponse = await app.inject({ method: "GET", url: "/v1/catalog" })
    const neferCatalog = catalogResponse.json().characters.find(
      (character: { readonly characterId: string }) => character.characterId === "Nefer"
    ) as { readonly primaryActions: readonly { readonly id: string; readonly tracePresentation?: unknown }[] } | undefined

    expect(catalogResponse.statusCode, catalogResponse.body).toBe(200)
    expect(neferCatalog?.primaryActions).toContainEqual(expect.objectContaining({
      id: "nefer.skill.senet_strategy.phantom_performance.second_hit",
      tracePresentation: {
        focusEventId: "phantom-performance-shade-third-hit",
        focusLabel: "幻影第三次月绽放伤害",
        totalLabel: "自身与幻影月绽放完整合计（C6替换第二段并追加终结段）"
      }
    }))
    const response = await app.inject({
      method: "POST",
      payload: {
        ...raidenNationalBuiltinScenario,
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" },
        externalBuffs: [],
        primary: nefer,
        targetActionId: "nefer.skill.senet_strategy.phantom_performance.second_hit",
        teammates: [lauma]
      },
      url: "/v1/analysis"
    })

    expect(response.statusCode, response.body).toBe(200)
    const evaluation = response.json().evaluation as LunarBloomEvaluation
    const paleHymn = evaluation.appliedEffects.find(
      (effect) => effect.id === "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition"
    )
    const lunarEvents = evaluation.rotation.events.filter((event) =>
      event.trace.some((entry) => entry.kind === "special_reaction")
    )
    const ordinaryEvents = evaluation.rotation.events.filter((event) =>
      event.trace.some((entry) => entry.kind !== "special_reaction")
    )

    expect(paleHymn).toMatchObject({
      sourceId: lauma.buildId,
      target: "specialReactionFlatDamageAddition"
    })
    if (!paleHymn) throw new Error("Expected Lauma's Lunar-Bloom Pale Hymn contribution")

    const supportMetricResponse = await app.inject({
      method: "POST",
      payload: {
        build: lauma,
        context: {
          recipient: {
            buildId: nefer.buildId,
            currentHpFraction: 1,
            incomingHealingBonus: 0,
            isMoonsign: true,
            isWithinSourceArea: true,
            missingHp: 0
          },
          source: { currentHpFraction: 1 },
          teammates: [nefer]
        },
        metricId: "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition"
      },
      url: "/v1/support-metrics/evaluate"
    })

    expect(supportMetricResponse.statusCode, supportMetricResponse.body).toBe(200)
    const supportMetric = supportMetricResponse.json() as SupportMetricResponse
    expect(supportMetric.metric.id).toBe("lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition")
    expect(supportMetric.metric.value).toBeCloseTo(paleHymn.value)
    expect(lunarEvents).toHaveLength(3)
    expect(ordinaryEvents).toHaveLength(2)
    for (const event of lunarEvents) {
      const additiveBaseDamage = event.trace.find(
        (entry) => entry.formula.kind === "special_reaction_flat_damage_addition"
      )
      const reactionBonus = event.trace.find(
        (entry) => entry.formula.kind === "special_reaction_damage_bonus"
      )

      expect(additiveBaseDamage?.formula.flatDamageAddition).toBeCloseTo(paleHymn.value)
      expect(reactionBonus?.formula.bonus ?? 0).toBeLessThan(5)
      expect(event.trace.map((entry) => entry.formula.kind)).not.toContain("special_reaction_big_power")
      expect(event.trace.some((entry) => entry.kind === "damage_bonus" || entry.kind === "defense")).toBe(false)
    }
    for (const event of ordinaryEvents) {
      expect(event.trace.some((entry) => entry.kind === "damage_bonus")).toBe(true)
      expect(event.trace.some((entry) => entry.kind === "defense")).toBe(true)
    }
    expect(evaluation.result.expectedDamage).toBeGreaterThan(10_000)
    expect(evaluation.result.expectedDamage).toBeLessThan(300_000)
  })
})
