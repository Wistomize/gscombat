import { getCombatActionEffectDefinition } from "@gscombat/content"
import { AnalysisInputError } from "../core/errors.js"
import type { ScalingStat } from "@gscombat/calculator"
import { canReceiveOnFieldStatEffect, getBuildFieldPresence, meetsHpThreshold } from "../core/field-presence.js"
import { resolveCombatEffectLifecycle } from "../scenario/effect-lifecycle.js"
import { isWeaponChoiceSelected, resolveAutomaticWeaponVariant, resolveWeaponAuraVariant } from "./weapon-state.js"
import {
  canEnterNightsoulBlessing, hasHexereiSecretRite,
  getCharacterBurstEnergyCost,
  isCombatActionEffectApplicable,
  isCombatActionEffectDeterministicallyActive, listCombatActionEffectsForSources,
  resolveMaximumNightsoulBurstTriggers,
  weaponInventory, type CombatActionEffect,
  type CombatActionMetadata,
  type CombatActionStatEffect
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"

import { countArtifactSet, getArtifactSetCounts } from "../core/artifact-stats.js"
import {
  resolveBuildElement,
  resolvePrimaryDifferentElementTeammateCount,
  resolvePrimaryDifferentElementOrRegionPartyCount,
  resolvePrimarySameElementTeammateCount,
  resolveTeamRegionCount
} from "../core/build-variant.js"

import {
  type AppliedCombatActionEffect,
  type ResolveAdditionalDamageEventEffectsInput,
  type ResolveCombatActionEffectCandidatesInput,
  type ResolveCombatActionEffectsInput,
  type ResolvedAdditionalDamageEvent,
  type ResolvedCombatActionEffects,
  type ResolveSelfAutomaticEquipmentEffectsInput
} from "./types.js"

export { EMPTY_COMBAT_ACTION_EFFECTS } from "./types.js"
export { resolveCombatEffectLifecycle } from "../scenario/effect-lifecycle.js"
export type {
  AppliedCombatActionEffect,
  ResolveAdditionalDamageEventEffectsInput,
  ResolveCombatActionEffectsInput, ResolvedAdditionalDamageEvent,
  ResolvedCombatActionEffects, ResolveDependentActiveEffectIdsInput, ResolvedFinalHpSourcedDamageBonus,
  ResolvedMatchedActionAdditiveDamageTerm,
  ResolveSelfAutomaticEquipmentEffectsInput
} from "./types.js"

interface EligibleActionEffect {
  readonly effect: CombatActionEffect
  readonly source: CharacterBuild
}


interface EligibleStatActionEffect {
  readonly effect: CombatActionStatEffect
  readonly source: CharacterBuild
}

function rejectObservedEffect(effect: CombatActionEffect, input: ResolveCombatActionEffectCandidatesInput,
  reason: string, status: "condition_unmet" | "metric_irrelevant" = "condition_unmet"): [] {
  input.constellationObserver?.effect(effect.id, input.primary.buildId, status, reason)
  return []
}

function listPartyEffects(input: {
  primary: CharacterBuild; teammates?: readonly CharacterBuild[]; activeEffectIds?: readonly string[]
}) {
  return listCombatActionEffectsForSources([input.primary, ...(input.teammates ?? [])].map((build) => ({
    characterId: build.characterId, weaponId: build.weapon.weaponId,
    artifactSetIds: Object.keys(getArtifactSetCounts(build))
  })), input.activeEffectIds)
}

/**
 * Materializes typed current-action effects without inferring cast order, duration, or a full rotation.
 *
 * Energy-recharge contributors resolve first so an Emblem four-piece bonus reads the final action ER.
 */
export function resolveCombatActionEffects(input: ResolveCombatActionEffectsInput): ResolvedCombatActionEffects {
  return resolveCombatActionEffectsForCandidates(input, listPartyEffects(input))
}

export { resolveDependentActiveEffectIds } from "./dependent-effects.js"

/**
 * Resolves global and element-compatible stat effects for one independently owned additional damage event.
 *
 * Character-owned events may declare their own attack kind and talent slot. Those explicit identities participate
 * in the normal effect-filter pipeline, while an untyped equipment proc keeps the historical independent-hit
 * behavior and does not inherit the triggering action's categories. Action-ID filters never transfer implicitly.
 */
export function resolveAdditionalDamageEventEffects(
  input: ResolveAdditionalDamageEventEffectsInput
): ResolvedCombatActionEffects {
  const event = input.additionalDamageEvent
  const candidates = listPartyEffects(input).filter((effect) =>
    isCombatActionEffectCompatibleWithAdditionalDamageEvent(effect, event)
  )
  const action = createAdditionalDamageEventAction(input.action, event)
  return resolveCombatActionEffectsForCandidates(
    { ...input, action, effectiveElements: [event.element] },
    candidates
  )
}

function createAdditionalDamageEventAction(
  action: CombatActionMetadata,
  event: ResolvedAdditionalDamageEvent
): CombatActionMetadata {
  if (event.attackKind === undefined && event.talentSlot === undefined) return action
  const { attackKind: _triggeringAttackKind, ...actionWithoutAttackKind } = action
  return {
    ...actionWithoutAttackKind,
    ...(event.attackKind === undefined ? {} : { attackKind: event.attackKind }),
    talentSlot: event.talentSlot ?? "constellation"
  }
}

/**
 * Resolves automatic equipment effects and optional fixed maximum-reachable stats owned by a metric source itself.
 *
 * Party-owned effects and conversions requiring another source snapshot remain excluded. Standalone support may pass
 * selected own-character stat snapshots. Character stats are opt-in because declared damage scenarios already
 * apply them through the main current-action effect pipeline. Enemy-count conditions require explicit source context.
 */
export function resolveSelfAutomaticEquipmentEffects(
  input: ResolveSelfAutomaticEquipmentEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      (isSelfAutomaticEquipmentEffect(effect) &&
        !(input.excludePreparedWeaponChoiceStats && isSelfPreparedWeaponChoiceStatEffect(effect))) ||
      (input.includeMaximumReachableCharacterStatEffects === true &&
        isSelfMaximumReachableCharacterStatEffect(effect, input.primary, input.activeEffectIds?.includes(effect.id),
          input.constellationObserver))
  )
  const candidateInput: ResolveCombatActionEffectCandidatesInput = {
    action: input.action,
    ...(input.constellationObserver ? { constellationObserver: input.constellationObserver } : {}),
    ...(input.resolvedActionParameters ? { resolvedActionParameters: input.resolvedActionParameters } : {}),
    targetFrozen: input.fieldContext?.targetFrozen ?? false,
    ...(input.fieldContext === undefined ? {} : { fieldContext: input.fieldContext }),
    activeEffectIds: input.activeEffectIds ?? [],
    ...(input.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: input.activeEffectSourceBuildIds } : {}),
    baseEnergyRecharge: input.baseEnergyRecharge,
    ...(input.gameData === undefined ? {} : { gameData: input.gameData }),
    ...(input.enemyCount === undefined ? {} : { enemyCount: input.enemyCount }),
    ...(input.primaryElement === undefined ? {} : { primaryElement: input.primaryElement }),
    ...(input.primaryDifferentElementTeammateCount === undefined
      ? {}
      : { primaryDifferentElementTeammateCount: input.primaryDifferentElementTeammateCount }),
    ...(input.primarySameElementTeammateCount === undefined
      ? {}
      : { primarySameElementTeammateCount: input.primarySameElementTeammateCount }),
    ...(input.teamUniqueElementCount === undefined ? {} : { teamUniqueElementCount: input.teamUniqueElementCount }),
    primary: input.primary,
    teammates: input.teammates ?? []
  }
  const activeEffectIds = [...new Set([...selectSelfMaximumReachableCharacterEffectIds(candidates, candidateInput),
    ...(input.activeEffectIds ?? []).filter((id) => candidates.some((effect) => effect.id === id))])]
  const activeEffectSourceBuildIds = Object.fromEntries(Object.entries(input.activeEffectSourceBuildIds ?? {})
    .filter(([id]) => activeEffectIds.includes(id)))
  return resolveCombatActionEffectsForCandidates({ ...candidateInput, activeEffectIds, activeEffectSourceBuildIds }, candidates)
}

/** Resolves non-recursive character HP, including selected self states and qualified party contributions. */
export function resolveSourceCharacterHpEffects(
  input: ResolveSelfAutomaticEquipmentEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      (effect.target === "hpFlat" || effect.target === "hpPercent") && effect.source.kind === "character" &&
      (isSelfMaximumReachableCharacterStatEffect(effect, input.primary, input.activeEffectIds?.includes(effect.id),
        input.constellationObserver) ||
        (effect.source.characterId !== input.primary.characterId &&
          ["fixed", "refinement_table", "talent_parameter"].includes(effect.value.kind)))
  )
  const candidateInput: ResolveCombatActionEffectCandidatesInput = {
    constellationObserver: input.constellationObserver,
    action: input.action,
    ...(input.resolvedActionParameters ? { resolvedActionParameters: input.resolvedActionParameters } : {}),
    ...(input.fieldContext === undefined ? {} : { fieldContext: input.fieldContext }),
    activeEffectIds: input.activeEffectIds ?? [],
    ...(input.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: input.activeEffectSourceBuildIds } : {}),
    baseEnergyRecharge: input.baseEnergyRecharge,
    ...(input.gameData === undefined ? {} : { gameData: input.gameData }),
    ...(input.enemyCount === undefined ? {} : { enemyCount: input.enemyCount }),
    ...(input.primaryElement === undefined ? {} : { primaryElement: input.primaryElement }),
    ...(input.primaryDifferentElementTeammateCount === undefined
      ? {}
      : { primaryDifferentElementTeammateCount: input.primaryDifferentElementTeammateCount }),
    ...(input.primarySameElementTeammateCount === undefined
      ? {}
      : { primarySameElementTeammateCount: input.primarySameElementTeammateCount }),
    ...(input.teamUniqueElementCount === undefined ? {} : { teamUniqueElementCount: input.teamUniqueElementCount }),
    primary: input.primary,
    teammates: input.teammates ?? []
  }
  const selfCandidates = candidates.filter(effect => effect.source.kind === "character" &&
    effect.source.characterId === input.primary.characterId)
  const activeEffectIds = [...new Set([...selectSelfMaximumReachableCharacterEffectIds(selfCandidates, candidateInput),
    ...(input.activeEffectIds ?? []).filter(id => candidates.some(effect => effect.id === id))])]
  const activeEffectSourceBuildIds = Object.fromEntries(Object.entries(input.activeEffectSourceBuildIds ?? {})
    .filter(([id]) => activeEffectIds.includes(id)))
  return resolveCombatActionEffectsForCandidates({ ...candidateInput, activeEffectIds, activeEffectSourceBuildIds }, candidates)
}

/**
 * Resolves selected maximum-reachable direct stat effects owned by the current source's own weapon or artifact set.
 *
 * The caller supplies IDs selected in a source-centric maximum-reachable scenario. Party-owned equipment effects and
 * effects that explicitly target another recipient are excluded, so a support source cannot inherit a teammate's
 * temporary team buff while its final stat snapshot is assembled.
 */
export function resolveSelfMaximumReachableEquipmentStatEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      isSelfMaximumReachableEquipmentStatEffect(effect) &&
      isSelfMaximumReachableEquipmentStatEffectCompatibleWithSource(effect, input.primary)
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Resolves character DEF and selected snapshots; automatic self equipment is assembled separately. */
export function resolveCombatActionDefenseEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      !isSelfMaximumReachableEquipmentStatEffect(effect) &&
      (effect.activation !== "automatic" || effect.source.kind === "character" ||
        isAutomaticPartyEquipmentStatEffect(effect)) &&
      (effect.target === "defenseFlat" || effect.target === "defensePercent") &&
      (effect.source.kind !== "character" ||
        ["fixed", "refinement_table", "talent_parameter", "source_base_attack", "final_hp"].includes(effect.value.kind))
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Resolves selected and non-recursive automatic character ATK before final-stat conversions. */
export function resolveCombatActionAttackEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      (effect.target === "attackPercent" || effect.target === "baseAttackFlat" || effect.target === "flatAttack") &&
      effect.statResolutionStage !== "post_source_attack_share" &&
      (effect.source.kind !== "character" ||
        ["fixed", "refinement_table", "talent_parameter", "source_base_attack", "final_hp"].includes(effect.value.kind)) &&
      !isSelfMaximumReachableEquipmentStatEffect(effect) &&
      (effect.activation !== "automatic" || isAutomaticPartyEquipmentStatEffect(effect) ||
        effect.source.kind === "character")
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Includes prepared party stats in source conversion inputs, without counting self equipment twice. */
function isAutomaticPartyEquipmentStatEffect(effect: CombatActionEffect): boolean {
  return effect.activation === "automatic" && effect.lifecycle !== undefined &&
    effect.source.kind !== "character" && effect.source.holder === "party_member"
}

/** Resolves only elemental-mastery effects while assembling a source build's final mastery snapshot. */
export function resolveCombatActionElementalMasteryEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      (effect.target === "elementalMastery" &&
        effect.value.kind !== "final_elemental_mastery" &&
        effect.value.kind !== "source_final_defense") ||
      effect.target === "sourceFinalHpToElementalMastery"
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Resolves non-circular character-owned Elemental Mastery effects for one source-stat snapshot. */
export function resolveCombatActionCharacterElementalMasteryEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) =>
      effect.source.kind === "character" &&
      ((effect.target === "elementalMastery" &&
        effect.value.kind !== "final_elemental_mastery" &&
        (effect.value.kind !== "source_final_defense" || input.sourceFinalDefenseByBuildId !== undefined)) ||
        effect.target === "sourceFinalHpToElementalMastery")
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Resolves non-recursive party equipment EM separately from source-owned equipment stacks. */
export function resolveCombatActionPartyEquipmentElementalMasteryEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) => effect.source.kind !== "character" && effect.source.holder === "party_member" &&
      ((effect.target === "elementalMastery" && effect.value.kind !== "final_elemental_mastery" &&
        effect.value.kind !== "source_final_defense") || effect.target === "sourceFinalHpToElementalMastery")
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

/** Resolves Elemental Mastery shares from a pre-share source snapshot, preventing recursive self-amplification. */
export function resolveCombatActionFinalElementalMasteryShareEffects(
  input: ResolveCombatActionEffectsInput
): ResolvedCombatActionEffects {
  const candidates = listPartyEffects(input).filter(
    (effect) => effect.target === "elementalMastery" && effect.value.kind === "final_elemental_mastery"
  )
  return resolveCombatActionEffectsForCandidates(input, candidates)
}

export {
  listSelectedSourceAttackSnapshotActivationEffectIds,
  listSelectedSourceAttackSnapshotEffectIds,
  listSelectedSourceDefenseSnapshotActivationEffectIds,
  listSelectedSourceDefenseSnapshotEffectIds
} from "./source-selection.js"
export type {
  SourceAttackSnapshotSelectionInput,
  SourceDefenseSnapshotSelectionInput,
  SourceStatSnapshotSelectionInput
} from "./source-selection.js"

/** Evaluates preparation and recipient eligibility only. The caller owns the declared damage/metric scope. */
export function selectEligibleActionEffects(
  input: ResolveCombatActionEffectCandidatesInput,
  candidates: readonly CombatActionEffect[]
): readonly EligibleActionEffect[] {
  const eligibleCandidates = candidates.flatMap(effect => resolveEligibleActionEffect(effect, input))
  const priorities = new Map<string, { score: number; variant: string }>()
  for (const { effect, source } of eligibleCandidates) {
    const exclusive = effect.exclusivity
    if (exclusive?.automaticPriority === undefined || effect.activation !== "automatic") continue
    const score = exclusive.automaticPriority === "refinement" ? source.weapon.refinement : exclusive.automaticPriority
    const current = priorities.get(exclusive.group)
    if (!current || score > current.score || (score === current.score && exclusive.variant < current.variant)) {
      priorities.set(exclusive.group, { score, variant: exclusive.variant })
    }
  }
  return eligibleCandidates.filter(({ effect }) => {
    const selected = effect.exclusivity?.automaticPriority === undefined || effect.activation !== "automatic" ||
      effect.exclusivity.variant === priorities.get(effect.exclusivity.group)?.variant
    if (!selected) rejectObservedEffect(effect, input, "本档已被同组自动互斥效果替代，不重复叠加。")
    return selected
  })
}

/** Resolves an explicitly supplied effect registry for isolated coverage and integration verification. */
export function resolveCombatActionEffectsForCandidates(
  input: ResolveCombatActionEffectCandidatesInput,
  candidates: readonly CombatActionEffect[]
): ResolvedCombatActionEffects {
  assertActiveEffectSourceSelections(input)
  assertSelectedActiveEffectExclusivity(input.activeEffectIds)
  const recipientWeaponType = weaponInventory.find((weapon) => weapon.id === input.primary.weapon.weaponId)?.weaponType
  // Explicit candidate declarations can override maintained IDs in isolated integration callers.
  const definitions = new Map(candidates.map((effect) => [effect.id, effect]))
  const qualifiedParents: CombatActionEffect[] = []
  const hasQualifiedDependencies = (
    effect: CombatActionEffect,
    context = input,
    visiting = new Set<string>()
  ): boolean => {
    if (visiting.has(effect.id)) return false
    const next = new Set(visiting).add(effect.id)
    return effect.requiredActiveEffectIds?.every((id) => {
      if (!context.activeEffectIds.includes(id)) return false
      const parent = definitions.get(id) ?? getCombatActionEffectDefinition(id)
      // Legacy field-state IDs have no stat declaration; source eligibility is checked by their dependent effects.
      if (!parent) return true
      const sourceSnapshotParent = parent.value.kind === "source_final_attack" &&
        parent.value.sourceAttackSnapshotEffectIds?.includes(effect.id) === true
      const parentContext = sourceSnapshotParent ? resolveSourceSnapshotParentRecipient(context) : context
      if (!parentContext || !hasQualifiedDependencies(parent, parentContext, next)) return false
      const eligibleParents = resolveEligibleActionEffect(parent, { ...parentContext, constellationObserver: undefined })
      if (!eligibleParents.some(({ source }) => !sourceSnapshotParent || source.buildId === context.primary.buildId)) {
        return false
      }
      qualifiedParents.push(parent)
      return true
    }) ?? true
  }
  const eligibleCandidates = candidates
    .filter((effect) => {
      const window = effect.hitConsumption
      if (!window || input.candidateEventIndex === undefined) return true
      if ((input.candidateHitIndex ?? 0) > 0) return false
      const events = input.action.timeline?.damageEvents
      // Multiple default parts do not provide proof of simultaneous hits.
      if (!events) return input.candidateEventIndex === 0
      const target = events.find((event) => event.id === input.candidateEventId)
      if (!target) return false
      let preparedAt: number | undefined
      for (const event of [...events].sort((a, b) => a.at - b.at)) {
        if (event.hitCount === 0 || (input.candidateTimelineEventIds && !input.candidateTimelineEventIds.includes(event.id))) continue
        if (event.specialReaction || event.stellarSwirlReaction ||
          (event.minimumSourceConstellation !== undefined && input.primary.constellation < event.minimumSourceConstellation) ||
          (event.maximumSourceConstellation !== undefined && input.primary.constellation > event.maximumSourceConstellation)) continue
        if (preparedAt === undefined || (window.retriggerAfterSeconds !== undefined &&
          event.at - preparedAt >= window.retriggerAfterSeconds)) preparedAt = event.at
        if (event.id === target.id) return event.at - preparedAt < window.clearAfterSeconds
      }
      return false
    })
    .filter((effect) => {
      const qualified = hasQualifiedDependencies(effect)
      if (!qualified) rejectObservedEffect(effect, input, "所需领域、前置效果或其来源资格不满足。")
      return qualified
    })
    .filter((effect) => {
      const applicable = isCombatActionEffectApplicable(
        effect,
        input.action,
        input.effectiveElements,
        recipientWeaponType,
        input.candidateAmplifyingReactionKinds,
        input.candidateReactionKinds,
        input.candidateSpecialReactionKinds,
        input.candidateEventId,
        input.candidateDamagePartId
      )
      if (!applicable) rejectObservedEffect(effect, input, "本次动作、伤害类别、元素或反应不在效果适用范围。", "metric_irrelevant")
      return applicable
    })
  const eligibleEffects = selectEligibleActionEffects(input, eligibleCandidates)
  assertExclusiveActionEffectsAreCompatible([
    ...qualifiedParents.filter((effect) => !effect.weaponChoice),
    ...eligibleEffects.flatMap(({ effect }) => effect.weaponChoice ? [] : [effect])
  ])
  const additionalDamageEvents = eligibleEffects.flatMap(({ effect, source }) =>
    effect.target === "additionalDamageEvent" ? [resolveAdditionalDamageEvent(effect, source, input)] : []
  )
  const matchedActionAdditiveDamageTerms = eligibleEffects.flatMap(({ effect, source }) =>
    effect.target === "matchedActionAdditiveDamageTerm"
      ? [resolveMatchedActionAdditiveDamageTerm(effect, source, input)]
      : []
  )
  const additionalDamageEventsById = new Map(additionalDamageEvents.map((event) => [event.id, event]))
  const matchedActionTermsById = new Map(matchedActionAdditiveDamageTerms.map((term) => [term.id, term]))
  const statEffects = eligibleEffects.filter(isEligibleStatActionEffect)
  const energyRechargeEffects = statEffects.filter(({ effect }) => effect.target === "energyRecharge")
  const energyRechargeValues = new Map<string, number>()
  for (const { effect, source } of energyRechargeEffects) {
    energyRechargeValues.set(effect.id, resolveEffectValue(effect, input, input.baseEnergyRecharge, source))
  }
  const finalEnergyRecharge = input.baseEnergyRecharge + sumValues(energyRechargeValues.values())
  const appliedEffects: AppliedCombatActionEffect[] = eligibleEffects.map(({ effect, source }) => {
    const finalHpMaximumValue = resolveFinalHpMaximumValue(effect, source)
    const scalingSnapshot = resolveSpecialReactionBaseDamageScalingSnapshot(effect, input, source)
    return {
      ...(effect.target !== "additionalDamageEvent" &&
      effect.target !== "matchedActionAdditiveDamageTerm" &&
      effect.actionParameterId !== undefined
        ? { actionParameterId: effect.actionParameterId }
        : {}),
      id: effect.id,
      label: effect.label,
      sourceId: source.buildId,
      target:
        effect.target === "sourceFinalHpToElementalMastery"
          ? "elementalMastery"
          : effect.target === "sourceFinalElementalMasteryToFlatAttack"
            ? "flatAttack"
            : effect.target === "sourceFinalElementalMasteryToEnergyRecharge"
              ? "energyRecharge"
              : effect.target === "sourceFinalDefenseToDamageBonus"
                ? "damageBonus"
                : effect.target === "sourceFinalAttackToDamageBonus"
                  ? "damageBonus"
                : effect.target,
      ...(finalHpMaximumValue === undefined ? {} : { finalHpMaximumValue }),
      ...(effect.target === "matchedActionAdditiveDamageTerm" ? { scalingStat: effect.value.scalingStat } : {}),
      ...(scalingSnapshot === undefined ? {} : scalingSnapshot),
      ...(effect.targetFilter === undefined ? {} : { targetFilter: effect.targetFilter }),
      value:
        effect.target === "additionalDamageEvent"
          ? resolveExpectedAdditionalDamageEventCoefficient(additionalDamageEventsById.get(effect.id), effect.id)
          : effect.target === "matchedActionAdditiveDamageTerm"
            ? resolveMatchedActionAdditiveDamageTermCoefficient(matchedActionTermsById.get(effect.id), effect.id)
            : energyRechargeValues.get(effect.id) ?? resolveEffectValue(effect, input, finalEnergyRecharge, source)
    }
  })
  const levelSources = eligibleEffects.flatMap(({ effect, source }) => resolveEffectTalentLevelSources(effect, input, source))
  const uniqueLevelSources = new Map(levelSources.map((entry) => [`${entry.id}:${entry.sourceId}`, entry]))
  appliedEffects.push(...uniqueLevelSources.values())
  const finalHpToDamageBonuses = listFinalHpSourcedDamageBonuses(appliedEffects, "finalHpToDamageBonus")
  const finalHpToOwnElementDamageBonuses = listFinalHpSourcedDamageBonuses(
    appliedEffects,
    "finalHpToOwnElementDamageBonus"
  )
  return {
    additionalDamageEvents,
    appliedEffects,
    attackPercent: sumEffectTarget(appliedEffects, "attackPercent"),
    baseAttackFlat: sumEffectTarget(appliedEffects, "baseAttackFlat"),
    baseDamageFlat: sumEffectTarget(appliedEffects, "baseDamageFlat"),
    baseDamageFlatHitQuotas: statEffects.flatMap(({ effect, source }) => {
      if (effect.target !== "baseDamageFlat" || !effect.hitQuota) return []
      const { count, groupId, nonConsuming } = effect.hitQuota
      const attackKind = input.action.attackKind ?? (input.action.talentSlot === "normal" ? "normal" : undefined)
      return [{ count, groupId: groupId ?? effect.id, effectId: effect.id, sourceId: source.buildId,
        value: appliedEffects.find(entry => entry.id === effect.id && entry.sourceId === source.buildId)!.value,
        consumes: !(nonConsuming && source.constellation >= nonConsuming.minimumSourceConstellation &&
          attackKind !== undefined && nonConsuming.attackKinds.includes(attackKind)) }]
    }),
    flatAttack: sumEffectTarget(appliedEffects, "flatAttack"),
    critDamage: sumEffectTarget(appliedEffects, "critDamage"),
    critRate: sumEffectTarget(appliedEffects, "critRate"),
    damageBonus: sumEffectTarget(appliedEffects, "damageBonus"),
    amplifyingReactionBonus: sumEffectTarget(appliedEffects, "amplifyingReactionBonus"),
    reactionDamageBonus: sumEffectTarget(appliedEffects, "reactionDamageBonus"),
    transformativeReactionFlatDamageAddition: sumEffectTarget(appliedEffects, "transformativeReactionFlatDamageAddition"),
    transformativeReactionCritRate: sumEffectTarget(appliedEffects, "transformativeReactionCritRate"),
    transformativeReactionCritDamage: sumEffectTarget(appliedEffects, "transformativeReactionCritDamage"),
    specialReactionDamageBonus: sumEffectTarget(appliedEffects, "specialReactionDamageBonus"),
    specialReactionBaseDamageFlat: sumEffectTarget(appliedEffects, "specialReactionBaseDamageFlat"),
    specialReactionBaseDamageMultiplier: sumEffectTarget(appliedEffects, "specialReactionBaseDamageMultiplier"),
    specialReactionBaseDamageBonus: sumEffectTarget(appliedEffects, "specialReactionBaseDamageBonus"),
    specialReactionFlatDamageAddition: sumEffectTarget(appliedEffects, "specialReactionFlatDamageAddition"),
    specialReactionElevation: sumEffectTarget(appliedEffects, "specialReactionElevation"),
    defenseFlat: sumEffectTarget(appliedEffects, "defenseFlat"),
    defensePercent: sumEffectTarget(appliedEffects, "defensePercent"),
    enemyDefenseIgnore: sumEffectTarget(appliedEffects, "enemyDefenseIgnore"),
    enemyDefenseReduction: sumEffectTarget(appliedEffects, "enemyDefenseReduction"),
    enemyResistanceReduction: sumEffectTarget(appliedEffects, "enemyResistanceReduction"),
    energyRecharge: sumEffectTarget(appliedEffects, "energyRecharge"),
    elementalMastery: sumEffectTarget(appliedEffects, "elementalMastery"),
    healingBonus: sumEffectTarget(appliedEffects, "healingBonus"),
    finalHpToFlatAttack: sumEffectTarget(appliedEffects, "finalHpToFlatAttack"),
    finalHpToElementalMastery: sumEffectTarget(appliedEffects, "finalHpToElementalMastery"),
    finalElementalMasteryToFlatAttack: sumEffectTarget(appliedEffects, "finalElementalMasteryToFlatAttack"),
    finalHpToDamageBonuses,
    finalHpToOwnElementDamageBonuses,
    hpFlat: sumEffectTarget(appliedEffects, "hpFlat"),
    hpPercent: sumEffectTarget(appliedEffects, "hpPercent"),
    matchedActionAdditiveDamageTerms
  }
}

function resolveSpecialReactionBaseDamageScalingSnapshot(
  effect: CombatActionEffect,
  input: ResolveCombatActionEffectCandidatesInput,
  source: CharacterBuild
): { readonly scalingStat: ScalingStat; readonly scalingStatValue: number } | undefined {
  if (effect.target !== "specialReactionBaseDamageFlat") return undefined
  if (effect.value.kind === "source_final_defense") {
    const value = input.sourceFinalDefenseByBuildId?.get(source.buildId)
    return value === undefined ? undefined : { scalingStat: "defense", scalingStatValue: value }
  }
  if (effect.value.kind === "source_final_attack") {
    const snapshots = effect.value.sourceAttackSnapshot === "after_share"
      ? input.sourceAttackAfterShareByBuildId : input.sourceFinalAttackByBuildId
    const value = snapshots?.get(source.buildId)
    return value === undefined ? undefined : { scalingStat: "attack", scalingStatValue: value }
  }
  if (effect.value.kind === "final_elemental_mastery") {
    const value = input.sourceFinalElementalMasteryByBuildId?.get(source.buildId)
    return value === undefined ? undefined : { scalingStat: "elementalMastery", scalingStatValue: value }
  }
  if (effect.value.kind === "final_hp") {
    const value = input.sourceFinalHpByBuildId?.get(source.buildId)
    return value === undefined ? undefined : { scalingStat: "hp", scalingStatValue: value }
  }
  return undefined
}

function isSelfAutomaticEquipmentEffect(effect: CombatActionEffect): boolean {
  if (!isCombatActionStatEffect(effect)) return false
  if ((effect.activation !== "automatic" && !effect.weaponChoice) || effect.value.kind === "team_burst_energy_cost") {
    return false
  }
  // Initial source panels must not read a final source map that is assembled only afterward.
  // These conversions remain in the final recipient pass, including automatic weapon effects.
  if (effect.target.startsWith("sourceFinal")) return false
  if (effect.source.kind === "weapon") return effect.source.holder !== "party_member"
  return effect.source.kind === "artifact_set" && effect.source.holder !== "party_member"
}

/** Ranks mutually exclusive maximum-reachable variants by explicit stack/state strength and declaration order. */
export function getMaximumReachableEffectPriority(effect: CombatActionEffect, declarationIndex: number): number {
  const variant = effect.exclusivity?.variant ?? ""
  const numericValues = [...variant.matchAll(/\d+/g)].map((match) => Number(match[0]))
  const numericPriority = numericValues.length > 0 ? Math.max(...numericValues) * 1000 : 0
  const namedPriority = /full|both|maximum|with-shield|three-stack/.test(variant) ? 100_000 : 0
  return namedPriority + numericPriority + declarationIndex
}

function selectSelfMaximumReachableCharacterEffectIds(
  candidates: readonly CombatActionEffect[],
  input: ResolveCombatActionEffectCandidatesInput
): readonly string[] {
  const eligible = candidates.flatMap((effect, declarationIndex) => {
    if (effect.source.kind !== "character" || effect.activation !== "maximum_reachable") return []
    if (effect.source.minimumSourceAscension !== undefined && input.primary.ascension < effect.source.minimumSourceAscension) {
      return []
    }
    if (
      effect.source.minimumSourceConstellation !== undefined &&
      input.primary.constellation < effect.source.minimumSourceConstellation
    ) return []
    if (!matchesEffectCondition(effect, input)) return []
    return [{ declarationIndex, effect }]
  })
  const bestByGroup = new Map<string, (typeof eligible)[number]>()
  const selectedIds = new Set<string>()
  for (const candidate of eligible) {
    const group = candidate.effect.exclusivity?.group
    if (!group) {
      selectedIds.add(candidate.effect.id)
      continue
    }
    const current = bestByGroup.get(group)
    if (
      !current ||
      getMaximumReachableEffectPriority(candidate.effect, candidate.declarationIndex) >
        getMaximumReachableEffectPriority(current.effect, current.declarationIndex)
    ) bestByGroup.set(group, candidate)
  }
  for (const candidate of eligible) {
    const group = candidate.effect.exclusivity?.group
    if (!group) continue
    const selectedVariant = bestByGroup.get(group)?.effect.exclusivity?.variant
    if (selectedVariant === candidate.effect.exclusivity?.variant) selectedIds.add(candidate.effect.id)
  }
  return [...selectedIds]
}

function isSelfMaximumReachableCharacterStatEffect(
  effect: CombatActionEffect, source: CharacterBuild, selected = false,
  observer?: ResolveSelfAutomaticEquipmentEffectsInput["constellationObserver"]
): boolean {
  if (!isCombatActionStatEffect(effect)) return false
  if (
    effect.source.kind !== "character" ||
    effect.source.characterId !== source.characterId ||
    (effect.source.travelerElement !== undefined &&
      (source.variant?.kind !== "traveler" || source.variant.element !== effect.source.travelerElement))
  ) return false
  if (effect.targetFilter?.recipientSourceRelation === "not_source") {
    observer?.effect(effect.id, source.buildId, "metric_irrelevant",
      "原来源属性筛选排除了只给其他队友的效果；它不改变本人的来源属性。", effect.target)
    return false
  }
  if (!(["fixed", "refinement_table", "talent_parameter", "team_region_count", "qualified_provider_count_lookup", "action_parameter_lookup"].includes(effect.value.kind) ||
    (effect.value.kind === "final_hp" && ["finalHpToFlatAttack", "finalHpToElementalMastery"].includes(effect.target)))) return false
  if (![
    "attackPercent",
    "baseAttackFlat",
    "critDamage",
    "critRate",
    "defenseFlat",
    "defensePercent",
    "elementalMastery",
    "energyRecharge",
    "finalHpToFlatAttack",
    "finalHpToElementalMastery",
    "flatAttack",
    "healingBonus",
    "hpFlat",
    "hpPercent"
  ].includes(effect.target)) return false
  if (effect.activation !== "maximum_reachable" && effect.activation !== "automatic" && !selected) {
    // Retain the original source-panel rejection, not a new activation decision or a guessed historical state.
    observer?.effect(effect.id, source.buildId, "condition_unmet",
      "原来源属性筛选未启用这项显式状态；不将未准备的属性加成计入本次来源。", effect.target)
    return false
  }
  return true
}

function isSelfMaximumReachableEquipmentStatEffect(effect: CombatActionEffect): boolean {
  if (
    effect.activation !== "active" &&
    effect.activation !== "maximum_reachable"
  ) {
    return false
  }
  const source = effect.source
  if (source.kind === "character" || source.holder === "party_member") return false
  if (effect.targetFilter?.recipientSourceRelation === "not_source") return false
  return (
    effect.target === "attackPercent" ||
    effect.target === "defenseFlat" ||
    effect.target === "defensePercent" ||
    effect.target === "flatAttack" ||
    effect.target === "hpFlat" ||
    effect.target === "hpPercent" ||
    effect.target === "elementalMastery"
  )
}

/** These self-owned direct stats have one owner in source panels: the prepared-equipment map. */
function isSelfPreparedWeaponChoiceStatEffect(effect: CombatActionEffect): boolean {
  return effect.weaponChoice !== undefined && isSelfMaximumReachableEquipmentStatEffect(effect)
}

/** Keeps a source-only equipment snapshot from inheriting a passive restricted to another character. */
function isSelfMaximumReachableEquipmentStatEffectCompatibleWithSource(
  effect: CombatActionEffect,
  source: CharacterBuild
): boolean {
  const recipientCharacterIds = effect.targetFilter?.recipientCharacterIds
  return recipientCharacterIds === undefined || recipientCharacterIds.includes(source.characterId)
}

interface ExclusiveActionEffect {
  readonly exclusivity?: CombatActionEffect["exclusivity"]
  readonly label: string
}

function assertSelectedActiveEffectExclusivity(activeEffectIds: readonly string[]): void {
  const selectedActiveEffects = activeEffectIds.flatMap((effectId) => {
    const effect = getCombatActionEffectDefinition(effectId)
    // Weapon variants are validated per source in weapon-state, not globally across different holders.
    return effect?.activation === "active" && !effect.weaponChoice ? [effect] : []
  })
  assertExclusiveActionEffectsAreCompatible(selectedActiveEffects)
}

function assertExclusiveActionEffectsAreCompatible(effects: readonly ExclusiveActionEffect[]): void {
  const variantsByGroup = new Map<string, Map<string, string>>()
  for (const effect of effects) {
    const exclusivity = effect.exclusivity
    if (!exclusivity) continue
    const variants = variantsByGroup.get(exclusivity.group) ?? new Map<string, string>()
    variants.set(exclusivity.variant, effect.label)
    variantsByGroup.set(exclusivity.group, variants)
  }
  for (const [group, variants] of variantsByGroup) {
    if (variants.size <= 1) continue
    throw new AnalysisInputError("invalid_effect_selection", `Selected ${group} effects cannot stack: ${[...variants.values()].join(", ")}`)
  }
}

function isEligibleStatActionEffect(effect: EligibleActionEffect): effect is EligibleStatActionEffect {
  return isCombatActionStatEffect(effect.effect)
}

function isCombatActionStatEffect(effect: CombatActionEffect): effect is CombatActionStatEffect {
  return effect.target !== "additionalDamageEvent" && effect.target !== "matchedActionAdditiveDamageTerm"
}

function isCombatActionEffectCompatibleWithAdditionalDamageEvent(
  effect: CombatActionEffect,
  event: ResolvedAdditionalDamageEvent
): boolean {
  if (
    effect.target === "additionalDamageEvent" ||
    effect.target === "amplifyingReactionBonus" ||
    effect.target === "reactionDamageBonus" ||
    effect.target === "transformativeReactionFlatDamageAddition" ||
    effect.target === "transformativeReactionCritRate" ||
    effect.target === "transformativeReactionCritDamage" ||
    effect.target === "specialReactionDamageBonus" ||
    effect.target === "specialReactionBaseDamageFlat" ||
    effect.target === "specialReactionBaseDamageMultiplier" ||
    effect.target === "specialReactionBaseDamageBonus" ||
    effect.target === "specialReactionFlatDamageAddition" ||
    effect.target === "specialReactionElevation"
  ) {
    return false
  }
  const filter = effect.targetFilter
  return (
    !filter ||
    ((!filter.actionIds || event.inheritedActionEffectIds?.includes(effect.id) === true) &&
      !filter.plungeImpactOnly &&
      !filter.amplifyingReactionKinds &&
      !filter.reactionKinds &&
      (!filter.attackKinds || event.attackKind !== undefined) &&
      (!filter.talentSlots || event.talentSlot !== undefined))
  )
}

/** Qualifies the parent share for its original recipient, without changing the snapshot owner's field presence. */
function resolveSourceSnapshotParentRecipient(
  input: ResolveCombatActionEffectCandidatesInput
): ResolveCombatActionEffectCandidatesInput | undefined {
  const ownerId = input.actionOwnerBuildId ?? input.fieldContext?.actionOwnerBuildId
  if (ownerId === input.primary.buildId) return input
  const recipient = input.teammates.find((build) => build.buildId === ownerId)
  if (!recipient) return undefined
  const teammates = [input.primary, ...input.teammates].filter((build) => build.buildId !== recipient.buildId)
  // Source-relative identity hints must not follow the source into the parent's recipient context.
  const { primaryElement: _sourceElement, primaryDifferentElementTeammateCount: _sourceDifferentCount,
    primarySameElementTeammateCount: _sourceSameCount, ...context } = input
  const element = input.gameData ? resolveBuildElement(recipient, input.gameData) : null
  const differentCount = input.gameData
    ? resolvePrimaryDifferentElementTeammateCount(recipient, teammates, input.gameData) : null
  const sameCount = input.gameData
    ? resolvePrimarySameElementTeammateCount(recipient, teammates, input.gameData) : null
  return { ...context, primary: recipient, teammates,
    ...(element === null ? {} : { primaryElement: element }),
    ...(differentCount === null ? {} : { primaryDifferentElementTeammateCount: differentCount }),
    ...(sameCount === null ? {} : { primarySameElementTeammateCount: sameCount }) }
}

function resolveEligibleActionEffect(
  effect: CombatActionEffect,
  input: ResolveCombatActionEffectCandidatesInput
): readonly EligibleActionEffect[] {
  const fieldContext = input.fieldContext ?? {
    actionOwnerBuildId: input.actionOwnerBuildId ?? input.primary.buildId,
    ...(input.action.statCaptureFieldPresence ? { actionOwnerStatCaptureFieldPresence: input.action.statCaptureFieldPresence } : {}),
    ...(input.action.snapshotStats ? { actionOwnerSnapshotStats: input.action.snapshotStats } : {}),
    onFieldBuildId: input.action.fieldPresence === "off_field" ? null : input.actionOwnerBuildId ?? input.primary.buildId
  }
  if (effect.requiresRecipientOnField &&
    !canReceiveOnFieldStatEffect(fieldContext, input.primary.buildId, effect.recipientSnapshotStat)) {
    return rejectObservedEffect(effect, input, "受益者不是真实前台，也没有此属性的合法施放快照。")
  }
  if (!hasRequiredActiveEffects(effect, input.activeEffectIds)) return rejectObservedEffect(effect, input, "所需前置效果未选择。")
  if (
    effect.deterministicSnapshotActivation !== undefined &&
    !isCombatActionEffectDeterministicallyActive(effect, input.action)
  ) {
    return rejectObservedEffect(effect, input, "本次动作不满足已声明的准备条件。")
  }
  if (!matchesEffectCondition(effect, input)) return rejectObservedEffect(effect, input, "已声明的队伍或动作条件不满足。")
  if (effect.targetFilter?.recipientNativeElements) {
    const element = input.primaryElement ?? (input.gameData ? resolveBuildElement(input.primary, input.gameData) : undefined)
    if (!element || element === "physical" || !effect.targetFilter.recipientNativeElements.includes(element)) {
      return rejectObservedEffect(effect, input, "当前受益角色的元素不在适用范围。", "metric_irrelevant")
    }
  }
  if (effect.target === "finalHpToOwnElementDamageBonus") {
    const effectiveElements = input.effectiveElements ?? [input.action.element]
    if (input.primaryElement === undefined || !effectiveElements.some((element) => element === input.primaryElement)) {
      return rejectObservedEffect(effect, input, "本次伤害不是角色对应元素。", "metric_irrelevant")
    }
  }
  const isSelectedActiveEffect = input.activeEffectIds.includes(effect.id)
  const hasQualifiedDefault = effect.lifecycle?.kind === "conditional" &&
    effect.lifecycle.preparation === "qualified_or_selected"
  if (effect.activation !== "automatic" && !isSelectedActiveEffect && !hasQualifiedDefault && !effect.weaponChoice) {
    return rejectObservedEffect(effect, input, "该效果需要选择，本次未开启。")
  }
  const selectedSourceBuildId = input.activeEffectSourceBuildIds?.[effect.id]
  const effectSource = effect.source
  const selectedTeammateSource = input.teammates.find((build) => build.buildId === selectedSourceBuildId)
  const selectedTeammateOwnsSelfEffect =
    selectedTeammateSource !== undefined &&
    (effectSource.kind === "weapon"
      ? selectedTeammateSource.weapon.weaponId === effectSource.weaponId
      : effectSource.kind === "artifact_set"
        ? countArtifactSet(selectedTeammateSource, effectSource.setId) >= effectSource.minimumPieces
        : false)
  if (
    effectSource.kind !== "character" &&
    effectSource.holder !== "party_member" &&
    selectedTeammateOwnsSelfEffect && !effect.weaponChoice
  ) {
    return []
  }
  const deduplicateQualifiedSources = (effect.source.kind === "artifact_set" || effect.source.kind === "weapon") &&
    effect.source.resolveOneMatchingPartySource === true
  const sources = resolveEffectSources(
    effect,
    input.primary,
    input.teammates,
    deduplicateQualifiedSources || effect.weaponChoice ? undefined : input.activeEffectSourceBuildIds?.[effect.id]
  )
  if (sources.length === 0) {
    if (effect.activation !== "automatic" && isSelectedActiveEffect) {
      throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effect.id} requires its source build in the configured team`)
    }
    return rejectObservedEffect(effect, input, "当前队伍没有匹配的效果来源。")
  }
  const qualified = sources.flatMap((source) => {
    const hp = effect.recipientHpRequirement
    if (hp && (hp.waivedAtSourceConstellation === undefined || source.constellation < hp.waivedAtSourceConstellation)) {
      // A reviewed cast snapshot may survive off field. Never lend it the current actor's HP.
      const fraction = fieldContext.onFieldBuildId === input.primary.buildId ? fieldContext.onFieldCurrentHpFraction : undefined
      if (!meetsHpThreshold(fraction ?? 1, hp)) return rejectObservedEffect(effect, input, hp.label)
    }
    if (effect.weaponRecipientChoice) {
      const choice = effect.weaponRecipientChoice
      const recipientId = fieldContext.weaponEffectChoices?.[source.buildId]?.[choice.group] ??
        (choice.defaultRecipient === "source" ? source.buildId : "none")
      if (recipientId !== input.primary.buildId || (choice.excludeSource && recipientId === source.buildId)) return []
    }
    const capabilityInput = { builds: [input.primary, ...input.teammates], sourceBuildId: source.buildId,
      recipientBuildId: input.primary.buildId, fieldContext, activeEffectIds: input.activeEffectIds,
      ...(input.gameData ? { gameData: input.gameData } : {}), enemyCount: input.enemyCount ?? 1 }
    if (!isWeaponChoiceSelected({
      effect, sourceBuildId: source.buildId, actionOwnerBuildId: fieldContext.actionOwnerBuildId,
      sourceCharacterId: source.characterId,
      automaticVariant: resolveWeaponAuraVariant(effect, input.action, capabilityInput,
        input.candidateAmplifyingReactionKinds, input.targetFrozen) ?? resolveAutomaticWeaponVariant(effect, capabilityInput),
      ...(fieldContext.weaponEffectChoices ? { choices: fieldContext.weaponEffectChoices[source.buildId] } : {}),
      activeEffectIds: input.activeEffectIds,
      ...(input.activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds: input.activeEffectSourceBuildIds })
    })) return []
    const lifecycle = resolveCombatEffectLifecycle({
      ...(input.constellationObserver?.effectCapabilities
        ? { observeEquipmentCapabilities: true } : {}),
      targetFrozen: input.targetFrozen ?? false,
      enemyCount: input.enemyCount ?? 1,
      ...(effect.lifecycle === undefined ? {} : { lifecycle: effect.lifecycle }),
      ...(effect.requiresSourceOnField === undefined ? {} : { requiresSourceOnField: effect.requiresSourceOnField }),
      ...(effect.requiresRecipientOnField === undefined ? {} : { requiresRecipientOnField: effect.requiresRecipientOnField }),
      ...(effect.recipientSnapshotStat === undefined ? {} : { recipientSnapshotStat: effect.recipientSnapshotStat }),
      source, recipient: input.primary, builds: [input.primary, ...input.teammates], fieldContext,
      ...(input.gameData === undefined ? {} : { gameData: input.gameData }),
      activeEffectIds: input.activeEffectIds,
      selected: isSelectedActiveEffect && (selectedSourceBuildId === undefined || selectedSourceBuildId === source.buildId),
      ...(input.activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds: input.activeEffectSourceBuildIds })
    })
    if (!lifecycle.eligible) return rejectObservedEffect(effect, input, lifecycle.reason)
    if (lifecycle.equipmentCapabilities?.length) input.constellationObserver?.effectCapabilities?.(
      effect.id, source.buildId, lifecycle.equipmentCapabilities)
    if (effect.source.kind === "character") {
      const requiredAscension = effect.source.minimumSourceAscension
      if (requiredAscension !== undefined && source.ascension < requiredAscension) {
        return rejectObservedEffect(effect, input, `来源未达到突破${requiredAscension}。`)
      }
      const requiredConstellation = effect.source.minimumSourceConstellation
      if (requiredConstellation !== undefined && source.constellation < requiredConstellation) {
        if (effect.activation !== "automatic" && isSelectedActiveEffect) {
          throw new AnalysisInputError("invalid_effect_selection",
            `Active effect ${effect.id} requires ${effect.source.characterId} constellation ${requiredConstellation}, ` +
              `but source build has constellation ${source.constellation}`
          )
        }
        return rejectObservedEffect(effect, input, `来源未解锁C${requiredConstellation}。`)
      }
    }
    const recipientSourceRelation = effect.targetFilter?.recipientSourceRelation
    if (recipientSourceRelation === "not_source" && source.buildId === input.primary.buildId) {
      return rejectObservedEffect(effect, input, "效果仅给予其他队友，不给予来源本人。", "metric_irrelevant")
    }
    if (recipientSourceRelation === "source" && source.buildId !== input.primary.buildId) {
      return rejectObservedEffect(effect, input, "效果仅给予来源本人，不给予本次受益角色。", "metric_irrelevant")
    }
    if (
      (effect.target === "finalHpToFlatAttack" ||
        effect.target === "finalHpToElementalMastery" ||
        effect.target === "finalHpToDamageBonus" ||
        effect.target === "finalHpToOwnElementDamageBonus") &&
      source.buildId !== input.primary.buildId
    ) {
      throw new Error(`Final-HP conversion ${effect.id} must be owned by the primary build`)
    }
    if (effect.target === "finalElementalMasteryToFlatAttack" && source.buildId !== input.primary.buildId) {
      throw new Error(`Final-elemental-mastery conversion ${effect.id} must be owned by the primary build`)
    }
    if (effect.target === "matchedActionAdditiveDamageTerm" && source.buildId !== input.primary.buildId) {
      throw new Error(`Same-hit additive damage ${effect.id} must be owned by the primary build`)
    }
    return [{ effect, source }]
  })
  // Eligibility precedes same-name deduplication; an ineligible wearer must not shadow a valid source.
  if (!deduplicateQualifiedSources || qualified.length < 2) return qualified
  // Refinement alone cannot rank HP/DEF/ATK-derived buffs. Compare their resolved recipient value,
  // after source snapshots exist, without recursively rebuilding any source panel.
  const strength = (entry: (typeof qualified)[number]): number =>
    isCombatActionStatEffect(entry.effect)
      ? resolveEffectValue(entry.effect, input, input.baseEnergyRecharge, entry.source)
      : 0
  return qualified.map((entry) => ({ entry, value: strength(entry) }))
    .sort((left, right) => right.value - left.value ||
      left.entry.source.buildId.localeCompare(right.entry.source.buildId))
    .slice(0, 1).map(({ entry }) => entry)
}

function hasRequiredActiveEffects(effect: CombatActionEffect, activeEffectIds: readonly string[]): boolean {
  return effect.requiredActiveEffectIds?.every((effectId) => activeEffectIds.includes(effectId)) ?? true
}

/** Resolves a self-owned flat-attack passive after every maximum-HP contribution has been assembled. */
export {
  resolveFinalElementalMasteryToFlatAttack,
  resolveFinalHpToDamageBonus,
  resolveFinalHpToElementalMastery,
  resolveFinalHpToFlatAttack,
  resolveFinalHpToOwnElementDamageBonus
} from "./stat-conversions.js"

function matchesEffectCondition(effect: CombatActionEffect, input: ResolveCombatActionEffectCandidatesInput): boolean {
  if (!effect.condition) return true
  if (effect.condition.kind === "on_field_hp_fraction") {
    const fieldContext = input.fieldContext ?? {
      actionOwnerBuildId: input.actionOwnerBuildId ?? input.primary.buildId,
      onFieldBuildId: input.action.kind === "damage" && input.action.fieldPresence !== "off_field"
        ? input.actionOwnerBuildId ?? input.primary.buildId
        : null
    }
    if (fieldContext.onFieldBuildId !== input.primary.buildId) return false
    return meetsHpThreshold(fieldContext.onFieldCurrentHpFraction ?? 1, effect.condition)
  }
  if (effect.condition.kind === "hexerei_secret_rite") {
    return hasHexereiSecretRite([input.primary, ...input.teammates].map((build) => build.characterId))
  }
  if (effect.condition.kind === "moonsign_level") {
    const rank = { ascendant_gleam: 2, nascent_gleam: 1, none: 0 } as const
    return input.moonsignLevel !== undefined && rank[input.moonsignLevel] >= rank[effect.condition.minimum] &&
      (effect.condition.maximum === undefined || rank[input.moonsignLevel] <= rank[effect.condition.maximum])
  }
  if (effect.condition.kind === "source_nightsoul_blessing") return true
  if (effect.condition.kind === "primary_nightsoul_blessing") {
    return canEnterNightsoulBlessing(input.primary) === effect.condition.required
  }
  if (effect.condition.kind === "team_nightsoul_burst") {
    return (
      resolveMaximumNightsoulBurstTriggers(
        [input.primary, ...input.teammates],
        effect.condition.windowSeconds
      ) >= effect.condition.minimumTriggers
    )
  }
  if (effect.condition.kind === "team_element_count") {
    const condition = effect.condition
    const gameData = input.gameData
    const elements = input.teamElements ?? (gameData
      ? [input.primary, ...input.teammates].flatMap((build) => {
          const element = resolveBuildElement(build, gameData)
          return element === null || element === "physical" ? [] : [element]
        })
      : undefined)
    if (elements === undefined) return false
    const count = elements.filter((element) => condition.elements.includes(element)).length
    return count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (effect.condition.kind === "team_element_subset") {
    const condition = effect.condition
    const elements = input.teamElements
    if (elements === undefined || elements.length !== input.teammates.length + 1) return false
    if (!elements.every((element) => condition.allowedElements.includes(element))) return false
    return condition.requiredElements?.every((required) => elements.includes(required)) ?? true
  }
  if (effect.condition.kind === "team_unique_element_count") {
    return input.teamUniqueElementCount !== undefined && input.teamUniqueElementCount >= effect.condition.minimum
  }
  if (effect.condition.kind === "primary_different_element_teammate_count") {
    const count = input.primaryDifferentElementTeammateCount
    if (count === undefined || count < effect.condition.minimum) return false
    return effect.condition.maximum === undefined || count <= effect.condition.maximum
  }
  if (effect.condition.kind === "primary_same_element_teammate_count") {
    const count = input.primarySameElementTeammateCount
    if (count === undefined || count < effect.condition.minimum) return false
    return effect.condition.maximum === undefined || count <= effect.condition.maximum
  }
  if (effect.condition.kind === "primary_burst_energy_cost") {
    const energyCost = getCharacterBurstEnergyCost(input.primary)
    if (energyCost === undefined || (effect.condition.minimum !== undefined && energyCost < effect.condition.minimum)) {
      return false
    }
    return effect.condition.maximum === undefined || energyCost <= effect.condition.maximum
  }
  if (effect.condition.kind === "team_region_count") {
    if (input.gameData === undefined) return false
    const count = resolveTeamRegionCount([input.primary, ...input.teammates], effect.condition.region, input.gameData)
    return count >= effect.condition.minimum && (effect.condition.maximum === undefined || count <= effect.condition.maximum)
  }
  if (effect.condition.kind === "primary_different_element_or_region_party_count") {
    if (input.gameData === undefined) return false
    const count = resolvePrimaryDifferentElementOrRegionPartyCount(
      input.primary,
      input.teammates,
      effect.condition.region,
      input.gameData
    )
    if (count === null || count < effect.condition.minimum) return false
    return effect.condition.maximum === undefined || count <= effect.condition.maximum
  }
  if (input.enemyCount === undefined) return false
  if (effect.condition.minimum !== undefined && input.enemyCount < effect.condition.minimum) return false
  return effect.condition.maximum === undefined || input.enemyCount <= effect.condition.maximum
}

function assertActiveEffectSourceSelections(input: ResolveCombatActionEffectCandidatesInput): void {
  for (const effectId of Object.keys(input.activeEffectSourceBuildIds ?? {})) {
    if (!input.activeEffectIds.includes(effectId)) {
      throw new AnalysisInputError("invalid_effect_selection", `Active effect source selection ${effectId} requires the effect to be selected`)
    }
  }
}

function resolveEffectSources(
  effect: CombatActionEffect,
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  selectedSourceBuildId: string | undefined
): readonly CharacterBuild[] {
  const source = effect.source
  const matchesSourceCondition = (build: CharacterBuild) =>
    effect.condition?.kind !== "source_nightsoul_blessing" ||
    canEnterNightsoulBlessing(build) === effect.condition.required
  if (source.kind === "weapon") {
    const sourceCandidates = source.holder === "party_member" ? [primary, ...teammates] : [primary]
    const matchingSources = sourceCandidates.filter(
      (build) => build.weapon.weaponId === source.weaponId && matchesSourceCondition(build)
    )
    if (source.resolveAllMatchingPartySources === true && selectedSourceBuildId !== undefined) {
      throw new AnalysisInputError("invalid_effect_selection", `Effect ${effect.id} resolves every matching party source and cannot select only ${selectedSourceBuildId}`)
    }
    return resolveEffectSourceCandidates(
      effect.id,
      matchingSources,
      selectedSourceBuildId,
      source.resolveAllMatchingPartySources === true, undefined, source.resolveOneMatchingPartySource === true
    )
  }
  if (source.kind === "artifact_set") {
    const artifactSource = source
    const sourceCandidates = artifactSource.holder === "party_member" ? [primary, ...teammates] : [primary]
    return resolveEffectSourceCandidates(
      effect.id,
      sourceCandidates.filter(
        (build) =>
          countArtifactSet(build, artifactSource.setId) >= artifactSource.minimumPieces && matchesSourceCondition(build)
      ),
      selectedSourceBuildId,
      false,
      undefined,
      artifactSource.resolveOneMatchingPartySource === true
    )
  }
  const characterId = source.characterId
  const matchingSources = [primary, ...teammates].filter(
    (build) =>
      build.characterId === characterId &&
      (source.travelerElement === undefined ||
        (build.variant?.kind === "traveler" && build.variant.element === source.travelerElement)) &&
      matchesSourceCondition(build)
  )
  return resolveEffectSourceCandidates(effect.id, matchingSources, selectedSourceBuildId, false, characterId)
}

function resolveEffectSourceCandidates(
  effectId: string,
  candidates: readonly CharacterBuild[],
  selectedSourceBuildId: string | undefined,
  resolveAllMatchingSources: boolean,
  characterId?: string,
  resolveOneMatchingSource = false
): readonly CharacterBuild[] {
  if (candidates.length === 0) return []
  if (selectedSourceBuildId !== undefined) {
    const selectedSource = candidates.find((build) => build.buildId === selectedSourceBuildId)
    if (selectedSource) return [selectedSource]
    throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} cannot use selected source build ${selectedSourceBuildId}`)
  }
  if (resolveAllMatchingSources) return candidates
  if (resolveOneMatchingSource) return candidates
  const soleCandidate = candidates[0]
  if (candidates.length === 1 && soleCandidate) return [soleCandidate]
  if (characterId) throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} requires exactly one ${characterId} source build`)
  throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} has multiple eligible source builds; select one explicitly`)
}

import {
  listFinalHpSourcedDamageBonuses,
  resolveAdditionalDamageEvent,
  resolveEffectValue,
  resolveEffectTalentLevelSources,
  resolveExpectedAdditionalDamageEventCoefficient,
  resolveFinalHpMaximumValue,
  resolveMatchedActionAdditiveDamageTerm,
  resolveMatchedActionAdditiveDamageTermCoefficient
} from "./value-resolution.js"

function sumEffectTarget(
  effects: readonly AppliedCombatActionEffect[],
  target: Exclude<AppliedCombatActionEffect["target"], "matchedActionAdditiveDamageTerm" | "talentLevel">
): number {
  return effects.reduce((total, effect) => total + (effect.target === target ? effect.value : 0), 0)
}

function sumValues(values: Iterable<number>): number {
  let total = 0
  for (const value of values) total += value
  return total
}
