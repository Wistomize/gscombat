import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveActionScenarioParameters } from "../../../src/evaluators/scenario-parameters.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const normal = "skirk.skill.seven_phase_flash.normal.fifth_hit"
const burst = "skirk.burst.havoc_ruin.slash"
const crystal = "skirk.constellation.1.far_to_fall.void_rift.crystal_blade"
const retaliation = "skirk.constellation.6.to_the_source.damage_taken_retaliation.three_hits"
const c2 = "skirk.constellation.2.into_the_abyss.after_havoc_extinction.attack_percent"
const c4 = "skirk.constellation.4.fractured_flow.maximum_deaths_crossing.attack_percent"
const teamLevel = "skirk.passive.mutual_weapons_mentorship.skill_level"

function build(characterId = "Skirk", weaponId = "DullBlade", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch19.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, ...conditions } }
}

function parameters(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], selected?: Record<string, number>) {
  return resolveActionScenarioParameters(getCombatActionDefinition(actionId)!, selected, primary.constellation,
    { build: primary, teammates, gameData: db, activeEffectIds: [],
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId } })
}

function scaling(event: ReturnType<typeof evaluateScenario>["rotation"]["events"][number]) {
  const step = event.trace.find(entry => entry.kind === "scaling_terms")
  if (step?.kind !== "scaling_terms") throw new Error(`Missing scaling terms: ${event.id}`)
  return { coefficient: step.terms.reduce((sum, term) => sum + term.coefficient, 0) }
}

describe("Skirk read-only preparation and shared cumulative team talent levels", () => {
  it("owns all ranks, keeps four metrics and rejects forged internal inputs without changing fixed legacy inputs", () => {
    const coverage = getCharacterCombatCoverage("Skirk")!
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.metrics).toHaveLength(4)
    const source = build()
    const hydro = build("Barbara", "ApprenticesNotes")
    expect(parameters(source, normal, [hydro]).get("prepared-deaths-crossing-count")).toBe(1)
    expect(parameters(source, normal, [hydro], { "a4-deaths-crossing-stack-count": 3 })
      .get("prepared-deaths-crossing-count")).toBe(1)
    expect(() => parameters(source, normal, [hydro], { "prepared-deaths-crossing-count": 3 })).toThrow(/Read-only/)
    expect((getCombatActionDefinition(normal)!.scenarioParameters ?? []).some(p => p.id.startsWith("prepared-"))).toBe(false)
  })

  it("counts each qualified teammate once and uses the same count for A4 coefficients and source C4 attack", () => {
    const primary = build("Skirk", "DullBlade", 6)
    const others = [build("Barbara", "ApprenticesNotes"), build("Kaeya"), build("Escoffier", "BeginnersProtector")]
    for (const count of [0, 1, 2, 3]) {
      const teammates = others.slice(0, count)
      const result = evaluateScenario(scenario(primary, normal, teammates), db)
      const factor = [1, 1.1, 1.2, 1.7][count]!
      const level = count > 0 ? 14 : 13
      expect(scaling(result.rotation.events[0]!).coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Skirk", "skill", 6, level)! * factor)
      expect(result.appliedEffects.find(effect => effect.id === c4)?.value ?? 0).toBeCloseTo([0, 0.1, 0.2, 0.4][count]!)
      expect(result.rotation.events).toHaveLength(count > 0 ? 4 : 1)
      for (const event of result.rotation.events.slice(1)) expect(scaling(event).coefficient).toBeCloseTo(1.8 * factor)
    }
    expect(parameters(primary, normal, [others[0]!, others[0]!]).get("prepared-deaths-crossing-count")).toBe(1)
    const young = { ...primary, ascension: 3, level: 60, talents: { normal: 6, skill: 6, burst: 6 } }
    expect(parameters(young, normal, others).get("prepared-deaths-crossing-count")).toBe(0)
    expect(evaluateScenario(scenario(young, normal, others), db).appliedEffects.some(e => e.id === c4)).toBe(false)
  })

  it("qualifies only listed Cryo reactions, gates complete C1/C6 hits and separates Q excess from coordinated coefficients", () => {
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const [teammate, rifts] of [[hydro, true], [build("Lisa", "ApprenticesNotes"), true],
      [build("Sucrose", "ApprenticesNotes"), true], [build("Ningguang", "ApprenticesNotes"), true],
      [build("Diluc", "WasterGreatsword"), false], [build("Collei", "HuntersBow"), false]] as const) {
      expect(parameters(build(), normal, [teammate]).get("prepared-void-rift-count")).toBe(rifts ? 3 : 0)
    }
    for (const constellation of [0, 1, 2, 3, 6]) {
      const primary = build("Skirk", "DullBlade", constellation)
      const result = evaluateScenario(scenario(primary, burst, [hydro]), db)
      const level = constellation >= 3 ? 13 : 10
      expect(scaling(result.rotation.events[0]!).coefficient).toBeCloseTo((
        db.getCharacterSkillParameter("Skirk", "burst", 0, level)!
        + db.getCharacterSkillParameter("Skirk", "burst", 2, level)! * (constellation >= 2 ? 22 : 12)) * 1.05)
      expect(result.appliedEffects.some(effect => effect.id === c2)).toBe(false)
      expect(result.rotation.events).toHaveLength(constellation === 6 ? 4 : 1)
      for (const event of result.rotation.events.slice(1)) expect(scaling(event).coefficient).toBeCloseTo(7.5 * 1.05)
    }
    const c6 = build("Skirk", "DullBlade", 6)
    expect(parameters(c6, burst, []).get("prepared-burst-excess-subtlety")).toBe(5)
    expect(parameters(build(), burst, []).get("prepared-burst-ready")).toBe(0)
    expect(evaluateScenario(scenario(build(), burst), db).actionExpectedDamage).toBe(0)
    for (const [id, coefficient, hits] of [[crystal, 5, 1], [retaliation, 1.8, 3]] as const) {
      const result = evaluateScenario(scenario(c6, id, [hydro]), db)
      expect(scaling(result.rotation.events[0]!).coefficient).toBe(coefficient)
      expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events[0]!.expectedDamage)
      expect(getCombatActionDefinition(id)!.timeline!.damageEvents[0]!.hitCount).toBe(hits)
      expect(evaluateScenario(scenario(c6, id), db).actionExpectedDamage).toBe(0)
      expect(evaluateScenario(scenario({ ...c6, ascension: 0, level: 20,
        talents: { normal: 1, skill: 1, burst: 1 } }, id, [hydro]), db).actionExpectedDamage).toBe(0)
    }
  })

  it("reads All Shall Wither at effective Q level, keeps charged hits excluded, and clears C2 after exit", () => {
    const source = build("Skirk", "DullBlade", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const teammates of [[], [hydro]]) {
      const result = evaluateScenario(scenario(source, normal, teammates), db)
      const bonus = result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus")
      expect(bonus?.kind === "damage_bonus" ? bonus.bonus : undefined)
        .toBeCloseTo(db.getCharacterSkillParameter("Skirk", "burst", teammates.length ? 6 : 3, 13)!)
    }
    expect(evaluateScenario(scenario(source, crystal, [hydro]), db).appliedEffects.some(e => e.label.includes("凋尽"))).toBe(false)
    const offField = resolveCombatActionEffects({ action: getCombatActionDefinition(normal)!, primary: source,
      teammates: [hydro], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
      fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: hydro.buildId } })
    expect(offField.appliedEffects.some(effect => effect.id === c2)).toBe(false)
    expect(offField.appliedEffects.find(effect => effect.id === c4)?.value).toBeCloseTo(0.1)
  })

  it("shares effective E levels with healing, accumulates own ranks, caps fifteen and never mutates builds", () => {
    const skirk = build("Skirk", "DullBlade", 6)
    const qiqi = build("Qiqi", "DullBlade", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    const members = [skirk, qiqi, hydro]
    const saved = structuredClone(members)
    const team = { builds: members, gameData: db }
    expect(resolveEffectiveTalentLevel({ build: skirk, talentSlot: "skill", team }).talentLevel).toBe(14)
    expect(resolveEffectiveTalentLevel({ build: qiqi, talentSlot: "skill", team }).talentLevel).toBe(14)
    expect(resolveEffectiveTalentLevel({ build: skirk, talentSlot: "passive", team }).talentLevel).toBe(1)
    expect(resolveEffectiveTalentLevel({ build: { ...skirk, talents: { ...skirk.talents, skill: 14 } }, talentSlot: "skill", team }).talentLevel).toBe(15)
    const metricId = "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration.heal_tick"
    const result = evaluateCombatMetric({ build: qiqi, metricId, gameData: db,
      context: { teammates: [skirk, hydro], onFieldBuildId: skirk.buildId,
        recipient: { buildId: skirk.buildId, isWithinSourceArea: true } } })
    expect(result.kind).toBe("healing")
    if (result.kind === "healing") expect(result.percentage).toBeCloseTo(db.getCharacterSkillParameter("Qiqi", "skill", 2, 14)!)
    const output = evaluateScenario(scenario(skirk, normal, [hydro]), db)
    expect(output.appliedEffects).toContainEqual(expect.objectContaining({ id: teamLevel, target: "talentLevel", value: 1 }))
    expect(resolveEffectiveTalentLevel({ build: skirk, talentSlot: "skill",
      team: { builds: [...members, build("Diluc", "WasterGreatsword")], gameData: db } }).talentLevel).toBe(13)
    expect(members).toEqual(saved)
  })

  it("discards migrated automatic effect selections without duplicating hits or bypassing preparation", () => {
    const primary = build("Skirk", "DullBlade", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const id of [normal, burst, crystal, retaliation]) {
      const action = getCombatActionDefinition(id)!
      const baseline = evaluateScenario(scenario(primary, id, [hydro]), db)
      const legacy = evaluateScenario(scenario(primary, id, [hydro], { activeEffectIds: [...action.legacyAutomaticEffectIds!] }), db)
      expect(legacy.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
      expect(legacy.rotation.events).toHaveLength(baseline.rotation.events.length)
    }
  })
})
