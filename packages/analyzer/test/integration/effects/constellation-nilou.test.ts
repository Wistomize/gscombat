import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const a1 = "nilou.passive.court_of_dancing_petals.party_elemental_mastery"
const c2Hydro = "nilou.constellation.2.the_starry_skies_their_flowers_rain.hydro_resistance_reduction"
const c2Dendro = "nilou.constellation.2.the_starry_skies_their_flowers_rain.dendro_resistance_reduction"
const c4 = "nilou.constellation.4.fricative_pulse.burst_damage_bonus"
const skill = "nilou.skill.dance_of_haftkarsvar.initial_hit"
const burst = "nilou.burst.dance_of_abzendegi.first_hit"
const scalar = "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus"
const dendro = "collei.burst.trump_card_kitty.leap_tick"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `nilou-review.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, teammates: CharacterBuild[], targetActionId: string,
  conditions: Partial<EvaluationScenario["conditions"]> = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1, ...conditions } }, db)
}

describe("Nilou's cumulative Golden Chalice preparation", () => {
  it("gives A1 mastery to both fields but only with ascension and a pure Hydro/Dendro party", () => {
    const collei = build("Collei", "HuntersBow"), barbara = build("Barbara", "ApprenticesNotes")
    for (const constellation of [0, 6]) {
      const nilou = build("Nilou", "DullBlade", constellation)
      for (const onFieldBuildId of [nilou.buildId, barbara.buildId, undefined]) {
        const result = evaluate(collei, [nilou, barbara], dendro, onFieldBuildId ? { onFieldBuildId } : {})
        expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: a1, sourceId: nilou.buildId, value: 100 }))
      }
      expect(evaluate(nilou, [collei], skill).appliedEffects).toContainEqual(expect.objectContaining({ id: a1, value: 100 }))
      expect(evaluate(barbara, [nilou, collei], "barbara.normal.auto.first_hit").appliedEffects)
        .toContainEqual(expect.objectContaining({ id: a1, value: 100 }))
    }
    const nilou = build("Nilou", "DullBlade", 2)
    const low = { ...nilou, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const invalid = [evaluate(nilou, [], skill), evaluate(nilou, [barbara], skill),
      evaluate(nilou, [collei, build("KukiShinobu", "DullBlade")], skill), evaluate(low, [collei], skill)]
    for (const result of invalid) expect(result.appliedEffects.some(effect => [a1, c2Hydro, c2Dendro].includes(effect.id))).toBe(false)
    expect(evaluate({ ...low, ascension: 1 }, [collei], skill).appliedEffects)
      .toContainEqual(expect.objectContaining({ id: a1, value: 100 }))
  })

  it("unlocks C2 cumulatively and applies only the matching enemy resistance on both fields", () => {
    const collei = build("Collei", "HuntersBow"), yelan = build("Yelan", "HuntersBow")
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) {
      const nilou = build("Nilou", "DullBlade", constellation)
      const expected = constellation >= 2 ? 0.35 : undefined
      const own = evaluate(nilou, [collei], skill)
      expect(own.appliedEffects.find(effect => effect.id === c2Hydro)?.value).toBe(expected)
      expect(own.appliedEffects.some(effect => effect.id === c2Dendro)).toBe(false)
      const background = evaluate(collei, [nilou, yelan], dendro)
      expect(background.appliedEffects.find(effect => effect.id === c2Dendro)?.value).toBe(expected)
      expect(background.appliedEffects.some(effect => effect.id === c2Hydro)).toBe(false)
      const hydro = evaluate(yelan, [nilou, collei], "yelan.burst.exquisite_throw.single_wave", { onFieldBuildId: nilou.buildId })
      expect(hydro.appliedEffects.find(effect => effect.id === c2Hydro)?.value).toBe(expected)
    }
    const nilou = build("Nilou", "DullBlade", 2), nefer = build("Nefer", "ApprenticesNotes")
    const lunar = evaluate(nefer, [nilou], "nefer.skill.senet_strategy.phantom_performance.second_hit")
    expect(lunar.appliedEffects).toContainEqual(expect.objectContaining({ id: c2Dendro, value: 0.35 }))
    expect(lunar.appliedEffects.some(effect => effect.id === scalar)).toBe(false)
    const baseline = evaluate(nilou, [collei], skill)
    const explicit = evaluate(nilou, [collei], skill, { activeEffectIds: [a1, c2Hydro] })
    expect(explicit.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
    expect(explicit.appliedEffects.filter(effect => effect.id === c2Hydro)).toHaveLength(1)
  })

  it("prepares C4 on her existing burst without requiring Golden Chalice or sharing the bonus", () => {
    const nilou = build("Nilou", "DullBlade", 4), barbara = build("Barbara", "ApprenticesNotes")
    const baseline = evaluate({ ...nilou, constellation: 3 }, [], burst)
    const result = evaluate(nilou, [], burst)
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: c4, value: 0.5 }))
    expect(result.actionExpectedDamage / baseline.actionExpectedDamage).toBeCloseTo(1.5)
    for (const output of [evaluate(nilou, [], skill), evaluate(barbara, [nilou], "barbara.normal.auto.first_hit")]) {
      expect(output.appliedEffects.some(effect => effect.id === c4)).toBe(false)
    }
    expect(evaluate({ ...nilou, constellation: 6 }, [], burst).appliedEffects)
      .toContainEqual(expect.objectContaining({ id: c4, value: 0.5 }))
    expect(resolveEffectiveTalentLevel({ build: nilou, talentSlot: "burst" }).talentLevel).toBe(13)
    expect(resolveEffectiveTalentLevel({ build: { ...nilou, constellation: 6 }, talentSlot: "skill" }).talentLevel).toBe(13)
  })

  it("keeps one support metric, real-HP C6 caps and explicit excluded C1/timing clauses", () => {
    const coverage = getCharacterCombatCoverage("Nilou")!
    expect(coverage.metrics?.map(metric => metric.id)).toEqual([scalar])
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(audit.errors).toEqual([])
    expect(audit.pending).toEqual([])
    expect(coverage.constellations?.flatMap(rank => rank.clauses).some(clause => clause.status === "unreviewed")).toBe(false)
    expect(coverage.constellations?.[0]?.clauses).toContainEqual(expect.objectContaining({
      status: "out_of_scope", reason: expect.stringContaining("未计入")
    }))
    const collei = build("Collei", "HuntersBow")
    const nilou = { ...build("Nilou", "DullBlade", 6), artifacts: [{
      ...raidenNationalBuiltinBuild.artifacts[0]!, setId: "TestNoArtifactSet", mainStat: { stat: "hp" as const, value: 60000 }, substats: []
    }] }
    const result = evaluate(nilou, [collei], burst)
    expect(result.appliedEffects.find(effect => effect.id.endsWith("frostbreakers_melody.crit_rate"))?.value).toBe(0.3)
    expect(result.appliedEffects.find(effect => effect.id.endsWith("frostbreakers_melody.crit_damage"))?.value).toBe(0.6)
    const support = evaluateCombatMetric({ build: nilou, metricId: scalar, gameData: db,
      context: { teammates: [collei], recipient: { buildId: collei.buildId } } })
    expect(support.value).toBe(4)
  })
})
