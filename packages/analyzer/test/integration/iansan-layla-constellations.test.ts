import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  getCombatActionDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario,
  type CombatActionMetadata
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { analyzeWeaponComparison } from "../../src/analysis/analyze.js"
import { normalizeScenarioEffectSelections } from "../../src/effects/effect-selection.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"
import { findCapabilityProviders } from "../../src/scenario/capabilities.js"
import { resolveTeamState } from "../../src/scenario/team-state.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const iansanC2 = "iansan.constellation.2.no_laziness_in_fitness.standard_action.off_field.attack_percent"
const laylaC4 = "layla.constellation.4.starry_illumination.dawn_star.normal_charged.base_damage"

afterAll(() => gameData.close())

function build(
  characterId: string,
  weaponId: string,
  constellation = 0,
  ascension = 6
): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension,
    buildId: `iansan-layla-constellations.${characterId}.c${constellation}.a${ascension}`,
    characterId,
    constellation,
    level: ascension === 0 ? 20 : 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function requireAction(id: string): CombatActionMetadata {
  const action = getCombatActionDefinition(id)
  if (!action) throw new Error(`Missing action ${id}`)
  return action
}

describe("Iansan and Layla cumulative constellations", () => {
  it("prepares one Layla projectile wave for equipment without merging hits or bypassing field rules", () => {
    const teammate = build("Kaeya", "DullBlade")
    const actionId = "layla.skill.nights_of_formal_focus.shooting_star.single_hit"
    const scenario = (primary: CharacterBuild, onFieldBuildId: string): EvaluationScenario => ({
      ...raidenNationalBuiltinScenario, primary, targetActionId: actionId, teammates: [teammate], externalBuffs: [],
      conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId }
    })
    for (const constellation of [0, 6]) {
      const key = build("Layla", "KeyOfKhajNisut", constellation)
      const front = evaluateScenario(scenario(key, key.buildId), gameData)
      const back = evaluateScenario(scenario(key, teammate.buildId), gameData)
      const hp = gameData.getCharacterStat("Layla", "hp", 90, 6)! * (1 +
        gameData.getCharacterAscensionBonus("Layla", "hp_", 6)! +
        gameData.getWeaponStat("KeyOfKhajNisut", "hp_", 90, 6)! + 0.2)
      for (const result of [front, back]) {
        expect(result.appliedEffects).toEqual(expect.arrayContaining([
          expect.objectContaining({ id: "weapon.key-of-khaj-nisut.grand-hymn.3-stack.final-hp-to-elemental-mastery" }),
          expect.objectContaining({ id: "weapon.key-of-khaj-nisut.grand-hymn.3-stack.party-source-final-hp-to-elemental-mastery" })
        ]))
        expect(result.stats.elementalMastery).toBeCloseTo(hp * (3 * 0.0012 + 0.002))
        expect(result.rotation.events).toHaveLength(1)
      }
      const recipient = evaluateScenario({ ...scenario(key, teammate.buildId), primary: teammate, teammates: [key],
        targetActionId: "kaeya.normal.auto.first_hit" }, gameData)
      expect(recipient.stats.elementalMastery).toBeCloseTo(hp * 0.002)

      const wolf = build("Layla", "WolfFang", constellation)
      const wolfFront = evaluateScenario(scenario(wolf, wolf.buildId), gameData)
      const wolfBack = evaluateScenario(scenario(wolf, teammate.buildId), gameData)
      expect(wolfFront.appliedEffects).toContainEqual(expect.objectContaining({
        id: "weapon.wolf-fang.skill-hit.4-stack.crit-rate", value: 0.08
      }))
      expect(wolfBack.appliedEffects.some(effect => effect.id.startsWith("weapon.wolf-fang.skill-hit."))).toBe(false)
      expect(wolfFront.stats.critRate - wolfBack.stats.critRate).toBeCloseTo(0.08)
      expect(wolfFront.rotation.events).toHaveLength(1)

      const baseline = build("Layla", "DullBlade", constellation)
      const input = scenario(baseline, baseline.buildId)
      for (const [weaponId, equipped] of [["KeyOfKhajNisut", front], ["WolfFang", wolfFront]] as const) {
        expect(analyzeWeaponComparison(input, gameData, weaponId, 1).weapon.expectedDamage)
          .toBeCloseTo(equipped.actionExpectedDamage, 8)
      }
      const opportunity = (minimum: number, seconds = 10) => findCapabilityProviders({
        builds: [baseline], sourceBuildId: baseline.buildId, recipientBuildId: baseline.buildId, gameData,
        fieldContext: { actionOwnerBuildId: baseline.buildId, onFieldBuildId: baseline.buildId }, activeEffectIds: [],
        requirement: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"],
          opportunityWindow: { seconds, minimum, measure: "hits", minimumSeparationSeconds: 0.3 } }
      })
      expect(opportunity(4)).not.toHaveLength(0)
      expect(opportunity(5)).toHaveLength(0)
      // Preserve the existing bounded window; a prepared wave is not proof of arbitrary shorter timing.
      expect(opportunity(4, 6)).toHaveLength(0)
    }
  })

  it("applies Layla A1 to the actual shield recipient, separately from C1 absorption and cumulative E levels", () => {
    const metricId = "layla.skill.nights_of_formal_focus.curtain_of_slumber.initial_absorption"
    const recipient = build("Kaeya", "DullBlade")
    const evaluate = (source: CharacterBuild, onFieldBuildId?: string) => evaluateCombatMetric({
      build: source, gameData, metricId, context: { teammates: [recipient],
        ...(onFieldBuildId ? { onFieldBuildId } : {}),
        recipient: { buildId: recipient.buildId, incomingHealingBonus: 0 } }
    })
    for (const ascension of [0, 1, 6]) {
      for (const constellation of [0, 1, 3, 6]) {
        const source = build("Layla", "DullBlade", constellation, ascension)
        const front = evaluate(source, recipient.buildId)
        if (front.kind !== "scalar" || front.scalingValue === undefined) throw new Error("Expected HP shield")
        const level = constellation >= 3 ? 13 : 10
        const raw = (front.scalingValue * gameData.getCharacterSkillParameter("Layla", "skill", 2, level)! +
          gameData.getCharacterSkillParameter("Layla", "skill", 3, level)!) * (constellation >= 1 ? 1.2 : 1)
        expect(front.label).toContain("侔色已满层，非冰伤")
        expect(front.value).toBeCloseTo(raw * (ascension >= 1 ? 1.24 : 1))
        for (const foreground of [undefined, source.buildId]) {
          const unavailable = evaluate(source, foreground)
          expect(unavailable.potentialValue).toBeCloseTo(raw)
          expect(unavailable.value).toBe(0)
        }
      }
    }
    const source = build("Layla", "DullBlade", 6)
    const base = evaluate(source, recipient.buildId).value
    recipient.weapon = { ...recipient.weapon, weaponId: "SummitShaper" }
    expect(evaluate(source, recipient.buildId).value).toBeCloseTo(base / 1.24 * 1.44)
    source.weapon = { ...source.weapon, weaponId: "SummitShaper" }
    expect(evaluate(source, recipient.buildId).value).toBeCloseTo(base / 1.24 * 1.44)
  })

  it("evaluates Layla's retained projectiles off field with cumulative C6 and real equipment eligibility", () => {
    const teammate = build("Kaeya", "DullBlade")
    const evaluate = (targetActionId: string, constellation: number, onField = false) => {
      const primary = build("Layla", "DullBlade", constellation)
      primary.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts)
        .map(piece => ({ ...piece, setId: "GoldenTroupe" }))
      return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, targetActionId,
        teammates: [teammate], externalBuffs: [], conditions: { activeEffectIds: [], enemyCount: 1,
          equipmentEffectMode: "maximum_reachable", onFieldBuildId: onField ? primary.buildId : teammate.buildId }
      }, gameData)
    }
    for (const [actionId, effectId] of [
      ["layla.skill.nights_of_formal_focus.shooting_star.single_hit",
        "layla.constellation.6.radiant_soulfire.shooting_star.damage_bonus"],
      ["layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit",
        "layla.constellation.6.radiant_soulfire.starlight_slug.damage_bonus"]
    ] as const) {
      const c5 = evaluate(actionId, 5), c6 = evaluate(actionId, 6), front = evaluate(actionId, 6, true)
      expect(c5.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
      expect(c6.appliedEffects.filter(effect => effect.id === effectId)).toEqual([
        expect.objectContaining({ target: "damageBonus", value: 0.4 })
      ])
      expect(c6.stats.damageBonus - c5.stats.damageBonus).toBeCloseTo(0.4)
      expect(c6.actionExpectedDamage / c5.actionExpectedDamage).toBeCloseTo(
        (1 + c6.stats.damageBonus) / (1 + c5.stats.damageBonus))
      expect(c6.stats.damageBonus - front.stats.damageBonus)
        .toBeCloseTo(actionId.includes(".skill.") ? 0.25 : 0)
      expect(c6.rotation.events).toHaveLength(1)
    }
    const primary = build("Layla", "DullBlade", 6)
    expect(() => evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates: [teammate],
      targetActionId: "layla.normal.auto.first_hit", externalBuffs: [],
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: teammate.buildId }
    }, gameData)).toThrow("前后台要求冲突")
  })

  it("owns all six ranks and gates Iansan C2 by A1 plus the actual foreground recipient", () => {
    const expectedTalentBonuses = {
      Iansan: [
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ],
      Layla: [
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ]
    } as const

    for (const characterId of ["Iansan", "Layla"] as const) {
      const coverage = getCharacterCombatDefinition(characterId)!
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(audit.errors).toEqual([])
      expect(coverage.talentLevelConstellationBonuses).toEqual(expectedTalentBonuses[characterId])
    }

    const iansan = getCharacterCombatDefinition("Iansan")!
    expect(auditCombatConstellations(iansan, iansan.constellations!)).toMatchObject({ complete: true, pending: [] })
    const layla = getCharacterCombatDefinition("Layla")!
    expect(auditCombatConstellations(layla, layla.constellations!).pending).toEqual([
      expect.objectContaining({ clauseId: "layla.c6.night-star-generation-interval", status: "unimplemented" })
    ])

    const primary = build("Kaeya", "DullBlade")
    const action = requireAction("kaeya.normal.auto.first_hit")
    const resolve = (sourceAscension: number, sourceConstellation = 2, onFieldBuildId = primary.buildId) => {
      const source = build("Iansan", "BeginnersProtector", sourceConstellation, sourceAscension)
      return resolveCombatActionEffects({
        action,
        activeEffectIds: [iansanC2],
        baseEnergyRecharge: 1,
        enemyCount: 1,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
        gameData,
        primary,
        primaryElement: "cryo",
        teammates: [source]
      }).appliedEffects
    }

    expect(resolve(0).some((effect) => effect.id === iansanC2)).toBe(false)
    for (const sourceConstellation of [2, 6]) {
      expect(resolve(1, sourceConstellation)).toContainEqual(expect.objectContaining({
        id: iansanC2,
        target: "attackPercent",
        value: 0.3
      }))
    }
    const sourceOnField = build("Iansan", "BeginnersProtector", 2, 1)
    expect(resolve(1, 2, sourceOnField.buildId).some((effect) => effect.id === iansanC2)).toBe(false)
  })

  it("uses Layla's final HP for one prepared normal hit and clears the Dawn Star after 0.05 seconds", () => {
    const primary = build("Kaeya", "DullBlade")
    const baseAction = requireAction("kaeya.normal.auto.first_hit")
    const damagePartId = baseAction.damageParts?.[0]?.id
    if (!damagePartId) throw new Error("Kaeya first normal hit has no damage part")
    const action: CombatActionMetadata = {
      ...baseAction,
      timeline: {
        damageEvents: [
          { at: 0, damagePartId, id: "first", snapshot: "hit" },
          { at: 0.04, damagePartId, id: "same-window", snapshot: "hit" },
          { at: 0.05, damagePartId, id: "expired", snapshot: "hit" }
        ],
        duration: 0.05
      }
    }
    const eventIds = action.timeline!.damageEvents.map((event) => event.id)
    const resolve = (constellation: number, eventIndex: number, onFieldBuildId = primary.buildId) => {
      const source = build("Layla", "DullBlade", constellation)
      const event = action.timeline!.damageEvents[eventIndex]!
      const declaredScenario = {
        ...raidenNationalBuiltinScenario,
        conditions: {
          activeEffectIds: [],
          enemyCount: 1,
          equipmentEffectMode: "maximum_reachable" as const,
          onFieldBuildId
        },
        externalBuffs: [],
        primary,
        targetActionId: baseAction.id,
        teammates: [source]
      }
      const normalizedScenario = normalizeScenarioEffectSelections(
        declaredScenario,
        gameData,
        resolveTeamState(primary, [source], gameData)
      )
      return resolveCombatActionEffects({
        action,
        activeEffectIds: normalizedScenario.conditions.activeEffectIds,
        ...(normalizedScenario.conditions.activeEffectSourceBuildIds === undefined
          ? {}
          : { activeEffectSourceBuildIds: normalizedScenario.conditions.activeEffectSourceBuildIds }),
        baseEnergyRecharge: 1,
        candidateDamagePartId: damagePartId,
        candidateEventId: event.id,
        candidateEventIndex: eventIndex,
        candidateTimelineEventIds: eventIds,
        enemyCount: 1,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
        gameData,
        primary,
        primaryElement: "cryo",
        sourceFinalHpByBuildId: new Map([
          [primary.buildId, 10_000],
          [source.buildId, 40_000]
        ]),
        teammates: [source]
      }).appliedEffects.filter((effect) => effect.id === laylaC4)
    }

    expect(resolve(3, 0)).toEqual([])
    for (const constellation of [4, 6]) {
      expect(resolve(constellation, 0)).toEqual([
        expect.objectContaining({ id: laylaC4, sourceId: expect.stringContaining("Layla"), value: 2_000 })
      ])
    }
    expect(resolve(4, 1)).toEqual([expect.objectContaining({ id: laylaC4, value: 2_000 })])
    expect(resolve(4, 2)).toEqual([])
    const layla = build("Layla", "DullBlade", 4)
    expect(resolve(4, 0, layla.buildId)).toEqual([])
  })
})
