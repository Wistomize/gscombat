import {
  getCombatActionDefinition,
  getCombatActionEffectDefinition,
  raidenNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponId = characterId === "Diona"
    ? "HuntersBow"
    : characterId === "Barbara"
      ? "ApprenticesNotes"
      : "WasterGreatsword"
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `diona-front-hp.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

const highHpMasteryId = "diona.constellation.6.cat_tail_closing_time.high_hp.elemental_mastery"
const lowHpIncomingHealingId = "diona.constellation.6.cat_tail_closing_time.low_hp.incoming_healing_bonus"

describe("Diona C6 shares one actual foreground HP state", () => {
  it("automatically grants 200 EM only to the actual foreground above half HP", () => {
    const recipient = build("Diluc")
    const diona = build("Diona", 6)
    const action = getCombatActionDefinition("diluc.skill.searing_onslaught.first_hit")!
    const resolve = (onFieldBuildId: string | null, onFieldCurrentHpFraction?: number) =>
      resolveCombatActionEffects({
        action,
        activeEffectIds: [],
        baseEnergyRecharge: 1,
        enemyCount: 1,
        fieldContext: {
          actionOwnerBuildId: recipient.buildId,
          onFieldBuildId,
          ...(onFieldCurrentHpFraction === undefined ? {} : { onFieldCurrentHpFraction })
        },
        gameData,
        primary: recipient,
        teammates: [diona]
      })

    const defaultHighHp = resolve(recipient.buildId)
    expect(defaultHighHp.elementalMastery).toBe(200)
    expect(defaultHighHp.appliedEffects).toContainEqual(expect.objectContaining({
      id: highHpMasteryId,
      value: 200
    }))
    expect(resolve(recipient.buildId, 0.5).elementalMastery).toBe(0)
    expect(resolve(diona.buildId, 1).elementalMastery).toBe(0)
    expect(resolve(null, 1).elementalMastery).toBe(0)
  })

  it("applies the low-HP incoming-healing bonus once to any healer of the actual foreground", () => {
    const healer = build("Barbara")
    const recipient = build("Diluc")
    const diona = build("Diona", 6)
    const evaluate = (onFieldBuildId: string, sharedHp: number, recipientHp?: number) => {
      const result = evaluateCombatMetric({
        build: healer,
        context: {
          onFieldBuildId,
          onFieldCurrentHpFraction: sharedHp,
          recipient: {
            buildId: recipient.buildId,
            ...(recipientHp === undefined ? {} : { currentHpFraction: recipientHp })
          },
          teammates: [recipient, diona]
        },
        gameData,
        metricId: "barbara.burst.shining_miracle.party_member_healing"
      })
      if (result.kind !== "healing") throw new Error("Expected Barbara healing metric")
      return result
    }

    const highHp = evaluate(recipient.buildId, 1)
    const lowHp = evaluate(recipient.buildId, 0.5)
    expect(highHp.incomingHealingBonus).toBe(0)
    expect(lowHp.incomingHealingBonus).toBeCloseTo(0.3)
    expect(lowHp.value).toBeCloseTo(highHp.value * 1.3)
    expect(JSON.stringify(lowHp.formula)).toContain("猫尾酒馆打烊之时")
    expect(getCombatActionEffectDefinition(lowHpIncomingHealingId)).toMatchObject({
      activation: "automatic",
      condition: { comparison: "at_most", kind: "on_field_hp_fraction", threshold: 0.5 },
      target: "incomingHealingBonus"
    })

    expect(evaluate(recipient.buildId, 0.5, 1).incomingHealingBonus).toBe(0)
    expect(evaluate(recipient.buildId, 1, 0.5).incomingHealingBonus).toBeCloseTo(0.3)
    expect(evaluate(healer.buildId, 0.5, 0.5).incomingHealingBonus).toBe(0)
  })

  it("treats Diona's selected Q tick as prepared but gates it to the real foreground recipient", () => {
    const diona = build("Diona", 6)
    const recipient = build("Diluc")
    const evaluate = (onFieldBuildId?: string, onFieldCurrentHpFraction = 1) => {
      const result = evaluateCombatMetric({
        build: diona,
        context: {
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
          onFieldCurrentHpFraction,
          recipient: { buildId: recipient.buildId },
          teammates: [recipient]
        },
        gameData,
        metricId: "diona.burst.signature_mix.heal_tick"
      })
      if (result.kind !== "healing") throw new Error("Expected Diona healing metric")
      return result
    }

    const highHp = evaluate(recipient.buildId, 1)
    const lowHp = evaluate(recipient.buildId, 0.5)
    expect(highHp.value).toBeGreaterThan(0)
    expect(lowHp.incomingHealingBonus).toBeCloseTo(0.3)
    expect(lowHp.value).toBeCloseTo(highHp.value * 1.3)
    expect(lowHp.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "diona.kit.healing",
      satisfied: true
    }))

    for (const foreground of [diona.buildId, undefined]) {
      const result = evaluate(foreground, 0.5)
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions).toContainEqual(expect.objectContaining({
        capabilityId: "diona.kit.healing",
        satisfied: false
      }))
    }
  })
})
