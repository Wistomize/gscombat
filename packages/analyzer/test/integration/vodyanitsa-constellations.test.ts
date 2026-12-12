import { fileURLToPath } from "node:url"
import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  raidenNationalBuiltinScenario,
  xianglingNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(fileURLToPath(
  new URL("../../../game-data/snapshots/7.1/game-data.sqlite", import.meta.url)
))
afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(xianglingNationalBuiltinBuild),
    artifacts: [],
    buildId: `vodyanitsa-review.${characterId}`,
    characterId,
    constellation,
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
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
    gameDataVersion: "7.1",
    primary,
    targetActionId,
    teammates
  }
}

function doubleTone(result: ReturnType<typeof evaluateScenario>) {
  return result.appliedEffects.filter((effect) =>
    effect.id.startsWith("vodyanitsa.constellation.2.") && effect.target === "critDamage" && effect.value > 0)
}

describe("Vodyanitsa cumulative constellation ownership", () => {
  it("owns all six ranks without adding rotation-derived metrics", () => {
    const coverage = getCharacterCombatDefinition("Vodyanitsa")!
    expect(coverage.constellations?.map((entry) => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.metrics?.map((metric) => metric.id).sort()).toEqual([
      "vodyanitsa.burst.finale.hydro",
      "vodyanitsa.passive.song.hydro-cryo.addition",
      "vodyanitsa.passive.song.stellar.addition",
      "vodyanitsa.skill.distant_song.heal",
      "vodyanitsa.skill.spring_horn.hydro"
    ])
  })

  it("keeps C2 foreground and C6 background double-tone branches mutually exclusive", () => {
    const kokomi = build("SangonomiyaKokomi", "HymnOfTheMaelstrom")
    const c2 = build("Vodyanitsa", "HymnOfTheMaelstrom", 2)
    const ordinaryForeground = evaluateScenario(scenario(
      kokomi,
      "sangonomiya_kokomi.normal.auto.first_hit",
      [c2],
      kokomi.buildId
    ), gameData)
    expect(doubleTone(ordinaryForeground)).toEqual([
      expect.objectContaining({ id: "vodyanitsa.constellation.2.false.false.hydro-cryo", value: 0.5 })
    ])

    const vesna = build("Vesna", "BeyondTheChrysalis")
    const kaeya = build("Kaeya", "FavoniusSword")
    const furina = build("Furina", "FavoniusSword")
    const stellarForeground = evaluateScenario(scenario(
      vesna,
      "vesna.burst.spirit_blades.stellar_swirl",
      [c2, kaeya, furina],
      vesna.buildId
    ), gameData)
    expect(doubleTone(stellarForeground)).toEqual([
      expect.objectContaining({ id: "vodyanitsa.constellation.2.false.true.stellar", value: 0.6 })
    ])

    const c6 = build("Vodyanitsa", "HymnOfTheMaelstrom", 6)
    const backgroundHydro = evaluateScenario(scenario(
      furina,
      "furina.skill.salon_solitaire.mademoiselle_crabaletta.single_hit",
      [c6, kaeya],
      kaeya.buildId
    ), gameData)
    expect(doubleTone(backgroundHydro)).toEqual([
      expect.objectContaining({ id: "vodyanitsa.constellation.2.true.false.hydro-cryo", value: 0.5 })
    ])
    expect(backgroundHydro.appliedEffects).toContainEqual(expect.objectContaining({
      id: "vodyanitsa.constellation.6.hydro-cryo",
      value: 0.6
    }))
  })
})
