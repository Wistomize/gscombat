import { auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveFieldContext } from "../../../src/core/field-presence.js"
import { resolveCombatActionEffects, resolveDependentActiveEffectIds } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const field = "bennett.burst.field"
const baseAttack = "bennett.burst.field.attack_bonus"
const c1Attack = "bennett.constellation.1.grand_expectation.field_attack_bonus"
const c6Pyro = "bennett.constellation.6.pyro_infusion"
const shield = "yanfei.constellation.4.done_deal.initial_shield"
const pyronado = "xiangling.burst.pyronado.reverse_vaporize"
const guoba = "xiangling.skill.guoba.single_flame_breath"
const oz = "fischl.skill.nightrider.oz.level_one_bolt"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `field-snapshot.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[],
  onFieldBuildId?: string, activeEffectIds: string[] = [field]): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {}) } }
}

describe("reviewed field stat capture and Yanfei C4 shield", () => {
  it("keeps cumulative Bennett field stats for reviewed casts but denies dynamic off-field actions", () => {
    const bennett = build("Bennett", "DullBlade", 6)
    const xiangling = build("Xiangling", "BeginnersProtector")
    for (const action of [pyronado, guoba]) {
      for (const constellation of [0, 1, 5, 6]) {
        const source = { ...bennett, constellation }
        const front = evaluateScenario(scenario(xiangling, action, [source], xiangling.buildId), db)
        const back = evaluateScenario(scenario(xiangling, action, [source], source.buildId), db)
        expect(back.actionExpectedDamage).toBeCloseTo(front.actionExpectedDamage)
        const effects = back.appliedEffects.filter(effect => effect.id.startsWith("bennett."))
        expect(effects.map(effect => effect.id)).toContain(baseAttack)
        expect(effects.some(effect => effect.id === c1Attack)).toBe(constellation >= 1)
        expect(effects.some(effect => effect.id === c6Pyro)).toBe(constellation >= 6)
        const expectedRatio = db.getCharacterSkillParameter("Bennett", "burst", 3, constellation >= 5 ? 13 : 10)!
        expect(effects.find(effect => effect.id === baseAttack)!.value).toBeGreaterThan(0)
        if (constellation >= 1) expect(effects.find(effect => effect.id === baseAttack)!.value /
          effects.find(effect => effect.id === c1Attack)!.value).toBeCloseTo(expectedRatio / 0.2)
      }
      const unselected = evaluateScenario(scenario(xiangling, action, [bennett], bennett.buildId, []), db)
      expect(unselected.appliedEffects.some(effect => effect.id.startsWith("bennett."))).toBe(false)
    }
    const fischl = build("Fischl", "HuntersBow")
    for (const foreground of [bennett.buildId, undefined]) {
      const result = evaluateScenario(scenario(fischl, oz, [bennett], foreground), db)
      expect(result.appliedEffects.map(effect => effect.id)).toEqual(expect.arrayContaining([baseAttack, c1Attack]))
      expect(result.appliedEffects.some(effect => effect.id === c6Pyro)).toBe(false)
    }
    for (const [id, weapon, action] of [
      ["Beidou", "WasterGreatsword", "beidou.burst.stormbreaker.lightning_arc"],
      ["Venti", "HuntersBow", "venti.burst.winds_grand_ode.stormeye.single_tick"],
      ["Collei", "HuntersBow", "collei.burst.trump_card_kitty.leap_tick"]
    ] as const) {
      const result = evaluateScenario(scenario(build(id, weapon), action, [bennett], bennett.buildId), db)
      expect(result.appliedEffects.map(effect => effect.id)).toEqual(expect.arrayContaining([baseAttack, c1Attack]))
    }
    for (const [id, weapon, action] of [
      ["Xingqiu", "DullBlade", "xingqiu.burst.raincutter.rain_sword.single_volley"],
      ["Yelan", "HuntersBow", "yelan.burst.exquisite_throw.single_wave"]
    ] as const) {
      const result = evaluateScenario(scenario(build(id, weapon), action, [bennett], bennett.buildId), db)
      expect(result.appliedEffects.some(effect => [baseAttack, c1Attack, c6Pyro].includes(effect.id))).toBe(false)
    }
  })

  it("separates locked stats from presence and does not lend a primary snapshot to source panels or other buffs", () => {
    const primary = build("Xiangling", "BeginnersProtector"), bennett = build("Bennett", "DullBlade", 6)
    const diona = build("Diona", "HuntersBow", 6), background = build("YaeMiko", "ApprenticesNotes")
    const action = getCombatActionDefinition(guoba)!
    const context = resolveFieldContext(action, primary, [bennett, diona, background], bennett.buildId)
    const activeEffectIds = resolveDependentActiveEffectIds({ action, activeEffectIds: [field], primary,
      teammates: [bennett, diona, background] })
    const resolve = (recipient: CharacterBuild, snapshotStats = context.actionOwnerSnapshotStats,
      capture = context.actionOwnerStatCaptureFieldPresence) => resolveCombatActionEffects({
      action, primary: recipient, primaryElement: "pyro", teammates: [primary, bennett, diona, background]
        .filter(member => member.buildId !== recipient.buildId), activeEffectIds,
      baseEnergyRecharge: 1, enemyCount: 1, gameData: db, fieldContext: { ...context,
        ...(snapshotStats ? { actionOwnerSnapshotStats: snapshotStats } : {}),
        ...(capture ? { actionOwnerStatCaptureFieldPresence: capture } : {}) }
    }).appliedEffects
    const attackOnly = resolve(primary, ["attack"])
    expect(attackOnly.map(effect => effect.id)).toEqual(expect.arrayContaining([baseAttack, c1Attack]))
    expect(attackOnly.some(effect => effect.id === c6Pyro)).toBe(false)
    expect(resolve(primary, [], "on_field").some(effect => effect.id.startsWith("bennett."))).toBe(false)
    expect(resolve(primary, ["attack", "elementalDamageBonus"], "off_field")
      .some(effect => effect.id.startsWith("bennett."))).toBe(false)
    expect(resolve(background).some(effect => effect.id.startsWith("bennett."))).toBe(false)
    expect(resolve(primary).some(effect => effect.id.startsWith("diona."))).toBe(false)
    expect(context.onFieldBuildId).toBe(bennett.buildId)
    expect(resolve(primary).map(effect => effect.id)).toContain(c6Pyro)
    const coverage = getCharacterCombatDefinition("Bennett")!
    const pending = auditCombatConstellations(coverage, coverage.constellations!).pending
    expect(pending.map(clause => clause.clauseId)).toEqual([])
  })

  it("gates Yanfei shield at C4 and uses source HP with actual recipient shield strength", () => {
    const source = build("Yanfei", "ApprenticesNotes", 4), recipient = build("Kaeya", "DullBlade")
    const evaluate = (constellation = 4, recipientBuildId = recipient.buildId, onFieldBuildId?: string) =>
      evaluateCombatMetric({ build: { ...source, constellation }, gameData: db, metricId: shield,
        context: { teammates: [recipient], ...(onFieldBuildId ? { onFieldBuildId } : {}),
          recipient: { buildId: recipientBuildId, incomingHealingBonus: 0 } } })
    expect(() => evaluate(3)).toThrow()
    const base = evaluate(4, recipient.buildId, recipient.buildId)
    if (base.kind !== "scalar" || base.scalingValue === undefined) throw new Error("Expected HP shield scalar")
    expect(base.value).toBeCloseTo(base.scalingValue * 0.45)
    expect(base.label).toContain("250%")
    expect(evaluate(6, recipient.buildId, recipient.buildId).value).toBeCloseTo(base.value)
    expect(evaluate().value).toBe(0)
    expect(evaluate(4, source.buildId, recipient.buildId).value).toBe(0)
    recipient.weapon = { ...recipient.weapon, weaponId: "SummitShaper" }
    expect(evaluate(4, recipient.buildId, recipient.buildId).value).toBeCloseTo(base.value * 1.2)
    source.weapon = { ...source.weapon, weaponId: "MemoryOfDust" }
    expect(evaluate(4, recipient.buildId, recipient.buildId).value).toBeCloseTo(base.value * 1.2)
    const coverage = getCharacterCombatDefinition("Yanfei")!
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
  })
})
