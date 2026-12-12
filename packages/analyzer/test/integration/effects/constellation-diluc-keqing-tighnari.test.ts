import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const dilucE = "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize"
const dilucQ = "diluc.burst.dawn.initial_slash"
const dilucC4 = "diluc.constellation.4.flowing_flame.searing_onslaught.next_hit.damage_bonus"
const dilucA4 = "diluc.passive.blessing_of_phoenix.pyro_damage_bonus"
const keqingE = "keqing.skill.stellar_restoration.recast_slash"
const keqingQ = "keqing.burst.starward_sword.initial_hit"
const keqingC4 = "keqing.constellation.4.attunement.electro_reaction.attack_percent"
const keqingC6 = "keqing.constellation.6.tenacious_star.full_stacks.electro_damage_bonus"
const keqingCR = "keqing.passive.aristocratic_dignity.crit_rate"
const keqingER = "keqing.passive.aristocratic_dignity.energy_recharge"
const tighnariQ = "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft"
const tighnariArrow = "tighnari.normal.wreath_arrow.single_hit.spread"
const tighnariExtra = "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread"
const tighnariA1 = "tighnari.passive.keen_sight.prepared.elemental_mastery"
const tighnariC4 = "tighnari.constellation.4.withering_glimpsed.party_elemental_mastery"
const tighnariReaction = "tighnari.constellation.4.withering_glimpsed.reaction_party_elemental_mastery"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch15.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

describe("batch 15 prepared self stats, party mastery and cumulative ownership", () => {
  it("owns six ranks and keeps existing C6 metrics gated without adding independent damage", () => {
    for (const id of ["Diluc", "Keqing", "Tighnari"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    }
    expect(getCharacterCombatCoverage("Keqing")!.metrics).toHaveLength(1)
    expect(getCharacterCombatCoverage("Tighnari")!.metrics).toHaveLength(3)
    expect(() => evaluateCombatMetric({ build: build("Tighnari", "HuntersBow", 5), metricId: tighnariExtra, gameData: db })).toThrow()
  })

  it("prepares Diluc C4 only on third hits and A4 only on eligible post-burst Pyro damage", () => {
    const diluc = build("Diluc", "WasterGreatsword", 6)
    for (const id of [dilucE, "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt",
      "diluc.skill.searing_onslaught.third_hit.no_reaction"]) {
      const result = evaluateScenario(scenario(diluc, id), db)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: dilucC4, value: 0.4 }))
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: dilucA4, value: 0.2 }))
      expect(evaluateScenario(scenario(diluc, id, [], [dilucC4]), db).actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
    }
    for (const id of ["diluc.skill.searing_onslaught.first_hit", dilucQ]) {
      expect(evaluateScenario(scenario(diluc, id), db).appliedEffects.some(effect => effect.id === dilucC4)).toBe(false)
    }
    for (const id of [dilucQ, "diluc.normal.auto.first_hit",
      "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit"]) {
      expect(evaluateScenario(scenario(diluc, id), db).appliedEffects.some(effect => effect.id === dilucA4)).toBe(false)
    }
    expect(evaluateScenario(scenario({ ...diluc, constellation: 3 }, dilucE), db).appliedEffects
      .some(effect => effect.id === dilucC4)).toBe(false)
    expect(evaluateScenario(scenario({ ...diluc, level: 60, ascension: 3 }, dilucE), db).appliedEffects
      .some(effect => effect.id === dilucA4)).toBe(false)
  })

  it("prepares Keqing self A4/C6 and qualifies C4 from her Electro reactions, not allies' reactions", () => {
    const keqing = build("Keqing", "DullBlade", 6)
    for (const id of [keqingE, keqingQ]) {
      const result = evaluateScenario(scenario(keqing, id), db)
      for (const [effectId, value] of [[keqingCR, 0.15], [keqingER, 0.15], [keqingC6, 0.24]] as const) {
        expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: effectId, value }))
      }
      expect(result.appliedEffects.some(effect => effect.id === keqingC4)).toBe(false)
    }
    for (const [characterId, weaponId, ready] of [["Kaeya", "DullBlade", true], ["Barbara", "ApprenticesNotes", true],
      ["Amber", "HuntersBow", true], ["Tighnari", "HuntersBow", true], ["Lisa", "ApprenticesNotes", false],
      ["Ningguang", "ApprenticesNotes", false], ["Jean", "DullBlade", false]] as const) {
      const teammate = build(characterId, weaponId)
      for (const constellation of [3, 4, 6]) {
        const current = { ...keqing, constellation }
        const result = evaluateScenario(scenario(current, keqingE, [teammate]), db)
        expect(result.appliedEffects.filter(effect => effect.id === keqingC4))
          .toEqual(ready && constellation >= 4 ? [expect.objectContaining({ value: 0.25 })] : [])
        expect(evaluateScenario(scenario(current, keqingE, [teammate], [keqingC4, keqingC6]), db).actionExpectedDamage)
          .toBeCloseTo(result.actionExpectedDamage)
      }
    }
    const young = evaluateScenario(scenario({ ...keqing, level: 60, ascension: 3 }, keqingE), db)
    expect(young.appliedEffects.some(effect => [keqingCR, keqingER].includes(effect.id))).toBe(false)
  })

  it("keeps self bonuses off allies while retaining panel crit and recharge on background sources", () => {
    const keqing = build("Keqing", "DullBlade", 6)
    const diluc = build("Diluc", "WasterGreatsword", 6)
    const rosaria = build("Rosaria", "BeginnersProtector")
    const action = getCombatActionDefinition(keqingE)!
    for (const onFieldBuildId of [keqing.buildId, rosaria.buildId, null]) {
      const fieldContext = { actionOwnerBuildId: keqing.buildId, onFieldBuildId }
      const stats = resolveScenarioSourceStatMaps({ action, primary: keqing, teammates: [diluc, rosaria], activeEffectIds: [],
        buffs: [], enemyCount: 1, gameData: db, fieldContext })
      const result = resolveCombatActionEffects({ action, primary: keqing, teammates: [diluc, rosaria], activeEffectIds: [],
        baseEnergyRecharge: 1, enemyCount: 1, gameData: db, fieldContext, ...stats })
      expect(result.appliedEffects.filter(effect => effect.id === keqingER)).toEqual([expect.objectContaining({ value: 0.15 })])
      expect(stats.sourcePanelCritRateByBuildId.get(keqing.buildId)).toBeCloseTo(resolveCoreCombatStats(keqing, db).critRate + 0.15)
      expect(result.appliedEffects.some(effect => effect.id.startsWith("diluc."))).toBe(false)
    }
    const ally = evaluateScenario(scenario(rosaria, "rosaria.skill.ravaging_confession.second_hit", [keqing, diluc]), db)
    expect(ally.appliedEffects.some(effect => effect.id.startsWith("keqing.") || effect.id.startsWith("diluc."))).toBe(false)
  })

  it("gives Tighnari C4 to every party source and adds its second half only for his reachable Dendro reactions", () => {
    const tighnari = build("Tighnari", "HuntersBow", 6)
    for (const [id, weaponId, total] of [["Amber", "HuntersBow", 120], ["Barbara", "ApprenticesNotes", 120],
      ["Lisa", "ApprenticesNotes", 120], ["Kaeya", "DullBlade", 60], ["Jean", "DullBlade", 60],
      ["Ningguang", "ApprenticesNotes", 60]] as const) {
      const teammate = build(id, weaponId)
      const action = getCombatActionDefinition(tighnariQ)!
      for (const onFieldBuildId of [tighnari.buildId, teammate.buildId, null]) {
        const fieldContext = { actionOwnerBuildId: tighnari.buildId, onFieldBuildId }
        const stats = resolveScenarioSourceStatMaps({ action, primary: tighnari, teammates: [teammate], activeEffectIds: [],
          buffs: [], enemyCount: 1, gameData: db, fieldContext })
        expect(stats.sourceFinalElementalMasteryByBuildId.get(teammate.buildId))
          .toBeCloseTo(resolveCoreCombatStats(teammate, db).elementalMastery + total)
        expect(stats.sourceFinalElementalMasteryByBuildId.get(tighnari.buildId))
          .toBeCloseTo(resolveCoreCombatStats(tighnari, db).elementalMastery + total + 50)
      }
      const result = evaluateScenario(scenario(tighnari, tighnariQ, [teammate]), db)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: tighnariC4, value: 60 }))
      expect(result.appliedEffects.some(effect => effect.id === tighnariReaction)).toBe(total === 120)
      expect(result.rotation.events).toHaveLength(1)
    }
    const c3 = evaluateScenario(scenario({ ...tighnari, constellation: 3 }, tighnariQ), db)
    expect(c3.appliedEffects.some(effect => [tighnariC4, tighnariReaction].includes(effect.id))).toBe(false)
  })

  it("uses prepared A1/C4 mastery in A4, excludes E initial, and keeps C1 out of panel shares", () => {
    const tighnari = build("Tighnari", "HuntersBow", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    const rosaria = build("Rosaria", "BeginnersProtector")
    for (const id of [tighnariArrow, tighnariExtra, tighnariQ]) {
      const result = evaluateScenario(scenario(tighnari, id, [lisa]), db)
      expect(result.stats.elementalMastery).toBeCloseTo(resolveCoreCombatStats(tighnari, db).elementalMastery + 170)
      const withoutReaction = evaluateScenario(scenario(tighnari, id), db)
      const bonus = result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus")
      const baselineBonus = withoutReaction.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus")
      if (bonus?.kind !== "damage_bonus" || baselineBonus?.kind !== "damage_bonus") throw new Error("Missing damage bonus trace")
      expect(bonus.bonus - baselineBonus.bonus).toBeCloseTo(
        Math.min(result.stats.elementalMastery * 0.0006, 0.6)
        - Math.min(withoutReaction.stats.elementalMastery * 0.0006, 0.6))
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: tighnariA1, value: 50 }))
      expect(result.rotation.events).toHaveLength(1)
    }
    const mine = evaluateScenario(scenario(tighnari, "tighnari.skill.vijnana_phala_mine.initial_hit", [lisa]), db)
    expect(mine.appliedEffects.some(effect => effect.id === tighnariA1)).toBe(false)
    const young = evaluateScenario(scenario({ ...tighnari, level: 20, ascension: 0 }, tighnariArrow, [lisa]), db)
    expect(young.appliedEffects.some(effect => effect.id === tighnariA1)).toBe(false)
    const stats = resolveScenarioSourceStatMaps({ action: getCombatActionDefinition(tighnariArrow)!, primary: tighnari,
      teammates: [rosaria], activeEffectIds: [], buffs: [], enemyCount: 1, gameData: db,
      fieldContext: { actionOwnerBuildId: tighnari.buildId, onFieldBuildId: tighnari.buildId } })
    expect(stats.sourcePanelCritRateByBuildId.get(tighnari.buildId)).toBeCloseTo(resolveCoreCombatStats(tighnari, db).critRate)
    const comparable = { ...tighnari, weapon: { ...tighnari.weapon, weaponId: "RavenBow" } }
    expect(analyzeWeaponComparison(scenario(comparable, tighnariArrow, [lisa]), db, "RavenBow", 1).weapon.expectedDamage)
      .toBeCloseTo(evaluateScenario(scenario(comparable, tighnariArrow, [lisa]), db).actionExpectedDamage)
  })

  it("hides automatic effects while preserving optional Diluc states and Tighnari's field choice", () => {
    for (const [actionId, weaponType, automaticIds, optionalId] of [
      [dilucE, "claymore", [dilucC4], "diluc.constellation.1.conviction.enemy_above_half_health.damage_bonus"],
      [keqingE, "sword", [keqingC4, keqingC6], undefined],
      [tighnariArrow, "bow", [tighnariC4, tighnariReaction], "tighnari.constellation.2.known_by_the_stem.dendro_field.damage_bonus"]
    ] as const) {
      const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(actionId)!, weaponType)
      expect(options.some(option => (automaticIds as readonly string[]).includes(option.id))).toBe(false)
      if (optionalId) expect(options.some(option => option.id === optionalId)).toBe(true)
    }
  })
})
