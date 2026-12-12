import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => db.close())

const weaponByCharacter = {
  Albedo: "DullBlade",
  Diluc: "WasterGreatsword",
  Kaeya: "FavoniusSword",
  Klee: "ApprenticesNotes",
  Nahida: "FavoniusCodex",
  Sucrose: "FavoniusCodex",
  Yelan: "FavoniusWarbow"
} as const

type FixtureCharacterId = keyof typeof weaponByCharacter

function build(characterId: FixtureCharacterId, index = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    buildId: `nahida-a1.${characterId}.${index}`,
    characterId,
    constellation: 0,
    label: `${characterId} 纳西妲 A1 测试配置 ${index}`,
    level: 90,
    ascension: 6,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function withPanelElementalMastery(source: CharacterBuild, target: number): CharacterBuild {
  const base = resolveCoreCombatStats(source, db).elementalMastery
  return {
    ...source,
    artifacts: [{
      id: `${source.buildId}.elemental-mastery`,
      level: 20,
      mainStat: { stat: "elemental_mastery", value: target - base },
      rarity: 5,
      setId: "TestNoArtifactSet",
      slot: "sands",
      substats: []
    }]
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[],
  onFieldBuildId?: string
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    primary,
    teammates,
    targetActionId,
    externalBuffs: [],
    conditions: {
      activeEffectIds: [],
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {})
    }
  }
}

const a1Effect = "nahida.passive.compassion_illuminated.shrine_of_maya.on_field_elemental_mastery"
const sucroseShare = "sucrose.passive.mollis_favonius.elemental_mastery_share"
const albedoMastery = "albedo.passive.homuncular_nature.elemental_mastery_buff"
const albedoFlatMastery = 125
const albedoSkill = "albedo.skill.abiogenesis_solar_isotoma.initial_hit"

describe("Nahida A1 party-highest Elemental Mastery share", () => {
  it("uses the pinned 25% and 250 parameters, requires A1, and reads the highest teammate snapshot", () => {
    expect(db.getCharacterSkillParameter("Nahida", "passive1", 0, 1)).toBeCloseTo(0.25)
    expect(db.getCharacterSkillParameter("Nahida", "passive1", 1, 1)).toBeCloseTo(250)

    const albedo = build("Albedo")
    const highestTeammate = withPanelElementalMastery(build("Kaeya"), 800)
    const nahida = build("Nahida")
    const result = evaluateScenario(scenario(albedo, albedoSkill, [nahida, highestTeammate]), db)
    // Albedo A4 is a fixed team buff, so it belongs in the common pre-share snapshot, including his own.
    const sharedMastery = (800 + albedoFlatMastery) * 0.25
    expect(result.stats.elementalMastery).toBeCloseTo(albedoFlatMastery + sharedMastery)
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: albedoMastery, value: albedoFlatMastery }))
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({
      id: a1Effect,
      sourceId: nahida.buildId,
      target: "elementalMastery",
      value: sharedMastery
    }))

    const beforeA1: CharacterBuild = {
      ...nahida,
      ascension: 0,
      level: 20,
      talents: { normal: 1, skill: 1, burst: 1 },
      weapon: { ...nahida.weapon, ascension: 0, level: 20 }
    }
    const locked = evaluateScenario(scenario(albedo, albedoSkill, [beforeA1, highestTeammate]), db)
    expect(locked.stats.elementalMastery).toBe(albedoFlatMastery)
    expect(locked.appliedEffects.some((effect) => effect.id === a1Effect)).toBe(false)
  })

  it("reaches the 250 cap at 1000 pre-share mastery and remains capped above it", () => {
    const albedo = build("Albedo")
    const nahida = build("Nahida")
    for (const highestMastery of [1_000, 1_200]) {
      const highestTeammate = withPanelElementalMastery(build("Kaeya", highestMastery), highestMastery - albedoFlatMastery)
      const result = evaluateScenario(scenario(albedo, albedoSkill, [nahida, highestTeammate]), db)
      expect(result.stats.elementalMastery).toBeCloseTo(albedoFlatMastery + 250)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: a1Effect, value: 250 }))
    }
  })

  it("applies only to the actual foreground recipient and excludes an off-field action owner", () => {
    const nahida = build("Nahida")
    const highestTeammate = withPanelElementalMastery(build("Kaeya"), 800)
    const foreground = build("Albedo")
    const yelan = build("Yelan")
    const baseline = evaluateScenario(scenario(
      yelan,
      "yelan.burst.exquisite_throw.single_wave",
      [highestTeammate, foreground],
      foreground.buildId
    ), db)
    const background = evaluateScenario(scenario(
      yelan,
      "yelan.burst.exquisite_throw.single_wave",
      [nahida, highestTeammate, foreground],
      foreground.buildId
    ), db)
    expect(background.stats.elementalMastery).toBeCloseTo(baseline.stats.elementalMastery)
    expect(background.appliedEffects.some((effect) => effect.id === a1Effect)).toBe(false)
  })

  it("resolves Nahida and Sucrose shares from one pre-share snapshot without feedback", () => {
    const albedo = withPanelElementalMastery(build("Albedo"), 800)
    const nahida = build("Nahida")
    const sucrose = withPanelElementalMastery(build("Sucrose"), 700)
    const result = evaluateScenario(scenario(albedo, albedoSkill, [nahida, sucrose]), db)
    const ownerPreShare = 800 + albedoFlatMastery
    const nahidaAddition = ownerPreShare * 0.25
    const sucroseAddition = (700 + albedoFlatMastery) * 0.2
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: a1Effect, value: nahidaAddition }))
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: sucroseShare, value: sucroseAddition }))
    expect(result.stats.elementalMastery).toBeCloseTo(ownerPreShare + nahidaAddition + sucroseAddition)
  })

  it("keeps C4 owner's mastery in ordinary hits and the same pre-share source snapshot", () => {
    const recipient = build("Albedo")
    for (const constellation of [3, 4, 6]) for (const enemyCount of [1, 4]) {
      const nahida = { ...build("Nahida"), constellation }
      const bonus = constellation < 4 ? 0 : enemyCount === 1 ? 100 : 160
      const ownScenario = scenario(nahida, "nahida.normal.auto.first_hit", [recipient], nahida.buildId)
      const own = evaluateScenario({ ...ownScenario, conditions: { ...ownScenario.conditions, enemyCount } }, db)
      const c4Effects = own.appliedEffects.filter(effect => effect.id.startsWith("nahida.constellation.4."))
      expect(c4Effects.map(effect => effect.value)).toEqual(bonus ? [bonus] : [])

      const recipientScenario = scenario(recipient, albedoSkill, [nahida], recipient.buildId)
      const shared = evaluateScenario({ ...recipientScenario,
        conditions: { ...recipientScenario.conditions, enemyCount } }, db)
      const beforeShare = resolveCoreCombatStats(nahida, db).elementalMastery + bonus + albedoFlatMastery
      expect(shared.appliedEffects.find(effect => effect.id === a1Effect)?.value).toBeCloseTo(beforeShare * 0.25)
      expect(shared.appliedEffects.some(effect => effect.id.startsWith("nahida.constellation.4."))).toBe(false)
    }
  })

  it("uses the prepared Shrine's Pyro tier, cumulative C1 count and effective C5 Burst level", () => {
    const actionId = "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit"
    const pyroTeammates = [build("Diluc"), build("Klee")]
    const foreground = build("Albedo")
    for (const constellation of [0, 1, 4, 5, 6]) for (const pyroCount of [0, 1, 2]) {
      const nahida = { ...build("Nahida"), constellation }
      const teammates = [foreground, ...pyroTeammates.slice(0, pyroCount)]
      const tier = Math.min(2, pyroCount + Number(constellation >= 1))
      const expected = tier ? db.getCharacterSkillParameter("Nahida", "burst", tier - 1, constellation >= 5 ? 13 : 10) : 0
      for (const onFieldBuildId of [nahida.buildId, foreground.buildId]) {
        const result = evaluateScenario(scenario(nahida, actionId, teammates, onFieldBuildId), db)
        const bonuses = result.appliedEffects.filter(effect => effect.id.includes("shrine_of_maya.pyro_damage_bonus"))
        expect(bonuses.map(effect => effect.value)).toEqual(expected ? [expected] : [])
        expect(result.appliedEffects.some(effect => effect.id === a1Effect)).toBe(onFieldBuildId === nahida.buildId)
      }
    }

    const nahida = { ...build("Nahida"), constellation: 6 }
    const actionIds = ["nahida.normal.auto.first_hit", "nahida.skill.all_schemes_to_know.press"]
    for (const action of actionIds) {
      const result = evaluateScenario(scenario(nahida, action, pyroTeammates, nahida.buildId), db)
      expect(result.appliedEffects.some(effect => effect.id.includes("shrine_of_maya.pyro_damage_bonus"))).toBe(false)
    }
    const c6 = evaluateScenario(scenario(nahida,
      "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit", pyroTeammates, nahida.buildId), db)
    expect(c6.appliedEffects.filter(effect => effect.id.includes("shrine_of_maya.pyro_damage_bonus")))
      .toHaveLength(1)
    expect(() => evaluateScenario(scenario(nahida,
      "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit", [foreground], foreground.buildId), db))
      .toThrow(/前后台要求冲突/)
    const other = evaluateScenario(scenario(foreground, albedoSkill, [nahida, ...pyroTeammates], foreground.buildId), db)
    expect(other.appliedEffects.some(effect => effect.id.includes("shrine_of_maya.pyro_damage_bonus"))).toBe(false)
  })
})
