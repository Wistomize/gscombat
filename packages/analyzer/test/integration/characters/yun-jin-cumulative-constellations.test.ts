import { raidenNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateCombatMetric, type CombatScalarMetricEvaluation } from "../../../src/metrics/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const flagMetricId = "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase"
const speedMetricId = "yun_jin.constellation.6.decorous_harmony.flying_cloud_flag_formation.normal_attack_speed_bonus"

afterAll(() => gameData.close())

const weaponByCharacter = {
  Albedo: "DullBlade",
  Bennett: "DullBlade",
  Fischl: "HuntersBow",
  Kaeya: "DullBlade",
  Mona: "ApprenticesNotes",
  Nahida: "ApprenticesNotes",
  Sucrose: "ApprenticesNotes",
  YunJin: "FavoniusLance"
} as const

function build(characterId: keyof typeof weaponByCharacter, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    buildId: `yun-jin-cumulative.${characterId}.c${constellation}`,
    characterId,
    constellation,
    label: `${characterId} C${constellation} 云堇累积命座测试配置`,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function evaluate(
  source: CharacterBuild,
  teammates: readonly CharacterBuild[],
  metricId = flagMetricId
): CombatScalarMetricEvaluation {
  const recipient = teammates[0]
  if (!recipient) throw new Error("Yun Jin cumulative constellation test requires one recipient")
  const result = evaluateCombatMetric({
    build: source,
    context: {
      onFieldBuildId: recipient.buildId,
      recipient: {
        buildId: recipient.buildId,
        currentHpFraction: 0.5,
        incomingHealingBonus: 0,
        isMoonsign: false,
        isWithinSourceArea: true
      },
      teammates: [...teammates]
    },
    gameData,
    metricId
  })
  if (result.kind !== "scalar") throw new Error(`Expected scalar metric ${metricId}`)
  return result
}

describe("Yun Jin cumulative constellations", () => {
  it("inherits C3 at C4/C6 and adds C4 source Defense only with a crystallizable teammate", () => {
    const c2 = build("YunJin", 2)
    const c3 = build("YunJin", 3)
    const c4 = build("YunJin", 4)
    const c6 = build("YunJin", 6)
    const ineligibleTeam = [build("Albedo"), build("Sucrose"), build("Nahida")]

    const c2Ineligible = evaluate(c2, ineligibleTeam)
    const c3Ineligible = evaluate(c3, ineligibleTeam)
    const c4Ineligible = evaluate(c4, ineligibleTeam)
    expect(c3Ineligible.value).toBeGreaterThan(c2Ineligible.value)
    expect(c4Ineligible.scalingValue).toBeCloseTo(c3Ineligible.scalingValue!)

    for (const teammate of [build("Bennett"), build("Mona"), build("Fischl"), build("Kaeya")]) {
      const c3Eligible = evaluate(c3, [teammate])
      const c4Eligible = evaluate(c4, [teammate])
      expect(c4Eligible.scalingValue! - c3Eligible.scalingValue!).toBeCloseTo(
        resolveCoreCombatStats(c4, gameData).baseDefense * 0.2
      )
      expect(c4Eligible.value).toBeGreaterThan(c3Eligible.value)
    }

    const bennett = build("Bennett")
    const c4Eligible = evaluate(c4, [bennett])
    const c6Eligible = evaluate(c6, [bennett])
    expect(c6Eligible.scalingValue).toBeCloseTo(c4Eligible.scalingValue!)
    expect(c6Eligible.value).toBeCloseTo(c4Eligible.value)
    expect(evaluate(c6, [bennett], speedMetricId).value).toBeCloseTo(0.12)
  })
})
