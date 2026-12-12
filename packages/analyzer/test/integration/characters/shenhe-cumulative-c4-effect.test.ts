import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => db.close())

function build(characterId: "Kaeya" | "Shenhe", constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    buildId: `shenhe-c4.${characterId}.c${constellation}`,
    characterId,
    constellation,
    label: `${characterId} C${constellation} 申鹤累积命座测试配置`,
    level: 90,
    ascension: 6,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: {
      ascension: 6,
      level: 90,
      refinement: 1,
      weaponId: characterId === "Shenhe" ? "FavoniusLance" : "FavoniusSword"
    }
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: readonly CharacterBuild[] = []
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    primary,
    teammates: [...teammates],
    targetActionId,
    externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" }
  }
}

const c4Effect = "shenhe.constellation.4.insight.full_50_stacks.skill_damage_bonus"
const quillMetric = "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase"

describe("Shenhe cumulative C4 action scope", () => {
  it("inherits C3 at C4/C6, applies 50 C4 stacks only to Shenhe's Skill, and never scales Icy Quill", () => {
    const c2 = build("Shenhe", 2)
    const c3 = build("Shenhe", 3)
    const c4 = build("Shenhe", 4)
    const c6 = build("Shenhe", 6)
    const skill = "shenhe.skill.spring_spirit_summoning.press"
    const c2Skill = evaluateScenario(scenario(c2, skill), db)
    const c3Skill = evaluateScenario(scenario(c3, skill), db)
    const c4Skill = evaluateScenario(scenario(c4, skill), db)
    const c6Skill = evaluateScenario(scenario(c6, skill), db)

    expect(c3Skill.actionExpectedDamage).toBeGreaterThan(c2Skill.actionExpectedDamage)
    expect(c4Skill.stats.damageBonus - c3Skill.stats.damageBonus).toBeCloseTo(2.5)
    expect(c4Skill.appliedEffects).toContainEqual(expect.objectContaining({
      id: c4Effect,
      sourceId: c4.buildId,
      target: "damageBonus",
      value: 2.5
    }))
    expect(c6Skill.stats.damageBonus).toBeCloseTo(c4Skill.stats.damageBonus)
    expect(c6Skill.actionExpectedDamage).toBeCloseTo(c4Skill.actionExpectedDamage)
    expect(c6Skill.appliedEffects).toContainEqual(expect.objectContaining({
      id: c4Effect,
      sourceId: c6.buildId,
      value: 2.5
    }))

    const c3Burst = evaluateScenario(scenario(c3, "shenhe.burst.divine_maidens_deliverance.initial_aoe"), db)
    const c4Burst = evaluateScenario(scenario(c4, "shenhe.burst.divine_maidens_deliverance.initial_aoe"), db)
    expect(c4Burst.actionExpectedDamage).toBeCloseTo(c3Burst.actionExpectedDamage)
    expect(c4Burst.appliedEffects.some((effect) => effect.id === c4Effect)).toBe(false)

    const kaeya = build("Kaeya")
    const teammateHit = evaluateScenario(scenario(kaeya, "kaeya.skill.frostgnaw", [c4]), db)
    expect(teammateHit.appliedEffects.some((effect) => effect.id === c4Effect)).toBe(false)

    const quillValue = (source: CharacterBuild) => evaluateCombatMetric({
      build: source,
      context: { recipient: { buildId: kaeya.buildId }, teammates: [kaeya] },
      gameData: db,
      metricId: quillMetric
    }).value
    const c2Quill = quillValue(c2)
    const c3Quill = quillValue(c3)
    expect(c3Quill).toBeGreaterThan(c2Quill)
    expect(quillValue(c4)).toBeCloseTo(c3Quill)
    expect(quillValue(c6)).toBeCloseTo(c3Quill)
  })
})
