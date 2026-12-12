import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  getCombatActionDefinition,
  raidenNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../src/evaluators/source-stats.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const c6BaseSpecialReactionBonusId =
  "aino.constellation.6.bursts_and_bonds.reaction_window.lunar_charged_lunar_bloom_damage_bonus"
const c6FullMoonsignSpecialReactionBonusId =
  "aino.constellation.6.bursts_and_bonds.ascendant_gleam.lunar_charged_lunar_bloom_damage_bonus"
const c1EffectIds = [
  "aino.constellation.1.balance_of_ash_and_field.self.elemental_mastery",
  "aino.constellation.1.balance_of_ash_and_field.nearby_on_field_teammate.elemental_mastery"
] as const

afterAll(() => gameData.close())

function build(characterId: "Aino" | "Bennett" | "Columbina" | "Xiangling", constellation = 0): CharacterBuild {
  const weaponId = characterId === "Aino" ? "FavoniusGreatsword"
    : characterId === "Bennett" ? "DullBlade"
      : characterId === "Columbina" ? "FavoniusCodex" : "FavoniusLance"
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `aino-constellations.${characterId}.c${constellation}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function elementalMasteryByCharacter(
  sourceConstellation: number,
  onFieldCharacter: "Bennett" | null,
  activeEffectIds: readonly string[] = []
): Readonly<Record<"Aino" | "Bennett" | "Columbina" | "Xiangling", number>> {
  const party = [build("Aino", sourceConstellation), build("Bennett"), build("Columbina"), build("Xiangling")] as const
  const [source, bennett, columbina, xiangling] = party
  const action = getCombatActionDefinition("aino.burst.precision_hydronic_cooler.water_ball")
  if (!action) throw new Error("Missing Aino burst fixture")
  const snapshots = resolveScenarioSourceStatMaps({
    action,
    activeEffectIds,
    buffs: [],
    enemyCount: 1,
    fieldContext: {
      actionOwnerBuildId: source.buildId,
      onFieldBuildId: onFieldCharacter === "Bennett" ? bennett.buildId : null
    },
    gameData,
    primary: source,
    teammates: [bennett, columbina, xiangling]
  }).sourceFinalElementalMasteryByBuildId
  return Object.fromEntries(party.map((member) => {
    const value = snapshots.get(member.buildId)
    if (value === undefined) throw new Error(`Missing EM snapshot for ${member.buildId}`)
    return [member.characterId, value]
  })) as Record<"Aino" | "Bennett" | "Columbina" | "Xiangling", number>
}

function lunarBloomEffects(sourceConstellation: number, onFieldBuildId: string | null) {
  const primary = build("Columbina")
  const source = build("Aino", sourceConstellation)
  const bennett = build("Bennett")
  const action = getCombatActionDefinition("columbina.skill.eternal_tides.gravity_interference.lunar_bloom")
  if (!action) throw new Error("Missing Columbina Lunar-Bloom fixture")
  return resolveCombatActionEffects({
    action,
    activeEffectIds: [],
    baseEnergyRecharge: 1,
    candidateSpecialReactionKinds: ["lunar_bloom"],
    enemyCount: 1,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
    gameData,
    moonsignLevel: "ascendant_gleam",
    primary,
    teammates: [source, bennett]
  })
}

describe("Aino cumulative constellations", () => {
  it("owns all six ranks with prepared C1 effects and cumulative talent levels", () => {
    const coverage = getCharacterCombatDefinition("Aino")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit).toMatchObject({ complete: true, errors: [], pending: [] })
    expect(coverage.talentLevelConstellationBonuses).toEqual([
      { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 },
      { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
    ])
    expect(coverage.actionEffects?.filter((effect) => effect.id.startsWith("aino.constellation.1.")))
      .toHaveLength(2)
  })

  it("prepares C1 automatically for Aino and only the actual foreground teammate without double-counting legacy IDs", () => {
    const c0 = elementalMasteryByCharacter(0, "Bennett")
    const c1 = elementalMasteryByCharacter(1, "Bennett")
    const c1WithLegacySelections = elementalMasteryByCharacter(1, "Bennett", [...c1EffectIds])
    const c1UnknownForeground = elementalMasteryByCharacter(1, null)
    const delta = (actual: typeof c1, baseline: typeof c0) => Object.fromEntries(
      Object.keys(actual).map((characterId) => [characterId,
        actual[characterId as keyof typeof actual] - baseline[characterId as keyof typeof baseline]])
    )

    expect(delta(c0, c0)).toEqual({ Aino: 0, Bennett: 0, Columbina: 0, Xiangling: 0 })
    expect(delta(c1, c0)).toEqual({ Aino: 80, Bennett: 80, Columbina: 0, Xiangling: 0 })
    expect(delta(c1WithLegacySelections, c0)).toEqual({ Aino: 80, Bennett: 80, Columbina: 0, Xiangling: 0 })
    expect(delta(c1UnknownForeground, c0)).toEqual({ Aino: 80, Bennett: 0, Columbina: 0, Xiangling: 0 })
  })

  it("automatically gives the prepared C6 reaction window only to the actual foreground recipient", () => {
    const primary = build("Columbina")
    const c5 = lunarBloomEffects(5, primary.buildId)
    const c6Foreground = lunarBloomEffects(6, primary.buildId)
    const c6Background = lunarBloomEffects(6, build("Bennett").buildId)
    const ids = [c6BaseSpecialReactionBonusId, c6FullMoonsignSpecialReactionBonusId]

    expect(c5.appliedEffects.filter((effect) => ids.includes(effect.id))).toEqual([])
    expect(c6Foreground.appliedEffects.filter((effect) => ids.includes(effect.id))).toEqual([
      expect.objectContaining({ id: c6BaseSpecialReactionBonusId, target: "specialReactionDamageBonus", value: 0.15 }),
      expect.objectContaining({ id: c6FullMoonsignSpecialReactionBonusId, target: "specialReactionDamageBonus", value: 0.2 })
    ])
    expect(c6Background.appliedEffects.filter((effect) => ids.includes(effect.id))).toEqual([])
  })
})
