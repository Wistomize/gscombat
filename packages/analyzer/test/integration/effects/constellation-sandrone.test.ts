import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const ray = "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"
const skill = "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct"
const burst = "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct"
const cluster = "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam."
const c1 = "sandrone.constellation.1.decoding.stellar_reaction_damage_bonus"
const c2 = "sandrone.constellation.2.condensation_ray.crit_damage"
const c2Stacks = "sandrone.constellation.2.condensation_ray.maximum_stacks.crit_damage"
type Result = ReturnType<typeof evaluateScenario>
type Event = Result["rotation"]["events"][number]
type SpecialFormula = Extract<Event["trace"][number], { kind: "special_reaction" }>["formula"]

function build(characterId = "Sandrone", weaponId = "WasterGreatsword", constellation = 0): CharacterBuild {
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

function formula<K extends SpecialFormula["kind"]>(event: Event, kind: K): Extract<SpecialFormula, { kind: K }> {
  const step = event.trace.find(entry => entry.kind === "special_reaction" && entry.formula.kind === kind)
  if (step?.kind !== "special_reaction" || step.formula.kind !== kind) throw new Error(`Missing ${kind}`)
  return step.formula as Extract<SpecialFormula, { kind: K }>
}

function effects(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[], onFieldBuildId?: string) {
  const action = getCombatActionDefinition(targetActionId)!
  const specialReaction = action.specialReaction ?? action.timeline?.damageEvents[0]?.specialReaction
  return resolveCombatActionEffects({ action: { ...action, ...(specialReaction ? { specialReaction } : {}) }, primary, teammates,
    activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: onFieldBuildId ?? null } }).appliedEffects
}

describe("Sandrone approved decoding preparation and independent constellation hits", () => {
  it("qualifies C1 by the source foreground, not the beneficiary, and excludes her own E/Q", () => {
    const source = build("Sandrone", "WasterGreatsword", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    const odette = build("Odette", "DullBlade", 4)
    const teammateAction = "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_superconduct"
    for (const foreground of [source.buildId, odette.buildId, undefined]) {
      expect(effects(odette, teammateAction, [source, lisa], foreground).some(e => e.id === c1))
        .toBe(foreground === source.buildId)
    }
    for (const action of [ray, skill, burst, `${cluster}stellar_superconduct`]) {
      const output = evaluateScenario(scenario(source, action, [lisa]), db)
      expect(output.appliedEffects.some(e => e.id === c1)).toBe(action === ray || action.startsWith(cluster))
    }
    const c0 = evaluateScenario(scenario({ ...source, constellation: 0 }, ray, [lisa]), db)
    expect(c0.appliedEffects.some(e => e.id === c1)).toBe(false)
  })

  it("accumulates C1/C2/C3/C5 once and keeps ray-only critical damage out of E, Q and clusters", () => {
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const constellation of [0, 1, 2, 3, 5, 6]) {
      const primary = build("Sandrone", "WasterGreatsword", constellation)
      const result = evaluateScenario(scenario(primary, ray, [lisa]), db)
      expect(result.rotation.events).toHaveLength(1) // C4 is deliberately not merged into a ray.
      expect(formula(result.rotation.events[0]!, "special_reaction_base_damage").terms![0]!.coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Sandrone", "auto", 5, constellation >= 3 ? 13 : 10)!)
      expect(result.appliedEffects.find(e => e.id === c2)?.value ?? 0).toBeCloseTo(constellation >= 2 ? 0.4 : 0)
      expect(result.appliedEffects.find(e => e.id === c2Stacks)?.value ?? 0).toBeCloseTo(constellation >= 2 ? 0.6 : 0)
      const q = evaluateScenario(scenario(primary, burst, [lisa]), db)
      const qTerms = formula(q.rotation.events[0]!, "special_reaction_base_damage").terms!
      expect(qTerms.reduce((sum, term) => sum + term.coefficient, 0))
        .toBeCloseTo(db.getCharacterSkillParameter("Sandrone", "burst", 2, constellation >= 5 ? 13 : 10)! * 2)
      expect(q.appliedEffects.some(e => [c2, c2Stacks].includes(e.id))).toBe(false)
    }
  })

  it("scales only A1's own E/Q base and respects ascension without amplifying Qiqi's post-bonus flat", () => {
    const lisa = build("Lisa", "ApprenticesNotes")
    const qiqi = build("Qiqi", "DullBlade", 6)
    for (const ascension of [0, 1]) {
      const primary = { ...build(), ascension, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }
      const e = evaluateScenario(scenario(primary, skill, [lisa, qiqi]), db)
      const eBase = formula(e.rotation.events[0]!, "special_reaction_base_damage")
      expect(eBase.terms!.reduce((sum, term) => sum + term.coefficient, 0))
        .toBeCloseTo(db.getCharacterSkillParameter("Sandrone", "skill", 1, 1)! * (ascension ? 4 : 1))
      for (const stacks of [0, 10]) {
        const q = evaluateScenario(scenario(primary, burst, [lisa, qiqi],
          { actionParameters: { "improved-tactics-stacks": stacks } }), db)
        const qBase = formula(q.rotation.events[0]!, "special_reaction_base_damage")
        expect(qBase.terms!.reduce((sum, term) => sum + term.coefficient, 0))
          .toBeCloseTo(db.getCharacterSkillParameter("Sandrone", "burst", 2, 1)! * (1 + (ascension ? stacks * 0.1 : 0)))
        const flat = formula(q.rotation.events[0]!, "special_reaction_flat_damage_addition").flatDamageAddition
        expect(flat).toBeGreaterThan(0)
        expect(flat).toBeCloseTo(formula(e.rotation.events[0]!, "special_reaction_flat_damage_addition").flatDamageAddition)
      }
    }
  })

  it("keeps three C6 four-hit branches independent of talent levels and specific attack categories", () => {
    const primary = build("Sandrone", "WasterGreatsword", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    const sucrose = build("Sucrose", "ApprenticesNotes")
    for (const [branch, coefficient, teammates] of [
      ["ordinary", 1, []], ["stellar_superconduct", 0.8, [lisa]], ["stellar_swirl", 1.2, [sucrose]]
    ] as const) {
      const id = `${cluster}${branch}`
      const result = evaluateScenario(scenario(primary, id, [...teammates]), db)
      expect(result.rotation.events).toHaveLength(1)
      const event = result.rotation.events[0]!
      expect(event.hitCount).toBe(4)
      if (branch !== "ordinary") {
        expect(formula(event, "special_reaction_base_damage").terms![0]!.coefficient).toBeCloseTo(coefficient)
        expect(formula(event, "special_reaction_flat_damage_addition").flatDamageAddition).toBe(0)
      } else {
        const base = event.trace.find(step => step.kind === "scaling_terms")
        expect(base?.kind === "scaling_terms" ? base.terms[0]!.coefficient : undefined).toBe(coefficient)
      }
      expect(getCombatActionDefinition(id)!.talentSlot).toBe("passive")
      expect(getCombatActionDefinition(id)!.attackKind).not.toBe("charged")
      expect(result.appliedEffects.some(e => [c2, c2Stacks].includes(e.id))).toBe(false)
      const lowTalents = evaluateScenario(scenario({ ...primary, talents: { normal: 1, skill: 1, burst: 1 } },
        id, [...teammates]), db)
      expect(lowTalents.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
      const legacyIds = [...(getCombatActionDefinition(id)!.legacyAutomaticEffectIds ?? [])]
      expect(legacyIds).toHaveLength(1)
      const legacy = evaluateScenario(scenario(primary, id, [...teammates], { activeEffectIds: legacyIds }), db)
      expect(legacy.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
      expect(() => evaluateScenario(scenario({ ...primary, constellation: 5 }, id, [...teammates]), db)).toThrow()
    }
  })

  it("gates entire invalid radiance events including external flats and preserves superconduct priority", () => {
    const primary = build("Sandrone", "WasterGreatsword", 6)
    const qiqi = build("Qiqi", "DullBlade", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    const sucrose = build("Sucrose", "ApprenticesNotes")
    for (const action of [ray, skill, burst, `${cluster}stellar_superconduct`, `${cluster}stellar_swirl`]) {
      const invalid = evaluateScenario(scenario(primary, action, [qiqi]), db)
      expect(invalid.rotation.events).toHaveLength(0)
      expect(invalid.actionExpectedDamage).toBe(0)
    }
    const both = [lisa, sucrose, qiqi]
    expect(evaluateScenario(scenario(primary, `${cluster}stellar_superconduct`, both), db).actionExpectedDamage).toBeGreaterThan(0)
    expect(evaluateScenario(scenario(primary, `${cluster}stellar_swirl`, both), db).actionExpectedDamage).toBe(0)
    expect(evaluateScenario(scenario(primary, `${cluster}ordinary`, both), db).actionExpectedDamage).toBe(0)
    const coverage = getCharacterCombatCoverage("Sandrone")!
    expect(coverage.metrics).toHaveLength(5)
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.constellations!.flatMap(rank => rank.clauses).filter(clause => clause.status === "unreviewed"))
      .toEqual([])
  })
})
