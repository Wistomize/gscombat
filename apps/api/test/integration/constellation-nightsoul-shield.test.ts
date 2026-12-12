import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())

function build(characterId: string, weaponId: string, constellation: number): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `nightsoul-shield.${characterId}`,
    characterId, artifacts: [], constellation, level: 90, ascension: 6,
    talents: { normal: 10, skill: 10, burst: 10 }, weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

it("returns the ranked-element and Moonsign evidence for Jahoda's independent healing multiplier", async () => {
  const source = build("Jahoda", "HuntersBow", 2)
  const pyro = build("Amber", "HuntersBow", 0)
  const hydro = build("Aino", "WasterGreatsword", 0)
  const payload = { build: source, metricId: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick",
    context: { teammates: [pyro, hydro], onFieldBuildId: hydro.buildId,
      recipient: { buildId: hydro.buildId, incomingHealingBonus: 0.3 } } }
  const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload })
  expect(response.statusCode, response.body).toBe(200)
  const metric = response.json().metric
  expect(metric.conditions).toContainEqual(expect.objectContaining({ kind: "party_element_rank",
    element: "hydro", actualRank: 2, requiredRank: 2, satisfied: true,
    rankedElements: [{ element: "pyro", count: 1 }, { element: "hydro", count: 1 }] }))
  expect(metric.conditions).toContainEqual(expect.objectContaining({ kind: "moonsign_level",
    actualLevel: "ascendant_gleam", minimumLevel: "ascendant_gleam", satisfied: true }))
  expect(JSON.stringify(metric.formula)).toContain("单跳治疗独立×1.2")
  expect(metric.healingBonus).toBe(0.1846)
  expect(metric.incomingHealingBonus).toBe(0.3)
  const locked = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
    ...payload, build: { ...source, constellation: 1 }
  } })
  expect(locked.statusCode, locked.body).toBe(200)
  expect(metric.value / locked.json().metric.value).toBeCloseTo(1.2)
  expect(metric.sourceValue / locked.json().metric.sourceValue).toBeCloseTo(1.2)
})

it("carries the current party Nightsoul value through analysis and incremental weapon comparisons, rejecting invalid values", async () => {
  const ifa = build("Ifa", "ApprenticesNotes", 2)
  const scenario = { ...raidenNationalBuiltinScenario, primary: build("Ineffa", "FavoniusLance", 0),
    teammates: [ifa, build("Barbara", "ApprenticesNotes", 0)], externalBuffs: [],
    targetActionId: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" as const,
      onFieldBuildId: ifa.buildId, partyCurrentNightsoulPoints: 88 } }
  const core = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: scenario })
  expect(core.statusCode, core.body).toBe(200)
  expect(core.json().evaluation.appliedEffects).toContainEqual(expect.objectContaining({
    id: "ifa.passive.rescue_essentials.lunar_charged", value: 0.4 }))
  const compared = await app.inject({ method: "POST", url: "/v1/analysis/weapon-comparison", payload: {
    scenario, weaponId: "FavoniusLance", refinement: 1
  } })
  expect(compared.statusCode, compared.body).toBe(200)
  expect(compared.json().baselineExpectedDamage).toBeCloseTo(core.json().analysis.baselineExpectedDamage)
  expect(compared.json().weapon.expectedDamage).toBeCloseTo(compared.json().baselineExpectedDamage)
  const lower = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
    ...scenario, conditions: { ...scenario.conditions, partyCurrentNightsoulPoints: 60 }
  } })
  expect(lower.statusCode, lower.body).toBe(200)
  expect(lower.json().analysis.baselineExpectedDamage).toBeLessThan(core.json().analysis.baselineExpectedDamage)
  for (const value of [-1, 80.5, 100001]) {
    const invalid = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...scenario, conditions: { ...scenario.conditions, partyCurrentNightsoulPoints: value }
    } })
    expect(invalid.statusCode, invalid.body).toBe(400)
  }
})

it("exposes Dahlia's complete speed metric below C6 and automatically adds prepared party shield strength", async () => {
  const source = build("Dahlia", "DullBlade", 0)
  const thoma = build("Thoma", "BeginnersProtector", 6)
  const context = { teammates: [thoma], onFieldBuildId: thoma.buildId,
    recipient: { buildId: thoma.buildId, incomingHealingBonus: 0 }, partyCurrentNightsoulPoints: 80 }
  const speedId = "dahlia.constellation.6.may_all_rejoice.favonian_favor.attack_speed_bonus"
  const speed = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
    build: source, metricId: speedId, context
  } })
  expect(speed.statusCode, speed.body).toBe(200)
  expect(speed.json().metric.id).toBe("dahlia.burst.radiant_psalter.favonian_favor.attack_speed_bonus")
  expect(speed.json().metric.value).toBeGreaterThan(0)
  expect(speed.json().metric.label).toContain("攻击速度提升")
  const shield = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
    build: { ...source, constellation: 2 }, metricId: "dahlia.burst.radiant_psalter.favonian_favor.base_absorption", context
  } })
  expect(shield.statusCode, shield.body).toBe(200)
  expect(JSON.stringify(shield.json().metric.formula)).toContain("C2 祝颂重新唤盾")
  expect(JSON.stringify(shield.json().metric.formula)).toContain("护盾强效")
  const off = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
    build: source, metricId: speedId, context: { ...context, onFieldBuildId: source.buildId }
  } })
  expect(off.statusCode, off.body).toBe(200)
  expect(off.json().metric.value).toBe(0)
})

it("preserves enemy count and foreground HP through damage and incremental weapon comparison", async () => {
  const coverage = await app.inject({ method: "GET", url: "/v1/combat-coverage" })
  expect(coverage.statusCode, coverage.body).toBe(200)
  expect(coverage.json().characters.find((entry: { characterId: string }) => entry.characterId === "Lynette").effects)
    .toContainEqual(expect.objectContaining({ activation: "automatic", recipientSourceRelation: "source", durationSeconds: 6 }))
  const kachina = build("Kachina", "FavoniusLance", 6)
  const jahoda = build("Jahoda", "HuntersBow", 0)
  const lynette = build("Lynette", "DullBlade", 6)
  const noelle = build("Noelle", "WasterGreatsword", 0)
  const c6 = "kachina.constellation.6.this_time_ive_gotta_win.shield_destroyed.geo_damage"
  const scenario = { ...raidenNationalBuiltinScenario, primary: kachina, teammates: [jahoda, lynette, noelle],
    externalBuffs: [], targetActionId: c6,
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" as const,
      onFieldBuildId: kachina.buildId, onFieldCurrentHpFraction: 0.7 } }
  const core = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: scenario })
  expect(core.statusCode, core.body).toBe(200)
  expect(core.json().evaluation.stats.elementalMastery).toBe(0)
  const changed = { ...scenario, conditions: { ...scenario.conditions, enemyCount: 4, onFieldCurrentHpFraction: 0.701 } }
  const high = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: changed })
  expect(high.statusCode, high.body).toBe(200)
  expect(high.json().evaluation.stats.elementalMastery).toBe(100)
  expect(high.json().analysis.baselineExpectedDamage / core.json().analysis.baselineExpectedDamage).toBeCloseTo(1.2 / 1.08)
  const compared = await app.inject({ method: "POST", url: "/v1/analysis/weapon-comparison", payload: {
    scenario: changed, weaponId: "FavoniusLance", refinement: 1
  } })
  expect(compared.statusCode, compared.body).toBe(200)
  expect(compared.json().weapon.expectedDamage).toBeCloseTo(high.json().analysis.baselineExpectedDamage)
  const off = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
    ...changed, conditions: { ...changed.conditions, onFieldBuildId: lynette.buildId }
  } })
  expect(off.statusCode, off.body).toBe(200)
  expect(off.json().evaluation.appliedEffects.some((effect: { id: string }) =>
    effect.id.startsWith("kachina.constellation.4") || effect.id === "jahoda.passive.robot_healing.foreground.elemental_mastery")).toBe(false)
})
