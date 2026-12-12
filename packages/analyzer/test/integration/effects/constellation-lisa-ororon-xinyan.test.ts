import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const held = "lisa.skill.violet_arc.held_three_conductive_stacks"
const tap = "lisa.skill.violet_arc.point_press"
const hypersense = "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt"
const ororonQ = "ororon.burst.dark_voices_echo.activation_hit"
const xinyanQ = "xinyan.burst.riff_revolution.initial_strum"
const charged = "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit"
const normal = "xinyan.normal.auto.first_hit"
const c1Bonus = "ororon.constellation.1.trails_amidst_forest_fog.nighttide.hypersense.damage_bonus"
const c6Hit = "ororon.constellation.6.deepest_depths.praise.burst_super_sensory_thunderbolt"
const c6Attack = "ororon.constellation.6.deepest_depths.praise.three_stacks.attack_percent"
const lisaDebuff = "lisa.passive.static_electricity.enemy_defense_reduction"
const shieldBonus = "xinyan.passive.now_thats_rock_n_roll.shielded_physical_damage_bonus"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `batch12.${characterId}`, characterId,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

describe("reviewed batch 12 through the shared constellation and field runtime", () => {
  it("owns all six ranks without duplicating execution or creating new metrics", () => {
    for (const [id, metricCount] of [["Lisa", 1], ["Ororon", 2], ["Xinyan", 3]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [] })
      expect(coverage.metrics).toHaveLength(metricCount)
    }
  })

  it("keeps Lisa C2 action-local, cumulative E levels correct, and the prepared A4 debuff usable off field", () => {
    const lisa = build("Lisa", "ApprenticesNotes")
    const c0 = evaluateScenario(scenario(lisa, held), db)
    const c2 = evaluateScenario(scenario({ ...lisa, constellation: 2 }, held), db)
    const c6 = evaluateScenario(scenario({ ...lisa, constellation: 6 }, held), db)
    expect(c2.stats.effectiveDefense - c0.stats.effectiveDefense).toBeCloseTo(c0.stats.baseDefense * 0.25)
    expect(c2.actionExpectedDamage).toBeCloseTo(c0.actionExpectedDamage)
    expect(c6.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Lisa", "skill", 3, 13))
    for (const level of [1, 10]) {
      const actor = { ...lisa, constellation: 2, talents: { normal: level, skill: level, burst: level } }
      const tapped = evaluateScenario(scenario(actor, tap), db)
      expect(tapped.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Lisa", "skill", 5, level))
      expect(tapped.stats.defensePercent).toBe(0)
    }
    const ororon = build("Ororon", "HuntersBow")
    const off = evaluateScenario(scenario(ororon, hypersense, [lisa], { onFieldBuildId: lisa.buildId }), db)
    expect(off.appliedEffects).toContainEqual(expect.objectContaining({ id: lisaDebuff, value: 0.15 }))
    expect(off.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ kind: "defense", defenseReduction: 0.15 }))
    const locked = evaluateScenario(scenario(ororon, hypersense, [{ ...lisa, ascension: 3, level: 60 }]), db)
    expect(locked.appliedEffects.some(effect => effect.id === lisaDebuff)).toBe(false)
  })

  it("separates Xinyan's foreground shield bonus from enemy debuffs and preserves recipient identity", () => {
    const xinyan = build("Xinyan", "WasterGreatsword", 4)
    const lisa = build("Lisa", "ApprenticesNotes", 6)
    const front = evaluateScenario(scenario(xinyan, normal, [lisa]), db)
    expect(front.stats.damageBonus).toBeCloseTo(0.15)
    expect(front.stats.resistanceReduction).toBeCloseTo(0.15)
    // Exercise the real effect registry for a physical recipient in all positions; no synthetic character rules.
    for (const onFieldBuildId of [xinyan.buildId, lisa.buildId, null]) {
      const effects = resolveCombatActionEffects({ action: getCombatActionDefinition(normal)!, primary: xinyan,
        teammates: [lisa], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
        fieldContext: { actionOwnerBuildId: xinyan.buildId, onFieldBuildId } })
      expect(effects.enemyDefenseReduction).toBe(0.15)
      expect(effects.enemyResistanceReduction).toBe(0.15)
      expect(effects.damageBonus).toBe(onFieldBuildId === xinyan.buildId ? 0.15 : 0)
      expect(effects.defensePercent).toBe(0)
    }
    const unascended = evaluateScenario(scenario({ ...xinyan, ascension: 3, level: 60 }, normal), db)
    expect(unascended.appliedEffects.some(effect => effect.id === shieldBonus)).toBe(false)
    expect(unascended.stats.resistanceReduction).toBe(0.15)
    const unlockedOnly = evaluateScenario(scenario({ ...xinyan, constellation: 3 }, normal), db)
    expect(unlockedOnly.stats.damageBonus).toBe(0.15)
    expect(unlockedOnly.stats.resistanceReduction).toBe(0)
  })

  it("prepares Ororon C1 and enemy-count C2 without leaking passive bonuses into the Q hit", () => {
    const ororon = build("Ororon", "HuntersBow")
    const c0 = evaluateScenario(scenario(ororon, hypersense), db)
    const c1 = evaluateScenario(scenario({ ...ororon, constellation: 1 }, hypersense), db)
    expect(c1.stats.damageBonus - c0.stats.damageBonus).toBeCloseTo(0.5)
    for (const [enemyCount, bonus] of [[1, 0.16], [2, 0.24], [3, 0.32], [4, 0.4], [9, 0.4]] as const) {
      const c2 = evaluateScenario(scenario({ ...ororon, constellation: 2 }, hypersense, [], { enemyCount }), db)
      expect(c2.stats.damageBonus - c1.stats.damageBonus).toBeCloseTo(bonus)
    }
    const c6 = evaluateScenario(scenario({ ...ororon, constellation: 6 }, ororonQ), db)
    expect(c6.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Ororon", "burst", 0, 13))
    expect(c6.rotation.events).toHaveLength(2)
    expect(c6.rotation.events[0]!.appliedEffectIds).not.toContain(c1Bonus)
    const extra = c6.rotation.events.find(event => event.id.includes(c6Hit))!
    expect(extra.appliedEffectIds).toContain(c1Bonus)
    expect(extra.trace).toContainEqual(expect.objectContaining({ kind: "scaling", coefficient: 3.2 }))
    const unascended = { ...ororon, constellation: 6, level: 20, ascension: 0,
      talents: { normal: 1, skill: 1, burst: 1 } }
    const low = evaluateScenario(scenario(unascended, ororonQ), db)
    expect(low.rotation.events).toHaveLength(1)
    expect(low.appliedEffects.some(effect => [c1Bonus, c6Hit, c6Attack].includes(effect.id))).toBe(false)
    expect(evaluateScenario(scenario(unascended, hypersense), db).actionExpectedDamage).toBe(0)
    const slots = raidenNationalBuiltinBuild.artifacts.slice(0, 2)
    const equipped = (setId: string) => ({ ...ororon, constellation: 6, artifacts: slots.map(part => ({ ...part, setId })) })
    const plain = evaluateScenario(scenario(equipped("TestNoArtifactSet"), ororonQ), db)
    const noblesse = evaluateScenario(scenario(equipped("NoblesseOblige"), ororonQ), db)
    expect(noblesse.rotation.events[0]!.expectedDamage).toBeGreaterThan(plain.rotation.events[0]!.expectedDamage)
    expect(noblesse.rotation.events[1]!.expectedDamage).toBeCloseTo(plain.rotation.events[1]!.expectedDamage)
  })

  it("shares Ororon C6 ATK only with the actual foreground in damage and healing source snapshots", () => {
    const ororon = build("Ororon", "HuntersBow", 6)
    const jahoda = build("Jahoda", "HuntersBow")
    const normalAction = "jahoda.normal.auto.first_hit"
    const baseline = evaluateScenario(scenario(jahoda, normalAction, [{ ...ororon, constellation: 5 }]), db)
    const withBuff = evaluateScenario(scenario(jahoda, normalAction, [ororon]), db)
    expect(withBuff.stats.effectiveAttack - baseline.stats.effectiveAttack).toBeCloseTo(baseline.stats.baseAttack * 0.3)
    const heal = (onFieldBuildId?: string) => evaluateCombatMetric({ build: jahoda,
      metricId: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick", gameData: db,
      context: { teammates: [ororon], ...(onFieldBuildId ? { onFieldBuildId } : {}),
        recipient: { buildId: onFieldBuildId ?? jahoda.buildId } } })
    const front = heal(jahoda.buildId)
    const off = heal(ororon.buildId)
    const unknown = heal()
    expect(front.kind === "healing" && front.scalingValue).toBeCloseTo(withBuff.stats.effectiveAttack)
    expect(off.kind === "healing" && off.scalingValue).toBeCloseTo(baseline.stats.effectiveAttack)
    expect(unknown.kind === "healing" && unknown.scalingValue).toBeCloseTo(baseline.stats.effectiveAttack)
    const ownOff = evaluateScenario(scenario(ororon, hypersense, [jahoda], { onFieldBuildId: jahoda.buildId }), db)
    expect(ownOff.appliedEffects.some(effect => effect.id === c6Attack)).toBe(false)
    expect(evaluateScenario(scenario(ororon, hypersense), db).appliedEffects.some(effect => effect.id === c6Attack)).toBe(false)
  })

  it("keeps Xinyan C2 critical expectation capped and C6 conversion tied to final DEF without raising shield counts", () => {
    const xinyan = build("Xinyan", "WasterGreatsword", 6)
    const kachina = build("Kachina", "BeginnersProtector", 4)
    const burst = evaluateScenario(scenario(xinyan, xinyanQ), db)
    expect(burst.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ kind: "expected_crit", critRate: 1 }))
    expect(burst.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Xinyan", "burst", 0, 13))
    const result = evaluateScenario(scenario(xinyan, charged, [kachina]), db)
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({
      id: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.defense_to_flat_attack",
      value: result.stats.effectiveDefense * 0.5 }))
    const shield = (constellation: number) => evaluateCombatMetric({ build: { ...xinyan, constellation },
      metricId: "xinyan.skill.sweeping_fervor.level_three_shield.base_absorption", gameData: db,
      context: { recipient: { buildId: xinyan.buildId }, onFieldBuildId: xinyan.buildId } })
    expect(shield(1).value).toBeCloseTo(shield(2).value)
    expect(shield(3).value).toBeCloseTo(shield(6).value)
    expect(shield(3).value).toBeGreaterThan(shield(2).value)
    expect(() => evaluateScenario(scenario({ ...xinyan, constellation: 5 }, charged), db)).toThrow()
  })

  it("keeps old selections harmless, hides automatic choices, and uses the same prepared state in weapon comparison", () => {
    const ororon = build("Ororon", "FavoniusWarbow", 6)
    const input = scenario(ororon, ororonQ)
    const result = evaluateScenario(input, db)
    const oldIds = [c1Bonus, c6Attack,
      "ororon.constellation.6.deepest_depths.praise.one_stack.attack_percent",
      "ororon.constellation.6.deepest_depths.praise.two_stacks.attack_percent"]
    const legacy = evaluateScenario({ ...input, conditions: { ...input.conditions, activeEffectIds: oldIds } }, db)
    expect(legacy.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
    expect(legacy.appliedEffects.filter(effect => effect.id === c6Attack)).toHaveLength(1)
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(ororonQ)!, "bow")
    expect(options.some(option => option.id.startsWith("ororon.constellation."))).toBe(false)
    const compared = analyzeWeaponComparison(input, db, "FavoniusWarbow", 1)
    expect(compared.weapon.expectedDamage).toBeCloseTo(result.actionExpectedDamage)
    expect(compared.baselineExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
  })
})
