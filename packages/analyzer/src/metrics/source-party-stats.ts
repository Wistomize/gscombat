import { getCombatActionEffectDefinition, listCombatActionEffectsForSources, listRecipientEquipmentEffects,
  type CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { getArtifactSetCounts } from "../core/artifact-stats.js"
import { resolveBuildElement } from "../core/build-variant.js"
import type { FieldContext } from "../core/field-presence.js"
import type { ConstellationEffectObserver } from "../core/constellation-observation.js"
import type { AppliedCombatActionEffect } from "../effects/types.js"
import { resolveCombatActionEffectsForCandidates } from "../effects/action-effects.js"
import { normalizeScenarioEffectSelections } from "../effects/effect-selection.js"
import { prepareSources } from "../evaluators/source-preparation.js"
import {
  resolveScenarioSourceStatMaps,
  resolveSourceFinalHpByBuildId,
  resolveSourceSelfMaximumReachableEquipmentEffectsByBuildId
} from "../evaluators/source-stats.js"
import { resolveTeamState } from "../scenario/team-state.js"

const recipientOnlyEffectIds = new Set(listRecipientEquipmentEffects()
  .filter(effect => !getCombatActionEffectDefinition(effect.id)).map(effect => effect.id))

/** Exclude only validated recipient-only equipment IDs. Unknown selections still reach the action validator. */
export function supportActionSelections(ids: readonly string[], sources?: Readonly<Record<string, string>>) {
  return {
    activeEffectIds: ids.filter(id => !recipientOnlyEffectIds.has(id)),
    ...(sources ? { activeEffectSourceBuildIds: Object.fromEntries(
      Object.entries(sources).filter(([id]) => !recipientOnlyEffectIds.has(id))) } : {})
  }
}

/** Adds party stats and self-recipient shares using existing snapshots, without repeating direct source stats. */
export function resolveSupportSourcePartyStats(input: {
  readonly constellationObserver?: ConstellationEffectObserver | undefined
  readonly action: CombatActionMetadata
  /** Scalars that already read a shared snapshot must not prepare their own shares a second time. */
  readonly includeSourceShares: boolean
  readonly source: CharacterBuild
  readonly teammates: readonly CharacterBuild[]
  readonly fieldContext: FieldContext
  readonly baseEnergyRecharge: number
  readonly teamUniqueElementCount?: number
  readonly primaryDifferentElementTeammateCount?: number
  readonly primarySameElementTeammateCount?: number
  readonly enemyCount?: number
  readonly activeEffectIds: readonly string[]
  readonly activeEffectSourceBuildIds?: Readonly<Record<string, string>>
  readonly gameData: GameDataRepository
}): {
  readonly appliedEffects: readonly AppliedCombatActionEffect[]
  readonly defenseFlat: number
  readonly defensePercent: number
  readonly hpFlat: number
  readonly hpPercent: number
  readonly flatAttack: number
  readonly attackPercent: number
  readonly elementalMastery: number
  readonly critRate: number
} {
  const sources = input.includeSourceShares ? [input.source, ...input.teammates] : input.teammates
  const candidates = listCombatActionEffectsForSources(sources.map(build => ({
    characterId: build.characterId, weaponId: build.weapon.weaponId,
    artifactSetIds: Object.keys(getArtifactSetCounts(build))
  }))).filter(effect => effect.source.kind === "character" &&
    (effect.source.characterId === input.source.characterId
      // These shares require finalized source maps and are deliberately absent from the local direct-stat pass.
      ? effect.targetFilter?.recipientSourceRelation !== "not_source" &&
        ((effect.target === "flatAttack" && effect.value.kind === "source_final_attack") ||
          (effect.target === "elementalMastery" && effect.value.kind === "final_elemental_mastery"))
      : effect.targetFilter?.recipientSourceRelation !== "source") &&
    (((effect.target === "defenseFlat" || effect.target === "defensePercent" ||
      effect.target === "hpFlat" || effect.target === "hpPercent" || effect.target === "attackPercent") &&
      ["fixed", "refinement_table", "talent_parameter", "final_hp"].includes(effect.value.kind)) ||
      (effect.target === "flatAttack" &&
        ["fixed", "final_hp", "source_base_attack", "source_final_attack"].includes(effect.value.kind)) ||
      effect.target === "elementalMastery" || effect.target === "critRate"))
  if (candidates.length === 0) return { appliedEffects: [], defenseFlat: 0, defensePercent: 0, hpFlat: 0, hpPercent: 0,
    flatAttack: 0, attackPercent: 0, elementalMastery: 0, critRate: 0 }
  const { activeEffectIds, activeEffectSourceBuildIds } = supportActionSelections(input.activeEffectIds, input.activeEffectSourceBuildIds)
  const scenario: EvaluationScenario = {
    primary: input.source, teammates: [...input.teammates], targetActionId: input.action.id,
    gameDataVersion: input.gameData.getManifest().gameVersion,
    enemy: { defenseReduction: 0, level: 100, name: "辅助来源属性", resistance: 0.1 }, externalBuffs: [],
    conditions: {
      activeEffectIds, enemyCount: input.enemyCount ?? 1,
      equipmentEffectMode: "maximum_reachable",
      targetFrozen: input.fieldContext.targetFrozen ?? false,
      ...(input.fieldContext.onFieldCurrentHpFraction === undefined
        ? {} : { onFieldCurrentHpFraction: input.fieldContext.onFieldCurrentHpFraction }),
      ...(activeEffectSourceBuildIds ? { activeEffectSourceBuildIds } : {}),
      ...(input.fieldContext.onFieldBuildId === null ? {} : { onFieldBuildId: input.fieldContext.onFieldBuildId })
    }
  }
  const teamState = resolveTeamState(input.source, input.teammates, input.gameData)
  const { conditions } = normalizeScenarioEffectSelections(scenario, input.gameData, teamState, input.action, input.fieldContext)
  let sourceStats: Partial<ReturnType<typeof resolveScenarioSourceStatMaps>> = {}
  if (candidates.some(effect => ["source_panel_crit_rate", "final_elemental_mastery", "source_final_attack", "source_final_defense"].includes(effect.value.kind))) {
    sourceStats = resolveScenarioSourceStatMaps({
      constellationObserver: input.constellationObserver,
      action: input.action, primary: input.source, teammates: input.teammates, gameData: input.gameData,
      fieldContext: input.fieldContext, enemyCount: input.enemyCount ?? 1, buffs: [], moonsignLevel: teamState.moonsign.level,
      activeEffectIds: conditions.activeEffectIds,
      ...(conditions.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: conditions.activeEffectSourceBuildIds } : {})
    })
  } else if (candidates.some(effect => effect.value.kind === "final_hp")) {
    const enemyCount = input.enemyCount ?? 1
    const preparation = { ...prepareSources(input.source, input.teammates, input.action, input.gameData,
      enemyCount, input.fieldContext), observeConstellations: input.constellationObserver !== undefined }
    const equipment = resolveSourceSelfMaximumReachableEquipmentEffectsByBuildId(input.source, input.teammates,
      input.action, input.gameData, enemyCount, conditions.activeEffectIds,
      conditions.activeEffectSourceBuildIds, input.fieldContext, preparation)
    sourceStats = { sourceFinalHpByBuildId: resolveSourceFinalHpByBuildId(input.source, input.teammates, input.action,
      input.gameData, [], undefined, enemyCount, equipment, input.fieldContext, preparation,
      undefined, conditions.activeEffectIds, conditions.activeEffectSourceBuildIds) }
  }
  const partyElements = [input.source, ...input.teammates].flatMap(build => {
    const element = resolveBuildElement(build, input.gameData)
    return element === null || element === "physical" ? [] : [element]
  })
  return resolveCombatActionEffectsForCandidates({
    constellationObserver: input.constellationObserver,
    action: input.action, primary: input.source, teammates: input.teammates, gameData: input.gameData,
    fieldContext: input.fieldContext, baseEnergyRecharge: input.baseEnergyRecharge,
    targetFrozen: input.fieldContext.targetFrozen ?? false,
    moonsignLevel: teamState.moonsign.level, teamElements: partyElements,
    ...sourceStats,
    ...(input.teamUniqueElementCount === undefined ? {} : { teamUniqueElementCount: input.teamUniqueElementCount }),
    ...(input.primaryDifferentElementTeammateCount === undefined
      ? {} : { primaryDifferentElementTeammateCount: input.primaryDifferentElementTeammateCount }),
    ...(input.primarySameElementTeammateCount === undefined
      ? {} : { primarySameElementTeammateCount: input.primarySameElementTeammateCount }),
    activeEffectIds: conditions.activeEffectIds,
    ...(conditions.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: conditions.activeEffectSourceBuildIds } : {}),
    enemyCount: input.enemyCount ?? 1
  }, candidates)
}
