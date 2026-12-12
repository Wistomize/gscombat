import { getCombatActionDefinition, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const enemy = { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 } as const
const effectId = "razor.constellation.1.wolf_instinct.elemental_orb_or_particle.damage_bonus"

afterAll(() => gameData.close())

function requireAction(actionId: string) {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

function createBuild(characterId: "Razor" | "Xiangling", buildId: string, constellation: number): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({ ...artifact, setId: "TestNoArtifactSet" })),
    buildId,
    characterId,
    constellation,
    label: `${characterId} C${constellation} 雷泽 C1 当前动作效果测试配置`,
    weapon: {
      ascension: 6,
      level: 90,
      refinement: 1,
      weaponId: characterId === "Razor" ? "FavoniusGreatsword" : "TheCatch"
    }
  }
}

describe("Razor C1 current-action effect", () => {
  it("automatically applies C1 to Razor only, inherits at C6, and does not duplicate legacy selections", () => {
    const physicalAction = requireAction("razor.burst.lightning_fang.normal.fourth_hit")
    const electroAction = requireAction("razor.burst.lightning_fang.initial_hit")
    const teammateAction = requireAction("xiangling.skill.guoba.single_flame_breath")
    const razorC0 = createBuild("Razor", "test.razor.c0", 0)
    const razorC1 = createBuild("Razor", "test.razor.c1", 1)
    const razorC6 = createBuild("Razor", "test.razor.c6", 6)
    const xiangling = createBuild("Xiangling", "test.xiangling.razor-c1-teammate", 0)

    const evaluate = (
      build: CharacterBuild,
      action: ReturnType<typeof requireAction>,
      teammates: readonly CharacterBuild[] = [],
      legacySelection = false
    ) =>
      evaluateDeclaredDirectScenarioAction({
        action,
        ...(legacySelection
          ? { activeEffectIds: [effectId], activeEffectSourceBuildIds: { [effectId]: build.buildId } }
          : {}),
        build,
        buffs: [],
        enemy,
        gameData,
        teammates
      })

    const physicalBaseline = evaluate(razorC0, physicalAction)
    const physicalSnapshot = evaluate(razorC1, physicalAction)
    const physicalLegacySnapshot = evaluate(razorC1, physicalAction, [], true)
    const electroBaseline = evaluate(razorC0, electroAction)
    const electroSnapshot = evaluate(razorC1, electroAction)
    const electroLegacySnapshot = evaluate(razorC1, electroAction, [], true)
    const teammateBaseline = evaluate(xiangling, teammateAction, [razorC0])
    const teammateAutomaticSnapshot = evaluate(xiangling, teammateAction, [razorC1])
    const teammateSnapshot = evaluateDeclaredDirectScenarioAction({
      action: teammateAction,
      activeEffectIds: [effectId],
      activeEffectSourceBuildIds: { [effectId]: razorC1.buildId },
      build: xiangling,
      buffs: [],
      enemy,
      gameData,
      teammates: [razorC1]
    })
    const c6Snapshot = evaluate(razorC6, physicalAction)
    const c6LegacySnapshot = evaluate(razorC6, physicalAction, [], true)

    for (const [baseline, snapshot, legacySnapshot, sourceId] of [
      [physicalBaseline, physicalSnapshot, physicalLegacySnapshot, razorC1.buildId],
      [electroBaseline, electroSnapshot, electroLegacySnapshot, razorC1.buildId],
      [physicalBaseline, c6Snapshot, c6LegacySnapshot, razorC6.buildId]
    ] as const) {
      expect(baseline.appliedEffects).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: effectId })]))
      expect(snapshot.stats.damageBonus - baseline.stats.damageBonus).toBeCloseTo(0.1)
      expect(snapshot.result.expectedDamage).toBeGreaterThan(baseline.result.expectedDamage)
      for (const evaluated of [snapshot, legacySnapshot]) {
        expect(evaluated.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([
          expect.objectContaining({ id: effectId, sourceId, target: "damageBonus", value: 0.1 })
        ])
      }
      expect(legacySnapshot.stats.damageBonus).toBeCloseTo(snapshot.stats.damageBonus)
      expect(legacySnapshot.result.expectedDamage).toBeCloseTo(snapshot.result.expectedDamage)
    }
    for (const snapshot of [teammateAutomaticSnapshot, teammateSnapshot]) {
      expect(snapshot.stats.damageBonus).toBeCloseTo(teammateBaseline.stats.damageBonus)
      expect(snapshot.result.expectedDamage).toBeCloseTo(teammateBaseline.result.expectedDamage)
      expect(snapshot.appliedEffects).not.toEqual(expect.arrayContaining([expect.objectContaining({ id: effectId })]))
    }
  })
})
