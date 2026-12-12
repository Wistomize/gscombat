import {
  auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { evaluateDeclaredDirectScenarioAction } from "../../src/evaluators/direct.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const bubble = "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick"
const selfHeal = "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal"
const shield = "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield"
const burst = "sigewinne.burst.super_saturated_syringing.single_spout"
const a1 = "sigewinne.passive.proper_rest.off_field_teammate_skill_base_damage_flat"
const c1 = "sigewinne.constellation.1.can_the_happiest_spirit_understand_anxiety.off_field_teammate_skill_base_damage_flat"

function build(characterId = "Sigewinne", constellation = 0, hp = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild), characterId,
    buildId: `sigewinne-review.${characterId}`, constellation, level: 90, ascension: 6,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: characterId === "Sigewinne" ? "HuntersBow" : "BeginnersProtector",
      level: 90, ascension: 6, refinement: 1 },
    artifacts: hp === 0 ? [] : [{ id: "sigewinne-review.hp", level: 20, rarity: 5, slot: "flower",
      setId: "TestNoArtifactSet", mainStat: { stat: "hp", value: hp }, substats: [] }]
  }
}

function healing(source: CharacterBuild, metricId: string, self = false) {
  const teammate = build("Escoffier")
  return evaluateCombatMetric({ build: source, metricId, gameData, context: {
    teammates: [teammate], onFieldBuildId: teammate.buildId,
    recipient: { buildId: self ? source.buildId : teammate.buildId, isWithinSourceArea: true }
  } })
}

describe("Sigewinne cumulative support and single-spout metrics", () => {
  it("owns all six ranks and exposes only the approved four independent metrics", () => {
    const coverage = getCharacterCombatDefinition("Sigewinne")!
    expect(coverage.constellations?.map((entry) => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.metrics?.map((entry) => entry.id).sort()).toEqual([bubble, selfHeal, shield, burst].sort())
  })

  it("keeps the basic teammate bounce distinct from the 50% ending self heal, with cumulative C3", () => {
    for (const constellation of [0, 3, 6]) {
      const source = build("Sigewinne", constellation)
      const tick = healing(source, bubble)
      const ending = healing(source, selfHeal, true)
      if (tick.kind !== "healing" || ending.kind !== "healing") throw new Error("Expected healing outputs")
      const level = constellation >= 3 ? 13 : 10
      expect(tick.talentLevel).toBe(level)
      expect(tick.percentage).toBeCloseTo(gameData.getCharacterSkillParameter("Sigewinne", "skill", 1, level)!)
      expect(tick.value).toBeCloseTo((tick.scalingValue * tick.percentage + tick.flatAmount) * (1 + tick.healingBonus))
      expect(ending.percentage).toBeCloseTo(0.5)
      expect(ending.value).toBeCloseTo(ending.scalingValue * 0.5 * (1 + ending.healingBonus))
      for (const wrong of [healing(source, bubble, true), healing(source, selfHeal)]) {
        expect(wrong.value).toBe(0)
        expect(wrong.potentialValue).toBeGreaterThan(0)
        expect(wrong.conditions).toContainEqual(expect.objectContaining({
          kind: "recipient_source_relation", satisfied: false
        }))
      }
    }
  })

  it("gates the temporary C2 self shield without treating it as a retained team shield", () => {
    expect(() => healing(build("Sigewinne", 1), shield, true)).toThrow(/requires source constellation 2/)
    const source = build("Sigewinne", 6)
    const result = healing(source, shield, true)
    expect(result.value).toBeCloseTo(resolveCoreCombatStats(source, gameData).hp * 0.3)
    expect(healing(source, shield).value).toBe(0)
    expect(getCharacterCombatDefinition("Sigewinne")!.capabilities?.some((entry) =>
      entry.kind === "shield" && (entry.sustained || entry.recipient !== "self"))).toBe(false)
  })

  it("derives A4 from only her own two uncleared drops, caps it and adds incoming healing without a cross term", () => {
    for (const [ascension, hp] of [[3, 0], [4, 0], [6, 60000]] as const) {
      const source = { ...build("Sigewinne", 6, hp), ascension }
      const teammate = build("Escoffier", 0, 100000)
      for (const metricId of [bubble, selfHeal]) {
        const result = evaluateCombatMetric({ build: source, metricId, gameData, context: {
          teammates: [teammate], recipient: {
            buildId: metricId === selfHeal ? source.buildId : teammate.buildId,
            isWithinSourceArea: true, incomingHealingBonus: 0.2
          }
        } })
        if (result.kind !== "healing") throw new Error("Expected a healing metric")
        const expectedA4 = ascension >= 4 ? Math.min(result.scalingValue * 0.2 / 1000 * 0.03, 0.3) : 0
        expect(result.healingBonus).toBeCloseTo(expectedA4)
        const base = result.scalingValue * result.percentage + result.flatAmount
        expect(result.value).toBeCloseTo(base * (1 + expectedA4 + 0.2))
        expect(result.sourceValue).toBeCloseTo(base * (1 + expectedA4))
        expect(JSON.stringify(result.formula)).toContain("两滴已拾取且未清除")
      }
    }
  })

  it("applies A1 and cumulative C1 once to another real background Skill hit, with caps", () => {
    const recipient = build("Escoffier")
    const action = getCombatActionDefinition("escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit")!
    const resolve = (source: CharacterBuild, foreground: string | null) => resolveCombatActionEffects({
      action, primary: recipient, primaryElement: "cryo", teammates: [source], activeEffectIds: [],
      baseEnergyRecharge: 1, enemyCount: 1, gameData,
      sourceFinalHpByBuildId: new Map([[source.buildId, resolveCoreCombatStats(source, gameData).hp]]),
      fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId: foreground }
    }).appliedEffects.filter((effect) => [a1, c1].includes(effect.id))
    for (const constellation of [0, 1, 6]) {
      const source = build("Sigewinne", constellation, 30000)
      const excessHp = Math.max(0, resolveCoreCombatStats(source, gameData).hp - 30000)
      const effects = resolve(source, source.buildId)
      expect(effects.find((effect) => effect.id === a1)?.value).toBeCloseTo(Math.min(excessHp * 0.08, 2800))
      expect(effects.find((effect) => effect.id === c1)?.value ?? 0)
        .toBeCloseTo(constellation >= 1 ? Math.min(excessHp * 0.02, 700) : 0)
      const actual = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: recipient,
        targetActionId: action.id, teammates: [source], externalBuffs: [],
        conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1,
          onFieldBuildId: source.buildId } }, gameData)
      expect(actual.appliedEffects.filter((effect) => [a1, c1].includes(effect.id)))
        .toEqual(effects)
      expect(resolve(source, recipient.buildId)).toEqual([])
      // An explicitly background action owner remains background even if the active teammate is unspecified.
      expect(resolve(source, null)).toEqual(effects)
    }
    const capped = build("Sigewinne", 6, 100000)
    expect(resolve(capped, capped.buildId).reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(3500)
    expect(resolve({ ...capped, ascension: 0 }, capped.buildId)).toEqual([])
  })

  it("uses one HP-scaled burst spout with cumulative C5 and explicitly prepared capped C6", () => {
    const source = build("Sigewinne", 6, 60000)
    const scenario: EvaluationScenario = { ...raidenNationalBuiltinScenario, primary: source,
      teammates: [], externalBuffs: [], targetActionId: burst,
      conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1 } }
    const baseline = evaluateScenario(scenario, gameData, { collectConstellationExplanation: true })
    const c5 = evaluateScenario({ ...scenario, primary: { ...source, constellation: 5 } }, gameData)
    expect(baseline.actionExpectedDamage).toBe(c5.actionExpectedDamage)
    const healingWindow = "sigewinne.constellation.6.most_radiant_sprite.healed_within_15s"
    const critEffectIds = [
      "sigewinne.constellation.6.most_radiant_sprite.healing_crit_rate",
      "sigewinne.constellation.6.most_radiant_sprite.healing_crit_damage"
    ]
    const prepared = evaluateScenario({ ...scenario, conditions: { ...scenario.conditions, activeEffectIds: [healingWindow] } },
      gameData, { collectConstellationExplanation: true })
    for (const [result, status] of [[baseline, "condition_unmet"], [prepared, "applied"]] as const) {
      const refs = result.constellationExplanation!.clauses.filter(clause => clause.rank === 6).flatMap(clause => clause.references)
      for (const id of critEffectIds) expect(refs.find(ref => ref.id === id)?.status).toBe(status)
      expect(refs.find(ref => ref.kind === "scenario_effect_option")?.status).toBe(status)
    }
    expect(prepared.rotation.events).toHaveLength(1)
    expect(prepared.actionExpectedDamage).toBeGreaterThan(baseline.actionExpectedDamage)
    expect(prepared.appliedEffects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: critEffectIds[0], value: 0.2 }),
      expect.objectContaining({ id: critEffectIds[1], value: 1.1 })
    ]))
    expect(baseline.appliedEffects.some((effect) => critEffectIds.includes(effect.id))).toBe(false)
    // Numerical trace IDs aren't independent preparation choices, even if supplied directly by a client.
    for (const id of critEffectIds) {
      const old = evaluateScenario({ ...scenario, conditions: { ...scenario.conditions, activeEffectIds: [id] } }, gameData)
      expect(old.actionExpectedDamage).toBe(baseline.actionExpectedDamage)
    }
    const damage = evaluateCombatMetric({ build: source, metricId: burst, gameData, scenario })
    expect(damage.kind).toBe("damage")
    expect(damage.value).toBeGreaterThan(0)
    // At C4 the single spout keeps talent level 10; C5 adds exactly three levels, not duration hits.
    const ratio = gameData.getCharacterSkillParameter("Sigewinne", "burst", 0, 13)! /
      gameData.getCharacterSkillParameter("Sigewinne", "burst", 0, 10)!
    const c4Damage = evaluateCombatMetric({ build: { ...source, constellation: 4 },
      metricId: burst, gameData, scenario: { ...scenario, primary: { ...source, constellation: 4 } } })
    expect(damage.value / c4Damage.value).toBeCloseTo(ratio)
  })

  it("spends one shared initial ten-count pool for A1 and C1, without pre-spending future bounces", () => {
    const recipient = build("Escoffier")
    const original = getCombatActionDefinition("escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit")!
    // Typed event fixture covers exhaustion; no new twelve-hit user metric or inferred rotation.
    const action = { ...original, timeline: { duration: 1, damageEvents: [{ at: 0, id: "twelve-hits",
      damagePartId: original.damageParts![0]!.id, hitCount: 12, snapshot: "hit" as const }] as const } }
    for (const constellation of [0, 1, 6]) {
      const source = build("Sigewinne", constellation, 100000)
      const evaluate = (onFieldBuildId: string) => evaluateDeclaredDirectScenarioAction({
        action, build: recipient, teammates: [source], gameData, buffs: [],
        enemy: raidenNationalBuiltinScenario.enemy,
        fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId }
      })
      const result = evaluate(source.buildId)
      expect(result.rotation.events.map(event => event.hitCount)).toEqual([10, 2])
      const [boosted, exhausted] = result.rotation.events
      expect(boosted!.appliedEffectIds).toContain(a1)
      expect(boosted!.appliedEffectIds.includes(c1)).toBe(constellation >= 1)
      expect(exhausted!.appliedEffectIds).not.toContain(a1)
      expect(exhausted!.appliedEffectIds).not.toContain(c1)
      const flat = boosted!.trace.find(entry => entry.kind === "scaling")
      expect(flat).toMatchObject({ flatDamage: constellation >= 1 ? 3500 : 2800 })
      expect(exhausted!.expectedDamage).toBeGreaterThan(0)
      expect(evaluate(source.buildId)).toEqual(result)
      expect(evaluate(recipient.buildId).appliedEffects.some(effect => [a1, c1].includes(effect.id))).toBe(false)
    }
  })
})
