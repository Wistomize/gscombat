import { getCombatActionDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { resolveScenarioSourceStatMaps } from "../../src/evaluators/source-stats.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const actionId = "gaming.skill.bestial_ascent.plunging_attack_charmed_cloudstrider"
const parentId = "xianyun.constellation.2.consider_the_adeptus_in_her_realm.plunge_base_damage"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `snapshot-parent.${characterId}`,
    level: 90, ascension: 6, artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

describe("explicit source snapshots retain their parent's recipient", () => {
  it("adds the source-owned C2 ATK once without moving the background source to the foreground", () => {
    const recipient = build("Gaming", "WasterGreatsword")
    const source = build("Xianyun", "ApprenticesNotes", 2)
    const base = resolveCoreCombatStats(source, gameData)
    const result = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: recipient, teammates: [source],
      externalBuffs: [], targetActionId: actionId, conditions: { activeEffectIds: [], enemyCount: 1,
        equipmentEffectMode: "maximum_reachable", onFieldBuildId: recipient.buildId } }, gameData)
    const addition = result.appliedEffects.find(effect => effect.id === parentId)
    expect(addition?.sourceId).toBe(source.buildId)
    expect(addition?.value).toBeCloseTo((base.attack + base.baseAttack * 0.2) * 4, 10)

    for (const onFieldBuildId of [recipient.buildId, source.buildId, null]) {
      const fieldContext = { actionOwnerBuildId: recipient.buildId, onFieldBuildId }
      const before = { ...fieldContext }
      const stats = resolveScenarioSourceStatMaps({ action: getCombatActionDefinition(actionId)!, primary: recipient,
        teammates: [source], gameData, fieldContext, enemyCount: 1, buffs: [], activeEffectIds: [parentId] })
      expect(stats.sourceFinalAttackByBuildId.get(source.buildId))
        .toBeCloseTo(base.attack + (onFieldBuildId === recipient.buildId ? base.baseAttack * 0.2 : 0), 10)
      expect(fieldContext).toEqual(before)
    }
  })
})
