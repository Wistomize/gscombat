import {
  getCombatActionDefinition,
  getCombatActionEffectDefinition,
  raidenNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { resolveActiveRecipientEquipmentEffects } from "../../../src/metrics/runtime.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `support-follow-up.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

describe("reviewed recipient, trigger and damage-category support boundaries", () => {
  it("shares Dori C4 across healers once, with a strict low-HP actual foreground boundary", () => {
    const healer = build("Barbara", "ApprenticesNotes")
    const recipient = build("Diluc", "WasterGreatsword")
    const dori = build("Dori", "WasterGreatsword", 6)
    const evaluate = (constellation: number, onFieldBuildId?: string, hp?: number) => {
      const result = evaluateCombatMetric({
        build: healer,
        context: {
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
          ...(hp === undefined ? {} : { onFieldCurrentHpFraction: hp }),
          recipient: { buildId: recipient.buildId },
          teammates: [recipient, { ...dori, constellation }]
        },
        gameData,
        metricId: "barbara.burst.shining_miracle.party_member_healing"
      })
      if (result.kind !== "healing") throw new Error("Expected healing metric")
      return result
    }

    const base = evaluate(3, recipient.buildId, 0.499)
    expect(base.incomingHealingBonus).toBe(0)
    for (const constellation of [4, 6]) {
      const low = evaluate(constellation, recipient.buildId, 0.499)
      expect(low.incomingHealingBonus).toBeCloseTo(0.5)
      expect(low.value).toBeCloseTo(base.value * 1.5)
      expect(JSON.stringify(low.formula)).toContain("酌盈剂虚")
      for (const hp of [0.5, 1, undefined]) {
        expect(evaluate(constellation, recipient.buildId, hp).incomingHealingBonus).toBe(0)
      }
      for (const foreground of [healer.buildId, dori.buildId, undefined]) {
        expect(evaluate(constellation, foreground, 0.499).incomingHealingBonus).toBe(0)
      }
    }

    // Q and C6 consume the same recipient effect, rather than retaining Q's old local copy.
    for (const metricId of [
      "dori.burst.alcazarzarays_exactitude.jinni.heal_tick",
      "dori.constellation.6.sprinkling_weight.normal_attack.nearby_party.healing"
    ]) {
      const ownHeal = (hp: number) => evaluateCombatMetric({
        build: dori, gameData, metricId,
        context: { onFieldBuildId: dori.buildId, onFieldCurrentHpFraction: hp,
          recipient: { buildId: dori.buildId, isWithinSourceArea: true } }
      })
      const high = ownHeal(0.5)
      const low = ownHeal(0.499)
      expect(low).toMatchObject({ kind: "healing", incomingHealingBonus: 0.5 })
      expect(high.value).toBeGreaterThan(0)
      expect(low.value).toBeCloseTo(high.value * 1.5)
    }
  })

  it("uses Faruzan C6 real foreground hit qualification for both Tenacity consumers", () => {
    const recipient = build("Diluc", "WasterGreatsword")
    const faruzan = {
      ...build("Faruzan", "HuntersBow", 6),
      artifacts: raidenNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId: "TenacityOfTheMillelith" }))
    }
    const action = getCombatActionDefinition("diluc.skill.searing_onslaught.first_hit")!
    const capabilityId = "faruzan.constellation.6.prayerful_wind.pressurized_collapse.skill_hit"
    const attackId = "artifact.tenacity-of-the-millelith.4pc.after-skill-hit.party-attack-percent"
    const shieldId = "artifact.tenacity-of-the-millelith.4pc.after-skill-hit.party-shield-strength"
    for (const [constellation, foreground, expected] of [
      [5, recipient.buildId, false],
      [6, recipient.buildId, true],
      [6, faruzan.buildId, true],
      [6, null, false]
    ] as const) {
      const source = { ...faruzan, constellation }
      const fieldContext = { actionOwnerBuildId: recipient.buildId, onFieldBuildId: foreground }
      const providers = findCapabilityProviders({
        builds: [recipient, source], fieldContext, activeEffectIds: [], gameData,
        sourceBuildId: source.buildId, recipientBuildId: recipient.buildId,
        requirement: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"], sustained: true }
      })
      expect(providers.some(row => row.capability.id === capabilityId)).toBe(expected)
      const attack = resolveCombatActionEffects({ action, primary: recipient, teammates: [source], gameData,
        activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, fieldContext })
      const shield = resolveActiveRecipientEquipmentEffects([recipient, source], [], undefined,
        { recipient, gameData, fieldContext })
      expect(attack.appliedEffects.some(effect => effect.id === attackId)).toBe(expected)
      expect(shield.some(effect => effect.id === shieldId)).toBe(expected)
      if (expected) {
        expect(attack.appliedEffects.filter(effect => effect.id === attackId)).toEqual([
          expect.objectContaining({ sourceId: source.buildId, value: 0.2 })
        ])
      }
    }

    const evaluate = (constellation: number) => evaluateDeclaredDirectScenarioAction({
      action, build: recipient, buffs: [], enemy: { level: 100, name: "训练木桩", resistance: 0.1, defenseReduction: 0 },
      fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId: recipient.buildId },
      gameData, teammates: [{ ...faruzan, constellation }], activeEffectIds: []
    })
    const c5 = evaluate(5)
    const c6 = evaluate(6)
    expect(c6.appliedEffects).toContainEqual(expect.objectContaining({ id: attackId, value: 0.2 }))
    expect(c6.stats.effectiveAttack - c5.stats.effectiveAttack).toBeCloseTo(c5.stats.baseAttack * 0.2)
    expect(c6.result.expectedDamage).toBeGreaterThan(c5.result.expectedDamage)
  })

  it("applies one Charlotte C4 bonus to Burst and C6, not healing, Skill, Normal or allies", () => {
    const charlotte = build("Charlotte", "ApprenticesNotes", 6)
    const recipient = build("Diluc", "WasterGreatsword")
    const id = "charlotte.constellation.4.a_responsibility_to_oversee.c6_focused_impression.damage_bonus"
    const initialId = "charlotte.burst.still_photo_comprehensive_confirmation.initial_hit"
    const c6Id = "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction"
    const evaluate = (actionId: string, constellation: number, onFieldBuildId = charlotte.buildId) =>
      evaluateDeclaredDirectScenarioAction({
        action: getCombatActionDefinition(actionId)!, build: { ...charlotte, constellation }, buffs: [],
        enemy: { level: 100, name: "训练木桩", resistance: 0.1, defenseReduction: 0 },
        fieldContext: { actionOwnerBuildId: charlotte.buildId, onFieldBuildId },
        gameData, teammates: [recipient], activeEffectIds: []
      })

    const c3 = evaluate(initialId, 3)
    expect(c3.appliedEffects.some(effect => effect.id === id)).toBe(false)
    for (const constellation of [4, 6]) {
      const q = evaluate(initialId, constellation)
      expect(q.appliedEffects.filter(effect => effect.id === id)).toEqual([
        expect.objectContaining({ value: 0.1, target: "damageBonus", sourceId: charlotte.buildId })
      ])
      expect(q.stats.damageBonus - c3.stats.damageBonus).toBeCloseTo(0.1)
      expect(q.result.expectedDamage).toBeCloseTo(c3.result.expectedDamage *
        (1 + q.stats.damageBonus) / (1 + c3.stats.damageBonus))
      for (const actionId of ["charlotte.normal.auto.first_hit", "charlotte.skill.framing_freezing_point_composition.press"]) {
        expect(evaluate(actionId, constellation).appliedEffects.some(effect => effect.id === id)).toBe(false)
      }
    }
    for (const front of [charlotte.buildId, recipient.buildId]) {
      expect(evaluate(c6Id, 6, front).appliedEffects.filter(effect => effect.id === id)).toEqual([
        expect.objectContaining({ value: 0.1 })
      ])
    }
    expect(getCombatActionEffectDefinition(id)?.targetFilter).toEqual({
      recipientSourceRelation: "source", talentSlots: ["burst"]
    })
    const ally = resolveCombatActionEffects({
      action: getCombatActionDefinition("diluc.skill.searing_onslaught.first_hit")!, primary: recipient,
      teammates: [charlotte], gameData, activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1,
      fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId: recipient.buildId }
    })
    expect(ally.appliedEffects.some(effect => effect.id === id)).toBe(false)
    const heal = (constellation: number) => evaluateCombatMetric({
      build: { ...charlotte, constellation }, gameData,
      metricId: "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true } }
    })
    expect(heal(4).value).toBeCloseTo(heal(3).value)
  })
})
