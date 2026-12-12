import { raidenNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `source-option.${characterId}`,
    artifacts: [], constellation, weapon: { weaponId, refinement: 1, level: 70, ascension: 4 } }
}

it("offers one healing window only for Sigewinne's unlocked C6 burst", async () => {
  const burst = "sigewinne.burst.super_saturated_syringing.single_spout"
  const heal = "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal"
  const shield = "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield"
  for (const [constellation, actionId] of [[6, burst], [5, burst], [6, heal], [6, shield]] as const) {
    const response = await app.inject({ method: "POST", url: "/v1/action-effect-options", payload: {
      primary: build("Sigewinne", "HuntersBow", constellation), teammates: [], actionId,
      ...(actionId === burst ? {} : { supportMetricId: actionId })
    } })
    expect(response.statusCode, response.body).toBe(200)
    const { options } = response.json<{ options: { id: string; label: string }[] }>()
    expect(options.filter(option => option.id.startsWith("sigewinne.constellation.6.")).map(option => option.label))
      .toEqual(constellation === 6 && actionId === burst ? ["过去 15 秒内已进行治疗"] : [])
  }
})

it("exposes source preparation to teammates and one C2 field option beyond melee infusion actions", async () => {
  const rosaria = build("Rosaria", "BeginnersProtector")
  const chongyun = build("Chongyun", "WasterGreatsword", 2)
  for (const [primary, actionId] of [
    [build("Fischl", "HuntersBow"), "fischl.skill.nightrider.oz.level_one_bolt"],
    [build("KamisatoAyaka", "DullBlade"), "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting"]
  ] as const) {
    for (const constellation of [1, 2]) {
      const response = await app.inject({ method: "POST", url: "/v1/action-effect-options",
        payload: { actionId, primary, teammates: [rosaria, { ...chongyun, constellation }] } })
      expect(response.statusCode, response.body).toBe(200)
      const { options } = response.json<{ options: { id: string }[] }>()
      expect(options.filter(option => option.id === "chongyun.skill.chonghuas_frost_field")).toHaveLength(constellation >= 2 ? 1 : 0)
      expect(options.filter(option => option.id === "rosaria.passive.regina_probationum.backstrike.crit_rate")).toHaveLength(1)
      expect(options.some(option => option.id === "rosaria.passive.shadow_samaritan.party_crit_rate")).toBe(false)
    }
  }
})
