import { raidenNationalBuiltinScenario, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const effectId = "yaoyao.constellation.1.adeptus_tutelage.white_jade_radish.active_character.dendro_damage_bonus"
const colleiActionId = "collei.burst.trump_card_kitty.initial_explosion"
const yaoyaoActionId = "yaoyao.burst.moonjade_descent.initial_aoe"
const emilieActionId = "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack"

afterAll(() => gameData.close())

function createBuild(characterId: "Collei" | "Yaoyao" | "Emilie" | "Diluc", constellation = 0): CharacterBuild {
  return {
    ...structuredClone(xianglingNationalBuiltinBuild),
    artifacts: [], buildId: `test.yaoyao-c1.${characterId}`, characterId, constellation,
    level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1,
      weaponId: characterId === "Collei" ? "HuntersBow" : characterId === "Diluc" ? "WasterGreatsword" : "BeginnersProtector" }
  }
}

function evaluate(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[],
  conditions: Partial<EvaluationScenario["conditions"]> = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, targetActionId, teammates, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, ...conditions } }, gameData)
}

describe("Yaoyao C1 automatic foreground preparation", () => {
  it("requires C1 and automatically grants one Dendro bonus to the actual foreground, including self and C6", () => {
    const collei = createBuild("Collei"), sourceC0 = createBuild("Yaoyao")
    const baseline = evaluate(collei, colleiActionId, [sourceC0], { onFieldBuildId: collei.buildId })
    expect(baseline.appliedEffects.some(effect => effect.id === effectId)).toBe(false)

    for (const constellation of [1, 2, 6]) for (const activeEffectIds of [[], [effectId]]) {
      const source = createBuild("Yaoyao", constellation)
      const result = evaluate(collei, colleiActionId, [source], { onFieldBuildId: collei.buildId, activeEffectIds })
      expect(result.appliedEffects.filter(effect => effect.id === effectId)).toEqual([
        expect.objectContaining({ id: effectId, sourceId: source.buildId, target: "damageBonus", value: 0.15 })
      ])
      expect(result.stats.damageBonus - baseline.stats.damageBonus).toBeCloseTo(0.15)
      expect(result.actionExpectedDamage / baseline.actionExpectedDamage).toBeCloseTo(1.15)
    }
    // Automatic effects skip locked sources instead of treating retained IDs as manual activation requests.
    const lockedLegacy = evaluate(collei, colleiActionId, [sourceC0], {
      onFieldBuildId: collei.buildId, activeEffectIds: [effectId]
    })
    expect(lockedLegacy.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
    expect(lockedLegacy.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)

    const self = createBuild("Yaoyao", 1)
    const selfBaseline = evaluate(sourceC0, yaoyaoActionId, [], { onFieldBuildId: sourceC0.buildId })
    const selfResult = evaluate(self, yaoyaoActionId, [], { onFieldBuildId: self.buildId })
    expect(selfResult.stats.damageBonus - selfBaseline.stats.damageBonus).toBeCloseTo(0.15)
    expect(selfResult.actionExpectedDamage / selfBaseline.actionExpectedDamage).toBeCloseTo(1.15)
    const physical = evaluate(self, "yaoyao.normal.auto.first_hit", [], { onFieldBuildId: self.buildId })
    expect(physical.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
  })

  it("does not infer an off-field or unknown recipient's history, even with the former explicit effect ID", () => {
    const primary = createBuild("Emilie"), diluc = createBuild("Diluc")
    for (const constellation of [1, 6]) {
      const source = createBuild("Yaoyao", constellation)
      for (const onFieldBuildId of [diluc.buildId, source.buildId, undefined]) {
        const fieldConditions = onFieldBuildId === undefined ? {} : { onFieldBuildId }
        const baseline = evaluate(primary, emilieActionId, [source, diluc], fieldConditions)
        for (const activeEffectIds of [[], [effectId]]) {
          const result = evaluate(primary, emilieActionId, [source, diluc], { ...fieldConditions, activeEffectIds })
          expect(result.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
          expect(result.stats.damageBonus).toBeCloseTo(baseline.stats.damageBonus)
          expect(result.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
        }
      }
    }
  })
})
