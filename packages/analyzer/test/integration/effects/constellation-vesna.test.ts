import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const skill = "vesna.skill.soaring_blade.highest_tier.stellar_swirl"
const burst = "vesna.burst.spirit_blades.stellar_swirl"
const transposition = "vesna.constellation.6.soaring_blade.transposition"
const windpinion = "vesna.constellation.6.transposition.windpinion"
const dongxuan = "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"
type Result = ReturnType<typeof evaluateScenario>

function build(characterId: string, constellation = 0, weaponId = "DullBlade"): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `vesna-review.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): Result {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }, db)
}

function event(result: Result, suffix: string) {
  const found = result.rotation.events.find(hit => hit.id.endsWith(`.${suffix}`))
  if (!found) throw new Error(`Missing ${suffix}`)
  return found
}

describe("Vesna cumulative constellations and one independent Transposition", () => {
  it("owns all six ranks, exposes one C6-only metric, and rejects low constellation or off-field evaluation", () => {
    const coverage = getCharacterCombatCoverage("Vesna")!
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
    expect(coverage.metrics!.map(metric => metric.id)).toEqual([skill, burst, transposition])
    expect(coverage.metrics![2]).toMatchObject({ minimumSourceConstellation: 6 })
    expect(() => evaluate(build("Vesna", 5), transposition)).toThrow(/constellation/)
    const qiqi = build("Qiqi")
    expect(() => evaluate(build("Vesna", 6), transposition, [qiqi], { onFieldBuildId: qiqi.buildId })).toThrow(/前后台/)
  })

  it("accumulates C1/C2/C4/C6 once and reads effective E/Q levels without changing the original hit counts", () => {
    const allies = [build("Qiqi"), build("Barbara", 0, "ApprenticesNotes"), build("Lisa", 0, "ApprenticesNotes")]
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) {
      const source = build("Vesna", constellation)
      for (const action of [skill, burst]) {
        const result = evaluate(source, action, allies)
        const effects = result.appliedEffects.filter(effect => effect.sourceId === source.buildId)
        expect(result.rotation.events).toHaveLength(action === skill ? 5 : 1)
        expect(effects.some(effect => effect.id === "vesna.constellation.1.stellar")).toBe(constellation >= 1)
        expect(effects.find(effect => effect.id === "vesna.constellation.2.attack")?.value).toBe(constellation >= 2 ? 0.4 : undefined)
        expect(effects.filter(effect => effect.id.includes("composition") && effect.target === "attackPercent")
          .reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(constellation >= 4 ? 0.36 : 0.12)
        expect(effects.filter(effect => effect.id.includes("composition") && effect.target === "elementalMastery")
          .reduce((sum, effect) => sum + effect.value, 0)).toBe(constellation >= 4 ? 150 : 50)
        expect(effects.find(effect => effect.id === "vesna.constellation.6.elevation")?.value).toBe(constellation >= 6 ? 0.2 : undefined)
        const level = constellation >= (action === skill ? 3 : 5) ? 13 : 10
        const coefficient = db.getCharacterSkillParameter("Vesna", action === skill ? "skill" : "burst", action === skill ? 6 : 1, level)
        expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
          kind: "special_reaction_base_damage", terms: [expect.objectContaining({ stat: "attack", coefficient })]
        }) }))
        expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
          kind: "special_reaction_base_damage_multiplier", bonus: 0.6
        }) }))
      }
    }
  })

  it("requires an actually reachable Radiance reaction instead of unconditional Stellar E/Q", () => {
    for (const action of [skill, burst]) {
      for (const allies of [[], [build("Barbara", 0, "ApprenticesNotes")]]) {
        const result = evaluate(build("Vesna", 6), action, allies)
        expect(result.rotation.events).toEqual([])
        expect(result.actionExpectedDamage).toBe(0)
        expect(result.appliedEffects.some(effect => effect.id.includes("composition"))).toBe(false)
      }
      expect(evaluate(build("Vesna"), action, [build("Kaeya")]).actionExpectedDamage).toBeGreaterThan(0)
    }
  })

  it("sums three independently resolved C6 hits and never multiplies Dongxuan by Discipline", () => {
    const qiqi = build("Qiqi", 6)
    const source = build("Vesna", 6)
    const result = evaluate(source, transposition, [qiqi])
    expect(result.rotation.events).toHaveLength(3)
    const body = event(result, "transposition")
    const spirit = event(result, "stellar-spirit-blade")
    const feather = event(result, windpinion)
    expect(body.trace[0]).toMatchObject({ kind: "scaling_terms", terms: [{ stat: "attack", coefficient: 1.5 }] })
    expect(spirit.trace).toContainEqual(expect.objectContaining({ formula: expect.objectContaining({
      kind: "special_reaction_base_damage", terms: [expect.objectContaining({ stat: "attack", coefficient: 3.2 })]
    }) }))
    expect(spirit.appliedEffectIds).toContain(dongxuan)
    expect(body.appliedEffectIds).not.toContain(dongxuan)
    expect(feather.appliedEffectIds).not.toContain(dongxuan)
    const fixedAddition = result.appliedEffects.find(effect => effect.id === dongxuan)!.value
    expect(spirit.trace).toContainEqual(expect.objectContaining({ formula: {
      kind: "special_reaction_flat_damage_addition", flatDamageAddition: fixedAddition
    } }))
    expect(feather.trace[0]).toMatchObject({ kind: "scaling", after: expect.closeTo(
      result.stats.effectiveAttack * db.getCharacterSkillParameter("Vesna", "skill", 9, 13)!
    ) })
    expect(result.actionExpectedDamage).toBeCloseTo(body.expectedDamage + spirit.expectedDamage + feather.expectedDamage)
  })

  it("falls back to ordinary Spirit damage without Radiance and respects ascension instead of constellation alone", () => {
    const source = build("Vesna", 6)
    const ordinary = evaluate(source, transposition)
    expect(ordinary.rotation.events).toHaveLength(3)
    expect(event(ordinary, "ordinary-spirit-blade").trace[0])
      .toMatchObject({ kind: "scaling_terms", terms: [{ stat: "attack", coefficient: 3.2 }] })
    expect(ordinary.rotation.events.every(hit => hit.trace.every(step => step.kind !== "special_reaction"))).toBe(true)
    const locked = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    for (const allies of [[], [build("Qiqi")]]) {
      const result = evaluate(locked, transposition, allies)
      const spirit = event(result, allies.length ? "stellar-spirit-blade" : "ordinary-spirit-blade")
      expect(result.appliedEffects.some(effect => effect.id === "vesna.constellation.2.attack" || effect.id.includes("composition"))).toBe(false)
      expect(spirit.trace[0]).toMatchObject(allies.length
        ? { formula: { kind: "special_reaction_base_damage", terms: [{ coefficient: 2, stat: "attack" }] } }
        : { kind: "scaling_terms", terms: [{ coefficient: 2, stat: "attack" }] })
    }
  })

  it("gives skill-only artifact damage to Windpinion, not the independent body or Spirit Blade", () => {
    for (const setId of ["GoldenTroupe", "EmblemOfSeveredFate"]) {
      const source = { ...build("Vesna", 6), artifacts: raidenNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId })) }
      const result = evaluate(source, transposition, [build("Qiqi")])
      expect(event(result, "transposition").trace).toContainEqual(expect.objectContaining({ kind: "damage_bonus", bonus: 0 }))
      expect(event(result, windpinion).trace).toContainEqual(expect.objectContaining({
        kind: "damage_bonus", bonus: expect.closeTo(setId === "GoldenTroupe" ? 0.45 : 0)
      }))
      const skillOrBurstBonuses = result.appliedEffects.filter(effect => effect.id.startsWith("artifact.") && effect.target === "damageBonus")
      expect(event(result, "stellar-spirit-blade").appliedEffectIds?.some(id => skillOrBurstBonuses.some(effect => effect.id === id))).toBe(false)
    }
  })

  it("replaces the C0 six-cast preparation with seven at C1, without multiplying a single selected hit", () => {
    for (const constellation of [0, 1, 6]) {
      const source = build("Vesna", constellation)
      const count = constellation >= 1 ? 7 : 6
      const providers = findCapabilityProviders({ builds: [source], gameData: db, activeEffectIds: [],
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
        sourceBuildId: source.buildId, recipientBuildId: source.buildId,
        requirement: { kind: "skill_cast", provider: "source", recipient: "source",
          opportunityWindow: { seconds: 10, minimum: count, maximum: count, measure: "casts" } } })
      expect(providers.length).toBeGreaterThan(0)
      expect(evaluate(source, skill, [build("Qiqi")]).rotation.events).toHaveLength(5)
    }
  })
})
