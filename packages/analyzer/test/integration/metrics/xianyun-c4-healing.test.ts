import { raidenNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

const c4MetricId = "xianyun.constellation.4.white-clouds-at-dawn.third-skyladder.party-healing"
const burstMetricId = "xianyun.burst.stars_gather_at_dusk.instant_healing"

function build(characterId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `xianyun-c4-healing.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: {
      ascension: 4,
      level: 70,
      refinement: 1,
      weaponId: characterId === "Xianyun" ? "ApprenticesNotes" : "DullBlade"
    }
  }
}

describe("Xianyun cumulative C4 healing", () => {
  it("keeps the third-Skyladder heal independent while inheriting C2 attack only for the Skill action", () => {
    const source = build("Xianyun", 4)
    const recipient = build("Bennett")
    const core = resolveCoreCombatStats(source, gameData)
    const evaluate = (metricId: string, constellation = 4) => evaluateCombatMetric({
      build: { ...source, constellation },
      context: {
        onFieldBuildId: source.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
        teammates: [recipient]
      },
      gameData,
      metricId
    })

    expect(() => evaluate(c4MetricId, 3)).toThrow(/requires source constellation 4/)
    const c4 = evaluate(c4MetricId)
    const c6 = evaluate(c4MetricId, 6)
    const burst = evaluate(burstMetricId)
    if (c4.kind !== "healing" || c6.kind !== "healing" || burst.kind !== "healing") {
      throw new Error("Expected Xianyun healing metrics")
    }

    expect(c4).toMatchObject({ kind: "healing", percentage: 1.5, scalingStat: "attack" })
    expect(c4.scalingValue).toBeCloseTo(core.attack + core.baseAttack * 0.2)
    expect(c4.value).toBeCloseTo(c4.scalingValue * 1.5)
    expect(c6.value).toBeCloseTo(c4.value)
    expect(burst.scalingValue).toBeCloseTo(core.attack)
    expect(c4.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "xianyun.constellation.4.mystery-millet-gourmet.party-healing",
      kind: "source_healing_capability",
      satisfied: true
    }))
  })
})
