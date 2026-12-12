import { getCombatActionDefinition, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import {
  evaluateDeclaredDirectScenarioAction,
  type DeclaredDirectScenarioInput
} from "../../../src/evaluators/declared-scenario.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const enemy = { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 } as const
const effectId = "yoimiya.constellation.2.a_procession_of_jewels.pyro_critical_hit.pyro_damage_bonus"

afterAll(() => gameData.close())

function requireAction(actionId: string) {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

function createBuild(characterId: "Xiangling" | "Yoimiya", buildId: string, constellation: number): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({ ...artifact, setId: "TestNoArtifactSet" })),
    buildId,
    characterId,
    constellation,
    label: `${characterId} C${constellation} 宵宫 C2 当前动作效果测试配置`,
    weapon: {
      ascension: 6,
      level: 90,
      refinement: 1,
      weaponId: characterId === "Yoimiya" ? "FavoniusWarbow" : "TheCatch"
    }
  }
}

function evaluate(
  actionId: string,
  build: CharacterBuild,
  teammates: readonly CharacterBuild[] = [],
  options: Pick<DeclaredDirectScenarioInput, "activeEffectIds" | "activeEffectSourceBuildIds" | "fieldContext"> = {}
) {
  return evaluateDeclaredDirectScenarioAction({
    action: requireAction(actionId), build, buffs: [], enemy, gameData, teammates, ...options
  })
}

function selectLegacyEffect(source: CharacterBuild) {
  return { activeEffectIds: [effectId], activeEffectSourceBuildIds: { [effectId]: source.buildId } }
}

describe("Yoimiya C2 current-action effect", () => {
  it("automatically prepares C2 once, remains self-only Pyro off-field, and inherits at C6", () => {
    const pyroActionId = "yoimiya.burst.ryukin_saxifrage.initial_arrow"
    const physicalActionId = "yoimiya.normal.auto.first_hit"
    const teammatePyroActionId = "xiangling.skill.guoba.single_flame_breath"
    const yoimiyaC1 = createBuild("Yoimiya", "test.yoimiya.c1", 1)
    const yoimiyaC2 = createBuild("Yoimiya", "test.yoimiya.c2", 2)
    const yoimiyaC6 = createBuild("Yoimiya", "test.yoimiya.c6", 6)
    const xiangling = createBuild("Xiangling", "test.xiangling.yoimiya-c2-teammate", 0)

    const belowGate = evaluate(pyroActionId, yoimiyaC1)
    const belowGateSelected = evaluate(pyroActionId, yoimiyaC1, [], selectLegacyEffect(yoimiyaC1))
    expect(belowGate.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([])
    expect(belowGateSelected.appliedEffects).toEqual(belowGate.appliedEffects)
    expect(belowGateSelected.result.expectedDamage).toBeCloseTo(belowGate.result.expectedDamage)

    for (const build of [yoimiyaC2, yoimiyaC6]) {
      const automatic = evaluate(pyroActionId, build)
      const selected = evaluate(pyroActionId, build, [], selectLegacyEffect(build))
      expect(automatic.stats.damageBonus - belowGate.stats.damageBonus).toBeCloseTo(0.25)
      expect(automatic.result.expectedDamage).toBeGreaterThan(belowGate.result.expectedDamage)
      expect(automatic.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([
        expect.objectContaining({ id: effectId, sourceId: build.buildId, target: "damageBonus", value: 0.25 })
      ])
      expect(selected.appliedEffects).toEqual(automatic.appliedEffects)
      expect(selected.stats.damageBonus).toBeCloseTo(automatic.stats.damageBonus)
      expect(selected.result.expectedDamage).toBeCloseTo(automatic.result.expectedDamage)
    }

    const physicalBaseline = evaluate(physicalActionId, yoimiyaC1)
    const physicalSnapshot = evaluate(physicalActionId, yoimiyaC2, [], selectLegacyEffect(yoimiyaC2))
    expect(physicalSnapshot.stats.damageBonus).toBeCloseTo(physicalBaseline.stats.damageBonus)
    expect(physicalSnapshot.result.expectedDamage).toBeCloseTo(physicalBaseline.result.expectedDamage)
    expect(physicalSnapshot.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([])

    const teammateBaseline = evaluate(teammatePyroActionId, xiangling, [yoimiyaC1])
    const teammateSnapshot = evaluate(teammatePyroActionId, xiangling, [yoimiyaC2], selectLegacyEffect(yoimiyaC2))
    expect(teammateSnapshot.stats.damageBonus).toBeCloseTo(teammateBaseline.stats.damageBonus)
    expect(teammateSnapshot.result.expectedDamage).toBeCloseTo(teammateBaseline.result.expectedDamage)
    expect(teammateSnapshot.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([])

    // Preserve the actual foreground while resolving Yoimiya's post-exit Pyro hit.
    const offFieldBaseline = evaluate(pyroActionId, yoimiyaC1, [xiangling], {
      fieldContext: { actionOwnerBuildId: yoimiyaC1.buildId, onFieldBuildId: xiangling.buildId }
    })
    const offFieldAutomatic = evaluate(pyroActionId, yoimiyaC2, [xiangling], {
      fieldContext: { actionOwnerBuildId: yoimiyaC2.buildId, onFieldBuildId: xiangling.buildId }
    })
    expect(offFieldAutomatic.stats.damageBonus - offFieldBaseline.stats.damageBonus).toBeCloseTo(0.25)
    expect(offFieldAutomatic.result.expectedDamage).toBeGreaterThan(offFieldBaseline.result.expectedDamage)
    expect(offFieldAutomatic.appliedEffects.filter((effect) => effect.id === effectId)).toEqual([
      expect.objectContaining({ id: effectId, sourceId: yoimiyaC2.buildId, target: "damageBonus", value: 0.25 })
    ])
  })
})
