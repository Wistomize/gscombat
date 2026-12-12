import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition, getCombatMetricDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveBaseCombatStats, resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const bunny = "amber.skill.explosive_puppet.baron_bunny.explosion"
const aimed = "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize"
const manual = "amber.constellation.2.bunny_triggered.manual_baron_bunny_detonation.damage_bonus"
const wildfire = "amber.constellation.6.wildfire.party_attack_percent"
const weakPoint = "amber.passive.precise_shot.prior_weak_point.attack_percent"
const screen = "ningguang.passive.trove_of_marvelous_treasures.geo_damage_bonus"
const ningCharged = "ningguang.normal.charged_attack.with_star_jades"
const ningBurst = "ningguang.burst.starshatter.full"
const noelleCombo = "noelle.burst.sweeping_time.normal_attack_combo"
const noelleHeal = "noelle.skill.breastplate.heal"
const probability = "noelle.skill.breastplate.healing_trigger_probability"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch13.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

describe("batch 13 cumulative declarations through damage, support and equipment pipelines", () => {
  it("owns all six ranks and keeps user-deferred hits visible rather than counting them as implemented", () => {
    for (const [id, count, gaps] of [["Amber", 3, ["amber.c1.additional-arrow"]], ["Ningguang", 3, []],
      ["Noelle", 4, ["noelle.c4.shield-expiry-damage"]]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending.map(entry => entry.clauseId)).toEqual(gaps)
      expect(coverage.metrics).toHaveLength(count)
    }
  })

  it("keeps Amber's optional prior weak-point ATK separate from crit, manual C2 and automatic team C6", () => {
    const amber = build("Amber", "FavoniusWarbow", 6)
    const plain = evaluateScenario(scenario(amber, aimed), db)
    const selected = evaluateScenario(scenario(amber, aimed, [], { activeEffectIds: [weakPoint] }), db)
    expect(selected.stats.effectiveAttack - plain.stats.effectiveAttack).toBeCloseTo(plain.stats.baseAttack * 0.15)
    expect(selected.stats.critRate).toBe(plain.stats.critRate)
    expect(selected.rotation.events).toHaveLength(1)
    const exploded = evaluateScenario(scenario(amber, bunny, [], { activeEffectIds: [manual] }), db)
    expect(exploded.stats.damageBonus - evaluateScenario(scenario(amber, bunny), db).stats.damageBonus).toBeCloseTo(2)
    expect(exploded.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Amber", "skill", 1, 13))
    const low = { ...amber, level: 60, ascension: 3 }
    expect(evaluateScenario(scenario(low, aimed, [], { activeEffectIds: [weakPoint] }), db).appliedEffects
      .some(effect => effect.id === weakPoint)).toBe(false)
    const ally = build("Ningguang", "ApprenticesNotes")
    for (const onFieldBuildId of [amber.buildId, ally.buildId]) {
      const result = resolveCombatActionEffects({ action: getCombatActionDefinition(ningBurst)!, primary: ally,
        teammates: [amber], activeEffectIds: [weakPoint], enemyCount: 1, baseEnergyRecharge: 1, gameData: db,
        fieldContext: { actionOwnerBuildId: ally.buildId, onFieldBuildId } })
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: wildfire, value: 0.15 }))
      expect(result.appliedEffects.some(effect => effect.id === weakPoint)).toBe(false)
      expect(result.attackPercent).toBeCloseTo(0.15)
    }
    expect(evaluateScenario(scenario(ally, ningBurst, [{ ...amber, constellation: 5 }]), db).appliedEffects
      .some(effect => effect.id === wildfire)).toBe(false)
    const legacy = evaluateScenario(scenario(amber, aimed, [], { activeEffectIds: [wildfire] }), db)
    expect(legacy.actionExpectedDamage).toBeCloseTo(plain.actionExpectedDamage)
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(aimed)!, "bow")
    expect(options.some(option => option.id === weakPoint)).toBe(true)
    expect(options.some(option => option.id === wildfire)).toBe(false)
    const compared = analyzeWeaponComparison(scenario(amber, aimed), db, "FavoniusWarbow", 1)
    expect(compared.weapon.expectedDamage).toBeCloseTo(plain.actionExpectedDamage)
  })

  it("uses real skill cooldowns, charges and a single prepared reset for equipment opportunities", () => {
    const hasCasts = (source: CharacterBuild, seconds: number, count: number) => findCapabilityProviders({
      builds: [source], fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      activeEffectIds: [], gameData: db, sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { measure: "casts", seconds, minimum: count, maximum: count } }
    }).length > 0
    const amber = build("Amber", "HuntersBow")
    expect(hasCasts({ ...amber, constellation: 3 }, 10, 1)).toBe(true)
    expect(hasCasts({ ...amber, constellation: 4 }, 10, 2)).toBe(true)
    // The third use at 12s is evidence of the 20% cooldown reduction, not just a second charge.
    expect(hasCasts({ ...amber, constellation: 6 }, 13, 3)).toBe(true)
    const ning = build("Ningguang", "ApprenticesNotes")
    expect(hasCasts({ ...ning, constellation: 1 }, 10, 1)).toBe(true)
    expect(hasCasts({ ...ning, constellation: 2 }, 10, 2)).toBe(true)
    expect(hasCasts({ ...ning, constellation: 6 }, 10, 3)).toBe(false)
  })

  it("uses one ascension-gated Ningguang Geo bonus in every damage and support path, retaining it off field", () => {
    const ning = build("Ningguang", "ApprenticesNotes", 6)
    const noelle = build("Noelle", "WasterGreatsword")
    for (const actionId of [ningCharged, ningBurst]) {
      const result = evaluateScenario(scenario(ning, actionId), db)
      expect(result.stats.damageBonus).toBeCloseTo(resolveBaseCombatStats(ning, db, "geo").damageBonus + 0.12)
      expect(result.appliedEffects.filter(effect => effect.id === screen)).toHaveLength(1)
    }
    for (const onFieldBuildId of [ning.buildId, noelle.buildId, undefined]) {
      const support = (source: CharacterBuild) => evaluateCombatMetric({ build: source, metricId: screen, gameData: db,
        context: { teammates: [noelle], ...(onFieldBuildId ? { onFieldBuildId } : {}), recipient: { buildId: noelle.buildId } } })
      expect(support(ning).value).toBeCloseTo(0.12)
      expect(support({ ...ning, ascension: 3, level: 60 }).value).toBe(0)
    }
    const back = resolveCombatActionEffects({ action: getCombatActionDefinition(noelleCombo)!, primary: noelle,
      teammates: [ning], activeEffectIds: [], enemyCount: 1, baseEnergyRecharge: 1, gameData: db,
      fieldContext: { actionOwnerBuildId: noelle.buildId, onFieldBuildId: ning.buildId } })
    expect(back.appliedEffects.filter(effect => effect.id === screen)).toEqual([expect.objectContaining({ value: 0.12 })])
    const low = evaluateScenario(scenario({ ...ning, ascension: 3, level: 60 }, ningBurst), db)
    expect(low.appliedEffects.some(effect => effect.id === screen)).toBe(false)
    const c0 = evaluateScenario(scenario({ ...ning, constellation: 0 }, ningCharged), db)
    const c6 = evaluateScenario(scenario(ning, ningCharged), db)
    expect(c0.stats.actionParameters?.["star-jade-count"]).toBe(3)
    expect(c6.stats.actionParameters?.["star-jade-count"]).toBe(7)
  })

  it("separates Noelle's DEF-based E hit, initial shield, successful heal and guaranteed C1 probability", () => {
    const noelle = build("Noelle", "WasterGreatsword")
    const ally = build("Amber", "HuntersBow")
    const core = resolveCoreCombatStats(noelle, db)
    const metric = (constellation: number, metricId: string, onFieldBuildId?: string) => evaluateCombatMetric({
      build: { ...noelle, constellation }, metricId, gameData: db,
      context: { teammates: [ally], ...(onFieldBuildId ? { onFieldBuildId } : {}), recipient: { buildId: noelle.buildId } }
    })
    for (let constellation = 0; constellation <= 6; constellation++) {
      const level = constellation >= 3 ? 13 : 10
      const hit = evaluateScenario(scenario({ ...noelle, constellation }, "noelle.skill.breastplate"), db)
      expect(hit.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({
        kind: "scaling", stat: "defense", coefficient: db.getCharacterSkillParameter("Noelle", "skill", 5, level), value: core.defense }))
      const shield = metric(constellation, "noelle.skill.breastplate.initial_absorption", noelle.buildId)
      expect(shield.value).toBeCloseTo(core.defense * db.getCharacterSkillParameter("Noelle", "skill", 0, level)! +
        db.getCharacterSkillParameter("Noelle", "skill", 6, level)!)
      const heal = metric(constellation, noelleHeal, noelle.buildId)
      expect(heal.value).toBeCloseTo(core.defense * db.getCharacterSkillParameter("Noelle", "skill", 1, level)! +
        db.getCharacterSkillParameter("Noelle", "skill", 7, level)!)
      const chance = metric(constellation, probability, noelle.buildId)
      expect(chance.value).toBe(constellation >= 1 ? 1 : db.getCharacterSkillParameter("Noelle", "skill", 2, level))
      if (constellation >= 1) expect(JSON.stringify(chance.formula)).toContain("治疗概率替换为100%")
    }
    for (const foreground of [ally.buildId, undefined]) {
      for (const id of [noelleHeal, probability]) {
        const result = metric(6, id, foreground)
        expect(result.value).toBe(0)
        expect(result.potentialValue).toBeGreaterThan(0)
        expect(result.conditions).toContainEqual(expect.objectContaining({ kind: "source_healing_capability", satisfied: false }))
      }
    }
    const otherRecipient = evaluateCombatMetric({ build: noelle, metricId: noelleHeal, gameData: db,
      context: { teammates: [ally], onFieldBuildId: noelle.buildId, recipient: { buildId: ally.buildId } } })
    expect(otherRecipient.value).toBeCloseTo(metric(0, noelleHeal, noelle.buildId).value)
    const c0 = evaluateScenario(scenario(noelle, noelleCombo), db)
    const c2 = evaluateScenario(scenario({ ...noelle, constellation: 2 }, noelleCombo), db)
    expect(c2.actionExpectedDamage).toBeCloseTo(c0.actionExpectedDamage)
    const action = getCombatActionDefinition(noelleCombo)!
    const charged = resolveCombatActionEffects({ action: { ...action, attackKind: "charged" },
      primary: { ...noelle, constellation: 2 }, teammates: [], enemyCount: 1, baseEnergyRecharge: 1, gameData: db, activeEffectIds: [] })
    expect(charged.appliedEffects).toContainEqual(expect.objectContaining({ id: "noelle.constellation.2.combat_maid.charged_damage_bonus", value: 0.15 }))
  })

  it("audits flat replacements and keeps the highest unlocked rank independent of declaration order", () => {
    const noelle = build("Noelle", "WasterGreatsword", 6)
    const original = getCombatMetricDefinition(probability)!
    if (original.kind !== "scalar") throw new Error("Expected probability scalar")
    const replacements = { ...original, flatConstellationOverrides: [
      { label: "later", minimumSourceConstellation: 4, value: 0.9 },
      { label: "earlier", minimumSourceConstellation: 1, value: 0.7 }
    ] }
    expect(evaluateScalarMetric(replacements, { build: noelle, metricId: probability, gameData: db,
      context: { onFieldBuildId: noelle.buildId, recipient: { buildId: noelle.buildId } } }).value).toBe(0.9)
    const coverage = getCharacterCombatCoverage("Noelle")!
    for (const invalid of [
      { ...original, flatConstellationOverrides: [{ label: "invalid", minimumSourceConstellation: 1, value: 1.1 }] },
      { ...original, flatConstellationOverrides: [...original.flatConstellationOverrides!, ...original.flatConstellationOverrides!] },
      { ...original, sourceHealingCapabilityId: "amber.kit.healing" }
    ]) {
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(coverage, invalid, db, new Set(), issues)
      expect(issues.some(issue => issue.code === "invalid-metric-expression")).toBe(true)
    }
  })
})
