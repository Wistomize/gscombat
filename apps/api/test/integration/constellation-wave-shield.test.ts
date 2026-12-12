import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())

function build(characterId: string, weaponId: string, constellation: number): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `wave-shield.${characterId}`,
    characterId, artifacts: [], constellation, level: 90, ascension: 6,
    talents: { normal: 10, skill: 10, burst: 10 }, weapon: { weaponId, level: 70, ascension: 4, refinement: 1 } }
}

it("serializes one extra C2 arrow in the existing wave and does not expose prepared buffs as manual choices", async () => {
  const foreground = build("Xingqiu", "DullBlade", 4)
  const source = build("Yelan", "HuntersBow", 4)
  const actionId = "yelan.burst.exquisite_throw.single_wave"
  const options = await app.inject({ method: "POST", url: "/v1/action-effect-options",
    payload: { actionId, primary: source, teammates: [foreground] } })
  expect(options.statusCode, options.body).toBe(200)
  expect(options.json().options.some((option: { id: string }) => option.id.startsWith("yelan.constellation.4") ||
    option.id.startsWith("yelan.passive.adapt_with_ease") || option.id.startsWith("xingqiu.raincutter.c2"))).toBe(false)
  for (const constellation of [1, 2]) {
    const response = await app.inject({ method: "POST", url: "/v1/analysis", payload: {
      ...raidenNationalBuiltinScenario, primary: { ...source, constellation }, teammates: [foreground],
      targetActionId: actionId, externalBuffs: [],
      conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: foreground.buildId }
    } })
    expect(response.statusCode, response.body).toBe(200)
    const events = response.json().evaluation.rotation.events
    expect(events).toHaveLength(constellation === 1 ? 1 : 2)
    expect(events[0].hitCount).toBe(3)
    if (constellation === 2) expect(events[1].hitCount).toBe(1)
  }
})

it("enforces Beidou C1 at the public support endpoint and retains the foreground shield condition", async () => {
  const source = build("Beidou", "WasterGreatsword", 1)
  const recipient = build("Yelan", "HuntersBow", 4)
  const payload = { build: source, metricId: "beidou.constellation.1.sea_beasts_scourge.shield",
    context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
      recipient: { buildId: recipient.buildId, incomingHealingBonus: 0 } } }
  const unlocked = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload })
  expect(unlocked.statusCode, unlocked.body).toBe(200)
  expect(unlocked.json().metric.value).toBeCloseTo(unlocked.json().metric.scalingValue * 0.16)
  expect(unlocked.json().metric.conditions).toContainEqual(expect.objectContaining({ kind: "recipient_on_field", satisfied: true }))
  const locked = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
    payload: { ...payload, build: { ...source, constellation: 0 } } })
  expect(locked.statusCode, locked.body).toBe(400)
  const background = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
    payload: { ...payload, context: { ...payload.context, onFieldBuildId: source.buildId } } })
  expect(background.statusCode, background.body).toBe(200)
  expect(background.json().metric.value).toBe(0)
})
