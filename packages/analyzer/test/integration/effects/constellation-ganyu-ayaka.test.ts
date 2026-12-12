import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveFieldContext } from "../../../src/core/field-presence.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const ganyuArrow = "ganyu.normal.frostflake_arrow.level_two.hit_and_bloom"
const ganyuA4 = "ganyu.passive.harmony_between_heaven_and_earth.cryo_damage_bonus"
const ganyuC1 = "ganyu.frostflake_arrow.c1.cryo_resistance_shred"
const ganyuC4 = "ganyu.celestial_shower.c4.enemy_damage_bonus"
const ayakaQ = "kamisato_ayaka.burst.kamisato_art_soumetsu"
const ayakaE = "kamisato_ayaka.skill.kamisato_art_hyouka"
const ayakaC4 = "kamisato_ayaka.constellation.4.soumetsu.enemy_defense_reduction"
const ayakaCharged = "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack"
const ayakaA1 = "kamisato_ayaka.passive.amatsumi_kunitsumi_sanctification.normal_charged.damage_bonus"
const ayakaA4 = "kamisato_ayaka.passive.kanten_senmyou_blessing.cryo_damage_bonus"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch17.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null) {
  return resolveCombatActionEffects({ action: getCombatActionDefinition(actionId)!, primary, teammates,
    activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })
}

describe("batch 17 reviewed preparation and independent burst events", () => {
  it("owns six ranks, preserves metric scope and explicitly retains Ayaka's missing cooldown mechanism", () => {
    for (const [characterId, count] of [["Ganyu", 1], ["KamisatoAyaka", 3]] as const) {
      const coverage = getCharacterCombatCoverage(characterId)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
      expect(coverage.metrics).toHaveLength(count)
    }
    expect(getCharacterCombatCoverage("KamisatoAyaka")!.constellations![0]!.clauses[0]!.status).toBe("unimplemented")
    expect(getCharacterCombatCoverage("Ganyu")!.constellations![5]!.clauses[0]!.status).toBe("out_of_scope")
    for (const suffix of ["cutting", "bloom"]) {
      expect(getCombatActionDefinition(`${ayakaQ}.${suffix}`)!.scenarioParameters).toBeUndefined()
    }
  })

  it("prepares Ganyu's cumulative enemy debuffs without doubling her own A4 or legacy selected C1", () => {
    for (const constellation of [0, 1, 4, 6]) {
      const ganyu = build("Ganyu", "HuntersBow", constellation)
      const result = evaluateScenario(scenario(ganyu, ganyuArrow), db)
      expect(result.rotation.events).toHaveLength(2)
      expect(result.stats.damageBonus).toBeCloseTo(0.2 + (constellation >= 4 ? 0.25 : 0))
      expect(result.stats.critRate).toBeCloseTo(0.25)
      expect(result.appliedEffects.filter(effect => effect.id === ganyuA4)).toHaveLength(1)
      expect(result.appliedEffects.some(effect => effect.id === ganyuC1)).toBe(constellation >= 1)
      expect(result.appliedEffects.some(effect => effect.id === ganyuC4)).toBe(constellation >= 4)
      if (constellation >= 1) {
        expect(evaluateScenario(scenario(ganyu, ganyuArrow, [], [ganyuC1]), db).actionExpectedDamage)
          .toBeCloseTo(result.actionExpectedDamage)
      }
    }
  })

  it("separates Ganyu's foreground field from enemy effects available to background allies", () => {
    const ganyu = build("Ganyu", "HuntersBow", 6)
    const kaeya = build("Kaeya", "DullBlade")
    for (const onField of [kaeya.buildId, ganyu.buildId, null]) {
      const effects = scoped(kaeya, "kaeya.skill.frostgnaw", [ganyu], onField)
      expect(effects.appliedEffects.some(effect => effect.id === ganyuA4)).toBe(onField === kaeya.buildId)
      expect(effects.appliedEffects).toContainEqual(expect.objectContaining({ id: ganyuC1, value: 0.15 }))
      expect(effects.appliedEffects).toContainEqual(expect.objectContaining({ id: ganyuC4, value: 0.25 }))
      expect(effects.critRate).toBe(0) // A1 is hit-only and must not become a teammate's CR buff.
    }
    const young = { ...ganyu, level: 60, ascension: 3 }
    expect(scoped(kaeya, "kaeya.skill.frostgnaw", [young], kaeya.buildId).appliedEffects
      .some(effect => effect.id === ganyuA4)).toBe(false)
    const lisa = build("Lisa", "ApprenticesNotes")
    const electro = scoped(lisa, "lisa.skill.violet_arc.point_press", [ganyu], lisa.buildId)
    expect(electro.appliedEffects.some(effect => [ganyuA4, ganyuC1].includes(effect.id))).toBe(false)
    expect(electro.appliedEffects).toContainEqual(expect.objectContaining({ id: ganyuC4, value: 0.25 }))
  })

  it("evaluates each C2 small burst independently with cumulative Q levels and unscaled Icy Quill additions", () => {
    const shenhe = build("Shenhe", "BeginnersProtector")
    for (const suffix of ["cutting", "bloom"]) {
      for (const constellation of [0, 1, 2, 3, 6]) {
        const ayaka = build("KamisatoAyaka", "DullBlade", constellation)
        const result = evaluateScenario(scenario(ayaka, `${ayakaQ}.${suffix}`, [shenhe]), db)
        const events = result.rotation.events
        expect(events).toHaveLength(constellation >= 2 ? 3 : 1)
        const main = events[0]!.trace.find(step => step.kind === "scaling")!
        expect(main.kind).toBe("scaling")
        if (main.kind !== "scaling") throw new Error("Expected main Q scaling trace")
        const coefficient = db.getCharacterSkillParameter("KamisatoAyaka", "burst", suffix === "cutting" ? 0 : 1,
          constellation >= 3 ? 13 : 10)!
        expect(main.coefficient).toBeCloseTo(coefficient)
        expect(main.flatDamage).toBeGreaterThan(0)
        for (const event of events.slice(1)) {
          const small = event.trace.find(step => step.kind === "scaling")!
          expect(small.kind).toBe("scaling")
          if (small.kind !== "scaling") throw new Error("Expected independent small Q scaling trace")
          expect(small.coefficient).toBeCloseTo(coefficient * 0.2)
          expect(small.flatDamage).toBeCloseTo(main.flatDamage!)
          expect(event.expectedDamage).toBeGreaterThan(events[0]!.expectedDamage * 0.2)
        }
        expect(result.actionExpectedDamage).toBeCloseTo(events.reduce((sum, event) => sum + event.expectedDamage, 0))
      }
    }
  })

  it("applies Ayaka's own A1/A4 once with ascension gates and preserves C6's foreground requirement", () => {
    const ayaka = build("KamisatoAyaka", "DullBlade", 6)
    for (const actionId of [ayakaE, `${ayakaQ}.cutting`, ayakaCharged]) {
      const result = evaluateScenario(scenario(ayaka, actionId), db)
      expect(result.appliedEffects.filter(effect => effect.id === ayakaA4)).toHaveLength(1)
      expect(result.appliedEffects.some(effect => effect.id === ayakaA1)).toBe(actionId === ayakaCharged)
      expect(result.stats.damageBonus).toBeCloseTo(actionId === ayakaCharged ? 0.3 + 0.18 + 2.98 : 0.18)
    }
    const young = { ...ayaka, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(young, ayakaE), db).appliedEffects
      .some(effect => [ayakaA1, ayakaA4].includes(effect.id))).toBe(false)
    expect(() => evaluateScenario(scenario({ ...ayaka, constellation: 5 }, ayakaCharged), db))
      .toThrow("requires source constellation 6")
    const kaeya = build("Kaeya", "DullBlade")
    const off = scenario(ayaka, ayakaCharged, [kaeya])
    expect(() => evaluateScenario({ ...off, conditions: { ...off.conditions, onFieldBuildId: kaeya.buildId } }, db))
      .toThrow("所选前台角色与当前指标的前后台要求冲突")
  })

  it("keeps reviewed Q cast stats off-field without granting dynamic foreground buffs to its C2 events", () => {
    const bennett = build("Bennett", "DullBlade", 6), ganyu = build("Ganyu", "HuntersBow")
    const diona = build("Diona", "HuntersBow", 6)
    const teammates = [bennett, ganyu, diona]
    for (const suffix of ["cutting", "bloom"]) {
      for (const constellation of [0, 2, 6]) {
        const ayaka = build("KamisatoAyaka", "DullBlade", constellation)
        const actionId = `${ayakaQ}.${suffix}`
        const input = scenario(ayaka, actionId, teammates, ["bennett.burst.field"])
        const front = evaluateScenario({ ...input, conditions: { ...input.conditions, onFieldBuildId: ayaka.buildId } }, db)
        const back = evaluateScenario({ ...input, conditions: { ...input.conditions, onFieldBuildId: bennett.buildId } }, db)
        expect(back.actionExpectedDamage).toBeCloseTo(front.actionExpectedDamage)
        expect(back.stats.effectiveAttack).toBeCloseTo(front.stats.effectiveAttack)
        expect(back.stats.damageBonus).toBeCloseTo(front.stats.damageBonus)
        expect(front.stats.elementalMastery - back.stats.elementalMastery).toBeCloseTo(200)
        expect(back.appliedEffects.map(effect => effect.id)).toEqual(expect.arrayContaining([
          "bennett.burst.field.attack_bonus", "bennett.constellation.1.grand_expectation.field_attack_bonus", ganyuA4
        ]))
        expect(back.appliedEffects.filter(effect => effect.id === ganyuA4)).toHaveLength(1)
        expect(back.rotation.events).toHaveLength(constellation >= 2 ? 3 : 1)
        expect(back.actionExpectedDamage).toBeCloseTo(back.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0))
        const unselected = evaluateScenario({ ...input,
          conditions: { ...input.conditions, activeEffectIds: [], onFieldBuildId: bennett.buildId } }, db)
        expect(unselected.appliedEffects.some(effect => effect.id.startsWith("bennett."))).toBe(false)
        expect(unselected.stats.effectiveAttack).toBeLessThan(back.stats.effectiveAttack)
        const context = resolveFieldContext(getCombatActionDefinition(actionId)!, ayaka, teammates, bennett.buildId)
        expect(context.onFieldBuildId).toBe(bennett.buildId)
        expect(context.actionOwnerStatCaptureFieldPresence).toBe("on_field")
      }
    }
  })

  it("prepares Ayaka C4 for foreground and background teammates without sharing her own passives", () => {
    const kaeya = build("Kaeya", "DullBlade")
    for (const constellation of [3, 4, 6]) {
      const ayaka = build("KamisatoAyaka", "DullBlade", constellation)
      for (const onField of [kaeya.buildId, ayaka.buildId, null]) {
        const effects = scoped(kaeya, "kaeya.skill.frostgnaw", [ayaka], onField)
        expect(effects.appliedEffects.some(effect => effect.id === ayakaC4)).toBe(constellation >= 4)
        expect(effects.appliedEffects.some(effect => [ayakaA1, ayakaA4].includes(effect.id))).toBe(false)
      }
      if (constellation >= 4) {
        const current = evaluateScenario(scenario(ayaka, `${ayakaQ}.cutting`), db)
        expect(evaluateScenario(scenario(ayaka, `${ayakaQ}.cutting`, [], [ayakaC4]), db).actionExpectedDamage)
          .toBeCloseTo(current.actionExpectedDamage)
      }
    }
  })
})
