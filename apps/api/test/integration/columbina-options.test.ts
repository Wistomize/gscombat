import { raidenNationalBuiltinBuild } from "@gscombat/content"
import { afterAll, expect, it } from "vitest"
import { buildApp } from "../../src/app.js"

const app = buildApp()
afterAll(() => app.close())
const actionId = "columbina.skill.eternal_tides.gravity_interference.lunar_charged"
const shieldId = "columbina.constellation.1.rain_sea_shield"
const group = "columbina.gravity_interference.primary_lunar_reaction"
const source = { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [],
  buildId: "options.Columbina", characterId: "Columbina", constellation: 2,
  weapon: { weaponId: "ApprenticesNotes", level: 70, ascension: 4, refinement: 1 } }
const electro = { ...source, buildId: "options.Ineffa", characterId: "Ineffa", constellation: 0,
  weapon: { ...source.weapon, weaponId: "BeginnersProtector" } }
const geo = { ...source, buildId: "options.Linnea", characterId: "Linnea", constellation: 0,
  weapon: { ...source.weapon, weaponId: "HuntersBow" } }

it("projects one shared C1-plus lunar choice for damage and support, and auto-selects unique branches", async () => {
  const options = async (constellation: number, teammates: typeof source[], support = false) => {
    const response = await app.inject({ method: "POST", url: "/v1/action-effect-options", body: {
      actionId: support ? shieldId : actionId, ...(support ? { supportMetricId: shieldId } : {}),
      primary: { ...source, constellation }, teammates,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: source.buildId }
    } })
    expect(response.statusCode).toBe(200)
    return response.json().options.filter((entry: { exclusiveGroup?: string }) => entry.exclusiveGroup === group)
  }
  for (const constellation of [1, 2, 6]) {
    const choices = await options(constellation, [electro, geo])
    expect(choices).toHaveLength(2)
    expect(choices.map((entry: { exclusiveVariant: string }) => entry.exclusiveVariant).sort())
      .toEqual(["lunar_charged", "lunar_crystallize"])
    expect(choices.every((entry: { selectionMode: string }) => entry.selectionMode === "required")).toBe(true)
    const supportChoices = await options(constellation, [electro, geo], true)
    expect(supportChoices.map((entry: { id: string }) => entry.id).sort())
      .toEqual(choices.map((entry: { id: string }) => entry.id).sort())
    expect(await options(constellation, [electro])).toEqual([])
    expect(await options(constellation, [geo], true)).toEqual([])
  }
  expect(await options(0, [electro, geo])).toEqual([])
})
