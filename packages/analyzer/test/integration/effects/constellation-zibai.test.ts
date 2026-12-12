import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const stride = "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"
const burst = "zibai.burst.tri_sphere_eminence.second_hit.lunar_crystallize"
const a1 = "zibai.passive.selenic_descent.spirit_steed_second_hit.base_damage"
const c2 = "zibai.constellation.2.full_moonsign.spirit_steed_second_hit.base_damage"
const fourth = "zibai.normal.lunar_phase_shift.fourth_hit.lunar_crystallize"
const partyBonus = "zibai.constellation.2.lunar_phase_shift.lunar_crystallize_damage_bonus"
const firstBonus = "zibai.constellation.1.first_spirit_steed_stride.lunar_crystallize_damage_bonus"
const elevation = "zibai.constellation.6.maximum_time_gap.lunar_crystallize_elevation"

function build(characterId: string, constellation = 0, ascension = 6): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `zibai-review.${characterId}`,
    artifacts: [], constellation, level: ascension < 6 ? 20 : 90, ascension,
    talents: { normal: ascension < 6 ? 1 : 10, skill: ascension < 6 ? 1 : 10, burst: ascension < 6 ? 1 : 10 },
    weapon: { weaponId: characterId === "Zibai" ? "DullBlade" : characterId === "Illuga" ? "BeginnersProtector" : "ApprenticesNotes",
      level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, actionId: string, fullMoonsign = true) {
  return evaluateParty(primary, actionId, [build(fullMoonsign ? "Columbina" : "Barbara")], primary.buildId)
}

function evaluateParty(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary,
    teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId } }, db)
}

describe("Zibai owned ranks and explicit ascension/level requirements", () => {
  it("owns six ranks and applies C3/C5 exactly once to their effective E/Q coefficients", () => {
    const coverage = getCharacterCombatCoverage("Zibai")!
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
    for (let constellation = 0; constellation <= 6; constellation++) {
      const source = build("Zibai", constellation)
      for (const [action, group, rank] of [[stride, "skill", 3], [burst, "burst", 5]] as const) {
        const output = evaluate(source, action)
        const first = output.rotation.events[0]!.trace[0]!
        expect(first).toMatchObject({ stage: "base_damage", formula: { kind: "special_reaction_base_damage",
          terms: [expect.objectContaining({ coefficient: db.getCharacterSkillParameter("Zibai", group, 1,
            constellation >= rank ? 13 : 10) })] } })
      }
      expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
    }
  })

  it("requires both A1 and ascendant Moonsign for C2, and adds it after the reaction bonus only on Stride", () => {
    for (const ascension of [0, 1, 6]) for (const constellation of [0, 1, 2, 6]) {
      const source = build("Zibai", constellation, ascension)
      for (const fullMoonsign of [false, true]) {
        const output = evaluate(source, stride, fullMoonsign)
        const activeA1 = output.appliedEffects.find(effect => effect.id === a1)
        const activeC2 = output.appliedEffects.find(effect => effect.id === c2)
        const traces = output.rotation.events[0]!.trace
        const base = traces[0]!
        if (base.kind !== "special_reaction" || base.formula.kind !== "special_reaction_base_damage") {
          throw new Error("Expected Lunar-Crystallize base formula")
        }
        const defense = base.formula.terms?.[0]?.value
        if (defense === undefined) throw new Error("Expected the source defense term")
        expect(activeA1?.value).toBe(ascension >= 1 ? defense * 0.6 : undefined)
        const qualifies = ascension >= 1 && constellation >= 2 && fullMoonsign
        expect(activeC2?.value).toBe(qualifies ? defense * 5.5 : undefined)
        const reactionIndex = traces.findIndex(step => step.kind === "special_reaction" && step.stage === "reaction_damage_bonus")
        const flatIndex = traces.findIndex(step => step.kind === "special_reaction" && step.stage === "flat_damage_addition")
        expect(flatIndex).toBeGreaterThan(reactionIndex)
        expect(traces[flatIndex]).toMatchObject({ formula: { kind: "special_reaction_flat_damage_addition",
          flatDamageAddition: (activeA1?.value ?? 0) + (activeC2?.value ?? 0) } })
      }
      const other = evaluate(source, burst)
      expect(other.appliedEffects.filter(effect => [a1, c2].includes(effect.id))).toEqual([])
    }
  })

  it("shares C2 across real foreground/background identities without sharing C1 or C6", () => {
    const recipient = build("Columbina")
    for (const constellation of [0, 1, 2, 6]) {
      const source = build("Zibai", constellation)
      for (const onFieldBuildId of [source.buildId, recipient.buildId]) {
        const output = evaluateParty(recipient, "columbina.skill.eternal_tides.gravity_interference.lunar_crystallize",
          [source], onFieldBuildId)
        expect(output.appliedEffects.find(effect => effect.id === partyBonus)?.value).toBe(constellation >= 2 ? 0.3 : undefined)
        expect(output.appliedEffects.filter(effect => [firstBonus, elevation].includes(effect.id))).toEqual([])
      }
      const ownStride = evaluate(source, stride)
      expect(ownStride.appliedEffects.find(effect => effect.id === firstBonus)?.value).toBe(constellation >= 1 ? 2.2 : undefined)
      for (const action of [stride, burst, fourth]) {
        const own = evaluate(source, action)
        expect(own.appliedEffects.find(effect => effect.id === elevation)?.value).toBe(constellation >= 6 ? 0.48 : undefined)
        if (action !== stride) expect(own.appliedEffects.some(effect => effect.id === firstBonus)).toBe(false)
      }
    }
  })

  it("keeps one ascendant fourth-normal lunar hit, replacing only its own coefficient at C4", () => {
    const externalAdditions: number[] = []
    const illuga = build("Illuga")
    for (const constellation of [0, 3, 4, 6]) {
      const source = build("Zibai", constellation)
      const result = evaluateParty(source, fourth, [illuga, build("Columbina")], source.buildId)
      expect(result.rotation.events).toHaveLength(1)
      const base = result.rotation.events[0]!.trace[0]!
      const multiplier = constellation >= 4 ? 2.5 : 1
      expect(base).toMatchObject({ stage: "base_damage", formula: { kind: "special_reaction_base_damage",
        terms: [expect.objectContaining({ coefficient: db.getCharacterSkillParameter("Zibai", "skill", 2,
          constellation >= 3 ? 13 : 10)! * multiplier })] } })
      const flat = result.rotation.events[0]!.trace.find(step => step.kind === "special_reaction" && step.stage === "flat_damage_addition")
      if (flat?.kind !== "special_reaction" || flat.formula.kind !== "special_reaction_flat_damage_addition") {
        throw new Error("Expected the post-reaction flat addition")
      }
      expect(flat.formula.flatDamageAddition).toBeGreaterThan(0)
      externalAdditions.push(flat.formula.flatDamageAddition)
      expect(result.appliedEffects.filter(effect => [a1, c2, firstBonus].includes(effect.id))).toEqual([])
      expect(evaluate(source, fourth, false).rotation.events).toEqual([])
      expect(evaluate(source, fourth, false).actionExpectedDamage).toBe(0)
      expect(() => evaluateParty(source, fourth, [build("Columbina")], build("Columbina").buildId)).toThrow(/前后台/)
    }
    expect(new Set(externalAdditions).size).toBe(1)
  })
})
