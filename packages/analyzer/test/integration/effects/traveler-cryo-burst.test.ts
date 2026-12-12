import { afterAll, describe, expect, it } from "vitest"
import { getCombatActionDefinition, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { validateActionTimeline, type CombatRegistryIntegrityIssue } from "../../../src/audit/timeline-integrity.js"
import { resolveDeclaredEventHitCount } from "../../../src/evaluators/shared.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const actionId = "traveler.cryo.burst.ice_forged_edge.full_cold_radiance.stellar_superconduct"
const chargedActionId = "traveler.cryo.normal.icebound_charged_attack.stellar_superconduct"
const dongxuan = "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"

function scenario(gender: "male" | "female", constellation: number, stacks: number,
  teammates: CharacterBuild[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario,
    primary: { ...raidenNationalBuiltinScenario.primary, buildId: "cryo-burst.traveler", characterId: "Traveler",
      variant: { kind: "traveler", element: "cryo", gender }, constellation,
      artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "DullBlade", level: 90, ascension: 6, refinement: 1 } },
    teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: "cryo-burst.traveler", actionParameters: { "cold-radiance-stacks": stacks } } }
}

describe("Cryo Traveler per-hit parameter binding", () => {
  it("settles both charged slashes with their own 140% term and each eligible external addition", () => {
    for (const gender of ["male", "female"] as const) {
      const base = scenario(gender, 0, 0)
      const { variant: _variant, ...companion } = base.primary
      const qiqi: CharacterBuild = { ...companion, buildId: "cryo-charged.qiqi", characterId: "Qiqi", constellation: 6 }
      const ownerId = gender === "male" ? "TravelerCryoM" : "TravelerCryoF"
      for (const constellation of [0, 6]) {
        const result = evaluateScenario({ ...base, targetActionId: chargedActionId,
          primary: { ...base.primary, constellation }, teammates: [qiqi],
          conditions: { ...base.conditions, actionParameters: {} } }, db)
        expect(result.rotation.events).toHaveLength(2)
        const flat = result.appliedEffects.find(effect => effect.id === dongxuan)!.value
        for (const [index, event] of result.rotation.events.entries()) {
          expect(event.hitCount).toBe(1)
          const trace = event.trace.find(entry => "stage" in entry && entry.stage === "base_damage")!
          if (!("formula" in trace) || trace.formula.kind !== "special_reaction_base_damage") {
            throw new Error("Missing special charged-slash base")
          }
          const terms = trace.formula.terms!
          expect(terms.map(term => term.coefficient))
            .toEqual([db.getCharacterSkillParameter(ownerId, "auto", 5 + index, 10), expect.closeTo(1.4, 10)])
          expect(terms.every(term => term.stat === "attack")).toBe(true)
          expect(terms[1]!.value).toBeCloseTo(result.stats.effectiveAttack)
          expect(trace.after).toBeCloseTo(terms.reduce((sum, term) => sum + term.value * term.coefficient, 0))
          expect(event.appliedEffectIds).toContain(dongxuan)
          expect(event.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
            kind: "special_reaction_flat_damage_addition", flatDamageAddition: flat
          }) }))
        }
        expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
        const withoutEquipmentPreparation = evaluateScenario({ ...base, targetActionId: chargedActionId,
          primary: { ...base.primary, constellation }, teammates: [qiqi],
          conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: base.primary.buildId } }, db)
        expect(withoutEquipmentPreparation.appliedEffects.find(effect =>
          effect.id === "traveler.cryo.special_charged_attack.icebound.fixed_attack_scaling"))
          .toMatchObject({ target: "specialReactionBaseDamageFlat", value: expect.closeTo(result.stats.effectiveAttack * 1.4) })
        expect(withoutEquipmentPreparation.rotation.events.map(event =>
          event.trace.find(entry => "stage" in entry && entry.stage === "base_damage")))
          .toEqual(result.rotation.events.map(event => event.trace.find(entry => "stage" in entry && entry.stage === "base_damage")))
      }
    }
  })

  it.each(["male", "female"] as const)("settles three or five independent spear hits for %s Traveler", (gender) => {
    for (const [constellation, spear, stack] of [[0, 0.661572, 0.033079], [3, 0.781022, 0.039051]] as const) {
      for (const stacks of [0, 7, 8]) {
        const result = evaluateScenario(scenario(gender, constellation, stacks), db)
        expect(result.rotation.events).toHaveLength(stacks === 8 ? 5 : 3)
        for (const event of result.rotation.events) {
          expect(event.hitCount).toBe(1)
          const trace = event.trace.find(entry => "stage" in entry && entry.stage === "base_damage")!
          if (!("formula" in trace) || trace.formula.kind !== "special_reaction_base_damage") {
            throw new Error("Missing special reaction base")
          }
          const terms = trace.formula.terms!
          expect(terms.map(term => term.coefficient)).toEqual([spear, stack * stacks])
          expect(trace.after / terms[0]!.value).toBeCloseTo(spear + stack * stacks, 8)
        }
        expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
      }
    }
  })

  it("consumes Qiqi C6 only on the first four actual hits, restarting the quota for each calculation", () => {
    const { variant: _variant, ...base } = scenario("female", 0, 8).primary
    const qiqi: CharacterBuild = { ...base,
      buildId: "cryo-burst.qiqi", characterId: "Qiqi", constellation: 6 }
    for (const stacks of [0, 7, 8, 8]) {
      const request = scenario("female", 6, stacks, [qiqi])
      const result = evaluateScenario(request, db)
      expect(result.rotation.events.map(event => event.appliedEffectIds?.includes(dongxuan) ?? false))
        .toEqual(stacks === 8 ? [true, true, true, true, false] : [true, true, true])
      const flat = result.appliedEffects.find(effect => effect.id === dongxuan)!.value
      for (const [index, event] of result.rotation.events.entries()) expect(event.trace).toContainEqual(expect.objectContaining({
        formula: expect.objectContaining({ kind: "special_reaction_flat_damage_addition", flatDamageAddition: index < 4 ? flat : 0 })
      }))
      expect(request.conditions.actionParameters?.["cold-radiance-stacks"]).toBe(stacks)
    }
    const locked = evaluateScenario(scenario("male", 6, 8, [{ ...qiqi, constellation: 5 }]), db)
    expect(locked.appliedEffects.some(effect => effect.id === dongxuan)).toBe(false)
  })

  it("rejects incomplete, duplicate, fractional or negative hit-count lookups instead of inventing hits", () => {
    const action = getCombatActionDefinition(actionId)!
    const event = action.timeline!.damageEvents[3]!
    const parameters = new Map(action.scenarioParameters!.map(parameter => [parameter.id, parameter]))
    for (const values of [[], [{ parameterValue: 8, hitCount: 1 }, { parameterValue: 8, hitCount: 0 }],
      [{ parameterValue: 8, hitCount: -1 }], [{ parameterValue: 8, hitCount: 1.5 }]]) {
      const invalid = { ...event, hitCount: { kind: "scenario_parameter_lookup" as const, parameterId: "cold-radiance-stacks", values } }
      const issues: CombatRegistryIntegrityIssue[] = []
      validateActionTimeline("Traveler", ["TravelerCryoF"], { ...action,
        timeline: { ...action.timeline!, damageEvents: [invalid] } }, parameters, db, issues)
      expect(issues.some(issue => issue.code === "invalid-damage-event-scenario-parameter" ||
        issue.code === "invalid-action-scenario-parameter-reference")).toBe(true)
      expect(() => resolveDeclaredEventHitCount(invalid, new Map([["cold-radiance-stacks", 8]]), actionId)).toThrow(/hit count/)
    }
    for (const stacks of [-1, 8.5, 9]) expect(() => evaluateScenario(scenario("male", 0, stacks), db)).toThrow()
  })
})
