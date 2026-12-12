import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const skill = "lohen.skill.bone_chilling_heart.single_hit"
const burst = "lohen.burst.six_hits"
const blade = "lohen.constellation.2.blade.single_hit"
const will = "will-to-win-consumed"
const c2 = "lohen.constellation.2.blade.party_mastery"
const c6 = "lohen.constellation.6.soul_and_body_sunk_only_joy_remains.bone_chilling_heart.crit_damage"
const a4Self = "lohen.passive.a_masterly_jest.self.attack"
const a4Other = "lohen.passive.a_masterly_jest.reacting_teammate.attack"

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponType = db.getCharacter(characterId)!.weaponType
  const weaponId = { polearm: "BeginnersProtector", catalyst: "ApprenticesNotes", sword: "DullBlade",
    claymore: "WasterGreatsword", bow: "HuntersBow" }[weaponType]
  if (!weaponId) throw new Error(`Missing test weapon for ${characterId}`)
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `lohen-review.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, ...conditions } }, db)
}

describe("Lohen cumulative resource snapshots, independent blade and real recipients", () => {
  it("owns all ranks and calculates four E or six Q hits with cumulative levels and C6", () => {
    const coverage = getCharacterCombatCoverage("Lohen")!
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], complete: false,
      pending: [expect.objectContaining({ status: "unimplemented", sourceId: "Lohen.constellation.6" })] })
    expect(coverage.metrics?.find(metric => metric.id === blade)?.minimumSourceConstellation).toBe(2)
    for (let constellation = 0; constellation <= 6; constellation++) {
      const source = build("Lohen", constellation)
      for (const [actionId, slot, parameterIndex, hits, talentLevel] of [
        [skill, "skill", 16, 4, constellation >= 3 ? 14 : 11],
        [burst, "burst", 0, 6, constellation >= 5 ? 13 : 10]
      ] as const) {
        const output = evaluate(source, actionId)
        expect(output.rotation.events).toHaveLength(1)
        expect(output.rotation.events[0]?.hitCount).toBe(hits)
        const base = output.rotation.events[0]!.trace[0]!
        expect(base.kind).toBe("scaling")
        if (base.kind !== "scaling") throw new Error("Expected attack scaling")
        const points = constellation >= 1 ? 300 : 100
        expect(base.coefficient).toBeCloseTo(db.getCharacterSkillParameter("Lohen", slot, parameterIndex, talentLevel)! * (1 + points * 0.004))
        expect(output.appliedEffects.find(effect => effect.id === c6)?.value).toBe(constellation >= 6 ? 1.75 : undefined)
      }
      expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
    }
  })

  it("keeps the old E ID/input while enforcing C1 bounds, C4 full Q and real foreground", () => {
    for (const constellation of [0, 1, 3, 4, 6]) {
      const source = build("Lohen", constellation)
      const manual = evaluate(source, skill, [], { actionParameters: { [will]: 100 } })
      expect(manual.stats.actionParameters?.[will]).toBe(100)
      if (constellation === 0) expect(() => evaluate(source, skill, [], { actionParameters: { [will]: 300 } })).toThrow(/100/)
      else expect(evaluate(source, skill, [], { actionParameters: { [will]: 300 } }).stats.actionParameters?.[will]).toBe(300)
      if (constellation >= 4) expect(() => evaluate(source, burst, [], { actionParameters: { [will]: 100 } })).toThrow(/300/)
      if (constellation >= 2) expect(evaluate(source, blade).rotation.events).toHaveLength(1)
      else expect(() => evaluate(source, blade)).toThrow(/requires source constellation 2/)
      const teammate = build("Barbara")
      expect(() => evaluate(source, skill, [teammate], { onFieldBuildId: teammate.buildId })).toThrow(/前后台/)
    }
  })

  it("limits passive E+1 to its source while preserving legacy party levels and the shared level provenance", () => {
    const source = build("Lohen", 3), skirk = build("Skirk"), barbara = build("Barbara")
    const team = { builds: [source, skirk, barbara], gameData: db }
    const own = resolveEffectiveTalentLevel({ build: source, talentSlot: "skill", team })
    expect(own.talentLevel).toBe(15)
    expect(own.bonuses.filter(bonus => bonus.id === "lohen.passive.high_spirits.skill_level")).toHaveLength(1)
    const other = resolveEffectiveTalentLevel({ build: barbara, talentSlot: "skill", team })
    expect(other.talentLevel).toBe(11)
    expect(other.bonuses.some(bonus => bonus.sourceBuildId === source.buildId)).toBe(false)
    expect(resolveEffectiveTalentLevel({ build: source, talentSlot: "burst", team }).talentLevel).toBe(10)
    const output = evaluate(source, skill, [skirk, barbara])
    expect(output.appliedEffects).toContainEqual(expect.objectContaining({ id: "lohen.passive.high_spirits.skill_level", value: 1 }))
    expect(source.talents.skill).toBe(10)
    expect(barbara.talents.skill).toBe(10)
  })

  it("shares C2 only with other members in either position and keeps its blade outside E/Q and C6", () => {
    const recipient = build("Columbina"), geo = build("Zibai")
    for (const constellation of [1, 2, 6]) {
      const source = build("Lohen", constellation)
      for (const onFieldBuildId of [source.buildId, recipient.buildId]) {
        const output = evaluate(recipient, "columbina.skill.eternal_tides.gravity_interference.lunar_crystallize",
          [source, geo], { onFieldBuildId })
        expect(output.appliedEffects.find(effect => effect.id === c2)?.value).toBe(constellation >= 2 ? 200 : undefined)
      }
      expect(evaluate(source, skill, [recipient]).appliedEffects.some(effect => effect.id === c2)).toBe(false)
    }
    const low = evaluate(build("Lohen", 2), blade), high = evaluate(build("Lohen", 6), blade)
    expect(high.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling_terms",
      terms: [expect.objectContaining({ stat: "attack", coefficient: 5 })] })
    expect(high.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    expect(high.actionExpectedDamage).toBeCloseTo(low.actionExpectedDamage)
  })

  it("requires the same teammate to qualify A4 and does not multiply external quills by Will", () => {
    const source = build("Lohen", 6), sucrose = build("Sucrose"), nahida = build("Nahida")
    const own = evaluate(source, skill, [sucrose, nahida])
    expect(own.appliedEffects.find(effect => effect.id === a4Self)?.value).toBe(0.15)
    expect(evaluate(source, skill, [nahida]).appliedEffects.some(effect => effect.id === a4Self)).toBe(false)
    const onSucrose = evaluate(sucrose, "sucrose.skill.astable_anemohypostasis_creation_6308", [source, nahida])
    expect(onSucrose.appliedEffects.find(effect => effect.id === a4Other)?.value).toBe(0.15)
    const onNahida = evaluate(nahida, "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit", [source, sucrose])
    expect(onNahida.appliedEffects.some(effect => effect.id === a4Other)).toBe(false)
    const low = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluate(low, skill, [sucrose]).appliedEffects.some(effect => effect.id === a4Self)).toBe(false)
    const additions: number[] = []
    for (const points of [0, 100, 300]) {
      const output = evaluate(source, skill, [build("Shenhe")], { actionParameters: { [will]: points } })
      const base = output.rotation.events[0]!.trace[0]!
      if (base.kind !== "scaling") throw new Error("Expected attack scaling")
      expect(base.flatDamage).toBeGreaterThan(0)
      additions.push(base.flatDamage!)
      expect(base.after).toBeCloseTo(base.value * base.coefficient + base.flatDamage!)
    }
    expect(new Set(additions).size).toBe(1)
  })
})
