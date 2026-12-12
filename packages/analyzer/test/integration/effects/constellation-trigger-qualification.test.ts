import { getCombatActionDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const wave = "candace.constellation.6.the_overflow.hydro_wave.no_reaction"
const baseEffect = "candace.constellation.6.the_overflow.hydro_wave.base_damage"
const shot = "fischl.constellation.6.evernight_raven.coordinated_shot"
const oz = "fischl.skill.nightrider.oz.level_one_bolt"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `trigger.${characterId}`,
    artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, teammates: CharacterBuild[], onFieldBuildId?: string): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: wave, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {}) } }
}

describe("constellation event triggers use the actual foreground actor", () => {
  it("keeps a fixed C6 skill shot separate from levelled Oz bolts and reports its actual consumption", () => {
    const fischl = build("Fischl", "TheStringless", 6)
    const teammate = build("Bennett", "DullBlade")
    const input = { ...scenario(fischl, [teammate], teammate.buildId), targetActionId: shot }
    for (const constellation of [0, 5]) {
      expect(() => evaluateScenario({ ...input, primary: { ...fischl, constellation } }, db))
        .toThrow(/requires source constellation 6/)
    }
    const plain = evaluateScenario(input, db)
    const { constellationExplanation, ...observed } = evaluateScenario(input, db, { collectConstellationExplanation: true })
    expect(observed).toEqual(plain)
    expect(plain.rotation.events).toHaveLength(1)
    const event = plain.rotation.events[0]!
    expect(event.element).toBe("electro")
    const scaling = event.trace.find(entry => entry.kind === "scaling_terms")
    expect(scaling?.kind === "scaling_terms" ? scaling.terms.map(term => term.coefficient) : undefined).toEqual([0.3])
    expect(plain.appliedEffects).toContainEqual(expect.objectContaining({
      id: "weapon.the-stringless.skill-burst-damage-bonus", value: 0.24
    }))
    const clause = constellationExplanation!.clauses.find(entry => entry.id === "fischl.c6.oz.coordinated-hit")!
    expect(clause.references.map(reference => reference.status)).toEqual(["applied", "applied"])
    const lowTalents = evaluateScenario({ ...input, primary: { ...fischl, talents: { normal: 1, skill: 1, burst: 1 } } }, db)
    expect(lowTalents.actionExpectedDamage).toBeCloseTo(plain.actionExpectedDamage)
    const ordinary = evaluateScenario({ ...input, targetActionId: oz }, db, { collectConstellationExplanation: true })
    const prior = evaluateScenario({ ...input, targetActionId: oz, primary: { ...fischl, constellation: 5 } }, db)
    expect(ordinary.rotation.events).toHaveLength(1)
    expect(ordinary.actionExpectedDamage).toBe(prior.actionExpectedDamage)
    expect(ordinary.constellationExplanation!.clauses.find(entry => entry.id === clause.id)!.references
      .every(reference => reference.status === "metric_irrelevant")).toBe(true)
  })

  it("retains reviewed cast stats without promoting background actors or inventing a foreground trigger", () => {
    const fischl = build("Fischl", "TheStringless", 6)
    const bennett = build("Bennett", "DullBlade", 6), diona = build("Diona", "HuntersBow", 6)
    const base = { ...scenario(fischl, [bennett, diona], bennett.buildId), targetActionId: shot }
    const input = { ...base, conditions: { ...base.conditions, activeEffectIds: ["bennett.burst.field"] } }
    const back = evaluateScenario(input, db)
    const front = evaluateScenario({ ...input, conditions: { ...input.conditions, onFieldBuildId: fischl.buildId } }, db)
    const ordinary = evaluateScenario({ ...input, targetActionId: oz }, db)
    for (const result of [back, front]) {
      expect(result.rotation.events).toHaveLength(1)
      expect(result.stats.effectiveAttack).toBeCloseTo(ordinary.stats.effectiveAttack)
      expect(result.appliedEffects.map(effect => effect.id)).toContain("bennett.burst.field.attack_bonus")
      expect(result.appliedEffects.some(effect => effect.id === "bennett.constellation.6.pyro_infusion")).toBe(false)
    }
    expect(front.stats.elementalMastery - back.stats.elementalMastery).toBe(200)
    const unknown = evaluateDeclaredDirectScenarioAction({
      action: getCombatActionDefinition(shot)!, build: fischl, teammates: [bennett, diona], buffs: [],
      enemy: input.enemy, gameData: db,
      fieldContext: { actionOwnerBuildId: fischl.buildId, onFieldBuildId: null,
        actionOwnerStatCaptureFieldPresence: "on_field", actionOwnerSnapshotStats: ["attack", "elementalDamageBonus"] }
    })
    expect(unknown.rotation.events).toEqual([])
    expect(unknown.rotation.dpr).toBe(0)
  })

  it("requires another qualified foreground actor and preserves C6 HP scaling and cumulative C2", () => {
    const candace = build("Candace", "BeginnersProtector", 6)
    const catalyst = build("Sucrose", "ApprenticesNotes")
    const bow = build("Gorou", "HuntersBow")
    const melee = build("Diluc", "WasterGreatsword")
    expect(() => evaluateScenario(scenario({ ...candace, constellation: 5 }, [catalyst], catalyst.buildId), db))
      .toThrow(/requires source constellation 6/)
    expect(() => evaluateScenario(scenario(candace, [catalyst], candace.buildId), db)).toThrow(/前后台/)
    for (const input of [scenario(candace, []), scenario(candace, [catalyst]),
      scenario(candace, [catalyst, bow], bow.buildId)]) {
      const result = evaluateScenario(input, db)
      expect(result.actionExpectedDamage).toBe(0)
      expect(result.result.expectedDamage).toBe(0)
      expect(result.result.trace).toEqual([])
      expect(result.stats.talentMultiplier).toBe(0)
      expect(result.rotation.events).toHaveLength(0)
      expect(result.appliedEffects.some((effect) => effect.id === baseEffect)).toBe(false)
    }
    // A native elemental normal works; a melee actor may instead use Candace's prepared Hydro infusion.
    for (const actor of [catalyst, melee]) {
      const input = scenario(candace, [actor], actor.buildId)
      const result = evaluateScenario(input, db)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.actionExpectedDamage).toBeGreaterThan(0)
      expect(result.result.expectedDamage).toBeCloseTo(result.rotation.dpr)
      expect(result.result.trace).toEqual([])
      expect(result.stats.talentMultiplier).toBe(0)
      const scaling = result.rotation.events[0]!.trace.find((entry) => entry.kind === "scaling_terms")
      expect(scaling?.kind === "scaling_terms" ? scaling.terms.map((term) => term.coefficient) : undefined)
        .toEqual([0, 0.15])
      expect(result.rotation.events[0]!.element).toBe("hydro")
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: baseEffect, value: 0.15 }))
      const c2 = evaluateScenario({ ...input, conditions: { ...input.conditions,
        activeEffectIds: ["candace.constellation.2.moon_piercing_brilliance.after_skill_hit.hp_percent"] } }, db)
      // C2 adds 20% of base HP; Candace's own HP ascension is already present, so this is not 1.2x final HP.
      expect(c2.stats.effectiveHp - result.stats.effectiveHp).toBeCloseTo(result.stats.baseHp * 0.2)
      expect(c2.actionExpectedDamage / result.actionExpectedDamage)
        .toBeCloseTo(c2.stats.effectiveHp / result.stats.effectiveHp)
    }
  })
})
