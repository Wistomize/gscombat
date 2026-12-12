import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const arleNormal = "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize"
const arleQ = "arlecchino.burst.balemoon_rising.aoe"
const arleE = "arlecchino.skill.all_is_ash.spike"
const bloodfire = "arlecchino.constellation.2.balemoon_bloodfire"
const dehyaE = "dehya.skill.molten_inferno.fiery_sanctum.coordinated_attack"
const dehyaQ = "dehya.burst.flame_manes_fist"
const plunge = "gaming.skill.bestial_ascent.plunging_attack_charmed_cloudstrider"
const gamingQ = "gaming.burst.suannis_gilded_dance.man_chai_smash"
const bond = "bond-of-life-percent"
const dehyaCrit = "dehya.constellation.6.the-burning-claws.full_stacks.flame_manes_fist.crit_damage"
const gamingAttack = "gaming.constellation.2.plum_blossom_step.overheal.attack_percent"

function build(characterId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch26.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: characterId === "Arlecchino" ? "BeginnersProtector" : "WasterGreatsword",
      level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

describe("batch 26 cumulative character declarations", () => {
  it("owns six reviewed ranks and only the approved damage metrics", () => {
    for (const [id, count] of [["Arlecchino", 4], ["Dehya", 2], ["Gaming", 1]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(rank => rank.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(coverage.metrics).toHaveLength(count)
    }
    expect(getCharacterCombatCoverage("Arlecchino")!.metrics!.find(metric => metric.id === bloodfire))
      .toMatchObject({ minimumSourceConstellation: 2 })
  })

  it("applies Arlecchino's innate 40% once to every Pyro hit, while keeping C2 independent", () => {
    const source = build("Arlecchino", 6)
    for (const action of [arleE, arleQ, arleNormal, bloodfire]) {
      const result = evaluateScenario(scenario(source, action), db)
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: 0.4 })
      expect(result.appliedEffects.filter(effect => effect.id.includes("the_balemoon_alone_may_know"))).toHaveLength(1)
      if (action === bloodfire) {
        expect(result.rotation.events).toHaveLength(1)
        expect(result.rotation.events[0]!.trace[0]).toMatchObject({ terms: [{ coefficient: 9, stat: "attack" }] })
        expect(result.rotation.events[0]!.trace.find(step => step.kind === "expected_crit"))
          .toMatchObject({ critRate: 0.05, critDamage: 0.884 })
      }
    }
    const ally = build("Gaming")
    expect(evaluateScenario(scenario(ally, plunge, [source]), db).appliedEffects
      .some(effect => effect.id.startsWith("arlecchino."))).toBe(false)
    expect(() => evaluateScenario(scenario(build("Arlecchino", 1), bloodfire), db)).toThrow(/constellation/)
    const unascended = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(unascended, bloodfire), db).rotation.events).toHaveLength(0)
  })

  it("keeps cumulative C1/C3/C5/C6 Bond terms and separates enhanced-normal and Q input bounds", () => {
    for (const constellation of [0, 1, 3, 6]) {
      const source = build("Arlecchino", constellation)
      const result = evaluateScenario(scenario(source, arleNormal, [], { actionParameters: { [bond]: 30 } }), db)
      const level = constellation >= 3 ? 13 : 10
      const expectedCoefficient = db.getCharacterSkillParameter("Arlecchino", "auto", 0, level)!
        + (db.getCharacterSkillParameter("Arlecchino", "auto", 11, level)! + (constellation >= 1 ? 1 : 0)) * 0.3
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack * expectedCoefficient, 7)
    }
    const source = build("Arlecchino", 6)
    for (const value of [0, 29, 201]) expect(() => evaluateScenario(scenario(source, arleNormal, [],
      { actionParameters: { [bond]: value } }), db)).toThrow(/allowed/)
    for (const value of [0, 200]) {
      const result = evaluateScenario(scenario(source, arleQ, [], { actionParameters: { [bond]: value } }), db)
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack
        * (db.getCharacterSkillParameter("Arlecchino", "burst", 0, 13)! + 7 * value / 100), 7)
    }
  })

  it("scales Dehya's off-field hit with effective E and C1 HP, then adds C2 in the damage-bonus pool", () => {
    const ally = build("Gaming")
    for (const constellation of [0, 1, 2, 5, 6]) {
      const source = build("Dehya", constellation)
      const result = evaluateScenario(scenario(source, dehyaE, [ally], { onFieldBuildId: ally.buildId }), db)
      const level = constellation >= 5 ? 13 : 10
      const expected = result.stats.effectiveAttack * db.getCharacterSkillParameter("Dehya", "skill", 2, level)!
        + result.stats.effectiveHp * (db.getCharacterSkillParameter("Dehya", "skill", 3, level)! + (constellation >= 1 ? 0.036 : 0))
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(expected, 7)
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: constellation >= 2 ? 0.5 : 0 })
      expect(result.appliedEffects.some(effect => effect.id.startsWith("dehya.constellation.6"))).toBe(false)
      expect(() => evaluateScenario(scenario(source, dehyaE, [ally], { onFieldBuildId: source.buildId }), db)).toThrow(/前后台/)
    }
  })

  it("prepares only the foreground fist's C6 crit and keeps legacy selection idempotent", () => {
    const source = build("Dehya", 6)
    const automatic = evaluateScenario(scenario(source, dehyaQ), db)
    const legacy = evaluateScenario(scenario(source, dehyaQ, [], { activeEffectIds: [dehyaCrit] }), db)
    expect(legacy.actionExpectedDamage).toBe(automatic.actionExpectedDamage)
    expect(automatic.rotation.events[0]!.trace.find(step => step.kind === "expected_crit"))
      .toMatchObject({ critRate: expect.closeTo(0.15), critDamage: 1.1 })
    expect(automatic.appliedEffects.filter(effect => effect.id === dehyaCrit)).toHaveLength(1)
    expect(automatic.rotation.events[0]!.trace[0]).toMatchObject({ terms: [
      { stat: "attack", coefficient: db.getCharacterSkillParameter("Dehya", "burst", 0, 13) },
      { stat: "hp", coefficient: db.getCharacterSkillParameter("Dehya", "burst", 1, 13) },
      { stat: "hp", coefficient: 0.06 }
    ] })
  })

  it("retains C4 self-healing qualification independently of A4 without inventing a healing metric", () => {
    for (const constellation of [3, 4, 6]) for (const foreground of [true, false]) {
      const source = { ...build("Dehya", constellation), level: 20, ascension: 0 }
      const ally = build("Gaming")
      const providers = findCapabilityProviders({ builds: [source, ally], gameData: db, activeEffectIds: [],
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: foreground ? source.buildId : ally.buildId },
        sourceBuildId: source.buildId, recipientBuildId: source.buildId,
        requirement: { kind: "healing", provider: "source", recipient: "source" } })
      expect(providers.length > 0).toBe(constellation >= 4 && foreground)
    }
    expect(getCharacterCombatCoverage("Dehya")!.metrics!.every(metric => metric.kind === "damage")).toBe(true)
  })

  it("prepares Gaming's self attack and high-HP damage, while reading E ranks as plunge damage", () => {
    const source = build("Gaming", 6)
    const result = evaluateScenario(scenario(source, plunge), db)
    expect(result.rotation.events[0]!.trace[0]).toMatchObject({ coefficient: 4.896 })
    expect(result.stats.attackPercent).toBeCloseTo(0.44)
    expect(result.stats.damageBonus).toBe(0.2)
    expect(result.rotation.events[0]!.trace.find(step => step.kind === "expected_crit"))
      .toMatchObject({ critRate: 0.25, critDamage: 0.9 })
    expect(evaluateScenario(scenario(source, plunge, [], { activeEffectIds: [gamingAttack] }), db).actionExpectedDamage)
      .toBe(result.actionExpectedDamage)
    expect(evaluateScenario(scenario(source, gamingQ), db).appliedEffects
      .some(effect => effect.id.startsWith("gaming.constellation.6"))).toBe(false)
    const golden = { ...source, artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts)
      .map(artifact => ({ ...artifact, setId: "GoldenTroupe" })) }
    const artifactResult = evaluateScenario(scenario(golden, plunge), db)
    expect(artifactResult.appliedEffects.some(effect => effect.id.startsWith("artifact.golden-troupe"))).toBe(false)
    const locked = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(locked, plunge), db).stats.damageBonus).toBe(0)
    const c1 = evaluateScenario(scenario(build("Gaming", 1), plunge), db)
    expect(c1.appliedEffects.some(effect => effect.id === gamingAttack)).toBe(false)
  })
})
