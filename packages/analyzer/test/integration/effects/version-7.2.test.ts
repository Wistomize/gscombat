import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"
import { resolveCombatEffectLifecycle } from "../../../src/scenario/effect-lifecycle.js"
import { type CombatActionMetadata, getCombatActionDefinition, getCombatActionEffectDefinition,
  getCharacterCombatDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const overload = "mitya.normal.overload.stellar_superconduct"
const overflow = "mitya.skill.steady.overflow"
const detonation = "mitya.skill.steady.detonation"
const discharge = "mitya.constellation.4.discharge"
const closeRange = "valeriy.normal.point_blank"
const shell = "valeriy.burst.heavy_shell"
const switchId = "mitya.core.overload"
const signature = "StarsealedEdict"

function build(characterId: string, constellation = 0, weaponId = characterId === "Mitya" ? "ApprenticesNotes" : "DullBlade"): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `test.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, ...conditions } }
}

function support(source: CharacterBuild, actor: CharacterBuild, id = "valeriy.normal.order", others: CharacterBuild[] = []) {
  const result = evaluateCombatMetric({ build: source, metricId: id, gameData: db, context: {
    onFieldBuildId: actor.buildId, teammates: [actor, ...others],
    recipient: { buildId: actor.buildId, currentHpFraction: 1, incomingHealingBonus: 0, isWithinSourceArea: true }
  } })
  if (result.kind !== "scalar") throw new Error("Expected a scalar metric")
  return result
}

describe("7.2 increment", () => {
  it("resolves the four Mitya hits through direct Stellar damage", () => {
    const primary = build("Mitya", 6)
    for (const id of [overload, overflow, detonation, discharge]) {
      const result = evaluateScenario(scenario(primary, id), db)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.actionExpectedDamage).toBeGreaterThan(0)
    }
  })
  it("resolves both attacks and both scalars for Valeriy", () => {
    const source = build("Valeriy", 6)
    const actor = build("Mitya")
    for (const id of [closeRange, shell]) expect(evaluateScenario(scenario(source, id), db).actionExpectedDamage).toBeGreaterThan(0)
    expect(support(source, actor).value).toBeGreaterThan(0)
    expect(support(source, actor, "valeriy.skill.shield").value).toBeGreaterThan(0)
  })

  it("separates the source snapshot, real foreground, fixed form, and unlocked C4", () => {
    expect(getCharacterCombatDefinition("Mitya")!.metrics!.map(m => m.id)).toEqual([overload, overflow, detonation, discharge])
    expect(() => evaluateScenario(scenario(build("Mitya", 3), discharge), db)).toThrow(/constellation 4/)
    for (const [rank, em, count, skill] of [[0, 220, 4, 10], [1, 250, 5, 10], [2, 373, 5, 10], [6, 373, 5, 13]] as const) {
      for (const [id, index, scale] of [[overflow, 3, 1], [detonation, 4, count], [overload, 9, 1]] as const) {
        const result = evaluateScenario(scenario(build("Mitya", rank), id), db)
        const charged = id === overload
        const mastery = charged ? (rank >= 2 ? 334 : 100) : em
        const ratio = db.getCharacterSkillParameter("Mitya", charged ? "auto" : "skill", index, charged && rank < 5 ? 10 : skill)!
        expect(result.stats.elementalMastery).toBe(mastery)
        expect(result.rotation.events).toHaveLength(1)
        expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
          kind: "special_reaction_base_damage", value: expect.closeTo(mastery * ratio * scale, 6)
        }) }))
        const has = (id: string) => result.appliedEffects.some(effect => effect.id === id)
        expect(has("mitya.constellation.1.critical")).toBe(rank >= 1 && charged)
        expect(has("mitya.constellation.2.resistance")).toBe(rank >= 2)
        expect(has("mitya.constellation.6.elevation")).toBe(rank >= 6)
        expect(has("mitya.constellation.6.steady.skill")).toBe(rank >= 6 && !charged)
        expect(result.appliedEffects.find(effect => effect.id === "mitya.passive.critical")?.value).toBe(0.2)
      }
    }
    const mitya = build("Mitya", 6)
    for (const activeEffectIds of [[], [switchId]]) {
      const steady = activeEffectIds.length === 0
      const extra = evaluateScenario(scenario(mitya, discharge, [], { activeEffectIds }), db)
      expect(extra.stats.elementalMastery).toBe(steady ? 373 : 334)
      expect(extra.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
        kind: "special_reaction_base_damage_multiplier", multiplier: steady ? 1.15 : 1
      }) }))
      expect(extra.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
        kind: "special_reaction_base_damage", value: extra.stats.elementalMastery * 3
      }) }))
      for (const id of [closeRange, shell]) {
        const ally = evaluateScenario(scenario(build("Valeriy"), id, [mitya], { activeEffectIds }), db)
        expect(ally.stats.elementalMastery).toBe(steady ? 273 : id === closeRange ? 234 : 0)
        expect(ally.appliedEffects.some(e => e.id === "mitya.constellation.1.critical")).toBe(id === closeRange)
      }
    }
  })

  it("uses one recipient-qualified order formula in support and damage, excluding its own preparatory hit", () => {
    const raiden = build("RaidenShogun", 0, "BeginnersProtector")
    const mitya = build("Mitya")
    const slash = raidenNationalBuiltinScenario.targetActionId
    for (const rank of [0, 2, 3, 4, 5, 6]) {
      const source = build("Valeriy", rank)
      const prepared = evaluateScenario(scenario(source, closeRange), db)
      const background = evaluateScenario(scenario(source, shell), db)
      expect(prepared.appliedEffects.some(e => e.id.startsWith("valeriy.order."))).toBe(false)
      for (const hit of [prepared, background]) {
        expect(hit.stats.elementalMastery).toBe(rank >= 2 ? 100 : 0)
        expect(hit.appliedEffects.some(e => e.id === "valeriy.constellation.6.impact")).toBe(rank === 6)
        expect(hit.appliedEffects.some(e => e.id === "valeriy.constellation.6.mark-rate")).toBe(rank === 6)
        expect(hit.appliedEffects.some(e => e.id === "valeriy.constellation.6.mark-damage")).toBe(false)
      }
      for (const stellar of [false, true]) {
        const actor = stellar ? mitya : raiden
        const scalar = support(source, actor)
        const ratio = db.getCharacterSkillParameter("Valeriy", "auto", stellar ? 7 : 6, rank >= 3 ? 13 : 10)!
        const expected = scalar.scalingValue! * (ratio + (rank >= 4 ? 130 : 100) * (stellar ? 0.009 : 0.003))
        expect(scalar.value).toBeCloseTo(expected, 6)
        const damage = evaluateScenario(scenario(actor, stellar ? overload : slash, [source]), db)
        const additions = damage.appliedEffects.filter(effect => effect.id.startsWith("valeriy.order."))
        expect(additions.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(expected, 6)
        expect(additions.every(e => e.target === (stellar ? "specialReactionFlatDamageAddition" : "baseDamageFlat"))).toBe(true)
        expect(damage.appliedEffects.some(e => e.id === "valeriy.constellation.6.mark-damage")).toBe(stellar && rank === 6)
        if (stellar) expect(damage.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({
          formula: { kind: "special_reaction_flat_damage_addition", flatDamageAddition: expect.closeTo(expected, 6) }
        }))
      }
      const shield = support(source, raiden, "valeriy.skill.shield")
      const base = rank >= 5 ? shield.scalingValue! * 4.43904 + 3601.824 : shield.scalingValue! * 3.760128 + 2881.4229
      expect(shield.value).toBeCloseTo(base, 5)
      if (rank === 6) expect(support(source, raiden, "valeriy.skill.shield", [build("Thoma", 0, "BeginnersProtector")])
        .value).toBeCloseTo(base * 1.25, 5)
    }
    const source = build("Valeriy", 6)
    for (const input of [scenario(raiden, slash, [source, mitya]), scenario(mitya, overflow, [source]),
      scenario(build("Mitya", 4), discharge, [source]), scenario(build("Kaeya"), "kaeya.skill.frostgnaw", [source])]) {
      expect(evaluateScenario(input, db).appliedEffects.some(e => e.id.startsWith("valeriy.order."))).toBe(false)
    }
  })

  it("spends all components together on eligible hits 1–15 only and resets for the next evaluation", () => {
    const source = build("Valeriy", 6)
    for (const stellar of [false, true]) {
      const primary = stellar ? build("Mitya") : build("RaidenShogun", 0, "BeginnersProtector")
      const original = getCombatActionDefinition(stellar ? overload : raidenNationalBuiltinScenario.targetActionId)!
      const hit = original.timeline!.damageEvents[0]!
      // Test only the quota boundary; the published actions remain one hit.
      const action: CombatActionMetadata = { ...original, timeline: { duration: 1, damageEvents: [{ ...hit, hitCount: 16 }] } }
      const input = { action, build: primary, teammates: [source], buffs: [], gameData: db,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
        enemy: raidenNationalBuiltinScenario.enemy }
      for (const _ of [1, 2]) {
        const { rotation } = evaluateDeclaredDirectScenarioAction(input)
        for (const part of ["talent", "a4", "c4"]) {
          const id = `valeriy.order.${stellar ? "stellar" : "ordinary"}.${part}`
          expect(rotation.events.filter(e => e.appliedEffectIds.includes(id)).reduce((sum, e) => sum + e.hitCount, 0)).toBe(15)
        }
        expect(rotation.events.at(-1)!.appliedEffectIds.some(id => id.startsWith("valeriy.order."))).toBe(false)
      }
    }
  })

  it("pins cooldown slots and distinguishes a beacon field from party reaction stacks at every refinement", () => {
    for (const [id, cooldown] of [["Mitya", 18], ["Valeriy", 10]] as const) {
      const cast = getCharacterCombatDefinition(id)!.capabilities!.find(c => c.kind === "skill_cast")!
      expect(db.getCharacterSkillParameter(id, "skill", cast.skillCast!.cooldownParameterIndex, 10)).toBe(cooldown)
    }
    for (const refinement of [1, 2, 3, 4, 5]) {
      const mitya = build("Mitya", 6, signature)
      mitya.weapon.refinement = refinement
      const factor = 1 + (refinement - 1) / 4
      for (const teammates of [[], [build("Kaeya")]]) {
        const input = scenario(mitya, overflow, teammates)
        const result = evaluateScenario(input, db)
        const get = (part: string) => result.appliedEffects.find(e => e.id === "weapon.starsealed-edict." + part)?.value ?? 0
        expect(get("critical")).toBeCloseTo(0.24 * factor)
        expect(get("skill")).toBeCloseTo(48 * factor)
        expect(get("stacks")).toBeCloseTo(teammates.length ? 72 * factor : 0)
        expect(get("radiance")).toBeCloseTo(teammates.length ? 0.36 * factor : 0)
        expect(result.appliedEffects.find(e => e.id === "mitya.passive.stellar")?.value)
          .toBeCloseTo(Math.min(0.14, result.stats.elementalMastery * 0.00028), 8)
        if (refinement === 1 || refinement === 5) {
          const compared = analyzeWeaponComparison(input, db, signature, refinement)
          expect(compared.weapon.expectedDamage).toBeCloseTo(result.actionExpectedDamage, 8)
          expect(compared.weapon.gainRatio).toBe(0)
        }
      }
    }
  })

  it("requires the holder's own skill cast even with a capable reacting party", () => {
    // No current catalyst lacks an E. Probe only the lifecycle with an unregistered source, never a public build.
    const source = build("NoCastFixture", 0, signature)
    const allies = [build("Mitya"), build("Kaeya")]
    for (const part of ["critical", "skill", "stacks", "radiance"]) {
      const effect = getCombatActionEffectDefinition("weapon.starsealed-edict." + part)!
      const outcome = resolveCombatEffectLifecycle({
        source, recipient: source, builds: [source, ...allies], activeEffectIds: [], selected: false,
        ...(effect.lifecycle ? { lifecycle: effect.lifecycle } : {}),
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId }
      })
      expect(outcome.eligible).toBe(part === "critical")
    }
  })
  it("does not resolve an ordinary order for a direct Lunar-Charged hit", () => {
    const flins = build("Flins", 0, "BeginnersProtector")
    const hydro = build("Barbara", 0, "ApprenticesNotes")
    const result = evaluateScenario(scenario(flins, "flins.burst.thunder_symphony.lunar_charged",
      [build("Valeriy"), hydro]), db)
    expect(result.actionExpectedDamage).toBeGreaterThan(0)
    expect(result.appliedEffects.some(e => e.id.startsWith("valeriy.order."))).toBe(false)
  })
})
