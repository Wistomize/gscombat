import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const phantomId = "nefer.skill.senet_strategy.phantom_performance.second_hit"
const c4Id = "nefer.constellation.4.delusion_ensnares_reason.dendro_resistance_reduction"
const nahidaId = "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit"
const veilId = "a1-veil-stack-count"
const blessingId = "nefer.passive.moonsign_benediction.dusklit_eaves.lunar_bloom_base_damage_bonus"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `nefer-review.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scene(primary: CharacterBuild, teammates: CharacterBuild[], targetActionId: string,
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1, ...conditions } }
}

describe("Nefer's cumulative current-action preparation", () => {
  it("uses the selected total veil count once, replaces mastery at C2 and shares final mastery with Benediction", () => {
    const aino = build("Aino", "WasterGreatsword")
    const passiveMastery = gameData.getCharacterSkillParameter("Nefer", "passive1", 2, 1)!
    const c2Mastery = gameData.getCharacterSkillParameterValue("Nefer", "constellation2", [2])!
    expect([passiveMastery, c2Mastery]).toEqual([100, 200])
    for (const constellation of [0, 1, 2, 3, 6]) {
      const nefer = build("Nefer", "ApprenticesNotes", constellation)
      const maximum = constellation < 2 ? 3 : 5
      const baseline = evaluateScenario(scene(nefer, [aino], phantomId, { actionParameters: { [veilId]: 0 } }), gameData)
      for (const stacks of [...new Set([0, 2, 3, maximum - 1, maximum])]) {
        const request = scene(nefer, [aino], phantomId, { actionParameters: { [veilId]: stacks } })
        const saved = structuredClone(request)
        const result = evaluateScenario(request, gameData)
        expect(request).toEqual(saved)
        expect(result.stats.actionParameters?.[veilId]).toBe(stacks)
        const expectedMastery = baseline.stats.elementalMastery +
          (stacks === maximum ? (constellation < 2 ? passiveMastery : c2Mastery) : 0)
        expect(result.stats.elementalMastery).toBeCloseTo(expectedMastery)
        expect(result.appliedEffects.find(effect => effect.id === blessingId)?.value)
          .toBeCloseTo(Math.min(expectedMastery * 0.000175, 0.14))
        const third = result.rotation.events.find(event => event.id.endsWith("phantom-performance-shade-third-hit"))!
        const base = third.trace.find(entry => entry.kind === "special_reaction" && entry.stage === "base_damage")
        if (base?.kind !== "special_reaction" || base.formula?.kind !== "special_reaction_base_damage") {
          throw new Error("Expected a lunar base formula")
        }
        const level = constellation >= 3 ? 13 : 10
        const coefficient = gameData.getCharacterSkillParameter("Nefer", "skill", 10, level)! + (constellation >= 1 ? 0.6 : 0)
        expect(base.after).toBeCloseTo(expectedMastery * coefficient * (1 + 0.08 * stacks))
      }
      const automatic = evaluateScenario(scene(nefer, [aino], phantomId), gameData)
      expect(automatic.stats.actionParameters?.[veilId]).toBe(maximum)
      const legacy = evaluateScenario(scene(nefer, [aino], phantomId, { activeEffectIds: [
        "nefer.constellation.2.observation_feeds_strategy.veil_stack_count"
      ] }), gameData)
      expect(legacy.actionExpectedDamage).toBeCloseTo(automatic.actionExpectedDamage)
      for (const invalid of [-1, 1.5, maximum + 1]) {
        expect(() => evaluateScenario(scene(nefer, [aino], phantomId,
          { actionParameters: { [veilId]: invalid } }), gameData)).toThrow(/allowed integer/)
      }
    }
    const request = scene(build("Nefer", "ApprenticesNotes", 2), [aino], phantomId)
    for (const extraMastery of [50, 1000]) {
      const result = evaluateScenario(request, gameData, { artifactStatDeltas: { elemental_mastery: extraMastery } })
      expect(result.stats.elementalMastery).toBeCloseTo(300 + extraMastery)
      expect(result.appliedEffects.find(effect => effect.id === blessingId)?.value)
        .toBeCloseTo(Math.min(result.stats.elementalMastery * 0.000175, 0.14))
    }
  })

  it("gates effective stacks on ascension, Moonsign and actual core capability without erasing input or accepting invalid values", () => {
    const nefer = build("Nefer", "ApprenticesNotes", 2)
    const aino = build("Aino", "WasterGreatsword")
    const barbara = build("Barbara", "ApprenticesNotes")
    const ineffa = build("Ineffa", "BeginnersProtector")
    const unascended = { ...nefer, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    for (const [primary, teammates] of [
      [unascended, [aino]], [nefer, [barbara]], [nefer, [ineffa]], [nefer, []]
    ] as const) {
      const request = scene(primary, [...teammates], phantomId, { actionParameters: { [veilId]: 5 } })
      const result = evaluateScenario(request, gameData)
      const zero = evaluateScenario(scene(primary, [...teammates], phantomId,
        { actionParameters: { [veilId]: 0 } }), gameData)
      expect(request.conditions.actionParameters).toEqual({ [veilId]: 5 })
      expect(result.stats.actionParameters?.[veilId]).toBe(0)
      expect(result.stats.elementalMastery).toBeCloseTo(zero.stats.elementalMastery)
      expect(result.actionExpectedDamage).toBeCloseTo(zero.actionExpectedDamage)
      expect(() => evaluateScenario(scene(primary, [...teammates], phantomId,
        { actionParameters: { [veilId]: 6 } }), gameData)).toThrow(/allowed integer/)
    }
    const unlocked = { ...unascended, ascension: 1 }
    expect(evaluateScenario(scene(unlocked, [aino], phantomId), gameData).stats.actionParameters?.[veilId]).toBe(5)
  })

  it("makes C4 a team enemy debuff only while its real source is on field, independently of the recipient", () => {
    const nahida = build("Nahida", "ApprenticesNotes"), aino = build("Aino", "WasterGreatsword")
    for (const constellation of [0, 3, 4, 6]) {
      const nefer = build("Nefer", "ApprenticesNotes", constellation)
      const self = evaluateScenario(scene(nefer, [aino, nahida], phantomId), gameData)
      const offFieldRecipient = evaluateScenario(scene(nahida, [nefer, aino], nahidaId,
        { onFieldBuildId: nefer.buildId }), gameData)
      for (const result of [self, offFieldRecipient]) {
        const c4 = result.appliedEffects.find(effect => effect.id === c4Id)
        if (constellation >= 4) expect(c4).toMatchObject({ sourceId: nefer.buildId,
          target: "enemyResistanceReduction", value: 0.2 })
        else expect(c4).toBeUndefined()
      }
      const offFieldSource = evaluateScenario(scene(nahida, [nefer, aino], nahidaId,
        { onFieldBuildId: nahida.buildId }), gameData)
      expect(offFieldSource.appliedEffects.some(effect => effect.id === c4Id)).toBe(false)
    }
    const nefer = build("Nefer", "ApprenticesNotes", 6)
    const collei = build("Collei", "HuntersBow")
    const unknown = evaluateScenario(scene(collei, [nefer, aino], "collei.burst.trump_card_kitty.leap_tick"), gameData)
    expect(unknown.appliedEffects.some(effect => effect.id === c4Id)).toBe(false)
    const fischl = build("Fischl", "HuntersBow")
    const electro = evaluateScenario(scene(fischl, [nefer, aino], "fischl.skill.nightrider.oz.level_one_bolt",
      { onFieldBuildId: nefer.buildId }), gameData)
    expect(electro.appliedEffects.some(effect => effect.id === c4Id)).toBe(false)
  })
})
