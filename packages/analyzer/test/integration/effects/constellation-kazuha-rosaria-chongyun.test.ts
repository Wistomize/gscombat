import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const field = "kaedehara_kazuha.constellation.2.yamaarashi_tailwind.field.elemental_mastery"
const backstrike = "rosaria.passive.regina_probationum.backstrike.crit_rate"
const share = "rosaria.passive.shadow_samaritan.party_crit_rate"
const frostField = "chongyun.skill.chonghuas_frost_field"
const oz = "fischl.skill.nightrider.oz.level_one_bolt"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `constellation-batch7.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 70, ascension: 4 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  activeEffectIds: string[] = [], onFieldBuildId = primary.buildId): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

describe("Kazuha, Rosaria and Chongyun cumulative ownership and source stats", () => {
  it("accounts for six ranks and reports the remaining competing-infusion gap rather than hiding it", () => {
    for (const id of ["KaedeharaKazuha", "Rosaria", "Chongyun"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending.map(entry => entry.clauseId)).toEqual(id === "KaedeharaKazuha"
        ? ["kaedehara-kazuha.c6.competing-infusions"] : [])
    }
  })

  it("gives C2 EM once to Kazuha and only the real foreground teammate in damage and support evaluations", () => {
    const kazuha = build("KaedeharaKazuha", "DullBlade", 2)
    const fischl = build("Fischl", "HuntersBow")
    const kuki = build("KukiShinobu", "DullBlade")
    const input = scenario(fischl, oz, [kazuha, kuki], [field], kuki.buildId)
    const result = evaluateScenario(input, db)
    expect(result.appliedEffects.some(effect => effect.id === field)).toBe(false)
    const snapshots = resolveScenarioSourceStatMaps({
      action: getCombatActionDefinition(oz)!, primary: fischl, teammates: [kazuha, kuki],
      activeEffectIds: [field], buffs: [], enemyCount: 1, gameData: db,
      fieldContext: { actionOwnerBuildId: fischl.buildId, onFieldBuildId: kuki.buildId }
    })
    expect(snapshots.sourceFinalElementalMasteryByBuildId.get(fischl.buildId)).toBe(0)
    expect(snapshots.sourceFinalElementalMasteryByBuildId.get(kuki.buildId)).toBe(200)
    expect(snapshots.sourceFinalElementalMasteryByBuildId.get(kazuha.buildId)).toBeCloseTo(resolveCoreCombatStats(kazuha, db).elementalMastery + 200)
    const evaluateHealing = (onFieldBuildId: string, activeEffectIds: string[]) => evaluateCombatMetric({
      build: kuki, metricId: "kuki_shinobu.skill.sanctifying_ring.grass_ring.heal_tick", gameData: db,
      context: { teammates: [kazuha, fischl], onFieldBuildId, activeEffectIds, source: { currentHpFraction: 1 },
        recipient: { buildId: onFieldBuildId, isWithinSourceArea: true, incomingHealingBonus: 0 } }
    })
    const base = evaluateHealing(kuki.buildId, [])
    const foreground = evaluateHealing(kuki.buildId, [field])
    const background = evaluateHealing(fischl.buildId, [field])
    expect(foreground.value - base.value).toBeCloseTo(200 * 0.75)
    expect(background.value).toBeCloseTo(base.value)
    const ownSupport = evaluateCombatMetric({ build: kazuha, gameData: db,
      metricId: "kaedehara_kazuha.passive.poetics_of_fuubutsu.elemental_damage_bonus",
      context: { teammates: [fischl], onFieldBuildId: fischl.buildId, activeEffectIds: [field],
        recipient: { buildId: fischl.buildId, incomingHealingBonus: 0, isWithinSourceArea: true } } })
    expect(ownSupport.value).toBeCloseTo((resolveCoreCombatStats(kazuha, db).elementalMastery + 200) * 0.0004)
    const belowC2 = evaluateScenario(scenario(fischl, oz, [{ ...kazuha, constellation: 1 }], [], kazuha.buildId), db)
    expect(belowC2.appliedEffects.some(effect => effect.id === field)).toBe(false)
  })

  it("shares panel CR, not Blizzard, Cryo resonance or burst-only weapon CR; applies A1 only when selected", () => {
    const fischl = build("Fischl", "HuntersBow")
    const rosaria = build("Rosaria", "TheCatch", 6)
    rosaria.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts.slice(0, 4)).map(piece => ({
      ...piece, setId: "BlizzardStrayer", substats: []
    }))
    const cryo = build("Chongyun", "WasterGreatsword")
    for (const selected of [false, true]) {
      const effects = selected ? [backstrike] : []
      const input = scenario(fischl, oz, [rosaria, cryo], effects, rosaria.buildId)
      input.conditions.targetFrozen = true
      const result = evaluateScenario(input, db)
      const expected = (resolveCoreCombatStats(rosaria, db).critRate + (selected ? 0.12 : 0)) * 0.15
      expect(result.appliedEffects.filter(effect => effect.id === share)).toEqual([
        expect.objectContaining({ value: expected, target: "critRate" })])
      const ownInput = scenario(rosaria, "rosaria.burst.rites_of_termination.first_hit", [cryo], effects)
      ownInput.conditions.targetFrozen = true
      const own = evaluateScenario(ownInput, db)
      expect(own.appliedEffects.some(effect => effect.id === share)).toBe(false)
      expect(own.appliedEffects.some(effect => effect.id.includes("blizzard-strayer.4pc"))).toBe(true)
      const panel = resolveScenarioSourceStatMaps({ action: getCombatActionDefinition(ownInput.targetActionId)!,
        primary: rosaria, teammates: [cryo], gameData: db, buffs: own.appliedBuffs,
        activeEffectIds: effects, enemyCount: 1,
        fieldContext: { actionOwnerBuildId: rosaria.buildId, onFieldBuildId: rosaria.buildId, targetFrozen: true } })
      expect(panel.sourcePanelCritRateByBuildId.get(rosaria.buildId)).toBeCloseTo(expected / 0.15)
    }
  })

  it("caps the share and supplies the same party CR to crit-dependent healing and ordinary/special reactions", () => {
    const rosaria = build("Rosaria", "BeginnersProtector")
    const recipient = build("Furina", "DullBlade")
    const escoffier = build("Escoffier", "BeginnersProtector", 4)
    const healing = (supports: CharacterBuild[]) => evaluateCombatMetric({ build: escoffier, gameData: db,
      metricId: "escoffier.passive.rehabilitation_diet.heal_tick",
      context: { teammates: [recipient, ...supports], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, incomingHealingBonus: 0, isWithinSourceArea: true } } })
    const base = healing([])
    expect(healing([rosaria]).value / base.value).toBeCloseTo((1.05 + 0.05 * 0.15) / 1.05)
    for (const [source, actionId] of [
      [build("Sucrose", "ApprenticesNotes"), "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl"],
      [build("Ineffa", "BeginnersProtector"), "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged"]
    ] as const) {
      const result = evaluateScenario(scenario(source, actionId, [rosaria]), db)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: share, value: 0.0075 }))
    }
    const capped = { ...rosaria, artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts).map((piece, index) => ({
      ...piece, setId: "GladiatorsFinale", substats: index < 4 ? [{ stat: "crit_rate" as const, value: 0.1945 }] : [],
      ...(index === 4 ? { mainStat: { stat: "crit_rate" as const, value: 0.311 } } : {})
    })) }
    expect(resolveCoreCombatStats(capped, db).critRate).toBeGreaterThan(1)
    const result = evaluateScenario(scenario(recipient, "furina.skill.salon_solitaire.mademoiselle_crabaletta.single_hit", [capped], [], capped.buildId), db)
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: share, value: 0.15 }))
  })

  it("uses Kazuha reset and selected Chongyun field for bounded equipment cast opportunities", () => {
    const kazuha = build("KaedeharaKazuha", "DullBlade")
    const ayaka = build("KamisatoAyaka", "DullBlade")
    const chongyun = build("Chongyun", "WasterGreatsword", 2)
    const canCast = (source: CharacterBuild, teammates: CharacterBuild[], count: number, activeEffectIds: string[] = []) =>
      findCapabilityProviders({ builds: [source, ...teammates], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
        gameData: db, activeEffectIds, fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
        requirement: { kind: "skill_cast", provider: "source", recipient: "source",
          opportunityWindow: { seconds: 10, measure: "casts", minimum: count, maximum: count } } }).length > 0
    expect(canCast(kazuha, [], 2)).toBe(true)
    expect(canCast({ ...kazuha, constellation: 1 }, [], 3)).toBe(true)
    expect(canCast({ ...kazuha, constellation: 6 }, [], 3)).toBe(true)
    expect(canCast(ayaka, [chongyun], 1)).toBe(true)
    expect(canCast(ayaka, [chongyun], 2, [frostField])).toBe(true)
    expect(canCast(ayaka, [{ ...chongyun, constellation: 1 }], 1, [frostField])).toBe(true)
  })

  it("accumulates talent upgrades and normal-only C1 without adding Chongyun C1 blades into Q", () => {
    const rosaria = build("Rosaria", "BeginnersProtector")
    const normal = "rosaria.normal.auto.first_hit"
    expect(evaluateScenario(scenario({ ...rosaria, constellation: 1 }, normal), db).actionExpectedDamage /
      evaluateScenario(scenario(rosaria, normal), db).actionExpectedDamage).toBeCloseTo(1.1)
    const skill = "rosaria.skill.ravaging_confession.second_hit"
    for (const constellation of [0, 1, 3, 6]) {
      const result = evaluateScenario(scenario({ ...rosaria, constellation }, skill), db)
      const trace = result.rotation.events[0]!.trace.find(step => step.kind === "scaling")!
      expect(trace.coefficient).toBeCloseTo(db.getCharacterSkillParameter("Rosaria", "skill", 1, constellation >= 3 ? 13 : 10)!)
      expect(result.appliedEffects.some(effect => effect.id.includes("unholy_revelation"))).toBe(false)
    }
    for (const constellation of [0, 1, 3, 6]) {
      const chongyun = build("Chongyun", "WasterGreatsword", constellation)
      const single = evaluateScenario(scenario(chongyun, "chongyun.burst.spirit_blade_cloud_parting_star.single_blade"), db)
      const full = evaluateScenario(scenario(chongyun, "chongyun.burst.spirit_blade_cloud_parting_star.full_cast"), db)
      expect(full.actionExpectedDamage / single.actionExpectedDamage).toBeCloseTo(constellation === 6 ? 4 : 3)
    }
    expect(() => evaluateCombatMetric({ build: build("KaedeharaKazuha", "DullBlade", 5), gameData: db,
      metricId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge" })).toThrow()
  })
})
