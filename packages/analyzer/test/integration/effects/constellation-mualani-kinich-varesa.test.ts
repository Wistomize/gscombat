import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition, getCombatMetricDefinition,
  listCombatMetrics, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const bite = "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum"
const legacyBite = "mualani.constellation.6.spirit_of_the_springs.c1_sharkys_surging_bite.maximum_reachable"
const mualaniQ = "mualani.burst.boomsharka_laka.tracking_missile"
const cannon = "kinich.skill.scalespiker_cannon.single_hit"
const breath = "kinich.burst.hail_to_the_almighty_dragonlord.dragonlord_breath.single_tick"
const kinichRes = "kinich.scalespiker_cannon.c2.dendro_resistance_shred"
const plunge = "varesa.normal.fiery_passion.high_plunge.follow_up_strike"
const kick = "varesa.burst.guardian_of_the_sacred_mountain.fiery_passion.kick"
const volcano = "varesa.burst.guardian_of_the_sacred_mountain.apex_drive.volcano"
const ordinaryQ = "varesa.burst.guardian_of_the_sacred_mountain.kick"
const varesaFlat = "varesa.constellation.4.ordinary_burst.next_plunge.base_damage"
const varesaBonus = "varesa.constellation.4.enhanced_burst.damage_bonus"

function build(characterId: string, constellation = 0, weaponId = characterId === "Kinich" ? "WasterGreatsword" : "ApprenticesNotes"): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch27.${characterId}`, artifacts: [],
    constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

describe("batch 27 cumulative ranks and single-hit snapshots", () => {
  it("owns six reviewed ranks and exposes only the approved metrics and canonical damage alias", () => {
    for (const [id, count] of [["Mualani", 2], ["Kinich", 2], ["Varesa", 3]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(coverage.metrics).toHaveLength(count)
    }
    expect(getCombatActionDefinition(legacyBite)).toBe(getCombatActionDefinition(bite))
    expect(getCombatMetricDefinition(legacyBite)?.id).toBe(bite)
    expect(listCombatMetrics().some(metric => metric.id === legacyBite)).toBe(false)
    expect(getCombatActionDefinition("dahlia.constellation.6.may_all_rejoice.favonian_favor.attack_speed_bonus"))
      .toBeUndefined()
  })

  it("automatically adds Mualani's C1 once at every cumulative rank and preserves one legacy bite", () => {
    for (const constellation of [0, 1, 3, 6]) {
      const source = build("Mualani", constellation)
      const result = evaluateScenario(scenario(source, bite), db)
      const coefficient = 5 * db.getCharacterSkillParameter("Mualani", "skill", 0, constellation >= 3 ? 13 : 10)!
        + (constellation >= 1 ? 0.66 : 0)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveHp * coefficient, 7)
      expect(result.appliedEffects.filter(effect => effect.id.includes("surfshark_bite.hp_additive_damage")
        || effect.id.includes("c1_sharkys_surging_bite.hp_additive_damage"))).toHaveLength(constellation ? 1 : 0)
    }
    const source = build("Mualani", 6)
    const canonical = evaluateScenario(scenario(source, bite), db)
    const old = scenario(source, legacyBite, [], { actionParameters: { "c6-c1-sharkys-surging-bite-count": 3 } })
    const result = evaluateScenario(old, db)
    expect(result.rotation.events).toHaveLength(1)
    expect(result.actionExpectedDamage).toBe(canonical.actionExpectedDamage)
    expect(evaluateCombatMetric({ build: source, gameData: db, metricId: legacyBite, scenario: old }).value)
      .toBe(canonical.actionExpectedDamage)
    for (const id of ["mualani.constellation.1.relaxed_meztli.first_surfshark_bite.hp_additive_damage",
      "mualani.constellation.6.spirit_of_the_springs.c1_sharkys_surging_bite.hp_additive_damage"]) {
      expect(evaluateScenario(scenario(source, bite, [], { activeEffectIds: [id] }), db).actionExpectedDamage)
        .toBe(canonical.actionExpectedDamage)
    }
    expect(() => evaluateScenario(scenario(source, legacyBite, [], { actionParameters: { unrelated: 3 } }), db))
      .toThrow(/does not declare/)
    expect(() => evaluateScenario(scenario(source, legacyBite, [],
      { actionParameters: { "c6-c1-sharkys-surging-bite-count": 4 } }), db)).toThrow(/allowed/)
  })

  it("keeps Mualani's C4 on Q, with cumulative Q levels and separately gated A4 HP addition", () => {
    for (const constellation of [0, 4, 5, 6]) {
      const result = evaluateScenario(scenario(build("Mualani", constellation), mualaniQ), db)
      const coefficient = db.getCharacterSkillParameter("Mualani", "burst", 0, constellation >= 5 ? 13 : 10)! + 0.3
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveHp * coefficient, 7)
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: constellation >= 4 ? 0.75 : 0 })
      expect(result.appliedEffects.some(effect => effect.id.includes(".constellation.1.") || effect.id.includes(".constellation.6.")))
        .toBe(false)
    }
  })

  it("inherits Kinich's C1, first-cannon C2 and A4 into one independently scaled C6 bounce", () => {
    for (const constellation of [0, 1, 2, 3, 6]) {
      const source = build("Kinich", constellation)
      const result = evaluateScenario(scenario(source, cannon), db)
      expect(result.rotation.events).toHaveLength(constellation >= 6 ? 2 : 1)
      const primaryCoefficient = db.getCharacterSkillParameter("Kinich", "skill", 1, constellation >= 3 ? 13 : 10)!
      for (const [index, event] of result.rotation.events.entries()) {
        expect(event.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack * ((index ? 7 : primaryCoefficient) + 3.2), 7)
        expect(event.trace.find(step => step.kind === "damage_bonus")).toMatchObject({ bonus: constellation >= 2 ? 1 : 0 })
        expect(event.trace.find(step => step.kind === "expected_crit"))
          .toMatchObject({ critDamage: expect.closeTo(0.884 + (constellation >= 1 ? 1 : 0)) })
      }
      expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
    }
  })

  it("retains Kinich's enemy debuff across source exit, but excludes foreground buffs from his dragon breath", () => {
    const source = build("Kinich", 6)
    const foreground = build("Yelan", 0, "HuntersBow")
    const result = evaluateScenario(scenario(source, breath, [foreground], { onFieldBuildId: foreground.buildId }), db)
    expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack
      * db.getCharacterSkillParameter("Kinich", "burst", 1, 13)!, 7)
    expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus")).toMatchObject({ bonus: 0.7 })
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: kinichRes, value: 0.3 }))
    expect(result.appliedEffects.some(effect => effect.id.includes("scalespiker_cannon.damage_bonus"))).toBe(false)
    expect(() => evaluateScenario(scenario(source, breath, [foreground], { onFieldBuildId: source.buildId }), db)).toThrow(/前后台/)
    const recipient = build("Tighnari", 0, "HuntersBow")
    const actionId = getCharacterCombatCoverage("Tighnari")!.metrics![0]!.sourceActionId
    expect(evaluateScenario(scenario(recipient, actionId, [source], { onFieldBuildId: recipient.buildId }), db).appliedEffects)
      .toContainEqual(expect.objectContaining({ id: kinichRes, value: 0.3 }))
  })

  it("uses Varesa's effective Q for both enhanced Q hits, while gating the volcano's C1 same-hit term", () => {
    for (const constellation of [0, 1, 2, 3, 5, 6]) {
      const source = build("Varesa", constellation)
      for (const [actionId, index] of [[kick, 1], [volcano, 4]] as const) {
        const result = evaluateScenario(scenario(source, actionId), db)
        const coefficient = db.getCharacterSkillParameter("Varesa", "burst", index, constellation >= 3 ? 13 : 10)!
          + (actionId === volcano && constellation >= 1 ? 1.8 : 0)
        expect(result.rotation.events).toHaveLength(1)
        expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack * coefficient, 7)
      }
    }
    const source = { ...build("Varesa", 6), level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const result = evaluateScenario(scenario(source, volcano), db)
    expect(result.rotation.events[0]!.trace[0]).toMatchObject({ terms: [
      { coefficient: db.getCharacterSkillParameter("Varesa", "burst", 4, 4), stat: "attack" },
      { coefficient: 0, contribution: 0, stat: "attack" }
    ] })
  })

  it("keeps the two Varesa C4 branches exclusive and caps the final-attack base addition", () => {
    const source = build("Varesa", 6)
    for (const flatAttack of [0, 5000]) {
      const result = evaluateScenario({ ...scenario(source, plunge), externalBuffs: [
        { sourceId: "batch27.cap", label: "攻击封顶边界", stat: "attack_flat", value: flatAttack }
      ] }, db)
      const addition = Math.min(result.stats.effectiveAttack * 5, 20000)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: varesaFlat, value: addition }))
      expect(result.appliedEffects.some(effect => effect.id === varesaBonus)).toBe(false)
      expect(result.rotation.events[0]!.trace[0]!.after).toBeCloseTo(result.stats.effectiveAttack
        * (db.getCharacterSkillParameter("Varesa", "auto", 15, 13)! + 1.8) + addition, 7)
    }
    for (const actionId of [kick, volcano, ordinaryQ]) {
      const result = evaluateScenario(scenario(source, actionId), db)
      expect(result.appliedEffects.some(effect => effect.id === varesaFlat)).toBe(false)
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: actionId === ordinaryQ ? 0 : 1 })
    }
  })

  it("matches Varesa's plunge versus burst identity to equipment and automatic C6 crit", () => {
    const source = { ...build("Varesa", 6), artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts.slice(0, 4))
      .map(piece => ({ ...piece, setId: "EmblemOfSeveredFate", substats: [] })) }
    for (const actionId of [kick, volcano, ordinaryQ]) {
      const result = evaluateScenario(scenario(source, actionId), db)
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: expect.closeTo(0.466 + (actionId === ordinaryQ ? 0 : 1)
          + (actionId === volcano ? 0 : result.stats.energyRecharge * 0.25)) })
      expect(result.rotation.events[0]!.trace.find(step => step.kind === "expected_crit"))
        .toMatchObject({ critDamage: 1.5, critRate: expect.closeTo(0.342) })
    }
    for (const actionId of ["varesa.normal.auto.first_hit", "varesa.skill.riding_the_night_rainbow.tap_rush"]) {
      const result = evaluateScenario(scenario(build("Varesa", 6), actionId), db)
      expect(result.appliedEffects.some(effect => effect.id.startsWith("varesa.constellation.6"))).toBe(false)
    }
  })
})
