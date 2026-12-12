import { getCombatActionDefinition, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const enemy = { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 } as const
const effectId = "keqing.constellation.4.attunement.electro_reaction.attack_percent"

afterAll(() => gameData.close())

function requireAction(actionId: string) {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

function createBuild(characterId: "Keqing" | "Xiangling", buildId: string, constellation: number): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({ ...artifact, setId: "TestNoArtifactSet" })),
    buildId,
    characterId,
    constellation,
    label: `${characterId} C${constellation} 刻晴 C4 当前动作效果测试配置`,
    weapon: {
      ascension: 6,
      level: 90,
      refinement: 1,
      weaponId: characterId === "Keqing" ? "FavoniusSword" : "TheCatch"
    }
  }
}

function evaluate(build: CharacterBuild, teammates: CharacterBuild[], selectedSource?: CharacterBuild) {
  return evaluateDeclaredDirectScenarioAction({
    action: requireAction(build.characterId === "Keqing"
      ? "keqing.skill.stellar_restoration.recast_slash" : "xiangling.burst.pyronado.reverse_vaporize"),
    activeEffectIds: selectedSource ? [effectId] : [],
    ...(selectedSource ? { activeEffectSourceBuildIds: { [effectId]: selectedSource.buildId } } : {}),
    build, buffs: [], enemy, gameData, teammates
  })
}

describe("Keqing C4 current-action effect", () => {
  it("uses cumulative rank and the source's reaction eligibility without a legacy selection override", () => {
    const keqingC3 = createBuild("Keqing", "test.keqing.c3", 3)
    const keqingC4 = createBuild("Keqing", "test.keqing.c4", 4)
    const keqingC6 = createBuild("Keqing", "test.keqing.c6", 6)
    const xiangling = createBuild("Xiangling", "test.xiangling.keqing-c4-teammate", 0)

    const belowGate = evaluate(keqingC3, [xiangling], keqingC3)
    const belowGateAutomatic = evaluate(keqingC3, [xiangling])
    expect(belowGate.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
    expect(belowGate.result.expectedDamage).toBeCloseTo(belowGateAutomatic.result.expectedDamage)

    const withoutReaction = evaluate(keqingC4, [])
    const forcedWithoutReaction = evaluate(keqingC4, [], keqingC4)
    expect(forcedWithoutReaction.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
    expect(forcedWithoutReaction.result.expectedDamage).toBeCloseTo(withoutReaction.result.expectedDamage)

    const c4Automatic = evaluate(keqingC4, [xiangling])
    expect(c4Automatic.stats.attackPercent - belowGate.stats.attackPercent).toBeCloseTo(0.25)
    expect(c4Automatic.result.expectedDamage).toBeGreaterThan(belowGate.result.expectedDamage)
    for (const build of [keqingC4, keqingC6]) {
      const automatic = build === keqingC4 ? c4Automatic : evaluate(build, [xiangling])
      const legacySelected = evaluate(build, [xiangling], build)
      expect(automatic.appliedEffects.filter(effect => effect.id === effectId)).toEqual([
        expect.objectContaining({ sourceId: build.buildId, target: "attackPercent", value: 0.25 })
      ])
      expect(legacySelected.appliedEffects.filter(effect => effect.id === effectId)).toEqual(
        automatic.appliedEffects.filter(effect => effect.id === effectId)
      )
      expect(legacySelected.stats.attackPercent).toBeCloseTo(automatic.stats.attackPercent)
      expect(legacySelected.result.expectedDamage).toBeCloseTo(automatic.result.expectedDamage)
    }

    const teammateBaseline = evaluate(xiangling, [keqingC3])
    const teammateAutomatic = evaluate(xiangling, [keqingC4])
    const teammateLegacySelected = evaluate(xiangling, [keqingC4], keqingC4)
    for (const result of [teammateAutomatic, teammateLegacySelected]) {
      expect(result.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
      expect(result.stats.attackPercent).toBeCloseTo(teammateBaseline.stats.attackPercent)
      expect(result.result.expectedDamage).toBeCloseTo(teammateBaseline.result.expectedDamage)
    }
  })
})
