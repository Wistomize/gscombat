import { raidenNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())
const group = "traveler.anemo.gust_surge.absorption"
const traveler: CharacterBuild = { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [],
  buildId: "options.Traveler", characterId: "Traveler", constellation: 6,
  variant: { kind: "traveler", element: "anemo", gender: "female" },
  weapon: { weaponId: "DullBlade", level: 70, ascension: 4, refinement: 1 } }
const { variant: _variant, ...ordinaryBuild } = traveler
const pyro: CharacterBuild = { ...ordinaryBuild, buildId: "options.Diluc", characterId: "Diluc", constellation: 0,
  weapon: { ...traveler.weapon, weaponId: "WasterGreatsword" } }
const hydro: CharacterBuild = { ...ordinaryBuild, buildId: "options.Xingqiu", characterId: "Xingqiu", constellation: 0 }

it("only asks for Anemo C6 absorption when multiple elements are eligible and never offers a none option", async () => {
  const options = async (primary: CharacterBuild, teammates: CharacterBuild[]) => {
    const response = await app.inject({ method: "POST", url: "/v1/action-effect-options", body: {
      actionId: primary.characterId === "Traveler" ? "traveler.anemo.skill.palm_vortex.initial_gust"
        : "diluc.skill.searing_onslaught.third_hit.no_reaction", primary, teammates,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId }
    } })
    expect(response.statusCode, response.body).toBe(200)
    return response.json().options.filter((entry: { exclusiveGroup?: string }) => entry.exclusiveGroup === group)
  }
  expect(await options(traveler, [])).toEqual([])
  expect(await options(pyro, [traveler])).toEqual([])
  expect(await options(pyro, [{ ...traveler, constellation: 5 }, hydro])).toEqual([])
  expect(await options(pyro, [{ ...traveler, variant: { kind: "traveler", element: "geo", gender: "female" } }, hydro]))
    .toEqual([])
  for (const choices of [await options(pyro, [traveler, hydro]), await options(traveler, [pyro, hydro])]) {
    expect(choices.map((entry: { exclusiveVariant: string }) => entry.exclusiveVariant).sort()).toEqual(["hydro", "pyro"])
    expect(choices.every((entry: { selectionMode: string }) => entry.selectionMode === "required")).toBe(true)
  }
})

it("offers Dendro C6 Hydro/Electro only when both are eligible, independently of the selected damage element", async () => {
  const source: CharacterBuild = { ...traveler, variant: { kind: "traveler", element: "dendro", gender: "female" } }
  const electro: CharacterBuild = { ...ordinaryBuild, buildId: "options.Lisa", characterId: "Lisa", constellation: 0,
    weapon: { ...traveler.weapon, weaponId: "ApprenticesNotes" } }
  const options = async (teammates: CharacterBuild[]) => {
    const response = await app.inject({ method: "POST", url: "/v1/action-effect-options", body: {
      actionId: "diluc.skill.searing_onslaught.third_hit.no_reaction", primary: pyro, teammates,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: pyro.buildId }
    } })
    expect(response.statusCode, response.body).toBe(200)
    return response.json().options.filter((entry: { exclusiveGroup?: string }) =>
      entry.exclusiveGroup === "traveler-dendro-c6-lamp-transformation")
  }
  expect(await options([source])).toEqual([])
  expect(await options([source, hydro])).toEqual([])
  expect(await options([source, electro])).toEqual([])
  expect(await options([{ ...source, constellation: 5 }, hydro, electro])).toEqual([])
  expect(await options([{ ...source, ascension: 0, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }, hydro, electro]))
    .toEqual([])
  const choices = await options([source, hydro, electro])
  expect(choices.map((entry: { exclusiveVariant: string }) => entry.exclusiveVariant).sort()).toEqual(["electro", "hydro"])
  expect(choices.every((entry: { selectionMode: string }) => entry.selectionMode === "required")).toBe(true)
})
