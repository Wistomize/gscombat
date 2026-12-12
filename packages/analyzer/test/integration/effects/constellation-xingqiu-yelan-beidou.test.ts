import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const skill = "xingqiu.skill.fatal_rainscreen"
const volley = "xingqiu.burst.raincutter.rain_sword.single_volley"
const wave = "yelan.burst.exquisite_throw.single_wave"
const c6Barbs = "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs"
const shield = "beidou.constellation.1.sea_beasts_scourge.shield"
const arc = "beidou.burst.stormbreaker.lightning_arc"
const beidouMastery = "beidou.constellation.6.radiance.foreground_elemental_mastery"
const beidouCryo = "beidou.constellation.6.radiance.cryo_resistance_shred"
const beidouElectro = "beidou.stormbreaker.c6.electro_resistance_shred"
const hpBuff = "yelan.constellation.4.bait_and_switch.full_stacks.hp_percent"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `constellation-batch9.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 70, ascension: 4 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  onFieldBuildId = primary.buildId): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

describe("Xingqiu, Yelan and Beidou cumulative ownership", () => {
  it("accounts for all six ranks without pending decisions or a separate Yelan C2 metric", () => {
    for (const id of ["Xingqiu", "Yelan", "Beidou"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!))
        .toMatchObject({ complete: true, errors: [], pending: [] })
    }
    expect(getCharacterCombatCoverage("Yelan")!.metrics!.some(metric => metric.id.includes("constellation.2"))).toBe(false)
    expect(getCharacterCombatCoverage("Beidou")!.constellations![3]!.clauses[0]!.status).toBe("out_of_scope")
  })

  it("automatically multiplies Xingqiu C4's own E coefficients, never ordinary bonuses or external base additions", () => {
    const source = build("Xingqiu", "DullBlade", 3)
    for (const action of [skill, `${skill}.double_pyro_aura_vaporize`]) {
      const c3 = evaluateScenario(scenario(source, action), db)
      const c4 = evaluateScenario(scenario({ ...source, constellation: 4 }, action), db)
      expect(c4.actionExpectedDamage / c3.actionExpectedDamage).toBeCloseTo(1.5)
      expect(c4.stats.damageBonus).toBeCloseTo(c3.stats.damageBonus)
      expect(c4.appliedEffects).toContainEqual(expect.objectContaining({
        id: "xingqiu.raincutter.c4.fatal_rainscreen.damage_bonus", target: "actionParameter", value: 50 }))
      for (const [index, event] of c4.rotation.events.entries()) {
        const before = c3.rotation.events[index]!.trace.find(step => step.kind === "scaling_terms")!
        expect(event.trace.find(step => step.kind === "scaling_terms")!.terms[0]!.coefficient)
          .toBeCloseTo(before.terms[0]!.coefficient * 1.5)
      }
    }
    const citlali = build("Citlali", "SacrificialFragments", 1)
    const before = evaluateScenario(scenario(source, skill, [citlali]), db)
    const after = evaluateScenario(scenario({ ...source, constellation: 4 }, skill, [citlali]), db)
    const addition = (result: typeof before) => result.rotation.events[0]!.trace.find(step => step.kind === "scaling_terms")!
    expect(addition(after).flatDamage).toBeCloseTo(addition(before).flatDamage!)
    expect(addition(after).flatDamage).toBeGreaterThan(0)
    expect(addition(after).after).toBeCloseTo((addition(before).after - addition(before).flatDamage!) * 1.5 + addition(before).flatDamage!)
    expect(after.actionExpectedDamage / before.actionExpectedDamage).toBeLessThan(1.5)
    const noReaction = evaluateScenario(scenario(source, skill), db)
    expect(noReaction.appliedEffects).toContainEqual(expect.objectContaining({
      id: "xingqiu.passive.blades_amidst_raindrops.hydro_damage_bonus", value: 0.2 }))
    const low = evaluateScenario(scenario({ ...source, constellation: 0 }, volley), db)
    const c1 = evaluateScenario(scenario({ ...source, constellation: 1 }, volley), db)
    expect(c1.actionExpectedDamage).toBeCloseTo(low.actionExpectedDamage)
    const c6 = evaluateScenario(scenario({ ...source, constellation: 6 }, skill), db)
    expect(c6.rotation.events[0]!.trace.find(step => step.kind === "scaling_terms")!.terms[0]!.coefficient)
      .toBeCloseTo(db.getCharacterSkillParameter("Xingqiu", "skill", 0, 13)! * 1.5)
    const legacy = scenario({ ...source, constellation: 6 }, skill)
    legacy.conditions.activeEffectIds = ["xingqiu.raincutter.c4.fatal_rainscreen.damage_bonus",
      "xingqiu.raincutter.c2.hydro_resistance_shred"]
    expect(evaluateScenario(legacy, db).actionExpectedDamage).toBeCloseTo(c6.actionExpectedDamage)
  })

  it("adds exactly one 14% HP burst arrow to Yelan's three-arrow wave, independently of Q talent levels", () => {
    const source = build("Yelan", "TheStringless", 1)
    const foreground = build("Kaeya", "DullBlade")
    const evaluate = (constellation: number, refinement = 1) => evaluateScenario(scenario({ ...source, constellation,
      weapon: { ...source.weapon, refinement } }, wave, [foreground], foreground.buildId), db)
    const c1 = evaluate(1)
    expect(c1.rotation.events).toHaveLength(1)
    for (const constellation of [2, 3, 6]) {
      const result = evaluate(constellation)
      expect(result.rotation.events).toHaveLength(2)
      const [main, extra] = result.rotation.events
      expect(main!.hitCount).toBe(3)
      expect(extra!.hitCount).toBe(1)
      expect(extra!.trace.find(step => step.kind === "scaling_terms")!.terms.map(term => term.coefficient)).toEqual([0.14])
      expect(result.actionExpectedDamage).toBeCloseTo(main!.expectedDamage + extra!.expectedDamage)
      expect(evaluate(constellation, 5).rotation.events[1]!.expectedDamage).toBeGreaterThan(extra!.expectedDamage)
      expect(result.appliedEffects.some(effect => effect.id.startsWith("yelan.passive.adapt_with_ease"))).toBe(false)
    }
    expect(evaluate(2).rotation.events[0]!.expectedDamage).toBeCloseTo(c1.rotation.events[0]!.expectedDamage)
    expect(evaluate(3).rotation.events[1]!.expectedDamage).toBeCloseTo(evaluate(2).rotation.events[1]!.expectedDamage)
    expect(() => evaluateCombatMetric({ build: { ...source, constellation: 5 }, gameData: db, metricId: c6Barbs })).toThrow()
    const c6 = evaluateScenario(scenario({ ...source, constellation: 6 }, c6Barbs), db)
    expect(c6.rotation.events).toHaveLength(1)
    expect(c6.rotation.events[0]!.hitCount).toBe(5)
  })

  it("shares Yelan A4 only with the actual foreground, while C4 HP reaches both damage and support snapshots", () => {
    const source = build("Yelan", "HuntersBow", 4)
    const other = build("Xingqiu", "DullBlade")
    const foreground = evaluateScenario(scenario(other, volley, [source]), db)
    const background = evaluateScenario(scenario(other, volley, [source], source.buildId), db)
    expect(foreground.stats.damageBonus - background.stats.damageBonus).toBeCloseTo(0.5)
    for (const result of [foreground, background]) expect(result.appliedEffects)
      .toContainEqual(expect.objectContaining({ id: hpBuff, value: 0.4 }))
    const initial = evaluateScenario(scenario(source, "yelan.burst.depth_clarion_dice.initial_hit"), db)
    expect(initial.appliedEffects.some(effect => effect.id.startsWith("yelan.passive.adapt_with_ease"))).toBe(false)
    const beidou = build("Beidou", "WasterGreatsword", 1)
    const metric = (constellation: number) => evaluateCombatMetric({ build: beidou, gameData: db, metricId: shield,
      context: { teammates: [{ ...source, constellation }], onFieldBuildId: source.buildId,
        recipient: { buildId: source.buildId, incomingHealingBonus: 0 } } })
    const low = metric(3)
    const high = metric(4)
    if (low.kind !== "scalar" || high.kind !== "scalar") throw new Error("Expected shield scalar")
    expect(high.value / low.value).toBeCloseTo(1.4)
    const damage = evaluateScenario(scenario(beidou, arc, [source], source.buildId), db)
    expect(high.scalingValue).toBeCloseTo(damage.stats.effectiveHp)
  })

  it("requires stellar qualification for Beidou's upgraded C6 and never gives its mastery to background characters", () => {
    const source = build("Beidou", "WasterGreatsword", 6)
    const cryo = build("Kaeya", "DullBlade")
    const converter = build("Sandrone", "WasterGreatsword")
    const evaluate = (constellation: number, qualified: boolean) => evaluateScenario(scenario(cryo,
      "kaeya.skill.frostgnaw", [{ ...source, constellation }, ...(qualified ? [converter] : [])]), db)
    for (const result of [evaluate(5, true), evaluate(6, false)]) {
      expect(result.appliedEffects.some(effect => effect.id === beidouCryo || effect.id === beidouMastery)).toBe(false)
    }
    const qualified = evaluate(6, true)
    expect(qualified.appliedEffects).toContainEqual(expect.objectContaining({ id: beidouCryo, value: 0.15 }))
    expect(qualified.appliedEffects).toContainEqual(expect.objectContaining({ id: beidouMastery, value: 200 }))
    const off = build("Escoffier", "BeginnersProtector")
    const background = evaluateScenario(scenario(off,
      "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      [source, converter], converter.buildId), db)
    expect(background.appliedEffects).toContainEqual(expect.objectContaining({ id: beidouCryo, value: 0.15 }))
    expect(background.appliedEffects.some(effect => effect.id === beidouMastery)).toBe(false)
    const ordinary = evaluateScenario(scenario(source, arc, [cryo], cryo.buildId), db)
    expect(ordinary.appliedEffects).toContainEqual(expect.objectContaining({ id: beidouElectro, value: 0.15 }))
    expect(ordinary.appliedEffects.some(effect => effect.id === beidouMastery)).toBe(false)
    const initial = evaluateScenario(scenario(source, "beidou.burst.stormbreaker.initial_aoe"), db)
    expect(initial.appliedEffects.some(effect => effect.id === beidouElectro)).toBe(false)
  })

  it("gates Beidou's 16% HP shield at C1 and applies recipient rather than source shield strength", () => {
    const source = build("Beidou", "WasterGreatsword", 1)
    const recipient = build("Kaeya", "DullBlade")
    const evaluate = (constellation: number, onFieldBuildId: string | undefined = recipient.buildId,
      recipientBuildId = recipient.buildId) => evaluateCombatMetric({ build: { ...source, constellation }, gameData: db,
      metricId: shield, context: { teammates: [recipient], onFieldBuildId,
        recipient: { buildId: recipientBuildId, incomingHealingBonus: 0 } } })
    expect(() => evaluate(0)).toThrow()
    const base = evaluate(1)
    if (base.kind !== "scalar" || base.scalingValue === undefined) throw new Error("Expected HP shield scalar")
    expect(base.value).toBeCloseTo(base.scalingValue * 0.16)
    expect(base.label).toContain("250%")
    expect(evaluate(6).value).toBeCloseTo(base.value)
    expect(evaluate(1, recipient.buildId, source.buildId).value).toBe(0)
    const unknown = evaluateCombatMetric({ build: source, gameData: db, metricId: shield,
      context: { teammates: [recipient], recipient: { buildId: recipient.buildId, incomingHealingBonus: 0 } } })
    expect(unknown.value).toBe(0)
    recipient.weapon = { ...recipient.weapon, weaponId: "SummitShaper" }
    expect(evaluate(1).value).toBeCloseTo(base.value * 1.2)
    source.weapon = { ...source.weapon, weaponId: "TheUnforged" }
    expect(evaluate(1).value).toBeCloseTo(base.value * 1.2)
  })
})
