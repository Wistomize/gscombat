import { equipmentCombatActionEffects } from "./registry/equipment-action-effects.generated.js"

import type { CatalogWeaponType } from "./catalog-presentation.js"
import { characterCombatCoverageRegistry } from "./combat-registry.js"
import { listCombatElementOverrideEffects } from "./combat-effects.js"
import type {
  CombatActionEffect,
  CombatActionMetadata,
  CombatActionReactionKind,
  CombatCharacterScenarioEffectOption,
  CombatElementOverrideEffect
} from "./combat/types.js"
import {
  listPublishedEquipmentCoverageClauses,
  type PublishedEquipmentCoverageClause
} from "./equipment-coverage-ledger.js"
import { isHexereiCharacter } from "./rules/hexerei.js"
import { assertWeaponChoices } from "./combat/weapon-choices.js"
import { assertCombatEffectLifecycles } from "./combat/capabilities.js"
import type { CombatEffectLifecycle } from "./combat/capabilities.js"

/** Small UI projection shared by the server-rendered website and public catalog API. */
const requiresFrozen = (lifecycle: CombatEffectLifecycle | undefined): boolean =>
    lifecycle?.kind === "any_of" || lifecycle?.kind === "all_of" ? lifecycle.alternatives.some(requiresFrozen)
      : lifecycle?.kind === "conditional" && lifecycle.applicability?.targetFrozen === true

export function getArtifactConditionRequirements(setId: string): { condition: "targetFrozen"; minimumPieces: number }[] {
  const thresholds = new Set(equipmentCombatActionEffects.flatMap((effect) =>
    effect.source.kind === "artifact_set" && effect.source.setId === setId && requiresFrozen(effect.lifecycle)
      ? [effect.source.minimumPieces] : []))
  return [...thresholds].map((minimumPieces) => ({ condition: "targetFrozen", minimumPieces }))
}

/** Derives weapon environmental controls from declarations, without equipment IDs in the frontend. */
export function getWeaponConditionRequirements(weaponId: string): { condition: "targetFrozen" }[] {
  return equipmentCombatActionEffects.some(effect => effect.source.kind === "weapon" &&
    effect.source.weaponId === weaponId && requiresFrozen(effect.lifecycle)) ? [{ condition: "targetFrozen" }] : []
}

const combatActionEffects = [
  ...equipmentCombatActionEffects,
  ...characterCombatCoverageRegistry.flatMap((coverage) => coverage.actionEffects ?? [])
]
const combatActionEffectsById = new Map(combatActionEffects.map((effect, index) => [effect.id, { effect, index }]))
const combatActionEffectIndicesBySource = new Map<string, number[]>()
for (const [index, effect] of combatActionEffects.entries()) {
  const source = effect.source
  const key = source.kind === "character" ? `character:${source.characterId}`
    : source.kind === "weapon" ? `weapon:${source.weaponId}` : `artifact_set:${source.setId}`
  const indices = combatActionEffectIndicesBySource.get(key) ?? []
  indices.push(index)
  combatActionEffectIndicesBySource.set(key, indices)
}
assertWeaponChoices(equipmentCombatActionEffects)
assertCombatEffectLifecycles(combatActionEffects)

/** A JSON-safe source requirement that a UI can validate against the configured team. */
export type CombatActionEffectOptionSource =
  | {
      readonly characterId: string
      readonly kind: "character"
      readonly minimumSourceConstellation?: number
    }
  | { readonly holder?: "party_member" | "primary"; readonly kind: "weapon"; readonly weaponId: string }
  | {
      readonly holder?: "party_member" | "primary"
      readonly kind: "artifact_set"
      readonly minimumPieces: number
      readonly setId: string
    }

/** A JSON-safe active snapshot choice that a UI can validate against the configured team. */
export interface CombatActionEffectOption {
  readonly exclusiveGroup?: string
  readonly exclusiveVariant?: string
  readonly id: string
  readonly label: string
  readonly recipientSourceRelation?: "not_source" | "source"
  /** IDs whose active selection derives this option instead of exposing an independent snapshot toggle. */
  readonly requiredActiveEffectIds?: string[]
  readonly selectionMode?: "optional" | "required"
  readonly automaticPreparation?: boolean
  readonly preparationDescription?: string
  readonly source: CombatActionEffectOptionSource
}

/** One audited passive clause for equipment exposed in the current catalog. */
export type CombatEquipmentEffectCoverage = PublishedEquipmentCoverageClause

/** Lists every explicitly audited equipment passive clause for the currently selectable catalog. */
export function listCombatEquipmentEffectCoverage(): readonly CombatEquipmentEffectCoverage[] {
  return listPublishedEquipmentCoverageClauses()
}

/** Lists every maintained automatic or explicit current-action effect declaration. */
export function listCombatActionEffects(): readonly CombatActionEffect[] {
  return [...combatActionEffects]
}

/** Reads a fixed declaration without rebuilding the registry index. */
export function getCombatActionEffectDefinition(id: string): CombatActionEffect | undefined {
  return combatActionEffectsById.get(id)?.effect
}

/** Returns possible source declarations in registry order; dynamic holder/recipient eligibility is not inferred. */
export function listCombatActionEffectsForSources(sources: readonly {
  readonly characterId: string; readonly weaponId: string; readonly artifactSetIds: readonly string[]
}[], selectedEffectIds: readonly string[] = []): readonly CombatActionEffect[] {
  const indices = new Set<number>()
  // Keep explicitly selected absent sources so normal qualification can report the original error.
  for (const id of selectedEffectIds) {
    const declaration = combatActionEffectsById.get(id)
    if (declaration) indices.add(declaration.index)
  }
  for (const source of sources) {
    const keys = [`character:${source.characterId}`, `weapon:${source.weaponId}`,
      ...source.artifactSetIds.map((id) => `artifact_set:${id}`)]
    for (const key of keys) for (const index of combatActionEffectIndicesBySource.get(key) ?? []) indices.add(index)
  }
  return [...indices].sort((a, b) => a - b).map((index) => combatActionEffects[index]!)
}

/**
 * Checks whether an action matches the content-owned target restrictions for one action effect.
 *
 * Callers evaluating an elemental override may supply the final elements of every damage event. An action-scoped
 * effect may contribute only when its element filter covers every resulting event, preventing a partial override
 * from incorrectly buffing unrelated hits in the same selected action.
 */
export function isCombatActionEffectApplicable(
  effect: CombatActionEffect,
  action: CombatActionMetadata,
  effectiveElements: readonly CombatActionMetadata["element"][] = [action.element],
  recipientWeaponType?: CatalogWeaponType,
  candidateAmplifyingReactionKinds: readonly NonNullable<CombatActionMetadata["amplifyingReaction"]>["kind"][] = [],
  candidateReactionKinds: readonly CombatActionReactionKind[] = [],
  candidateSpecialReactionKinds?: readonly NonNullable<CombatActionMetadata["specialReaction"]>["kind"][],
  candidateEventId?: string,
  candidateDamagePartId?: string
): boolean {
  if (["healingBonus", "incomingHealingBonus", "shieldStrength", "attackSpeedBonus"].includes(effect.target) && action.kind !== "support") {
    return false
  }
  // Only ordinary hits consume baseDamageFlat. Reject it before looking up the source
  // snapshot; mixed timelines still qualify their ordinary events individually.
  if (effect.target === "baseDamageFlat" && (action.evaluator === "declared_special_reaction" ||
    action.evaluator === "declared_transformative" || (candidateEventId !== undefined && candidateSpecialReactionKinds?.length))) {
    return false
  }
  const filter = effect.targetFilter
  if (!filter) return true
  if (filter.directSpecialReactionOnly) {
    const event = candidateEventId === undefined ? undefined
      : action.timeline?.damageEvents.find((candidate) => candidate.id === candidateEventId)
    const direct = event ? !event.stellarSwirlReaction && !!(event.specialReaction ?? action.specialReaction)
      : candidateEventId !== undefined && action.timeline ? false
      : !!action.specialReaction || action.timeline?.damageEvents.some((candidate) => !!candidate.specialReaction) === true
    if (!direct) return false
  }
  if (filter.plungeImpactOnly) {
    const impactParts = action.plungeImpactDamagePartIds ?? []
    if (action.attackKind !== "plunge" || (candidateDamagePartId ? !impactParts.includes(candidateDamagePartId)
      : !action.damageParts?.length || !action.damageParts.every((part) => impactParts.includes(part.id)))) return false
  }
  if (filter.arrowHitsOnly && (action.attackKind ?? action.talentSlot) !== "normal") {
    const arrowParts = action.aimedArrowDamagePartIds ?? []
    if (candidateDamagePartId ? !arrowParts.includes(candidateDamagePartId)
      : !action.damageParts?.length || !action.damageParts.every((part) => arrowParts.includes(part.id))) return false
  }
  if (filter.actionIds && !filter.actionIds.includes(action.id) &&
      !action.effectActionIds?.some((id) => filter.actionIds!.includes(id))) return false
  if (filter.eventIds) {
    const matchesEvent = candidateEventId === undefined
      ? action.timeline?.damageEvents.some((event) => filter.eventIds!.includes(event.id)) === true
      : filter.eventIds.includes(candidateEventId)
    if (!matchesEvent) return false
  }
  if (filter.recipientCharacterIds && !filter.recipientCharacterIds.includes(action.characterId)) return false
  if (filter.recipientHexereiRequired && !isHexereiCharacter(action.characterId)) return false
  if (filter.excludedActionIds?.includes(action.id) ||
      action.effectActionIds?.some((id) => filter.excludedActionIds?.includes(id))) return false
  if (filter.recipientWeaponTypes && (!recipientWeaponType || !filter.recipientWeaponTypes.includes(recipientWeaponType))) {
    return false
  }
  const attackKind = action.attackKind ?? (action.talentSlot === "normal" ? "normal" : undefined)
  if (filter.attackKinds && (!attackKind || !filter.attackKinds.includes(attackKind))) return false
  if (
    filter.amplifyingReactionKinds &&
    ![...(action.amplifyingReaction ? [action.amplifyingReaction.kind] : []), ...candidateAmplifyingReactionKinds].some((kind) =>
      filter.amplifyingReactionKinds!.includes(kind)
    )
  ) {
    return false
  }
  if (
    filter.reactionKinds &&
    ![
      ...(action.additiveReaction ? [action.additiveReaction.kind] : []),
      ...(action.transformativeReaction ? [action.transformativeReaction.kind] : []),
      ...candidateReactionKinds
    ].some((kind) => filter.reactionKinds!.includes(kind))
  ) {
    return false
  }
  const specialReactionKinds = candidateSpecialReactionKinds ?? listDeclaredSpecialReactionKinds(action)
  if (filter.specialReactionKinds && !specialReactionKinds.some((kind) => filter.specialReactionKinds!.includes(kind))) {
    return false
  }
  const actionElements = effectiveElements.length > 0 ? effectiveElements : [action.element]
  const filterElements = filter.elements
  if (filterElements && !actionElements.every((element) => filterElements.includes(element))) return false
  return !filter.talentSlots || filter.talentSlots.includes(action.talentSlot)
}

/** Lists all direct Moon or Stellar formula kinds declared by an action or one of its timed hit events. */
function listDeclaredSpecialReactionKinds(
  action: CombatActionMetadata
): readonly NonNullable<CombatActionMetadata["specialReaction"]>["kind"][] {
  return [
    ...new Set([
      ...(action.specialReaction ? [action.specialReaction.kind] : []),
      ...(action.timeline?.damageEvents.flatMap((event) => [
        ...(event.specialReaction ? [event.specialReaction.kind] : []),
        ...(event.stellarSwirlReaction ? ["stellar_swirl" as const] : [])
      ]) ?? [])
    ])
  ]
}

/** Lists active snapshot choices that can affect the selected action before source-build validation. */
export function listActiveCombatActionEffectsForAction(action: CombatActionMetadata): readonly CombatActionEffect[] {
  return listCombatActionEffects().filter(
    (effect) => effect.activation === "active" && effect.lifecycle?.kind !== "excluded" && isCombatActionEffectApplicable(effect, action)
  )
}

/** Returns whether content declares an active effect as established by the selected action. */
export function isCombatActionEffectDeterministicallyActive(
  effect: CombatActionEffect,
  action: CombatActionMetadata
): boolean {
  const activation = effect.deterministicSnapshotActivation
  if (effect.activation !== "active" || activation === undefined) return false
  const actionCapabilities = action.deterministicSnapshotCapabilities ?? []
  return activation.requiredActionSnapshotCapabilities.every((capability) => actionCapabilities.includes(capability))
}

/** Projects maintained source-owned snapshots into UI choices for the selected action. */
export function listActiveCombatActionEffectOptionsForAction(
  action: CombatActionMetadata
): readonly CombatActionEffectOption[] {
  return listActiveCombatActionEffectsForAction(action)
    .filter((effect) => effect.deterministicSnapshotActivation === undefined)
    .map((effect) => ({
      ...(effect.exclusivity === undefined ? {} : { exclusiveGroup: effect.exclusivity.group }),
      ...(effect.exclusivity === undefined ? {} : { exclusiveVariant: effect.exclusivity.variant }),
      id: effect.id,
      label: effect.label,
      ...(effect.requiredActiveEffectIds === undefined
        ? {}
        : { requiredActiveEffectIds: [...effect.requiredActiveEffectIds] }),
      ...(effect.targetFilter?.recipientSourceRelation === undefined
        ? {}
        : { recipientSourceRelation: effect.targetFilter.recipientSourceRelation }),
      ...(effect.selectionMode === undefined ? {} : { selectionMode: effect.selectionMode }),
      ...(effect.lifecycle?.kind === "conditional" ? {
        automaticPreparation: effect.lifecycle.preparation === "qualified_or_selected",
        preparationDescription: effect.lifecycle.explanation
      } : {}),
      source: projectCombatActionEffectOptionSource(effect.source)
    }))
}

/** Projects character-owned selectable scenario states that can affect the selected action. */
export function listCharacterScenarioEffectOptionsForAction(
  action: CombatActionMetadata
): readonly CombatActionEffectOption[] {
  return characterCombatCoverageRegistry.flatMap((coverage) =>
    (coverage.scenarioEffectOptions ?? [])
      .filter((option) => option.actionIds === undefined || option.actionIds.includes(action.id))
      .map((option) => projectCharacterScenarioEffectOption(coverage.characterId, option))
  )
}

/** Lists selectable preparations for authored infusion targets, including automatic dependent targets. */
export function listActiveCombatElementOverrideEffectOptionsForAction(
  action: CombatActionMetadata,
  targetWeaponType: CatalogWeaponType
): readonly CombatActionEffectOption[] {
  const targets = new Set(action.timeline?.damageEvents.flatMap(event => event.elementOverrideTarget ? [event.elementOverrideTarget] : []))
  if (!targets.size) return []
  const effects = listCombatElementOverrideEffects()
  return effects
    .filter((effect) => effect.activation !== "automatic")
    .filter(effect => targets.has(effect.target) || effects.some(dependent =>
      dependent.sourceCharacterId === effect.sourceCharacterId && dependent.requiredActiveEffectIds?.includes(effect.id) &&
      targets.has(dependent.target)))
    .filter((effect) => effect.eligibleWeaponTypes.some((weaponType) => weaponType === targetWeaponType))
    .map(projectCombatElementOverrideEffectOption)
}

/** Lists every active snapshot that the scenario can select for the target action and weapon family. */
export function listActiveScenarioEffectOptionsForAction(
  action: CombatActionMetadata,
  targetWeaponType: CatalogWeaponType
): readonly CombatActionEffectOption[] {
  const options = [
    ...listActiveCombatActionEffectOptionsForAction(action),
    ...listActiveCombatElementOverrideEffectOptionsForAction(action, targetWeaponType)
  ]
  return options.filter((option, index) => options.findIndex((candidate) => candidate.id === option.id) === index)
}

function projectCombatActionEffectOptionSource(
  source: CombatActionEffect["source"]
): CombatActionEffectOptionSource {
  switch (source.kind) {
    case "artifact_set":
      return {
        ...(source.holder === undefined ? {} : { holder: source.holder }),
        kind: source.kind,
        minimumPieces: source.minimumPieces,
        setId: source.setId
      }
    case "character":
      return {
        characterId: source.characterId,
        kind: source.kind,
        ...(source.minimumSourceConstellation === undefined
          ? {}
          : { minimumSourceConstellation: source.minimumSourceConstellation })
      }
    case "weapon":
      return {
        ...(source.holder === undefined ? {} : { holder: source.holder }),
        kind: source.kind,
        weaponId: source.weaponId
      }
  }
}

function projectCharacterScenarioEffectOption(
  characterId: string,
  option: CombatCharacterScenarioEffectOption
): CombatActionEffectOption {
  return {
    id: option.id,
    label: option.label,
    source: {
      characterId,
      kind: "character",
      ...(option.minimumSourceConstellation === undefined
        ? {}
        : { minimumSourceConstellation: option.minimumSourceConstellation })
    }
  }
}

function projectCombatElementOverrideEffectOption(effect: CombatElementOverrideEffect): CombatActionEffectOption {
  return {
    id: effect.id,
    label: effect.label,
    ...(effect.requiredActiveEffectIds === undefined
      ? {}
      : { requiredActiveEffectIds: [...effect.requiredActiveEffectIds] }),
    source: {
      characterId: effect.sourceCharacterId,
      kind: "character",
      ...(effect.minimumSourceConstellation === undefined
        ? {}
        : { minimumSourceConstellation: effect.minimumSourceConstellation })
    }
  }
}
