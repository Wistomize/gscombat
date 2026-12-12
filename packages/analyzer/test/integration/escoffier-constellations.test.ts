import {
  auditCombatConstellations,
  getCombatActionDefinition,
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { ArtifactPiece, CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../src/metrics/evaluate.js"
import { findCapabilityProviders } from "../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const c1EffectId =
  "escoffier.constellation.1.pre_dinner_dance_for_your_tastebuds.freshly_prepared_delicacy.cryo_crit_damage"
const c2EffectId =
  "escoffier.constellation.2.rich_and_fresh_stewed_cuisine.cold_cook.cryo_base_damage_flat"
const c6CapabilityId =
  "escoffier.constellation.6.tea-parties-bursting-with-color.sustained-skill-hits"

afterAll(() => gameData.close())

const weaponByCharacter = {
  Escoffier: "BeginnersProtector",
  Furina: "DullBlade",
  KamisatoAyaka: "DullBlade",
  SangonomiyaKokomi: "ApprenticesNotes"
} as const

type FixtureCharacterId = keyof typeof weaponByCharacter

function build(
  characterId: FixtureCharacterId,
  constellation = 0,
  ascension = 6,
  artifacts: ArtifactPiece[] = []
): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts,
    ascension,
    buildId: `escoffier-constellations.${characterId}.c${constellation}.a${ascension}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weaponByCharacter[characterId] }
  }
}

function scenario(
  primary: CharacterBuild,
  targetActionId: string,
  teammates: CharacterBuild[],
  onFieldBuildId: string | undefined = primary.buildId
): EvaluationScenario {
  return {
    ...raidenNationalBuiltinScenario,
    conditions: {
      activeEffectIds: [],
      enemyCount: 1,
      equipmentEffectMode: "maximum_reachable",
      ...(onFieldBuildId === undefined ? {} : { onFieldBuildId })
    },
    externalBuffs: [],
    primary,
    targetActionId,
    teammates
  }
}

describe("Escoffier cumulative constellation semantics", () => {
  it("owns all six ranks and requires A4 before C1's Cryo Crit DMG applies", () => {
    const coverage = getCharacterCombatDefinition("Escoffier")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(coverage.constellations?.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(audit.errors).toEqual([])
    expect(audit.pending).toEqual([])
    expect(coverage.constellations?.[1]?.clauses).toContainEqual(expect.objectContaining({
      id: "escoffier.c2.cold-cook.quota-and-multi-target-consumption", status: "out_of_scope"
    }))

    const ayaka = build("KamisatoAyaka")
    const furina = build("Furina")
    const kokomi = build("SangonomiyaKokomi")
    const actionId = "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting"
    const beforeA4 = evaluateScenario(scenario(ayaka, actionId, [build("Escoffier", 1, 3), furina, kokomi]), gameData)
    const afterA4 = evaluateScenario(scenario(ayaka, actionId, [build("Escoffier", 1, 4), furina, kokomi]), gameData)

    expect(beforeA4.appliedEffects.some((effect) => effect.id === c1EffectId)).toBe(false)
    expect(afterA4.appliedEffects).toContainEqual(expect.objectContaining({ id: c1EffectId, value: 0.6 }))
    expect(afterA4.stats.critDamage - beforeA4.stats.critDamage).toBeCloseTo(0.6)
  })

  it("evaluates one A1 healing tick for the real foreground recipient and clamps C4 at double healing", () => {
    const metricId = "escoffier.passive.rehabilitation_diet.heal_tick"
    const recipient = build("KamisatoAyaka")
    const evaluate = (source: CharacterBuild, onFieldBuildId?: string) => evaluateCombatMetric({
      build: source,
      context: {
        ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
        recipient: { buildId: recipient.buildId, incomingHealingBonus: 0, isWithinSourceArea: true },
        teammates: [recipient]
      },
      gameData,
      metricId
    })
    const source = build("Escoffier", 0, 1)
    const baseline = evaluate(source, recipient.buildId)
    expect(baseline.value).toBeCloseTo(resolveCoreCombatStats(source, gameData).attack * 1.3824)
    for (const foreground of [source.buildId, undefined]) {
      const result = evaluate(source, foreground)
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeCloseTo(baseline.value)
    }

    const critArtifact: ArtifactPiece = {
      id: "escoffier-constellations.crit-cap",
      level: 20,
      mainStat: { stat: "crit_rate", value: 2 },
      rarity: 5,
      setId: "TestNoArtifactSet",
      slot: "circlet",
      substats: []
    }
    const uncappedConstellation = evaluate(build("Escoffier", 0, 1, [critArtifact]), recipient.buildId)
    const cappedC4 = evaluate(build("Escoffier", 4, 1, [critArtifact]), recipient.buildId)
    expect(cappedC4.value).toBeCloseTo(uncappedConstellation.value * 2)
    expect(cappedC4.conditions).toContainEqual(expect.objectContaining({
      kind: "source_constellation",
      minimumConstellation: 4,
      satisfied: true
    }))
  })

  it("adds C2 Cold Cook to each of three foreground Cryo Charged hits within the five-charge quota", () => {
    const ayaka = build("KamisatoAyaka", 6)
    const source = build("Escoffier", 2)
    const actionId = "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack"
    const result = evaluateScenario(scenario(ayaka, actionId, [source]), gameData)
    const effect = result.appliedEffects.find((entry) => entry.id === c2EffectId)
    expect(effect).toMatchObject({ sourceId: source.buildId, target: "baseDamageFlat" })
    expect(effect!.value).toBeCloseTo(resolveCoreCombatStats(source, gameData).attack * 2.4)
    expect(result.rotation.events.filter((event) => event.appliedEffectIds.includes(c2EffectId))).toHaveLength(3)

    // The lower resolver isolates C2's foreground-recipient gate without claiming that a Charged Attack occurs off-field.
    const backgroundRecipient = resolveCombatActionEffects({
      action: getCombatActionDefinition(actionId)!,
      activeEffectIds: [],
      baseEnergyRecharge: 1,
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: ayaka.buildId, onFieldBuildId: source.buildId },
      gameData,
      primary: ayaka,
      primaryElement: "cryo",
      teammates: [source]
    })
    expect(backgroundRecipient.appliedEffects.some((entry) => entry.id === c2EffectId)).toBe(false)
    const sourceOwnDamage = evaluateScenario(scenario(
      source,
      "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      [ayaka],
      ayaka.buildId
    ), gameData)
    expect(sourceOwnDamage.appliedEffects.some((entry) => entry.id === c2EffectId)).toBe(false)
  })

  it("proves six C6 Skill hits only through a real foreground Normal, Charged or Plunging trigger", () => {
    const foreground = build("KamisatoAyaka")
    const providers = (source: CharacterBuild, onFieldBuildId: string | null) => findCapabilityProviders({
      activeEffectIds: [],
      builds: [source, foreground],
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: foreground.buildId, onFieldBuildId },
      gameData,
      recipientBuildId: source.buildId,
      requirement: {
        hitKinds: ["skill"],
        kind: "damage_hit",
        opportunityWindow: { seconds: 6, minimum: 6, measure: "hits", minimumSeparationSeconds: 0.5 },
        provider: "source",
        recipient: "source"
      },
      sourceBuildId: source.buildId
    })
    expect(providers(build("Escoffier", 5), foreground.buildId)).toEqual([])
    expect(providers(build("Escoffier", 6), null)).toEqual([])
    expect(providers(build("Escoffier", 6), foreground.buildId)).toContainEqual(expect.objectContaining({
      capability: expect.objectContaining({ id: c6CapabilityId })
    }))
  })
})
