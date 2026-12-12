import { characterCombatCoverageRegistry } from "./registry/character-combat.generated.js"

import type { TravelerElement } from "@gscombat/contracts"
import type { CombatTeamTalentLevelBonus } from "./combat/talent-levels.js"

import type {
  CharacterCombatCoverage,
  CombatActionMetadata,
  CombatCharacterTalentLevelConstellationBonus,
  CombatMetricDefinition
} from "./combat/types.js"

// Immutable declaration projection, like the generated registry itself; never a per-request mutable cache.
const teamTalentLevelBonuses: readonly CombatTeamTalentLevelBonus[] = Object.freeze(
  characterCombatCoverageRegistry.flatMap((coverage) => coverage.teamTalentLevelBonuses ?? [])
)

export type {
  CharacterCombatCoverage,
  CombatActionAdditionalDamageEvent,
  CombatActionAdditionalDamageEventEffect,
  CombatActionEffect,
  CombatActionEffectComputedScalar,
  CombatActionEffectScalar,
  CombatActionEffectSource,
  CombatActionEffectTarget,
  CombatActionEffectTargetFilter,
  CombatActionReactionKind,
  CombatActionEffectValue,
  CombatActionStatEffect,
  CombatAttackKind,
  CombatDirectSpecialReactionConfig,
  CombatActionEvaluator,
  CombatTransformativeReactionConfig,
  CombatActionCappedStatToAttackConversion,
  CombatCharacterScenarioEffectOption,
  CombatCharacterTalentLevelConstellationBonus,
  CombatActionFlatIntrinsicEffect,
  CombatActionIntrinsicEffect,
  CombatActionIntrinsicEffectTarget,
  CombatActionScenarioParameterLinearMultiplier,
  CombatActionScenarioParameterLookupMultiplier,
  CombatActionScenarioParameterMultiplier,
  CombatActionSourceStatIntrinsicEffect,
  CombatActionKind,
  CombatActionMetadata,
  CombatActionTimeline,
  CombatActionTalentLevelConstellationBonus,
  CombatCoverageStatus,
  CombatDamageBonusAttackType,
  CombatDamageEventTemplate,
  CombatDamageMetricDefinition,
  CombatDamageKind,
  CombatDamagePart,
  CombatDamageScalingTerm,
  CombatTalentDamageScalingTerm,
  CombatElementOverrideEffect,
  CombatEventCoefficientMultiplier,
  CombatEventSnapshot,
  CombatFlatStatBuffMetricDefinition,
  CombatHealingAdditionalScalingTerm,
  CombatHealingConditionalScalingBonus,
  CombatHealingRecipientIncomingHealingBonus,
  CombatHealingSourceBonus,
  CombatHealingSourceMultiplier,
  CombatMetricDefinition,
  CombatMetricKind,
  CombatMetricRecipientHpFractionRequirement,
  CombatMetricRecipientInSourceAreaRequirement,
  CombatMetricRecipientRequirement,
  CombatMetricSourceHpFractionRequirement,
  CombatMetricRatioConstellationBonus,
  CombatMetricRatioScenarioParameter,
  CombatMetricScalingStat,
  CombatMetricTalentParameter,
  CombatMetricTargetKind,
  CombatScalarMetricDefinition,
  CombatScalarMetricSemantic,
  CombatScalarMetricUnit,
  CombatEnemyScalarMetricDefinition,
  CombatFriendlyScalarMetricDefinition,
  CombatMeleeWeaponType,
  CombatParameterReference,
  CombatScaledHealingMetricDefinition,
  MultiScalingCombatDamagePart,
  SingleScalingCombatDamagePart,
  CombatTalentCoefficientSnapshotCheck,
  CombatTalentParameterGroupId,
  CombatTalentParameterSnapshotCheck,
  CombatTalentParameterReference,
  CombatTalentParameterSlot,
  CombatTalentSlot
} from "./combat/types.js"
/** Aggregates character-owned combat declarations without giving the registry any action semantics of its own. */
export { characterCombatCoverageRegistry }


/** Returns all characters that have an explicit combat coverage declaration. */
export function listCharacterCombatCoverage(): readonly CharacterCombatCoverage[] {
  return characterCombatCoverageRegistry
}

/** Finds a character's combat definition by its canonical game-data character ID. */
export function getCharacterCombatDefinition(characterId: string): CharacterCombatCoverage | undefined {
  return characterCombatCoverageRegistry.find((coverage) => coverage.characterId === characterId)
}

/** Returns the selected character's shared talent-level constellation mappings. */
export function listCharacterTalentLevelConstellationBonuses(
  characterId: string,
  travelerElement?: TravelerElement
): readonly CombatCharacterTalentLevelConstellationBonus[] {
  return (getCharacterCombatDefinition(characterId)?.talentLevelConstellationBonuses ?? []).filter(
    (bonus) => bonus.travelerElement === undefined || bonus.travelerElement === travelerElement
  )
}

/** Enumerates team talent declarations from the existing generated character registry. */
export function listTeamTalentLevelBonuses(): readonly CombatTeamTalentLevelBonus[] {
  return teamTalentLevelBonuses
}

/** Returns every explicitly declared action across the content coverage registry. */
export function listCombatActions(): readonly CombatActionMetadata[] {
  const declaredActions = characterCombatCoverageRegistry.flatMap((coverage) => coverage.actions)
  const declaredActionIds = new Set(declaredActions.map((action) => action.id))
  const derivedActions = new Map<string, CombatActionMetadata>()
  for (const action of declaredActions) {
    const noReactionActionId = getNoReactionActionId(action, declaredActionIds)
    if (!noReactionActionId || declaredActionIds.has(noReactionActionId) || derivedActions.has(noReactionActionId)) continue
    const { amplifyingReaction: _amplifyingReaction, ...withoutReaction } = action
    derivedActions.set(noReactionActionId, { ...withoutReaction, effectActionIds: [...(action.effectActionIds ?? []), action.id], id: noReactionActionId })
  }
  return [...declaredActions, ...derivedActions.values()]
}

/** Returns every maintainer-selected, self-owned metric across the combat coverage registry. */
export function listCombatMetrics(): readonly CombatMetricDefinition[] {
  const declaredMetrics = characterCombatCoverageRegistry.flatMap((coverage) => coverage.metrics ?? [])
  const declaredMetricActionIds = new Set(declaredMetrics.flatMap((metric) => metric.kind === "damage" ? [metric.actionId] : []))
  const declaredActions = characterCombatCoverageRegistry.flatMap((coverage) => coverage.actions)
  const declaredActionIds = new Set(declaredActions.map((action) => action.id))
  const actionById = new Map(declaredActions.map((action) => [action.id, action]))
  const derivedMetrics = new Map<string, CombatMetricDefinition>()
  for (const metric of declaredMetrics) {
    if (metric.kind !== "damage") continue
    const action = actionById.get(metric.actionId)
    if (!action) continue
    const noReactionActionId = getNoReactionActionId(action, declaredActionIds)
    if (!noReactionActionId || declaredMetricActionIds.has(noReactionActionId) || derivedMetrics.has(noReactionActionId)) continue
    derivedMetrics.set(noReactionActionId, {
      ...metric,
      actionId: noReactionActionId,
      id: noReactionActionId,
      label: getNoReactionMetricLabel(metric.label),
      sourceActionId: noReactionActionId
    })
  }
  return [...declaredMetrics, ...derivedMetrics.values()]
}

function getNoReactionActionId(
  action: CombatActionMetadata,
  declaredActionIds: ReadonlySet<string>
): string | undefined {
  if (action.noReactionActionId !== undefined) return action.noReactionActionId
  if (action.element !== "pyro" || !action.amplifyingReaction) return undefined
  const baseId = action.id.replace(/\.(hydro_aura_vaporize|cryo_aura_melt|reverse_vaporize)$/, "")
  if (baseId === action.id) return `${action.id}.no_reaction`
  return declaredActionIds.has(baseId) ? baseId : `${baseId}.no_reaction`
}

function getNoReactionMetricLabel(label: string): string {
  const withoutReaction = label.replace(/\s*·?\s*(水底蒸发|冰底融化|蒸发|融化).*$/, "")
  return `${withoutReaction} · 无反应`
}

/** Returns every self-owned metric selected for one character. */
export function listCharacterCombatMetrics(characterId: string): readonly CombatMetricDefinition[] {
  return getCharacterCombatDefinition(characterId)?.metrics ?? []
}

/** Resolves a stable action ID or an existing damage metric alias to the canonical declaration. */
export function getCombatActionDefinition(actionId: string): CombatActionMetadata | undefined {
  const actions = listCombatActions()
  const direct = actions.find((action) => action.id === actionId)
  if (direct) return direct
  const legacyMetric = listCombatMetrics().find(metric => metric.kind === "damage" && metric.legacyIds?.includes(actionId))
  if (legacyMetric?.kind === "damage") return actions.find(action => action.id === legacyMetric.actionId)
  const legacyParent = actions.find((action) => action.noReactionActionId !== undefined && `${action.id}.no_reaction` === actionId)
  return legacyParent ? actions.find((action) => action.id === legacyParent.noReactionActionId) : undefined
}

/** Finds one self-owned combat metric by its stable metric ID. */
export function getCombatMetricDefinition(metricId: string): CombatMetricDefinition | undefined {
  const metrics = listCombatMetrics()
  const direct = metrics.find((metric) => metric.id === metricId)
  if (direct) return direct
  const legacy = metrics.find((metric) => metric.legacyIds?.includes(metricId))
  if (legacy) return legacy
  const canonicalActionId = getCombatActionDefinition(metricId)?.id
  return canonicalActionId === undefined ? undefined : metrics.find((metric) =>
    metric.kind === "damage" && metric.actionId === canonicalActionId)
}

/** Finds a character coverage declaration by canonical game-data character ID. */
export function getCharacterCombatCoverage(characterId: string): CharacterCombatCoverage | undefined {
  return getCharacterCombatDefinition(characterId)
}

/** Finds one declared action by its stable action ID. */
export function getCombatAction(actionId: string): CombatActionMetadata | undefined {
  return getCombatActionDefinition(actionId)
}
