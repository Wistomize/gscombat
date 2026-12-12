import { raidenNationalBuiltinBuild } from "@gscombat/content"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())
const actionId = "wanderer.burst.kyougen_five_ceremonial_plays.five_hits"
const primary = { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [],
  buildId: "options.Wanderer", characterId: "Wanderer", constellation: 4,
  weapon: { weaponId: "ApprenticesNotes", level: 70, ascension: 4, refinement: 1 } }
const hydro = { ...primary, characterId: "Barbara", buildId: "options.Barbara", constellation: 0 }
const pyro = { ...hydro, characterId: "Bennett", buildId: "options.Bennett", weapon: { ...hydro.weapon, weaponId: "DullBlade" } }

it("only offers eligible optional C4 elements and keeps the new burst in the public action catalog", async () => {
  const options = async (constellation: number, teammates: typeof primary[], ascension = 6) => {
    const response = await app.inject({ method: "POST", url: "/v1/action-effect-options", body: {
      actionId, primary: { ...primary, constellation, ascension, level: ascension === 0 ? 20 : 90,
        talents: { normal: 1, skill: 1, burst: 1 } }, teammates,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId }
    } })
    expect(response.statusCode).toBe(200)
    return response.json().options.filter((entry: { exclusiveGroup?: string }) => entry.exclusiveGroup === "wanderer.c4.extra_absorption")
  }
  for (const constellation of [4, 5, 6]) {
    const choices = await options(constellation, [hydro, pyro])
    expect(choices.map((entry: { exclusiveVariant: string }) => entry.exclusiveVariant)).toEqual(["electro", "cryo"])
    expect(choices.every((entry: { selectionMode: string }) => entry.selectionMode === "optional")).toBe(true)
    expect((await options(constellation, [hydro])).map((entry: { exclusiveVariant: string }) => entry.exclusiveVariant))
      .toEqual(["pyro", "electro", "cryo"])
  }
  expect(await options(3, [hydro])).toEqual([])
  expect(await options(4, [])).toEqual([])
  expect(await options(4, [hydro], 0)).toEqual([])
})
