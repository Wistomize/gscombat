import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateCombatRegistryIntegrity } from "../../../src/audit/registry-integrity.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const cynoNormal = "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit"
const bolt = "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction"
const starBolt = "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct"
const cynoC1 = "cyno.constellation.1.ordinance_unceasing_vigil.radiance.elemental_mastery"
const cynoC2 = "cyno.constellation.2.ceremony_homecoming_of_spirits.radiance.max_stacks.stellar_superconduct_damage_bonus"
const sethosShot = "sethos.normal.royal_reed_archery.shadowpiercing_shot"
const sethosC2 = "sethos.constellation.2.secret_rite_papyrus."
const sethosC4 = "sethos.constellation.4.beneficent_plumage.elemental_mastery"
const thunder = "flins.burst.thunder_symphony.lunar_charged"
const extraThunder = "flins.burst.thunder_symphony.additional_lunar_charged"
const sandroneRay = "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"
type Result = ReturnType<typeof evaluateScenario>

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch21.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId, ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null,
  activeEffectIds: string[] = [], enemyCount = 1) {
  const input = { action: getCombatActionDefinition(actionId)!, primary, teammates,
    activeEffectIds, baseEnergyRecharge: 1, enemyCount, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } }
  const snapshots = resolveScenarioSourceStatMaps({ ...input, buffs: [] })
  return resolveCombatActionEffects({ ...input, ...snapshots }).appliedEffects
}

function specialStage(result: Result, stage: string) {
  const entry = result.rotation.events[0]?.trace.find(step => step.kind === "special_reaction" && step.stage === stage)
  if (entry?.kind !== "special_reaction") throw new Error(`Missing special stage ${stage}`)
  return entry
}

describe("batch 21 cumulative constellations and shared preparation boundaries", () => {
  it("owns every rank, preserves metric IDs and records the declined independent C2 hit explicitly", () => {
    for (const [id, metricCount] of [["Cyno", 4], ["Sethos", 1], ["Flins", 2]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
      expect(coverage.metrics).toHaveLength(metricCount)
    }
    const flinsC2 = getCharacterCombatCoverage("Flins")!.constellations![1]!.clauses
    expect(flinsC2.find(entry => entry.id === "flins.c2.independent-lunar-charged")?.status).toBe("out_of_scope")
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(sethosShot)!, "bow")
    expect(options.some(option => option.id.startsWith(sethosC2))).toBe(false)
  })

  it("transfers Cyno C1/C2 only to the real foreground and refuses old selections without Radiance", () => {
    const cyno = build("Cyno", "BeginnersProtector", 6)
    const sandrone = build("Sandrone", "WasterGreatsword")
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const foreground of [cyno.buildId, sandrone.buildId, lisa.buildId, null]) {
      for (const selected of [[], [cynoC1, cynoC2]]) {
        for (const [primary, action, teammates] of [
          [cyno, starBolt, [sandrone, lisa]], [sandrone, sandroneRay, [cyno, lisa]]
        ] as const) {
          const effects = scoped(primary, action, [...teammates], foreground, selected)
          expect(effects.find(effect => effect.id === cynoC1)?.value ?? 0).toBe(foreground === primary.buildId ? 200 : 0)
          expect(effects.find(effect => effect.id === cynoC2)?.value ?? 0).toBe(foreground === primary.buildId ? 0.8 : 0)
        }
      }
    }
    for (const constellation of [0, 1, 2, 6]) {
      const primary = { ...cyno, constellation }
      const effects = scoped(primary, starBolt, [sandrone], primary.buildId)
      expect(effects.find(effect => effect.id === cynoC1)?.value ?? 0).toBe(constellation >= 1 ? 200 : 0)
      expect(effects.find(effect => effect.id === cynoC2)?.value ?? 0).toBe(constellation >= 2 ? 0.8 : 0)
      expect(scoped(primary, starBolt, [lisa], primary.buildId, [cynoC1, cynoC2])
        .some(effect => [cynoC1, cynoC2].includes(effect.id))).toBe(false)
    }
  })

  it("places Starsame A4 after reaction scaling, keeps one bolt and respects ascension/field/replacement gates", () => {
    const cyno = build("Cyno", "BeginnersProtector", 6)
    const sandrone = build("Sandrone", "WasterGreatsword")
    const qiqi = build("Qiqi", "DullBlade", 6)
    for (const stored of [0, 12]) {
      const result = evaluateScenario(scenario(cyno, starBolt, [sandrone],
        { actionParameters: { "stored-elemental-applications": stored } }), db)
      expect(result.rotation.events).toHaveLength(1)
      expect(specialStage(result, "base_damage").after).toBeCloseTo(2 * result.stats.effectiveAttack)
      const flat = specialStage(result, "flat_damage_addition")
      expect(flat.before).toBeCloseTo(specialStage(result, "reaction_damage_bonus").after)
      expect(flat.after - flat.before).toBeCloseTo(6 * result.stats.elementalMastery)
      expect(flat.formula).toMatchObject({ flatDamageAddition: 6 * result.stats.elementalMastery })
      expect(result.rotation.events[0]!.trace.some(step => ["damage_bonus", "defense"].includes(step.kind))).toBe(false)
      expect(result.rotation.events[0]!.trace.at(-1)?.after).toBeCloseTo(result.actionExpectedDamage)
    }
    const ordinary = evaluateScenario(scenario(cyno, bolt), db)
    expect(ordinary.rotation.events).toHaveLength(1)
    expect(ordinary.stats.scalingTerms).toEqual([{ stat: "attack", coefficient: 1 }, { stat: "elementalMastery", coefficient: 2.5 }])
    for (const [primary, action, team, conditions] of [
      [cyno, bolt, [sandrone, qiqi], {}], [cyno, starBolt, [], {}],
      [{ ...cyno, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }, starBolt, [sandrone, qiqi], {}]
    ] as const) {
      const result = evaluateScenario(scenario(primary, action, [...team], conditions), db)
      expect(result.actionExpectedDamage).toBe(0)
      expect(result.rotation.events).toHaveLength(0)
    }
    const lowAsc = { ...cyno, level: 60, ascension: 3, talents: { normal: 4, skill: 4, burst: 4 } }
    // Public input rejects an on-field-only action assigned to a background source before evaluation.
    expect(() => evaluateScenario(scenario(cyno, starBolt, [sandrone], { onFieldBuildId: sandrone.buildId }), db))
      .toThrow("前后台要求冲突")
    expect(specialStage(evaluateScenario(scenario(lowAsc, starBolt, [sandrone]), db), "flat_damage_addition").formula)
      .toMatchObject({ flatDamageAddition: 0 })
    // Locked terms remain explicit zero-coefficient trace entries, not absent terms.
    expect(evaluateScenario(scenario(lowAsc, bolt), db).stats.scalingTerms).toEqual([
      { stat: "attack", coefficient: 1 }, { stat: "elementalMastery", coefficient: 0 }
    ])
    expect(() => evaluateScenario(scenario({ ...cyno, constellation: 5 }, starBolt, [sandrone]), db)).toThrow(/constellation|C6/)
    expect(() => evaluateScenario(scenario(cyno, starBolt, [sandrone],
      { actionParameters: { "prepared-duststalker-bolt-count": 1 } }), db)).toThrow()
  })

  it("uses cumulative talent levels and same-hit Sethos A4, without treating cooldown or enemy count as damage", () => {
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) {
      const sethos = build("Sethos", "HuntersBow", constellation)
      const result = evaluateScenario(scenario(sethos, sethosShot, [], { enemyCount: 2 }), db)
      const effectiveLevel = constellation >= 3 ? 13 : 10
      expect(result.stats.scalingTerms).toEqual([
        { stat: "attack", coefficient: db.getCharacterSkillParameter("Sethos", "auto", 6, effectiveLevel) },
        { stat: "elementalMastery", coefficient: db.getCharacterSkillParameter("Sethos", "auto", 7, effectiveLevel) },
        { stat: "elementalMastery", coefficient: 7 }
      ])
      expect(result.rotation.events).toHaveLength(1)
      expect(result.stats.critRate).toBeCloseTo(constellation >= 1 ? 0.2 : 0.05)
      expect(result.appliedEffects.find(effect => effect.id === sethosC4)?.value ?? 0).toBe(constellation >= 4 ? 80 : 0)
    }
    const lowAsc = { ...build("Sethos", "HuntersBow", 6), level: 60, ascension: 3, talents: { normal: 4, skill: 4, burst: 4 } }
    expect(evaluateScenario(scenario(lowAsc, sethosShot), db).stats.scalingTerms?.[2])
      .toEqual({ stat: "elementalMastery", coefficient: 0 })
    const cyno = build("Cyno", "BeginnersProtector", 6)
    const result = evaluateScenario(scenario(cyno, cynoNormal), db)
    expect(result.stats.scalingTerms?.[0]?.coefficient).toBe(db.getCharacterSkillParameter("Cyno", "burst", 0, 13))
  })

  it("automatically prepares one/two Sethos C2 stacks and shares C4 across front/back only with two enemies", () => {
    const sethos = build("Sethos", "HuntersBow", 6)
    const lowAsc = { ...sethos, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const hydro = build("Barbara", "ApprenticesNotes")
    const anemo = build("Jean", "DullBlade")
    for (const [primary, teammates, bonus] of [[sethos, [], 0.3], [lowAsc, [], 0.15],
      [lowAsc, [hydro], 0.3], [lowAsc, [anemo], 0.15]] as const) {
      for (const activeEffectIds of [[], [sethosC2 + "one_stack.electro_damage_bonus"], [sethosC2 + "two_stacks.electro_damage_bonus"]]) {
        const result = evaluateScenario(scenario(primary, sethosShot, [...teammates], { activeEffectIds }), db)
        expect(result.appliedEffects.filter(effect => effect.id.startsWith(sethosC2)).map(effect => effect.value)).toEqual([bonus])
      }
    }
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const foreground of [sethos.buildId, lisa.buildId, null]) for (const enemies of [1, 2, 4]) {
      const effects = scoped(lisa, "lisa.skill.violet_arc.point_press", [sethos], foreground, [], enemies)
      expect(effects.find(effect => effect.id === sethosC4)?.value ?? 0).toBe(enemies >= 2 ? 80 : 0)
    }
  })

  it("requires both fullgleam and a thundercloud for Flins's extra hit, keeping the primary hit unchanged", () => {
    const flins = build("Flins", "BeginnersProtector", 6)
    const ineffa = build("Ineffa", "BeginnersProtector")
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const [team, qualifies] of [[[], false], [[ineffa], false], [[hydro], false], [[ineffa, hydro], true]] as const) {
      const extra = evaluateScenario(scenario(flins, extraThunder, [...team]), db)
      const main = evaluateScenario(scenario(flins, thunder, [...team]), db)
      expect(extra.rotation.events).toHaveLength(qualifies ? 1 : 0)
      expect(extra.actionExpectedDamage > 0).toBe(qualifies)
      expect(main.actionExpectedDamage).toBeGreaterThan(0)
      if (qualifies) {
        expect(specialStage(extra, "base_damage").after).toBeCloseTo(extra.stats.effectiveAttack *
          db.getCharacterSkillParameter("Flins", "burst", 6, 13)!)
        expect(extra.rotation.events[0]!.trace.some(step => ["damage_bonus", "defense"].includes(step.kind))).toBe(false)
      }
    }
  })

  it("retains Flins C2 after exit and cumulatively replaces A4 while keeping self/party C6 elevation separate", () => {
    const flins = build("Flins", "BeginnersProtector", 6)
    const ineffa = build("Ineffa", "BeginnersProtector")
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) {
      const own = evaluateScenario(scenario({ ...flins, constellation }, thunder, [ineffa, hydro]), db)
      const conversions = own.appliedEffects.filter(effect => effect.id.includes("whispers_of_the_spectral_flame"))
      expect(conversions).toHaveLength(1)
      expect(conversions[0]!.value).toBeCloseTo(Math.min(own.stats.effectiveAttack * (constellation >= 4 ? 0.1 : 0.08), constellation >= 4 ? 220 : 160))
      expect(own.appliedEffects.find(effect => effect.id === "flins.constellation.2.electro_resistance_reduction")?.value ?? 0)
        .toBe(constellation >= 2 ? 0.25 : 0)
      expect(own.appliedEffects.filter(effect => effect.id.startsWith("flins.constellation.6.")).reduce((sum, effect) => sum + effect.value, 0))
        .toBeCloseTo(constellation >= 6 ? 0.45 : 0)
      expect(own.stats.talentMultiplier).toBe(db.getCharacterSkillParameter("Flins", "burst", 5, constellation >= 3 ? 13 : 10))
    }
    const teammate = evaluateScenario(scenario(ineffa, "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged", [flins, hydro]), db)
    expect(teammate.appliedEffects.find(effect => effect.id === "flins.constellation.2.electro_resistance_reduction")?.value).toBe(0.25)
    expect(teammate.appliedEffects.find(effect => effect.id === "flins.constellation.6.team_lunar_charged_elevation")?.value).toBe(0.1)
    expect(teammate.appliedEffects.some(effect => effect.id === "flins.constellation.6.self_lunar_charged_elevation")).toBe(false)
  })

  it("keeps fixed internal Spearstorm cooldown apart from ordinary E and externally reduced opportunities", () => {
    const chongyun = build("Chongyun", "WasterGreatsword", 2)
    const providers = (primary: CharacterBuild, seconds: number, count: number, reduced: boolean) => findCapabilityProviders({
      builds: [primary, chongyun], fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
      activeEffectIds: reduced ? ["chongyun.skill.chonghuas_frost_field"] : [], sourceBuildId: primary.buildId,
      recipientBuildId: primary.buildId, gameData: db, requirement: {
        kind: "skill_cast", provider: "source", recipient: "source", opportunityWindow: { seconds, minimum: count, maximum: count, measure: "casts" }
      }
    })
    for (const [constellation, count] of [[0, 2], [1, 3], [6, 3]] as const) {
      const flins = build("Flins", "BeginnersProtector", constellation)
      expect(providers(flins, 5.5, count, false).length).toBeGreaterThan(0)
      expect(providers(flins, 5.5, count, true).length).toBeGreaterThan(0)
      const fixed = getCharacterCombatCoverage("Flins")!.capabilities!.filter(cap => cap.id.includes("spearstorm") && cap.kind === "skill_cast")
      expect(fixed.every(cap => cap.skillCast?.ignoreExternalCooldownModifiers === true)).toBe(true)
    }
    const sethos = build("Sethos", "HuntersBow")
    expect(providers(sethos, 7.5, 1, false).length).toBeGreaterThan(0)
    expect(providers(sethos, 7.5, 2, true).length).toBeGreaterThan(0)
  })

  it("rejects illegal Moonsign gates and does not leave external flat damage when a whole event is ineligible", () => {
    const coverage = getCharacterCombatCoverage("Flins")!
    const original = getCombatActionDefinition(extraThunder)!
    const primary = build("Flins", "BeginnersProtector", 6)
    const ineffa = build("Ineffa", "BeginnersProtector")
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const minimumMoonsignLevel of ["none", "wrong", "nascent_gleam", "ascendant_gleam"] as const) {
      const action = { ...original, timeline: { ...original.timeline!, damageEvents: [{
        ...original.timeline!.damageEvents[0]!, minimumMoonsignLevel,
        specialReaction: { kind: "lunar_charged", flatDamageAddition: 5000 }
      }] } } as CombatActionMetadata
      const issues = validateCombatRegistryIntegrity({ gameData: db,
        registry: [{ ...coverage, actions: coverage.actions.map(entry => entry.id === original.id ? action : entry) }] }).issues
      const evaluate = (teammates: CharacterBuild[]) => evaluateDeclaredDirectScenarioAction({
        action, build: primary, teammates, buffs: [], enemy: raidenNationalBuiltinScenario.enemy, gameData: db,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId }
      })
      if (minimumMoonsignLevel === "none" || minimumMoonsignLevel === "wrong") {
        expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-damage-event-moonsign" }))
        expect(() => evaluate([ineffa, hydro])).toThrow("invalid minimum Moonsign")
      } else {
        expect(issues).toEqual([])
        const result = evaluate([hydro])
        expect(result.rotation.events).toHaveLength(minimumMoonsignLevel === "nascent_gleam" ? 1 : 0)
        expect(result.result.expectedDamage > 0).toBe(minimumMoonsignLevel === "nascent_gleam")
      }
    }
  })
})
