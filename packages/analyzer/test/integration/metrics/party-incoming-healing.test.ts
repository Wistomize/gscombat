import { auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition,
  raidenNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponId = characterId === "Barbara" ? "ApprenticesNotes" : characterId === "Diona" ? "HuntersBow" : "DullBlade"
  return { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [], characterId, constellation,
    buildId: `party-healing.${characterId}`, ascension: 6, level: 90,
    talents: { normal: 10, skill: 10, burst: 10 }, weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

describe("party recipient healing modifiers", () => {
  it("combines outgoing and incoming bonuses additively, including Furina and Diona's real effects", () => {
    const source = {
      ...build("Barbara"),
      artifacts: [{
        id: "party-healing.outgoing-bonus",
        level: 20,
        mainStat: { stat: "healing_bonus" as const, value: 0.3 },
        rarity: 5,
        setId: "GladiatorsFinale",
        slot: "sands" as const,
        substats: []
      }]
    }
    const recipient = build("Kaeya")
    const evaluate = (teammates: readonly CharacterBuild[], manualIncomingHealingBonus = 0) => {
      const result = evaluateCombatMetric({
        build: source,
        context: {
          onFieldBuildId: recipient.buildId,
          onFieldCurrentHpFraction: 0.5,
          recipient: {
            buildId: recipient.buildId,
            currentHpFraction: 0.5,
            incomingHealingBonus: manualIncomingHealingBonus
          },
          teammates: [...teammates]
        },
        gameData,
        metricId: "barbara.burst.shining_miracle.party_member_healing"
      })
      if (result.kind !== "healing") throw new Error("Expected Barbara healing metric")
      return result
    }

    const manual = evaluate([recipient], 0.2)
    const manualBaseHealing = manual.sourceValue / (1 + manual.healingBonus)
    expect(manual).toMatchObject({ healingBonus: 0.3, incomingHealingBonus: 0.2 })
    expect(manual.value).toBeCloseTo(manualBaseHealing * 1.5)
    expect(manual.value).not.toBeCloseTo(manual.sourceValue * 1.2)

    const party = evaluate([recipient, build("Furina"), build("Diona", 6)])
    const partyBaseHealing = party.sourceValue / (1 + party.healingBonus)
    expect(party).toMatchObject({ healingBonus: 0.3, incomingHealingBonus: 0.6 })
    expect(party.value).toBeCloseTo(partyBaseHealing * 1.9)
    expect(party.value).not.toBeCloseTo(party.sourceValue * 1.6)
    expect(JSON.stringify(party.formula)).toContain("万众狂欢 · 满气氛值受治疗加成")
    expect(JSON.stringify(party.formula)).toContain("猫尾酒馆打烊之时")
  })

  it("applies Furina fanfare from its own cumulative rank and Q level to any healer, including background recipients", () => {
    const source = build("Barbara")
    const recipient = build("Kaeya")
    const evaluate = (furina?: CharacterBuild) => evaluateCombatMetric({ build: source, gameData,
      metricId: "barbara.burst.shining_miracle.party_member_healing",
      context: { onFieldBuildId: source.buildId, teammates: [recipient, ...(furina ? [furina] : [])],
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
    const baseline = evaluate()
    for (const [rank, incomingBonus] of [[0, 0.3], [1, 0.4], [3, 0.52], [6, 0.52]] as const) {
      const result = evaluate(build("Furina", rank))
      expect(result).toMatchObject({ kind: "healing", incomingHealingBonus: incomingBonus })
      expect(result.value).toBeCloseTo(baseline.value * (1 + incomingBonus))
      expect(JSON.stringify(result.formula)).toContain("万众狂欢 · 满气氛值受治疗加成")
    }
  })

  it("does not expose recipient healing as a damage bonus and owns Furina's six ranks", () => {
    const coverage = getCharacterCombatDefinition("Furina")!
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    const primary = build("Kaeya")
    const effects = resolveCombatActionEffects({ action: getCombatActionDefinition("kaeya.normal.auto.first_hit")!,
      primary, teammates: [build("Furina", 6)], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData })
    expect(effects.appliedEffects.some((effect) => effect.target === "incomingHealingBonus")).toBe(false)
    expect(effects.damageBonus).toBeCloseTo(1.24)
  })

  it("adds Diona C2 only to her own paw hit, cumulatively through C6", () => {
    for (const constellation of [0, 1, 2, 6]) {
      const primary = build("Diona", constellation)
      const effects = resolveCombatActionEffects({ action: getCombatActionDefinition("diona.skill.icy_paws.paw_damage")!,
        primary, teammates: [], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData })
      expect(effects.damageBonus).toBe(constellation >= 2 ? 0.15 : 0)
    }
  })
})
