import { getCombatActionDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const c6 = "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"
const swirlBonus = "qiqi.locked_passive.stellar_swirl_damage_bonus"
const scBonus = "qiqi.locked_passive.stellar_superconduct_damage_bonus"
const c2 = "qiqi.constellation.2.radiance.attack_percent"
const vesnaE = "vesna.skill.soaring_blade.highest_tier.stellar_swirl"
const vesnaQ = "vesna.burst.spirit_blades.stellar_swirl"

function build(characterId: string, weaponId = "DullBlade", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `qiqi-hotfix.${characterId}`, characterId,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, teammates: CharacterBuild[], targetActionId: string, onFieldBuildId?: string) {
  const scenario: EvaluationScenario = { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId,
    externalBuffs: [], conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId ? { onFieldBuildId } : {}) } }
  return evaluateScenario(scenario, db)
}

describe("Qiqi Radiance and Profound Mystery production regression", () => {
  it("prepares the team Swirl bonus and cumulative C2 source attack; C6 adds after reaction scaling", () => {
    const vesna = build("Vesna")
    for (const constellation of [0, 2, 5, 6]) {
      const qiqi = build("Qiqi", "DullBlade", constellation)
      const result = evaluate(vesna, [qiqi], vesnaQ)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: swirlBonus, value: 0.5 }))
      expect(result.appliedEffects.some(effect => effect.id === scBonus)).toBe(false)
      const addition = result.appliedEffects.find(effect => effect.id === c6)
      if (constellation < 6) expect(addition).toBeUndefined()
      else {
        const base = resolveCoreCombatStats(qiqi, db)
        expect(addition).toMatchObject({ target: "specialReactionFlatDamageAddition", sourceId: qiqi.buildId })
        expect(addition!.value).toBeCloseTo((base.attack + base.baseAttack * 0.5) * 6)
        expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({
          formula: expect.objectContaining({ kind: "special_reaction_flat_damage_addition", flatDamageAddition: addition!.value })
        }))
      }
      const own = evaluate(qiqi, [vesna], "qiqi.skill.adeptus_art_herald_of_frost.initial_hit")
      expect(own.appliedEffects.some(effect => effect.id === c2)).toBe(constellation >= 2)
      expect(own.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    }
  })

  it("spends at most four Dongxuan charges across the five declared Vesna skill hits", () => {
    const result = evaluate(build("Vesna"), [build("Qiqi", "DullBlade", 6)], vesnaE)
    expect(result.rotation.events).toHaveLength(5)
    expect(result.rotation.events.map(event => event.appliedEffectIds?.includes(c6) ?? false))
      .toEqual([true, true, true, true, false])
    const action = getCombatActionDefinition(vesnaE)!
    const grouped = evaluateDeclaredDirectScenarioAction({
      action: { ...action, timeline: { ...action.timeline!, damageEvents: [
        { ...action.timeline!.damageEvents[0]!, hitCount: 6 }
      ] } },
      build: build("Vesna"), teammates: [build("Qiqi", "DullBlade", 6)], gameData: db, buffs: [],
      enemy: raidenNationalBuiltinScenario.enemy
    })
    expect(grouped.rotation.events.map(event => [event.hitCount, event.appliedEffectIds?.includes(c6) ?? false]))
      .toEqual([[4, true], [2, false]])
  })

  it("retains the team passive off field but never gives C6 to background or weighted reaction damage", () => {
    const qiqi = build("Qiqi", "DullBlade", 6)
    const mizuki = build("YumemizukiMizuki", "ApprenticesNotes")
    const odette = build("Odette", "HuntersBow", 4)
    const actionId = "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_swirl"
    // The reviewed coordinated hit requires a qualified trigger; an unknown foreground cannot prove it.
    expect(evaluate(odette, [qiqi, mizuki], actionId).rotation.events).toHaveLength(0)
    const background = evaluate(odette, [qiqi, mizuki], actionId, mizuki.buildId)
    expect(background.rotation.events).toHaveLength(1)
    expect(background.appliedEffects).toContainEqual(expect.objectContaining({ id: swirlBonus, value: 0.5 }))
    expect(background.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    for (const suffix of ["single_stellar_swirl", "single_stellar_swirl_vortex"]) {
      const reaction = evaluate(mizuki, [qiqi, odette], `yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.${suffix}`)
      expect(reaction.appliedEffects).toContainEqual(expect.objectContaining({ id: swirlBonus, value: 0.5 }))
      expect(reaction.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    }
  })

  it("requires actual Radiance capability, with Superconduct taking priority over Swirl", () => {
    const qiqi = build("Qiqi", "DullBlade", 6)
    const noRadiance = evaluate(qiqi, [build("Kaeya")], "qiqi.skill.adeptus_art_herald_of_frost.initial_hit")
    expect(noRadiance.appliedEffects.some(effect => effect.id === c2)).toBe(false)
    const sandrone = build("Sandrone", "WasterGreatsword")
    const lisa = build("Lisa", "ApprenticesNotes")
    const vesna = build("Vesna")
    const sc = evaluate(sandrone, [qiqi, lisa, vesna], "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct")
    expect(sc.appliedEffects).toContainEqual(expect.objectContaining({ id: scBonus, value: 0.5 }))
    expect(sc.appliedEffects).toContainEqual(expect.objectContaining({ id: c6, target: "specialReactionFlatDamageAddition" }))
    const swirl = evaluate(vesna, [qiqi, lisa, sandrone], vesnaQ)
    expect(swirl.appliedEffects.some(effect => effect.id === swirlBonus)).toBe(false)
    // Dongxuan is independent of which Radiance branch, if any, is available.
    expect(swirl.appliedEffects.some(effect => effect.id === c6)).toBe(true)
  })

  it("prepares Dongxuan without Radiance but never invents C2 source attack", () => {
    const odette = build("Odette", "HuntersBow")
    const actionId = "odette.skill.adagio_coda_at_dawn.final_hit.stellar_superconduct"
    const qiqi = build("Qiqi", "DullBlade", 6)
    const result = evaluate(odette, [qiqi], actionId)
    expect(result.rotation.events).toHaveLength(1)
    expect(result.appliedEffects.some(effect => [c2, swirlBonus, scBonus].includes(effect.id))).toBe(false)
    const flat = resolveCoreCombatStats(qiqi, db).attack * 6
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({
      id: c6, value: flat, sourceId: qiqi.buildId, target: "specialReactionFlatDamageAddition"
    }))
    expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({
      formula: expect.objectContaining({ kind: "special_reaction_flat_damage_addition", flatDamageAddition: flat })
    }))
    const locked = evaluate(odette, [{ ...qiqi, constellation: 5 }], actionId)
    expect(locked.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    expect(result.actionExpectedDamage).toBeGreaterThan(locked.actionExpectedDamage)
    expect(evaluate(odette, [qiqi], actionId)).toEqual(result)
  })
})
