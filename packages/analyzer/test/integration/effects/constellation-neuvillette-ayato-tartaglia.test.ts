import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition, getCombatActionEffectDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionStatEffect } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateActionEffect } from "../../../src/audit/effect-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveEffectValue } from "../../../src/effects/value-resolution.js"
import { resolveActionScenarioParameters } from "../../../src/evaluators/scenario-parameters.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const judgment = "neuvillette.normal.charged_attack.equitable_judgment.single_tick"
const torrents = "neuvillette.constellation.6.wrathful_recompense.three_droplets.six_waterfalls"
const glory = "past-draconic-glories-stack-count"
const neuvC2 = "neuvillette.constellation.2.judicial_exhortation.full_past_draconic_glories.crit_damage"
const shunsuiken = "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit"
const namisen = "namisen-stack-count"
const ayatoC1 = "kamisato_ayato.constellation.1.kyoika_fushi.low_hp_target.shunsuiken.damage_bonus"
const ayatoC2 = "kamisato_ayato.constellation.2.world_source.namisen_three_stacks.hp_percent"
const ayatoQ = "kamisato_ayato.burst.suiyuu.normal_damage_bonus"
const melee = "tartaglia.skill.foul_legacy_raging_tide.melee_normal.first_hit"
const ranged = "tartaglia.normal.auto.first_hit"
const skill = "tartaglia.skill.foul_legacy_raging_tide.stance_activation"
const burst = "tartaglia.burst.havoc_obliteration.melee_burst"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch22.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null,
  selectedParameters?: Record<string, number>, activeEffectIds: string[] = []) {
  const action = getCombatActionDefinition(actionId)!
  const fieldContext = { actionOwnerBuildId: primary.buildId, onFieldBuildId }
  const resolvedActionParameters = resolveActionScenarioParameters(action, selectedParameters, primary.constellation,
    { build: primary, teammates, fieldContext, activeEffectIds, gameData: db })
  const input = { action, primary, teammates, fieldContext, resolvedActionParameters, activeEffectIds,
    baseEnergyRecharge: 1, enemyCount: 1, gameData: db }
  const snapshots = resolveScenarioSourceStatMaps({ ...input, buffs: [] })
  return { ...snapshots, ...resolveCombatActionEffects({ ...input, ...snapshots }) }
}

describe("batch 22 cumulative constellations and validated stack effects", () => {
  it("owns six ranks, preserves metric IDs and exposes only Tartaglia's explicitly declined C4 as missing", () => {
    for (const [id, count] of [["Neuvillette", 2], ["KamisatoAyato", 1], ["Tartaglia", 2]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending.map(entry => entry.clauseId)).toEqual(id === "Tartaglia" ? ["tartaglia.c4.periodic-riptide"] : [])
      expect(coverage.metrics).toHaveLength(count)
    }
    for (const [id, weapon, effectId] of [[judgment, "catalyst", neuvC2], [shunsuiken, "sword", ayatoC2]] as const) {
      expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(id)!, weapon)
        .some(option => option.id === effectId)).toBe(false)
    }
  })

  it("adds C1 once to reaction-only stacks and derives C2 from that same capped total", () => {
    for (const constellation of [0, 1, 2, 3, 6]) for (const reactions of [0, 1, 2, 3]) {
      const primary = build("Neuvillette", "ApprenticesNotes", constellation)
      const result = evaluateScenario(scenario(primary, judgment, [], { actionParameters: { [glory]: reactions } }), db)
      const total = Math.min(3, reactions + (constellation >= 1 ? 1 : 0))
      const multiplier = [1, 1.1, 1.25, 1.6][total]!
      const coefficient = db.getCharacterSkillParameter("Neuvillette", "auto", 4, constellation >= 3 ? 13 : 10)!
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling", coefficient: expect.closeTo(coefficient * multiplier) })
      expect(result.appliedEffects.find(effect => effect.id === neuvC2)?.value ?? 0)
        .toBeCloseTo(constellation >= 2 ? total * 0.14 : 0)
      expect(result.stats.actionParameters).toEqual({ [glory]: reactions })
    }
    const primary = build("Neuvillette", "ApprenticesNotes", 2)
    const automatic = evaluateScenario(scenario(primary, judgment, [], { actionParameters: { [glory]: 0 } }), db)
    const oldSelection = evaluateScenario(scenario(primary, judgment, [],
      { actionParameters: { [glory]: 0 }, activeEffectIds: [neuvC2] }), db)
    expect(oldSelection.actionExpectedDamage).toBe(automatic.actionExpectedDamage)
    const lowAsc = { ...primary, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const locked = evaluateScenario(scenario(lowAsc, judgment, [], { actionParameters: { [glory]: 3 } }), db)
    expect(locked.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling", coefficient: 0.073186 })
    expect(locked.appliedEffects.some(effect => effect.id === neuvC2)).toBe(false)
    for (const value of [-1, 4, 1.5]) expect(() => evaluateScenario(scenario(primary, judgment, [],
      { actionParameters: { [glory]: value } }), db)).toThrow(/allowed integer/)
  })

  it("calculates exactly two C6 torrents with actual A1/C2, not six hits or normal-talent scaling", () => {
    const primary = build("Neuvillette", "ApprenticesNotes", 6)
    for (const reactions of [0, 1, 2, 3]) {
      const result = evaluateScenario(scenario(primary, torrents, [], { actionParameters: { [glory]: reactions } }), db)
      const multiplier = [1.1, 1.25, 1.6, 1.6][reactions]!
      expect(result.rotation.events).toHaveLength(2)
      for (const event of result.rotation.events) {
        expect(event.trace[0]).toMatchObject({ kind: "scaling_terms",
          terms: [{ stat: "hp", coefficient: expect.closeTo(0.1 * multiplier) }],
          after: expect.closeTo(result.stats.effectiveHp! * 0.1 * multiplier) })
        expect(event.trace.find(step => step.kind === "expected_crit"))
          .toMatchObject({ critDamage: expect.closeTo(0.884 + 0.14 * Math.min(3, reactions + 1)) })
      }
      expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events[0]!.expectedDamage * 2)
      expect(evaluateScenario(scenario({ ...primary, talents: { ...primary.talents, normal: 1 } }, torrents, [],
        { actionParameters: { [glory]: reactions } }), db).actionExpectedDamage).toBe(result.actionExpectedDamage)
    }
    expect(() => evaluateScenario(scenario({ ...primary, constellation: 5 }, torrents), db)).toThrow(/constellation|C6/)
    const lowAsc = { ...primary, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const locked = evaluateScenario(scenario(lowAsc, torrents), db)
    expect(locked.rotation.events).toHaveLength(2)
    expect(locked.rotation.events[0]!.trace[0]).toMatchObject({ terms: [{ stat: "hp", coefficient: 0.1 }] })
    expect(locked.appliedEffects.some(effect => effect.id === neuvC2)).toBe(false)
  })

  it("feeds Ayato's actual C2 threshold into both HP and Jade Cutter conversion without a second toggle", () => {
    const primary = build("KamisatoAyato", "PrimordialJadeCutter", 6)
    for (const stacks of [0, 1, 2, 3, 4, 5]) {
      const result = evaluateScenario(scenario(primary, shunsuiken, [], { actionParameters: { [namisen]: stacks } }), db)
      expect(result.stats.hpPercent).toBeCloseTo(0.2 + (stacks >= 3 ? 0.5 : 0))
      expect(result.appliedEffects.find(effect => effect.id === "weapon.primordial-jade-cutter.hp-sourced-flat-attack")?.value)
        .toBeCloseTo(result.stats.effectiveHp! * 0.012)
      expect(result.stats.scalingTerms?.[1]?.coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("KamisatoAyato", "skill", 4, 13)! * stacks)
      for (const event of result.rotation.events.slice(1)) {
        expect(event.trace[0]).toMatchObject({ kind: "scaling", stat: "attack", coefficient: 4.5,
          value: expect.closeTo(result.stats.effectiveAttack) })
      }
    }
    const other = build("Lisa", "ApprenticesNotes")
    for (const foreground of [primary.buildId, other.buildId, null]) {
      for (const stacks of [2, 3]) {
        const result = scoped(primary, shunsuiken, [other], foreground, { [namisen]: stacks }, [ayatoC2])
        expect(result.appliedEffects.find(effect => effect.id === ayatoC2)?.value ?? 0)
          .toBe(foreground === primary.buildId && stacks >= 3 ? 0.5 : 0)
      }
    }
    expect(() => evaluateScenario(scenario({ ...primary, constellation: 1 }, shunsuiken, [],
      { actionParameters: { [namisen]: 5 } }), db)).toThrow(/allowed integer/)
  })

  it("inherits C1 and Q on each C6 extra strike but never adds Namisen's HP scaling", () => {
    const primary = build("KamisatoAyato", "DullBlade", 6)
    const baseline = evaluateScenario(scenario(primary, shunsuiken, [], { actionParameters: { [namisen]: 0 } }), db)
    const full = evaluateScenario(scenario(primary, shunsuiken), db)
    const lowEnemy = evaluateScenario(scenario(primary, shunsuiken, [], { activeEffectIds: [ayatoC1] }), db)
    expect(full.rotation.events).toHaveLength(3)
    for (let index = 1; index < 3; index++) {
      expect(full.rotation.events[index]!.trace[0]).toMatchObject({ kind: "scaling", stat: "attack", coefficient: 4.5 })
      expect(full.rotation.events[index]!.expectedDamage).toBe(baseline.rotation.events[index]!.expectedDamage)
      expect(lowEnemy.rotation.events[index]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: expect.closeTo(0.6) })
      expect(lowEnemy.rotation.events[index]!.expectedDamage / full.rotation.events[index]!.expectedDamage).toBeCloseTo(1.6 / 1.2)
    }
    const childe = build("Tartaglia", "HuntersBow")
    for (const foreground of [primary.buildId, childe.buildId, null]) {
      const result = scoped(childe, melee, [primary], foreground)
      expect(result.appliedEffects.find(effect => effect.id === ayatoQ)?.value ?? 0)
        .toBe(foreground === childe.buildId ? 0.2 : 0)
    }
    expect(scoped(childe, skill, [primary], childe.buildId).appliedEffects.some(effect => effect.id === ayatoQ)).toBe(false)
    for (const constellation of [0, 5]) {
      const source = { ...primary, constellation, talents: { ...primary.talents, burst: 1 } }
      expect(scoped(childe, melee, [source], childe.buildId).appliedEffects.find(effect => effect.id === ayatoQ)?.value)
        .toBe(db.getCharacterSkillParameter("KamisatoAyato", "burst", 1, constellation >= 5 ? 4 : 1))
    }
  })

  it("shares Tartaglia's normal level, while melee keeps E coefficients and ordinary-attack bonuses", () => {
    for (const constellation of [0, 3, 5, 6]) {
      const primary = build("Tartaglia", "HuntersBow", constellation)
      const configured = structuredClone(primary)
      const normal = evaluateScenario(scenario(primary, ranged), db)
      const hit = evaluateScenario(scenario(primary, melee), db)
      const q = evaluateScenario(scenario(primary, burst), db)
      expect(normal.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Tartaglia", "auto", 0, 11))
      expect(hit.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Tartaglia", "skill", 1, constellation >= 3 ? 13 : 10))
      expect(q.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Tartaglia", "burst", 0, constellation >= 5 ? 13 : 10))
      expect(hit.rotation.events).toHaveLength(1)
      expect(q.rotation.events).toHaveLength(1)
      expect(primary).toEqual(configured)
    }
    const primary = build("Neuvillette", "ApprenticesNotes", 3)
    const childe = build("Tartaglia", "HuntersBow")
    expect(resolveEffectiveTalentLevel({ build: primary, talentSlot: "normal", team: { builds: [primary, childe], gameData: db } }))
      .toMatchObject({ configuredLevel: 10, talentLevel: 14, bonuses: expect.arrayContaining([
        expect.objectContaining({ sourceBuildId: childe.buildId, value: 1, kind: "team" })
      ]) })
    const shared = evaluateScenario(scenario(primary, judgment, [childe]), db)
    // Summary multiplier includes A1; the source talent remains level 14 rather than level 13 or 15.
    expect(shared.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Neuvillette", "auto", 4, 14)! * 1.6)
  })

  it("counts C1 shortened cooldown and one C6 reset as equipment opportunities, not additional damage hits", () => {
    const hasCount = (constellation: number, seconds: number, count: number) => {
      const primary = build("Tartaglia", "HuntersBow", constellation)
      return findCapabilityProviders({ builds: [primary], gameData: db, activeEffectIds: [],
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
        sourceBuildId: primary.buildId, recipientBuildId: primary.buildId,
        requirement: { kind: "skill_cast", provider: "source", recipient: "source",
          opportunityWindow: { seconds, minimum: count, maximum: count, measure: "casts" } }
      }).length > 0
    }
    expect(hasCount(0, 5, 1)).toBe(true)
    expect(hasCount(1, 5, 2)).toBe(true)
    expect(hasCount(6, 5, 3)).toBe(true)
    expect(hasCount(6, 5, 4)).toBe(false)
  })

  it("rejects incomplete/foreign/invalid lookup declarations and reuses validated parameter errors", () => {
    const primary = build("KamisatoAyato", "DullBlade", 2)
    const action = getCombatActionDefinition(shunsuiken)!
    const base = getCombatActionEffectDefinition(ayatoC2) as CombatActionStatEffect
    if (base.value.kind !== "action_parameter_lookup") throw new Error("Expected the reviewed C2 lookup")
    const values = base.value.values
    const malformed: CombatActionStatEffect[] = [
      { ...base, value: { ...base.value, values: values.filter(entry => entry.parameterValue !== 3) } },
      { ...base, value: { ...base.value, values: [...values, values[0]!] } },
      { ...base, value: { ...base.value, parameterId: "foreign-parameter" } },
      { ...base, value: { ...base.value, values: [{ parameterValue: 0, value: Infinity }] } },
      { ...base, target: "attackPercent" },
      { ...base, targetFilter: { ...base.targetFilter, recipientSourceRelation: "not_source" } }
    ]
    for (const effect of malformed) {
      const issues: CombatRegistryIntegrityIssue[] = []
      validateActionEffect("KamisatoAyato", effect, new Set(), new Map([[action.id, action]]), issues)
      expect(issues.some(issue => issue.code === "invalid-action-parameter-lookup")).toBe(true)
      expect(() => resolveEffectValue(effect, { action, primary, teammates: [], activeEffectIds: [], gameData: db, baseEnergyRecharge: 1,
        resolvedActionParameters: new Map([[namisen, 3]]) }, 1, primary)).toThrow()
    }
    const issues: CombatRegistryIntegrityIssue[] = []
    validateActionEffect("KamisatoAyato", base, new Set(), new Map([[action.id, action]]), issues)
    expect(issues).toEqual([])
    expect(() => evaluateScenario(scenario(primary, shunsuiken, [],
      { actionParameters: { "foreign-parameter": 3 } }), db)).toThrow(/does not declare scenario parameter/)
  })
})
