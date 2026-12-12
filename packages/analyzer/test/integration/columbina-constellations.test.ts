import { auditCombatConstellations, getCharacterCombatDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { describeExclusiveEffectOptions, normalizeScenarioEffectSelections } from "../../src/effects/effect-selection.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"
import { resolveTeamState } from "../../src/scenario/team-state.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const charged = "columbina.skill.eternal_tides.gravity_interference.lunar_charged"
const shield = "columbina.constellation.1.rain_sea_shield"
const branch = (kind: string) => `columbina.constellation.1.gravity_branch.${kind}`
const weapons = { Columbina: "ApprenticesNotes", Ineffa: "BeginnersProtector", Fischl: "HuntersBow", Xingqiu: "DullBlade", Nahida: "ApprenticesNotes", Linnea: "HuntersBow", Zibai: "DullBlade", Zhongli: "BeginnersProtector" } as const
function build(characterId: keyof typeof weapons, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [], ascension: 6,
    buildId: `columbina-review.${characterId}`, characterId, constellation, level: 90,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: weapons[characterId], level: 70, ascension: 4, refinement: 1 } }
}
function scenario(primary: CharacterBuild, teammates: CharacterBuild[], targetActionId = charged,
  activeEffectIds: string[] = [], onFieldBuildId = primary.buildId): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

describe("Columbina cumulative constellation semantics", () => {
  it("owns six cumulative ranks and keeps three Gravity metrics independently of party composition", () => {
    const coverage = getCharacterCombatDefinition("Columbina")!
    expect(coverage.constellations?.map(definition => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(audit).toMatchObject({ complete: true, errors: [], pending: [] })
    expect(coverage.metrics?.filter(metric => metric.kind === "damage")).toHaveLength(3)
    const source = build("Columbina", 6)
    for (const kind of ["lunar_charged", "lunar_bloom", "lunar_crystallize"]) {
      const action = `columbina.skill.eternal_tides.gravity_interference.${kind}`
      const result = evaluateScenario(scenario(source, [], action), gameData)
      expect(result.appliedEffects.filter(effect => effect.target === "specialReactionElevation")
        .reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(0.2)
      expect(result.appliedEffects.find(effect => effect.id.includes("radiant_moon.hp_percent"))?.value).toBe(0.4)
      expect(result.appliedEffects.find(effect => effect.id === `columbina.constellation.4.gravity_interference.${kind}.flat_damage_addition`)?.value)
        .toBeCloseTo(result.stats.effectiveHp * (kind === "lunar_bloom" ? 0.025 : 0.125))
      const parameterIndex = kind === "lunar_charged" ? 2 : kind === "lunar_bloom" ? 3 : 4
      expect(result.rotation.events[0]?.trace.find(entry => entry.kind === "special_reaction" && entry.stage === "base_damage"))
        .toMatchObject({ formula: { value: result.stats.effectiveHp * gameData.getCharacterSkillParameter("Columbina", "skill", parameterIndex, 13)! } })
      expect(result.appliedEffects.find(effect => effect.id === "columbina.burst.lunar_domain.lunar_reaction_damage_bonus")?.value)
        .toBeCloseTo(gameData.getCharacterSkillParameter("Columbina", "burst", 1, 13)!)
      expect(result.actionExpectedDamage).toBeGreaterThan(0)
    }
  })

  it("shares C1's sole automatic or explicit mixed-party branch without unlocking C2 early", () => {
    const source = build("Columbina", 2)
    const electro = build("Ineffa")
    const unique = scenario(source, [electro])
    const normalize = (input: EvaluationScenario) => normalizeScenarioEffectSelections(input, gameData,
      resolveTeamState(input.primary, input.teammates, gameData))
    expect(normalize(unique).conditions.activeEffectIds).toContain(branch("lunar_charged"))
    const mixed = scenario(source, [electro, build("Nahida"), build("Linnea")])
    expect(describeExclusiveEffectOptions(mixed, gameData, resolveTeamState(mixed.primary, mixed.teammates, gameData))[0]?.options)
      .toHaveLength(3)
    expect(() => normalize(mixed)).toThrow("请选择一种")
    const chosen = normalize({ ...mixed, conditions: { ...mixed.conditions, activeEffectIds: [branch("lunar_bloom")] } })
    expect(chosen.conditions.activeEffectIds).toContain(branch("lunar_bloom"))
    expect(chosen.conditions.activeEffectIds).not.toContain(branch("lunar_charged"))
    expect(() => normalize({ ...unique, conditions: { ...unique.conditions, activeEffectIds: [branch("lunar_bloom")] } }))
      .toThrow("所选准备条件不满足")
    const c1 = { ...mixed, primary: { ...source, constellation: 1 } }
    expect(() => evaluateScenario(c1, gameData)).toThrow("请选择一种")
    const c1Selected = evaluateScenario({ ...c1, conditions: { ...c1.conditions, activeEffectIds: [branch("lunar_charged")] } }, gameData)
    expect(c1Selected.appliedEffects.some(effect => effect.id.startsWith("columbina.constellation.2."))).toBe(false)
    expect(() => evaluateScenario({ ...mixed, primary: { ...source, constellation: 0 } }, gameData)).not.toThrow()
  })

  it("applies prepared C6 crit damage to foreground and background teammates, but not unavailable lunar elements", () => {
    const source = build("Columbina", 6)
    const electro = build("Ineffa")
    const fischl = build("Fischl")
    const hydro = build("Xingqiu")
    const background = evaluateScenario(scenario(fischl, [source, electro, hydro],
      "fischl.skill.nightrider.oz.level_one_bolt", [], hydro.buildId), gameData)
    expect(background.appliedEffects.filter(effect => effect.id === "columbina.constellation.6.gravity_interference.electro.crit_damage"))
      .toEqual([expect.objectContaining({ value: 0.8 })])
    const mixed = [source, electro, build("Linnea")]
    const foreground = evaluateScenario(scenario(hydro, mixed, "xingqiu.skill.fatal_rainscreen", [branch("lunar_charged")]), gameData)
    expect(foreground.appliedEffects.filter(effect => effect.id === "columbina.constellation.6.follow_the_moon.lunar_reaction_hydro.crit_damage"))
      .toEqual([expect.objectContaining({ value: 0.8 })])
    const unavailable = evaluateScenario(scenario(source, [electro],
      "columbina.skill.eternal_tides.gravity_interference.lunar_bloom"), gameData)
    expect(unavailable.appliedEffects.some(effect => effect.id === "columbina.constellation.6.gravity_interference.dendro.crit_damage")).toBe(false)
  })

  it("evaluates the C1 Full Moon crystal shield only for its prepared branch and real foreground recipient", () => {
    const source = build("Columbina", 2)
    const geo = build("Linnea")
    const metric = (recipientBuildId: string, teammates: CharacterBuild[], activeEffectIds: string[] = []) => evaluateCombatMetric({
      build: source, metricId: shield, gameData,
      context: { teammates, onFieldBuildId: geo.buildId, activeEffectIds,
        recipient: { buildId: recipientBuildId, incomingHealingBonus: 0 } }
    })
    const value = metric(geo.buildId, [geo])
    if (value.kind !== "scalar" || value.scalingValue === undefined) throw new Error("Expected HP-scaled shield scalar")
    expect(value.value).toBeCloseTo(value.scalingValue * 0.12)
    expect(value.conditions.every(condition => condition.satisfied)).toBe(true)
    const c1 = evaluateCombatMetric({ build: { ...source, constellation: 1 }, metricId: shield, gameData,
      context: { teammates: [geo], onFieldBuildId: geo.buildId,
        recipient: { buildId: geo.buildId, incomingHealingBonus: 0 } } })
    expect(c1.value).toBeGreaterThan(0)
    expect(c1.value).toBeLessThan(value.value)
    expect(metric(source.buildId, [geo]).value).toBe(0)
    expect(evaluateCombatMetric({ build: source, metricId: shield, gameData,
      context: { teammates: [geo], recipient: { buildId: geo.buildId, incomingHealingBonus: 0 } }
    }).value).toBe(0)
    expect(() => metric(geo.buildId, [geo, build("Ineffa")])).toThrow("请选择一种")
    expect(metric(geo.buildId, [geo, build("Ineffa")], [branch("lunar_charged")]).value).toBe(0)
    expect(() => evaluateCombatMetric({ build: { ...source, constellation: 0 }, metricId: shield, gameData })).toThrow()
  })

  it("shares the C1 crystal shield with a foreground shield weapon and Geo resonance without restricting C6 to that branch", () => {
    const primary = { ...build("Zibai"), weapon: { ...build("Zibai").weapon, weaponId: "SummitShaper" } }
    const source = build("Columbina", 1)
    const geo = build("Linnea")
    const hydro = build("Xingqiu")
    const actionId = "zibai.burst.tri_sphere_eminence.first_hit"
    const evaluate = (constellation: number, lastTeammate: CharacterBuild, activeEffectIds: string[] = []) => evaluateScenario(
      scenario(primary, [{ ...source, constellation }, geo, lastTeammate], actionId, activeEffectIds), gameData)
    const shieldedWeapon = "weapon.summit-shaper.golden-majesty.shielded.5-stack.attack-percent"
    const unshieldedWeapon = "weapon.summit-shaper.golden-majesty.unshielded.5-stack.attack-percent"
    const c0 = evaluate(0, hydro)
    const c1 = evaluate(1, hydro)
    const c2 = evaluate(2, hydro)
    expect(c0.appliedEffects.some(effect => effect.id === shieldedWeapon)).toBe(false)
    expect(c0.appliedEffects).toContainEqual(expect.objectContaining({ id: unshieldedWeapon, value: 0.2 }))
    expect(c0.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(false)
    for (const result of [c1, c2]) {
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: shieldedWeapon, value: 0.4 }))
      expect(result.appliedEffects.some(effect => effect.id === unshieldedWeapon)).toBe(false)
      expect(result.appliedBuffs).toContainEqual(expect.objectContaining({ sourceId: "resonance.geo", stat: "damage_bonus", value: 0.15 }))
      expect(result.appliedBuffs).toContainEqual(expect.objectContaining({ sourceId: "resonance.geo", stat: "enemy_resistance_reduction", value: 0.2 }))
    }
    expect(c1.appliedEffects.some(effect => effect.id.startsWith("columbina.constellation.2."))).toBe(false)
    expect(c2.appliedEffects.find(effect => effect.id === "columbina.constellation.2.radiant_moon.lunar_crystallize.defense_flat")?.value)
      .toBeGreaterThan(0)
    const electro = build("Fischl")
    expect(() => evaluate(1, electro)).toThrow("请选择一种")
    const c6Charged = evaluate(6, electro, [branch("lunar_charged")])
    const c6Crystal = evaluate(6, electro, [branch("lunar_crystallize")])
    for (const result of [c6Charged, c6Crystal]) expect(result.appliedEffects).toContainEqual(expect.objectContaining({
      id: "columbina.constellation.6.gravity_interference.geo.crit_damage", value: 0.8
    }))
    expect(c6Charged.appliedEffects.some(effect => effect.id === shieldedWeapon)).toBe(false)
    expect(c6Charged.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(false)
    expect(c6Crystal.appliedEffects).toContainEqual(expect.objectContaining({ id: shieldedWeapon, value: 0.4 }))
    expect(c6Crystal.appliedBuffs).toContainEqual(expect.objectContaining({ sourceId: "resonance.geo", stat: "damage_bonus", value: 0.15 }))
    const independentShield = evaluateScenario(scenario(primary, [source, build("Zhongli"), electro],
      actionId, [branch("lunar_charged")]), gameData)
    expect(independentShield.appliedEffects).toContainEqual(expect.objectContaining({ id: shieldedWeapon, value: 0.4 }))
    expect(independentShield.appliedBuffs).toContainEqual(expect.objectContaining({ sourceId: "resonance.geo", stat: "damage_bonus", value: 0.15 }))
  })
})
