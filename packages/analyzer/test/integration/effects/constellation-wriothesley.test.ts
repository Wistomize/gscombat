import { auditCombatConstellations, getCharacterCombatCoverage,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const burst = "wriothesley.burst.darkgold_wolfbite.single_hit"
const rebuke = "wriothesley.normal.rebuke_vaulting_fist.single_hit"
const legacyRebuke = "wriothesley.normal.rebuke_vaulting_fist.c6_maximum_reachable"
const ordinaryIcicle = "wriothesley.constellation.6.esteem_for_the_innocent.rebuke_vaulting_fist.icicle"
const third = "wriothesley.normal.repelling_fists.third_hit.stellar_superconduct"
const fifth = "wriothesley.normal.repelling_fists.fifth_hit.stellar_superconduct"
const charged = "wriothesley.normal.luster_vaulting_fist.stellar_superconduct"
const a1 = "wriothesley.passive.gracious_rebuke.damage_bonus"
const a4 = "wriothesley.passive.there_shall_be_a_plea_for_justice.full_stacks.attack_percent"
const c1Ordinary = "wriothesley.constellation.1.terror_for_the_evildoers.rebuke_vaulting_fist.damage_bonus"
const c2Burst = "wriothesley.constellation.2.shackles_for_the_arrogant.burst.damage_bonus"
const stellarPassive = "wriothesley.passive.radiance.stellar_superconduct.damage_bonus"
const c1Stellar = "wriothesley.constellation.1.radiance.alternating_hits.damage_bonus"
const c6CritRate = "wriothesley.constellation.6.radiance.crit_rate"
const c6CritDamage = "wriothesley.constellation.6.radiance.crit_damage"
const qiqiFlat = "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"
const stellarCases = [
  { id: third, index: 2, baseMultiplier: 0.6, c2Multiplier: 0.9 },
  { id: fifth, index: 5, baseMultiplier: 0.8, c2Multiplier: 1.2 },
  { id: charged, index: 6, baseMultiplier: 1, c2Multiplier: 1.5 }
] as const

type Evaluation = ReturnType<typeof evaluateScenario>
type Event = Evaluation["rotation"]["events"][number]
type SpecialFormula = Extract<Event["trace"][number], { kind: "special_reaction" }>["formula"]

function build(characterId = "Wriothesley", weaponId = "ApprenticesNotes", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch17.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function stellarTeam(withQiqi = false): CharacterBuild[] {
  return [build("Sandrone", "WasterGreatsword"), build("Lisa"),
    ...(withQiqi ? [build("Qiqi", "DullBlade", 6)] : [])]
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  const isStellar = stellarCases.some(entry => entry.id === targetActionId)
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, onFieldCurrentHpFraction: 0.55,
      ...(isStellar ? { actionParameters: { "stored-elemental-applications": 12 } } : {}), ...conditions } }
}

function specialFormula<K extends SpecialFormula["kind"]>(event: Event, kind: K): Extract<SpecialFormula, { kind: K }> {
  const entry = event.trace.find(step => step.kind === "special_reaction" && step.formula.kind === kind)
  if (entry?.kind !== "special_reaction" || entry.formula.kind !== kind) throw new Error(`Missing ${kind} for ${event.id}`)
  return entry.formula as Extract<SpecialFormula, { kind: K }>
}

function scaling(event: Event) {
  const entry = event.trace.find(step => step.kind === "scaling")
  if (entry?.kind !== "scaling") throw new Error(`Missing ordinary scaling for ${event.id}`)
  return entry
}

describe("batch 17 Wriothesley cumulative ordinary and stellar hits", () => {
  it("owns all six ranks and exposes seven damage metrics without separate stellar icicle or healing metrics", () => {
    const coverage = getCharacterCombatCoverage("Wriothesley")!
    const metrics = coverage.metrics ?? []
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.actions).toHaveLength(8)
    expect(metrics).toHaveLength(7)
    expect(metrics.map(metric => metric.id).sort())
      .toEqual([burst, rebuke, legacyRebuke, ordinaryIcicle, third, fifth, charged].sort())
    expect(metrics.every(metric => metric.kind === "damage")).toBe(true)
    for (const id of [legacyRebuke, ordinaryIcicle]) {
      expect(metrics.find(metric => metric.id === id)?.minimumSourceConstellation).toBe(6)
    }
  })

  it("keeps the ordinary first punch outside the five-stack C2 branch in a stellar party", () => {
    const c2 = getCharacterCombatCoverage("Wriothesley")!.constellations!.find(entry => entry.source.rank === 2)!
    expect(c2.clauses.find(clause => clause.id === "wriothesley.c2.upgraded-ordinary-normal-multiplier"))
      .toMatchObject({ status: "out_of_scope", reason: expect.stringContaining("辉映期间普通") })
    for (const rank of [1, 2, 6]) {
      const primary = build("Wriothesley", "ApprenticesNotes", rank)
      const result = evaluateScenario(scenario(primary, "wriothesley.normal.auto.first_hit", stellarTeam()), db)
      expect(scaling(result.rotation.events[0]!).coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Wriothesley", "auto", 0, rank >= 3 ? 13 : 10)!)
    }
  })

  it("reads cumulative normal and E coefficients from SQLite and replaces rather than stacks C2 stellar factors", () => {
    for (const constellation of [0, 1, 2, 3, 6]) {
      const primary = build("Wriothesley", "ApprenticesNotes", constellation)
      const normalLevel = constellation >= 3 ? 13 : 10
      for (const entry of stellarCases) {
        const result = evaluateScenario(scenario(primary, entry.id, stellarTeam()), db)
        expect(result.rotation.events).toHaveLength(constellation === 6 && entry.id !== third ? 2 : 1)
        const base = specialFormula(result.rotation.events[0]!, "special_reaction_base_damage")
        const ownCoefficient = db.getCharacterSkillParameter("Wriothesley", "auto", entry.index, normalLevel)!
        const eCoefficient = entry.id === charged ? 1 : db.getCharacterSkillParameter("Wriothesley", "skill", 0, 10)!
        expect(base.terms).toHaveLength(1)
        expect(base.terms![0]!.coefficient)
          .toBeCloseTo(ownCoefficient * eCoefficient * (constellation >= 2 ? entry.c2Multiplier : entry.baseMultiplier))
        expect(result.appliedEffects.filter(effect => effect.id === a4))
          .toEqual([expect.objectContaining({ target: "attackPercent", value: 0.3 })])
        expect(result.actionExpectedDamage)
          .toBeCloseTo(result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
      }
    }
    const primary = { ...build("Wriothesley", "ApprenticesNotes", 3), talents: { normal: 7, skill: 6, burst: 8 } }
    for (const entry of stellarCases) {
      const result = evaluateScenario(scenario(primary, entry.id, stellarTeam()), db)
      const base = specialFormula(result.rotation.events[0]!, "special_reaction_base_damage")
      const eCoefficient = entry.id === charged ? 1 : db.getCharacterSkillParameter("Wriothesley", "skill", 0, 6)!
      expect(base.terms![0]!.coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Wriothesley", "auto", entry.index, 10)! * eCoefficient * entry.c2Multiplier)
    }
  })

  it("keeps C1's fifty percent on fifth/charged stellar hits and ordinary C1/C2 bonuses in their own stages", () => {
    for (const entry of stellarCases) {
      const c0 = evaluateScenario(scenario(build(), entry.id, stellarTeam()), db)
      const c1 = evaluateScenario(scenario(build("Wriothesley", "ApprenticesNotes", 1), entry.id, stellarTeam()), db)
      const bonus0 = specialFormula(c0.rotation.events[0]!, "special_reaction_damage_bonus").bonus
      const bonus1 = specialFormula(c1.rotation.events[0]!, "special_reaction_damage_bonus").bonus
      expect(bonus1 - bonus0).toBeCloseTo(entry.id === third ? 0 : 0.5)
      expect(c1.rotation.events[0]!.appliedEffectIds.includes(c1Stellar)).toBe(entry.id !== third)
      expect(c1.rotation.events[0]!.appliedEffectIds).toContain(stellarPassive)
      expect(c1.appliedEffects.find(effect => effect.id === stellarPassive))
        .toMatchObject({ target: "specialReactionDamageBonus", value: 0.3 })
      expect(c1.appliedEffects.some(effect => [a1, c1Ordinary, c2Burst].includes(effect.id))).toBe(false)
    }
    for (const constellation of [0, 1, 2, 3, 6]) {
      const primary = build("Wriothesley", "ApprenticesNotes", constellation)
      const ca = evaluateScenario(scenario(primary, rebuke), db)
      expect(ca.rotation.events).toHaveLength(1)
      expect(scaling(ca.rotation.events[0]!).coefficient).toBeCloseTo(
        db.getCharacterSkillParameter("Wriothesley", "auto", 6, constellation >= 3 ? 13 : 10)!
        * (constellation >= 2 ? 1.3 : 1))
      expect(ca.stats.damageBonus).toBeCloseTo(constellation === 0 ? 0.5 : 2)
      expect(ca.appliedEffects.some(effect => effect.id === a1)).toBe(constellation === 0)
      expect(ca.appliedEffects.some(effect => effect.id === c1Ordinary)).toBe(constellation >= 1)
      const q = evaluateScenario(scenario(primary, burst), db)
      expect(scaling(q.rotation.events[0]!).coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Wriothesley", "burst", 0, constellation >= 5 ? 13 : 10)!)
      expect(q.stats.damageBonus).toBeCloseTo(constellation >= 2 ? 2 : 0)
      expect(q.appliedEffects.some(effect => effect.id === a4)).toBe(true)
      expect(q.appliedEffects.some(effect => effect.id === c2Burst)).toBe(constellation >= 2)
      expect(q.appliedEffects.some(effect => [stellarPassive, c1Stellar].includes(effect.id))).toBe(false)
    }
  })

  it("applies C6 crit to the third hit too and scales only each icicle's own base, not Qiqi's post-bonus addition", () => {
    const primary = build("Wriothesley", "ApprenticesNotes", 6)
    for (const entry of stellarCases) {
      const c5 = evaluateScenario(scenario({ ...primary, constellation: 5 }, entry.id, stellarTeam(true)), db)
      const c6 = evaluateScenario(scenario(primary, entry.id, stellarTeam(true)), db)
      const crit5 = specialFormula(c5.rotation.events[0]!, "expected_crit")
      expect(c6.rotation.events).toHaveLength(entry.id === third ? 1 : 2)
      for (const event of c6.rotation.events) {
        const crit6 = specialFormula(event, "expected_crit")
        expect(crit6.critRate - crit5.critRate).toBeCloseTo(0.1)
        expect(crit6.critDamage - crit5.critDamage).toBeCloseTo(0.8)
        expect(event.appliedEffectIds).toEqual(expect.arrayContaining([c6CritRate, c6CritDamage, qiqiFlat]))
      }
      const main = c6.rotation.events[0]!
      const mainBase = specialFormula(main, "special_reaction_base_damage")
      const mainFlat = specialFormula(main, "special_reaction_flat_damage_addition").flatDamageAddition
      expect(mainFlat).toBeGreaterThan(0)
      if (entry.id !== third) {
        const icicle = c6.rotation.events[1]!
        expect(icicle.id).toContain("c6-stellar-icicle")
        const icicleBase = specialFormula(icicle, "special_reaction_base_damage")
        expect(icicleBase.value).toBeCloseTo(mainBase.value * 0.2)
        expect(icicleBase.terms![0]!.coefficient).toBeCloseTo(mainBase.terms![0]!.coefficient * 0.2)
        expect(specialFormula(icicle, "special_reaction_flat_damage_addition").flatDamageAddition).toBeCloseTo(mainFlat)
        expect(icicle.expectedDamage).toBeGreaterThan(main.expectedDamage * 0.2)
        expect(icicle.appliedEffectIds).toContain(c1Stellar)
      }
      expect(c6.actionExpectedDamage).toBeCloseTo(c6.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
    }
  })

  it("requires HP strictly above half for empowered normals and below sixty percent for stellar charged hits", () => {
    const primary = build("Wriothesley", "ApprenticesNotes", 6)
    for (const [id, hp, count] of [
      [third, 0.5, 0], [third, 0.5001, 1], [fifth, 0.5, 0], [fifth, 0.5001, 2],
      [charged, 0.6, 0], [charged, 0.5999, 2], [charged, 1, 0]
    ] as const) {
      const result = evaluateScenario(scenario(primary, id, stellarTeam(true), { onFieldCurrentHpFraction: hp }), db)
      expect(result.rotation.events).toHaveLength(count)
      if (count === 0) expect(result.actionExpectedDamage).toBe(0)
      else expect(specialFormula(result.rotation.events[0]!, "special_reaction_flat_damage_addition").flatDamageAddition)
        .toBeGreaterThan(0)
    }
    const c0 = evaluateScenario(scenario(build(), rebuke, [], { onFieldCurrentHpFraction: 0.6 }), db)
    expect(c0.rotation.events).toHaveLength(0)
    expect(c0.actionExpectedDamage).toBe(0)
    const preparedC1 = evaluateScenario(scenario(build("Wriothesley", "ApprenticesNotes", 1), rebuke, [],
      { onFieldCurrentHpFraction: 1 }), db)
    expect(preparedC1.rotation.events).toHaveLength(1) // Ordinary C1 preparation cannot override the stellar CA HP gate.
  })

  it("does not let constellations bypass A4/A1 ascension gates or manufacture an external-only hit", () => {
    const young = { ...build("Wriothesley", "ApprenticesNotes", 6), level: 60, ascension: 3,
      talents: { normal: 6, skill: 6, burst: 6 } }
    for (const entry of stellarCases) {
      const result = evaluateScenario(scenario(young, entry.id, stellarTeam(true)), db)
      const base = specialFormula(result.rotation.events[0]!, "special_reaction_base_damage")
      const eCoefficient = entry.id === charged ? 1 : db.getCharacterSkillParameter("Wriothesley", "skill", 0, 6)!
      expect(base.terms![0]!.coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Wriothesley", "auto", entry.index, 9)! * eCoefficient * entry.baseMultiplier)
      expect(result.appliedEffects.some(effect => effect.id === a4)).toBe(false)
    }
    const q = evaluateScenario(scenario(young, burst), db)
    expect(q.appliedEffects.some(effect => [a4, c2Burst].includes(effect.id))).toBe(false)
    expect(q.stats.damageBonus).toBe(0)
    const ca = evaluateScenario(scenario(young, rebuke), db)
    expect(scaling(ca.rotation.events[0]!).coefficient).toBeCloseTo(db.getCharacterSkillParameter("Wriothesley", "auto", 6, 9)!)
    const unascended = { ...young, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    for (const id of [rebuke, legacyRebuke, ordinaryIcicle, third, fifth, charged]) {
      const result = evaluateScenario(scenario(unascended, id, stellarTeam(true)), db)
      expect(result.rotation.events).toHaveLength(0)
      expect(result.actionExpectedDamage).toBe(0)
      expect(result.appliedEffects.some(effect => [a1, a4, c1Ordinary, c2Burst].includes(effect.id))).toBe(false)
    }
  })

  it("requires real foreground and stellar team qualification, preserves C6 gates and never shares self buffs", () => {
    const primary = build("Wriothesley", "ApprenticesNotes", 6)
    const team = stellarTeam()
    for (const id of [rebuke, legacyRebuke, ordinaryIcicle, third, fifth, charged]) {
      expect(() => evaluateScenario(scenario(primary, id, team, { onFieldBuildId: team[1]!.buildId }), db))
        .toThrow("所选前台角色与当前指标的前后台要求冲突")
    }
    for (const teammates of [[build("Lisa")], [build("Sandrone", "WasterGreatsword")]]) {
      for (const id of [third, fifth, charged]) {
        const result = evaluateScenario(scenario(primary, id, teammates), db)
        expect(result.rotation.events).toHaveLength(0)
        expect(result.actionExpectedDamage).toBe(0)
      }
    }
    for (const id of [legacyRebuke, ordinaryIcicle]) {
      expect(() => evaluateScenario(scenario({ ...primary, constellation: 5 }, id), db))
        .toThrow("requires source constellation 6")
      expect(evaluateScenario(scenario(primary, id), db).rotation.events).toHaveLength(1)
    }
    const lisa = build("Lisa")
    const ally = evaluateScenario(scenario(lisa, "lisa.skill.violet_arc.point_press", [primary]), db)
    expect(ally.appliedEffects.some(effect => effect.id.startsWith("wriothesley."))).toBe(false)
    const ordinary = evaluateScenario(scenario(primary, legacyRebuke), db)
    const oldSelection = evaluateScenario(scenario(primary, legacyRebuke, [], { activeEffectIds: [c1Ordinary] }), db)
    expect(oldSelection.actionExpectedDamage).toBeCloseTo(ordinary.actionExpectedDamage)
    expect(oldSelection.appliedEffects.filter(effect => effect.id === c1Ordinary)).toHaveLength(1)
  })
})
