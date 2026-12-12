import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const mini = "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread"
const leap = "collei.burst.trump_card_kitty.leap_tick"
const outbound = "collei.skill.floral_sidewinder.outbound.spread"
const recharge = "collei.constellation.1.deepwood_patrol.energy_recharge"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `constellation-batch8.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 70, ascension: 4 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  onFieldBuildId = primary.buildId): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

describe("Collei, Kirara and Lan Yan cumulative ownership", () => {
  it("owns all six ranks with the approved exclusions and no pending decisions", () => {
    for (const id of ["Collei", "Kirara", "LanYan"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
    }
  })

  it("adds C1 ER only to off-field Collei and lets the real Emblem conversion consume it", () => {
    const foreground = build("KukiShinobu", "DullBlade")
    const collei = build("Collei", "HuntersBow")
    collei.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts.slice(0, 4)).map(piece => ({
      ...piece, setId: "EmblemOfSeveredFate", substats: []
    }))
    const c0 = evaluateScenario(scenario(collei, leap, [foreground], foreground.buildId), db)
    for (const constellation of [1, 6]) {
      const source = { ...collei, constellation }
      const off = evaluateScenario(scenario(source, leap, [foreground], foreground.buildId), db)
      expect(off.stats.energyRecharge - c0.stats.energyRecharge).toBeCloseTo(0.2)
      expect(off.stats.damageBonus - c0.stats.damageBonus).toBeCloseTo(0.2 * 0.25)
      expect(off.appliedEffects).toContainEqual(expect.objectContaining({ id: recharge, value: 0.2 }))
      const on = evaluateScenario(scenario(source, outbound, [foreground]), db)
      expect(on.appliedEffects.some(effect => effect.id === recharge)).toBe(false)
      const other = evaluateScenario(scenario(foreground,
        "kuki_shinobu.skill.sanctifying_ring.grass_ring.single_hyperbloom", [source]), db)
      expect(other.appliedEffects.some(effect => effect.id === recharge)).toBe(false)
    }
  })

  it("keeps C6 at 200% ATK and independent Spread, excluding Skill/Burst-only weapon bonuses and talent levels", () => {
    const collei = build("Collei", "TheStringless", 6)
    const refined = { ...collei, weapon: { ...collei.weapon, refinement: 5 } }
    const lowTalents = { ...collei, talents: { normal: 1, skill: 1, burst: 1 } }
    const base = evaluateScenario(scenario(collei, mini), db)
    expect(evaluateScenario(scenario(refined, mini), db).actionExpectedDamage).toBeCloseTo(base.actionExpectedDamage)
    expect(evaluateScenario(scenario(lowTalents, mini), db).actionExpectedDamage).toBeCloseTo(base.actionExpectedDamage)
    expect(base.rotation.events).toHaveLength(1)
    const terms = base.rotation.events[0]!.trace.find(step => step.kind === "scaling_terms")
    expect(terms?.terms.map(term => term.coefficient)).toEqual([2])
    expect(evaluateScenario(scenario(refined, outbound), db).actionExpectedDamage).toBeGreaterThan(
      evaluateScenario(scenario(collei, outbound), db).actionExpectedDamage)
    const foreground = build("Kirara", "DullBlade")
    const off = evaluateScenario(scenario(collei, mini, [foreground], foreground.buildId), db)
    expect(off.appliedEffects).toContainEqual(expect.objectContaining({ id: recharge }))
    expect(() => evaluateCombatMetric({ build: { ...collei, constellation: 5 }, gameData: db, metricId: mini })).toThrow()
  })

  it("automatically shares the approved party buffs on/off field with identical damage and healing source EM", () => {
    const kuki = build("KukiShinobu", "DullBlade")
    const fischl = build("Fischl", "HuntersBow")
    const collei = build("Collei", "HuntersBow", 3)
    const lanYan = build("LanYan", "ApprenticesNotes", 3)
    const hyperbloom = "kuki_shinobu.skill.sanctifying_ring.grass_ring.single_hyperbloom"
    const damageCases = [
      { primary: kuki, action: hyperbloom, front: kuki.buildId },
      { primary: fischl, action: "fischl.skill.nightrider.oz.level_one_bolt", front: collei.buildId }
    ]
    const heal = (teammates: CharacterBuild[]) => evaluateCombatMetric({
      build: kuki, gameData: db, metricId: "kuki_shinobu.skill.sanctifying_ring.grass_ring.heal_tick",
      context: { teammates, activeEffectIds: [], onFieldBuildId: collei.buildId,
        source: { currentHpFraction: 1 },
        recipient: { buildId: collei.buildId, isWithinSourceArea: true, incomingHealingBonus: 0 } }
    }).value
    const baseHealing = heal([collei, lanYan])
    for (const constellation of [4, 6]) {
      const sources = [{ ...collei, constellation }, { ...lanYan, constellation }]
      for (const { primary, action, front } of damageCases) {
        const baseline = evaluateScenario(scenario(primary, action, [collei, lanYan], front), db)
        const result = evaluateScenario(scenario(primary, action, sources, front), db)
        expect(result.stats.elementalMastery - baseline.stats.elementalMastery).toBeCloseTo(120)
        expect(result.appliedEffects.filter(effect => effect.target === "elementalMastery" &&
          sources.some(source => source.buildId === effect.sourceId))).toHaveLength(2)
      }
      expect(heal(sources) - baseHealing).toBeCloseTo(120 * 0.75)
      const selfCollei = evaluateScenario(scenario(sources[0]!, outbound, [sources[1]!]), db)
      const baseCollei = evaluateScenario(scenario(collei, outbound, [lanYan]), db)
      expect(selfCollei.stats.elementalMastery - baseCollei.stats.elementalMastery).toBeCloseTo(60)
      const selfLanYan = evaluateScenario(scenario(sources[1]!, "lan_yan.burst.lustrous_moonrise", [sources[0]!]), db)
      const baseLanYan = evaluateScenario(scenario(lanYan, "lan_yan.burst.lustrous_moonrise", [collei]), db)
      expect(selfLanYan.stats.elementalMastery - baseLanYan.stats.elementalMastery).toBeCloseTo(120)
    }
    const kirara = build("Kirara", "DullBlade", 5)
    for (const front of [collei.buildId, kirara.buildId]) {
      const action = front === collei.buildId ? outbound : leap
      const without = evaluateScenario(scenario(collei, action, [kirara], front), db)
      const withC6 = evaluateScenario(scenario(collei, action, [{ ...kirara, constellation: 6 }], front), db)
      expect(withC6.stats.damageBonus - without.stats.damageBonus).toBeCloseTo(0.12)
    }
  })

  it("accumulates E/Q talent ranks and skill charges without adding shield restoration or extra damage hits", () => {
    for (const [characterId, weaponId, metricId, actionId] of [
      ["Kirara", "DullBlade", "kirara.skill.meow_teorite_kick.curio_shield.initial_absorption", "kirara.burst.secret_art_surprise_dispatch.initial_hit"],
      ["LanYan", "ApprenticesNotes", "lan_yan.skill.swallow_wisp_pinion.shield.initial_absorption", "lan_yan.burst.lustrous_moonrise"]
    ] as const) {
      const source = build(characterId, weaponId)
      const shield = (constellation: number) => evaluateCombatMetric({ build: { ...source, constellation }, metricId, gameData: db,
        context: { onFieldBuildId: source.buildId, recipient: { buildId: source.buildId, incomingHealingBonus: 0 } } }).value
      expect(shield(2)).toBeCloseTo(shield(0))
      expect(shield(3)).toBeGreaterThan(shield(2))
      expect(shield(6)).toBeCloseTo(shield(3))
      const burst = evaluateScenario(scenario({ ...source, constellation: 6 }, actionId), db)
      const scaling = burst.rotation.events[0]!.trace.find(step => step.kind === "scaling")!
      expect(scaling.coefficient).toBeCloseTo(db.getCharacterSkillParameter(characterId, "burst", 0, 13)!)
    }
    const source = build("LanYan", "ApprenticesNotes", 6)
    const providers = (constellation: number) => findCapabilityProviders({
      builds: [{ ...source, constellation }], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      gameData: db, activeEffectIds: [], fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { seconds: 10, measure: "casts", minimum: 2, maximum: 2 } }
    })
    expect(providers(5)).toHaveLength(0)
    expect(providers(6).length).toBeGreaterThan(0)
  })
})
