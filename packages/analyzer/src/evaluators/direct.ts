import {
  calculateStellarSwirlReactionExpectedDamage,
  calculateDirectSpecialReactionDamage,
  evaluateExpectedDamage,
  evaluateRotation, type DamageAction, type ExpectedDamageResult,
  type Modifier, type RotationDamageEvent, type RotationInput, type RotationResult
} from "@gscombat/calculator"
import type {
  CombatActionMetadata
} from "@gscombat/content"
import { listCombatActionEffects } from "@gscombat/content"

import {
  resolveAdditionalDamageEventEffects, resolveCombatActionEffects, type AppliedCombatActionEffect,
  type ResolvedAdditionalDamageEvent, type ResolvedCombatActionEffects
} from "../effects/action-effects.js"
import {
  resolveAdditionalDamageEventTriggerProbability,
  resolveExpectedAdditionalDamageEventCoefficient
} from "../effects/value-resolution.js"
import { getBuffTotal, resolvePartyElements } from "./context.js"
import { resolveBuildElement } from "../core/build-variant.js"
import { resolveActionTalentLevelBonuses } from "../core/talent-levels.js"
import { resolveActionScenarioParameters } from "./scenario-parameters.js"

export { getScenarioParameterMinimumSourceConstellation, resolveActionScenarioParameters } from "./scenario-parameters.js"

import type {
  DeclaredDirectScenarioEvaluation,
  DeclaredDamageTimeline,
  PreparedDeclaredDirectScenarioInput as DeclaredDirectScenarioInput, ResolvedDeclaredScenarioStats
} from "./types.js"

export type {
  DeclaredDirectActionPartEvaluation,
  DeclaredDirectActionScalingTermEvaluation,
  DeclaredDirectScenarioEvaluation,
  DeclaredDirectScenarioInput,
  DeclaredSpecialReactionScenarioEvaluation,
  DeclaredTransformativeScenarioEvaluation,
  ResolvedDeclaredScenarioStats,
  ResolvedStatContribution,
  ResolvedStatContributionStage
} from "./types.js"

import { resolveFieldContext } from "../core/field-presence.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import type { ResolveCombatActionEffectsInput, ResolvedBaseDamageFlatHitQuota } from "../effects/types.js"
import * as shared from "./shared.js"
import { transformSpecialCriticalStats } from "./critical-stats.js"
import { consumeSpecialReactionFlatAdditions } from "./special-reaction-charges.js"
import { applyBaseDamageFlatHitQuotas, originalBaseDamageQuotaEventId } from "./base-damage-charges.js"
const consumingEffectIds = new Set(listCombatActionEffects().filter((effect) => effect.hitConsumption).map((effect) => effect.id))

/** A grouped hit count has no spacing evidence: consume once, without inventing cooldown resets. */
function expandConsumableHitGroups<T extends { readonly id: string; readonly hitCount: number }>(
  events: readonly T[], consuming: boolean
): { event: T; originalId: string; hitIndex: number; eventIndex: number }[] {
  return events.flatMap((event, eventIndex) => consuming && event.hitCount > 1
    ? [
        { event: { ...event, hitCount: 1 }, originalId: event.id, hitIndex: 0, eventIndex },
        { event: { ...event, id: `${event.id}.remaining-hits`, hitCount: event.hitCount - 1 },
          originalId: event.id, hitIndex: 1, eventIndex }
      ]
    : [{ event, originalId: event.id, hitIndex: 0, eventIndex }])
}

export function evaluateDeclaredDirectScenarioAction(
  input: DeclaredDirectScenarioInput
): DeclaredDirectScenarioEvaluation {
  const {
    activeEffectIds = [],
    activeEffectSourceBuildIds,
    action,
    artifactStatDeltas,
    build,
    buffs,
    enemy,
    enemyCount = 1,
    gameData,
    actionParameters,
    rotationAuras,
    rotationEffects,
    rotationElementOverrides,
    teammates = [],
    moonsignLevel = "none"
  } = input
  const fieldContext = input.fieldContext ?? resolveFieldContext(action, build, teammates)
  const talentTeam = { builds: [build, ...teammates], gameData, constellationObserver: input.constellationObserver }
  shared.assertDeclaredDirectAction(action)
  if (shared.hasDeclaredMixedSpecialReactionEvents(action)) return evaluateDeclaredMixedSpecialReactionScenarioAction(input)
  const talent = shared.getDamageTalentSlot(action)
  const resolvedActionParameters = new Map(
    resolveActionScenarioParameters(action, actionParameters, build.constellation,
      { build, teammates, fieldContext, activeEffectIds, gameData, enemyCount }, input.constellationObserver)
  )
  let parts = action.damageParts.map((part) =>
    shared.resolveDamagePart(action, build, part, gameData, resolvedActionParameters, talentTeam)
  )
  let timeline = shared.resolveDeclaredTimeline(action, build, gameData, parts, resolvedActionParameters,
    { fieldContext, teammates, activeEffectIds, enemyCount })
  const effectiveElements = shared.resolveDeclaredActionEffectElements(
    action,
    build.buildId,
    timeline,
    rotationElementOverrides
  )
  const {
    baseStats,
    primaryDifferentElementTeammateCount,
    primaryElement,
    primarySameElementTeammateCount,
    resolvedActiveEffectIds,
    sourceAttackAfterShareByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalDefenseByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    teamUniqueElementCount
  } = shared.resolveScenarioActionEffectContext({
    constellationObserver: input.constellationObserver,
    ...(input.preparation ? { preparation: input.preparation } : {}),
    action,
    fieldContext,
    activeEffectIds,
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    ...(artifactStatDeltas === undefined ? {} : { artifactStatDeltas }),
    build,
    buffs,
    enemyCount,
    gameData,
    moonsignLevel,
    resolvedActionParameters,
    teammates
  })
  const legacyScalingStat = action.scalingStat
  const candidateAmplifyingReactionKinds = shared.resolveActualDynamicAmplifyingReactionKinds(
    action,
    build.buildId,
    action.additiveReaction ?? action.amplifyingReaction,
    legacyScalingStat,
    timeline,
    baseStats.rotation,
    enemy,
    rotationAuras,
    rotationElementOverrides
  )
  const actionEffectInput = {
    constellationObserver: input.constellationObserver,
    resolvedActionParameters,
    targetFrozen: input.targetFrozen ?? false,
    action,
    fieldContext,
    activeEffectIds: resolvedActiveEffectIds,
    ...(candidateAmplifyingReactionKinds.length > 0 ? { candidateAmplifyingReactionKinds } : {}),
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    baseEnergyRecharge: baseStats.scenario.energyRecharge,
    enemyCount,
    effectiveElements,
    gameData,
    moonsignLevel,
    primary: build,
    ...(primaryElement === null ? {} : { primaryElement }),
    sourceFinalDefenseByBuildId,
    sourceAttackAfterShareByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teamElements: resolvePartyElements(build, teammates, gameData),
    teammates
  } satisfies ResolveCombatActionEffectsInput
  const actionEffects = resolveCombatActionEffects(actionEffectInput)
  shared.applyActionParameterEffects(action, resolvedActionParameters, actionEffects.appliedEffects)
  parts = action.damageParts.map((part) =>
    shared.resolveDamagePart(action, build, part, gameData, resolvedActionParameters, talentTeam, input.constellationObserver)
  )
  timeline = shared.resolveDeclaredTimeline(action, build, gameData, parts, resolvedActionParameters,
    { fieldContext, teammates, activeEffectIds: resolvedActiveEffectIds, enemyCount,
      constellationObserver: input.constellationObserver,
      qualifiedSourceEffectIds: new Set(actionEffects.appliedEffects.filter(effect => effect.sourceId === build.buildId).map(effect => effect.id)) })
  const effectiveDefenseReduction = enemy.defenseReduction + actionEffects.enemyDefenseReduction
  const stats = shared.resolveStats(
    build,
    action,
    gameData,
    buffs,
    artifactStatDeltas,
    resolvedActionParameters,
    actionEffects,
    input.preparation,
    talentTeam
  )
  const multiScalingPart = parts.find(shared.hasResolvedMultipleScalingTerms)
  const additiveReaction = shared.resolveAdditiveReactionWithActionEffects(
    action.additiveReaction,
    actionEffects.reactionDamageBonus
  )
  const amplifyingReaction = shared.resolveAmplifyingReactionWithActionEffects(
    action.amplifyingReaction,
    actionEffects.amplifyingReactionBonus
  )
  const declaredReaction = additiveReaction ?? amplifyingReaction
  const matchedActionDamageScalingTerms = shared.resolveMatchedActionDamageScalingTerms(
    actionEffects,
    resolvedActionParameters
  )
  const talentMultiplier = multiScalingPart
    ? null
    : parts.reduce((total, part) => total + (part.coefficient ?? 0), 0)
  const scenarioStats: ResolvedDeclaredScenarioStats = {
    ...stats.scenario,
    ...(action.scenarioParameters && action.scenarioParameters.length > 0
      ? { actionParameters: Object.fromEntries(resolvedActionParameters) }
      : {}),
    ...(multiScalingPart ? { scalingTerms: multiScalingPart.terms } : {}),
    talentMultiplier
  }
  const constellationTalentBonuses = resolveActionTalentLevelBonuses(action, build, talentTeam)
  const appliedEffects: readonly AppliedCombatActionEffect[] = shared.deduplicateAppliedEffects([
    ...shared.materializeDeferredStatEffects(
      actionEffects.appliedEffects,
      stats.rotation.hp,
      stats.elementalMasteryForAttackConversion
    ),
    ...constellationTalentBonuses.map((bonus) => ({
      id: bonus.id,
      label: bonus.label,
      sourceId: bonus.sourceBuildId,
      target: "talentLevel" as const,
      value: bonus.value
    }))
  ])
  const actionModifiers: Modifier[] = [
    ...actionEffects.appliedEffects
      .filter((effect) => effect.target === "baseDamageFlat")
      .map((effect) => ({
        filter: { actionId: action.id },
        kind: "base_damage_flat" as const,
        source: effect.id,
        value: effect.value
      })),
    ...actionEffects.appliedEffects
      .filter((effect) => effect.target === "enemyResistanceReduction")
      .map((effect) => ({
        element: action.element,
        kind: "resistance_reduction" as const,
        source: effect.id,
        value: effect.value
      })),
    ...actionEffects.appliedEffects
      .filter((effect) => effect.target === "enemyDefenseIgnore")
      .map((effect) => ({
        filter: { actionId: action.id },
        kind: "defense_ignore" as const,
        source: effect.id,
        value: effect.value
      }))
  ]
  const summaryCoefficientMultiplier = timeline.events.length === 1
    ? shared.resolveEventCoefficientMultiplierForStats(timeline.events[0]!, stats.rotation) : 1
  const summaryTalentMultiplier = talentMultiplier === null ? null : talentMultiplier * summaryCoefficientMultiplier
  const summaryScalingPart: typeof multiScalingPart = !multiScalingPart || summaryCoefficientMultiplier === 1
    ? multiScalingPart : { ...multiScalingPart, terms: [
      { ...multiScalingPart.terms[0], coefficient: multiScalingPart.terms[0].coefficient * summaryCoefficientMultiplier },
      ...multiScalingPart.terms.slice(1).map(term => ({ ...term, coefficient: term.coefficient * summaryCoefficientMultiplier }))
    ] }
  const directDamageScalingTerms = shared.createDirectDamageScalingTerms(
    action.id,
    legacyScalingStat,
    summaryTalentMultiplier,
    summaryScalingPart,
    matchedActionDamageScalingTerms
  )
  const damageAction: DamageAction = directDamageScalingTerms
    ? {
        ...(additiveReaction ? { additiveReaction } : {}),
        ...(amplifyingReaction ? { amplifyingReaction } : {}),
        canCrit: true,
        scalingTerms: directDamageScalingTerms,
        tags: {
          actionId: action.id,
          element: action.element,
          ownerId: action.characterId,
          talent
        }
      }
    : {
        ...(additiveReaction ? { additiveReaction } : {}),
        ...(amplifyingReaction ? { amplifyingReaction } : {}),
        canCrit: true,
        multiplier: summaryTalentMultiplier ?? 0,
        scalingStat: shared.requireLegacyScalingStat(action.id, legacyScalingStat),
        tags: {
          actionId: action.id,
          element: action.element,
          ownerId: action.characterId,
          talent
        }
      }
  const result = evaluateExpectedDamage({
    action: damageAction,
    enemy: {
      defenseReduction: effectiveDefenseReduction,
      level: enemy.level,
      resistance: enemy.resistance
    },
    modifiers: actionModifiers,
    stats: {
      attackPercent: scenarioStats.attackPercent,
      baseAttack: scenarioStats.baseAttack,
      critDamage: scenarioStats.critDamage,
      critRate: scenarioStats.critRate,
      damageBonus: scenarioStats.damageBonus,
      defense: stats.rotation.defense,
      elementalMastery: scenarioStats.elementalMastery,
      flatAttack: scenarioStats.flatAttack,
      hp: stats.rotation.hp,
      level: build.level
    }
  })
  const hasConsumingEffects = actionEffects.appliedEffects.some((effect) => consumingEffectIds.has(effect.id)) ||
    actionEffects.matchedActionAdditiveDamageTerms.some((effect) => consumingEffectIds.has(effect.id))
  const eventStatContributions: Record<string, typeof stats.scenario.statContributions> = {}
  const hitQuotasByEventId = new Map<string, readonly ResolvedBaseDamageFlatHitQuota[]>()
  const declaredEventAppliedEffects: AppliedCombatActionEffect[] = []
  const candidateTimelineEventIds = timeline.events.map((event) => event.id)
  const declaredRotationEvents = expandConsumableHitGroups(timeline.events, hasConsumingEffects).map(({ event, originalId, hitIndex, eventIndex }) => {
    const hasArrowParts = (action.aimedArrowDamagePartIds?.length ?? 0) > 0
    const isArrow = event.part !== undefined && action.aimedArrowDamagePartIds?.includes(event.part.id)
    const eventEffects = (hasArrowParts || action.plungeImpactDamagePartIds?.length || hasConsumingEffects) && event.part ? resolveCombatActionEffects({ ...actionEffectInput,
      candidateEventId: originalId, candidateDamagePartId: event.part.id,
      candidateEventIndex: eventIndex, candidateHitIndex: hitIndex, candidateTimelineEventIds }) : actionEffects
    const eventStats = eventEffects === actionEffects ? stats : shared.resolveStats(build, action, gameData,
      buffs, artifactStatDeltas, resolvedActionParameters, eventEffects, input.preparation, talentTeam)
    const eventFinalCritRate = isArrow && fieldContext.arrowHitsWeakPoint ? 1 : eventStats.rotation.critRate
    const materialized = shared.materializeDeferredStatEffects(eventEffects.appliedEffects,
      eventStats.rotation.hp, eventStats.elementalMasteryForAttackConversion)
    declaredEventAppliedEffects.push(...materialized)
    const resolvedEvent = shared.createDeclaredRotationEvent(
      action,
      build.buildId,
      declaredReaction,
      legacyScalingStat,
      shared.resolveMatchedActionDamageScalingTerms(eventEffects, resolvedActionParameters),
      eventEffects.baseDamageFlat,
      { ...eventStats.rotation, critRate: eventFinalCritRate },
      event,
      eventEffects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
      eventEffects.enemyDefenseIgnore,
      eventEffects.amplifyingReactionBonus
    )
    eventStatContributions[resolvedEvent.id] = eventStats.scenario.statContributions
    if (eventEffects.baseDamageFlatHitQuotas?.length) {
      hitQuotasByEventId.set(resolvedEvent.id, eventEffects.baseDamageFlatHitQuotas)
    }
    return { ...resolvedEvent, appliedEffectIds: materialized.map((effect) => effect.id) }
  })
  const rotationInput = {
    ...(input.transformCriticalStats ? { transformCriticalStats: input.transformCriticalStats } : {}),
    duration: timeline.duration,
    enemy: { defenseReduction: effectiveDefenseReduction, level: enemy.level, resistance: enemy.resistance },
    ...(rotationEffects ? { effects: rotationEffects } : {}),
    ...(rotationElementOverrides ? { elementOverrides: rotationElementOverrides } : {}),
    ...(rotationAuras ? { sustainedAuras: rotationAuras } : {})
  }
  const parentContext = prepareAdditionalDamageEventParents(
    action.id, actionEffects.additionalDamageEvents, timeline, declaredRotationEvents, rotationInput
  )
  const additionalDamageEventAppliedEffects: AppliedCombatActionEffect[] = []
  const resolvedAdditionalDamageEventsById = new Map<string, ResolvedAdditionalDamageEvent>()
  const triggerWasRejected = timeline.events.length === 0 &&
    action.timeline?.damageEvents.some((event) => event.triggerCapability !== undefined || event.sourceOnFieldHpRequirement !== undefined ||
      event.minimumSourceAscension !== undefined || event.maximumSourceAscension !== undefined || event.minimumMoonsignLevel !== undefined ||
      event.requiredActiveEffectIds !== undefined)
  const additionalDamageRotationEvents = (triggerWasRejected ? [] : actionEffects.additionalDamageEvents)
    .filter((event) => !event.expectedTriggerProbabilitySource ||
      parentContext.finalCritRates.has(event.expectedTriggerProbabilitySource.triggeringEventId)).map((event) => {
    const parent = event.expectedTriggerProbabilitySource
      ? timeline.events.find((candidate) => candidate.id === event.expectedTriggerProbabilitySource?.triggeringEventId)
      : timeline.events[0]
    const resolvedEvent = resolveAdditionalDamageEventTriggerProbability(event, parentContext.finalCritRates)
    resolvedAdditionalDamageEventsById.set(resolvedEvent.id, resolvedEvent)
    const additionalDamageEventEffects = resolveAdditionalDamageEventEffects({
      resolvedActionParameters,
    targetFrozen: input.targetFrozen ?? false,
      action,
      fieldContext,
      activeEffectIds: resolvedActiveEffectIds,
      ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
      additionalDamageEvent: resolvedEvent,
      baseEnergyRecharge: baseStats.scenario.energyRecharge,
    enemyCount,
    gameData,
    moonsignLevel,
    primary: build,
      ...(primaryElement === null ? {} : { primaryElement }),
      sourceFinalDefenseByBuildId,
      sourceAttackAfterShareByBuildId,
      sourceFinalAttackByBuildId,
      sourceFinalHpByBuildId,
      sourcePanelCritRateByBuildId,
      sourceFinalElementalMasteryByBuildId,
      sourceElementalMasteryBeforeShareByBuildId,
      ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
      ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
      ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
      teamElements: resolvePartyElements(build, teammates, gameData),
      teammates
    })
    const additionalDamageEventStats = shared.resolveStats(
      build,
      action,
      gameData,
      buffs,
      artifactStatDeltas,
      resolvedActionParameters,
      additionalDamageEventEffects,
      input.preparation,
      talentTeam
    )
    const eventAppliedEffects = shared.materializeDeferredStatEffects(
      additionalDamageEventEffects.appliedEffects,
      additionalDamageEventStats.rotation.hp,
      additionalDamageEventStats.elementalMasteryForAttackConversion
    )
    additionalDamageEventAppliedEffects.push(...eventAppliedEffects)
    const additionalRotationEvent = shared.createAdditionalDamageRotationEvent(
      action.id,
      build.buildId,
      additionalDamageEventStats.additionalDamageEventRotation,
      resolvedEvent,
      eventAppliedEffects,
      parent?.time ?? 0,
      (event.expectedTriggerProbabilitySource ? parent?.time : parent?.statSnapshotTime) ?? 0,
      additionalDamageEventEffects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
      additionalDamageEventEffects.enemyDefenseIgnore,
      additionalDamageEventEffects.baseDamageFlat,
      shared.resolveMatchedActionDamageScalingTerms(additionalDamageEventEffects, resolvedActionParameters)
    )
    if (additionalDamageEventEffects.baseDamageFlatHitQuotas?.length) {
      hitQuotasByEventId.set(additionalRotationEvent.id, additionalDamageEventEffects.baseDamageFlatHitQuotas)
    }
    eventStatContributions[additionalRotationEvent.id] = additionalDamageEventStats.scenario.statContributions
    return additionalRotationEvent
  })
  const rotation = evaluateRotationWithPreparedParents(
    rotationInput, declaredRotationEvents, additionalDamageRotationEvents, parentContext.rotation,
    hitQuotasByEventId, eventStatContributions, input.constellationObserver
  )
  if (input.constellationObserver) for (const event of timeline.events) {
    input.constellationObserver.event(build.buildId, action.id, event.id, "applied",
      "本段已进入正式主结果结算；包含其适用的命中数与触发概率，不代表伤害必然大于0。")
    if (event.part) input.constellationObserver.damagePart(build.buildId, action.id, event.part.id)
    if (event.hitCount > 0 && !("expectedTriggerProbability" in event && event.expectedTriggerProbability === 0)) {
      input.constellationObserver.damageConsumption?.(build.buildId, action.id, event.id, event.part?.id)
    }
  }
  const hasTriggerQualification = action.timeline?.damageEvents.some((event) =>
    event.triggerCapability !== undefined || event.sourceOnFieldHpRequirement !== undefined ||
    event.minimumSourceAscension !== undefined || event.maximumSourceAscension !== undefined || event.minimumMoonsignLevel !== undefined ||
    event.requiredActiveEffectIds !== undefined)
  const usesEventSummary = hasTriggerQualification || (multiScalingPart !== undefined && parts.length > 1) || action.timeline?.damageEvents.some(event =>
    event.minimumSourceConstellation !== undefined || event.maximumSourceConstellation !== undefined)
  return {
    appliedEffects: shared.deduplicateAppliedEffects([
      ...materializeAdditionalDamageEventAppliedEffects(appliedEffects, resolvedAdditionalDamageEventsById),
      ...materializeAdditionalDamageEventAppliedEffects(
        declaredEventAppliedEffects,
        resolvedAdditionalDamageEventsById
      ),
      ...additionalDamageEventAppliedEffects
    ]),
    eventStatContributions,
    parts,
    result: usesEventSummary || action.aimedArrowDamagePartIds?.length || hasConsumingEffects || hitQuotasByEventId.size > 0 || timeline.events.length === 0 ? {
      ...result,
      // Gates and multiple scaling parts invalidate the static first-part formula.
      ...(usesEventSummary || hitQuotasByEventId.size > 0 || timeline.events.length === 0 ? { trace: [] } : {}),
      expectedDamage: rotation.dpr,
      nonCritDamage: rotation.events.reduce((total, event) => total + event.nonCritDamage, 0),
      critDamage: rotation.events.reduce((total, event) => total + event.critDamage, 0)
    } : result,
    rotation,
    stats: hasTriggerQualification ? { ...scenarioStats,
      talentMultiplier: multiScalingPart ? null : timeline.events.reduce((total, event) =>
        total + (event.part?.coefficient ?? 0) * shared.resolveEventCoefficientMultiplierForStats(event, stats.rotation) * event.hitCount, 0)
    } : scenarioStats
  }
}

/** Reads actual parent CR after all window effects/transforms; a filtered parent cannot trigger an extra hit. */
function prepareAdditionalDamageEventParents(
  actionId: string,
  additionalEvents: readonly ResolvedAdditionalDamageEvent[],
  timeline: DeclaredDamageTimeline,
  declaredEvents: readonly RotationDamageEvent[],
  input: Omit<RotationInput, "events">
): { rotation?: RotationResult; finalCritRates: ReadonlyMap<string, number> } {
  const parentIds = new Set(additionalEvents.flatMap((event) =>
    event.expectedTriggerProbabilitySource ? [event.expectedTriggerProbabilitySource.triggeringEventId] : []))
  const finalCritRates = new Map<string, number>()
  if (parentIds.size === 0) return { finalCritRates }
  const rotation = evaluateRotation({ ...input, events: declaredEvents })
  const resultsById = new Map(rotation.events.map((event) => [event.id, event]))
  for (const parent of timeline.events.filter((event) => parentIds.has(event.id))) {
    if (!shared.isDeclaredDamagePartTimelineEvent(parent) || parent.specialReaction !== undefined ||
        parent.hitCount !== 1 || (parent.expectedTriggerProbability ?? 1) !== 1) {
      throw new Error(`Final-Crit trigger ${parent.id} requires an ordinary deterministic single-hit parent`)
    }
    const result = resultsById.get(`${actionId}.${parent.id}`)
    const crit = result?.trace.find((entry) => entry.kind === "expected_crit")
    if (crit?.kind !== "expected_crit" || !Number.isFinite(crit.critRate)) {
      throw new Error(`Final-Crit trigger ${parent.id} requires the evaluated parent's Crit Rate`)
    }
    finalCritRates.set(parent.id, crit.critRate)
  }
  return { rotation, finalCritRates }
}

/** Reuses evaluated parents; reaction-free additions cannot change their aura or ICD state. */
function evaluateRotationWithPreparedParents(
  input: Omit<RotationInput, "events">,
  declaredEvents: readonly RotationDamageEvent[],
  additionalEvents: readonly RotationDamageEvent[],
  prepared?: RotationResult,
  hitQuotasByEventId?: ReadonlyMap<string, readonly ResolvedBaseDamageFlatHitQuota[]>,
  eventStatContributions?: Record<string, ResolvedDeclaredScenarioStats["statContributions"]>,
  constellationObserver?: Pick<ConstellationObserver, "hitQuotaExemption">
): RotationResult {
  const byTime = (left: { time: number }, right: { time: number }) => left.time - right.time
  if (hitQuotasByEventId?.size) {
    const events = applyBaseDamageFlatHitQuotas([...declaredEvents, ...additionalEvents], hitQuotasByEventId, constellationObserver)
    if (eventStatContributions) for (const event of events) {
      const originalId = originalBaseDamageQuotaEventId(event.id)
      const contributions = eventStatContributions[originalId]
      if (originalId !== event.id && contributions) eventStatContributions[event.id] = contributions
    }
    // Parent preflight only supplies trigger CR; final ordinary hits must share one merged quota allocation.
    return evaluateRotation({ ...input, events })
  }
  if (!prepared) return evaluateRotation({ ...input, events: [...declaredEvents, ...additionalEvents].sort(byTime) })
  if (additionalEvents.length === 0) return prepared
  const additional = evaluateRotation({ ...input, events: [...additionalEvents].sort(byTime) })
  const events = [...prepared.events, ...additional.events].sort(byTime)
  const dpr = events.reduce((total, event) => total + event.expectedDamage, 0)
  return { duration: input.duration, dpr, dps: dpr / input.duration, events }
}

function materializeAdditionalDamageEventAppliedEffects(
  effects: readonly AppliedCombatActionEffect[],
  eventsById: ReadonlyMap<string, ResolvedAdditionalDamageEvent>
): readonly AppliedCombatActionEffect[] {
  return effects.flatMap((effect) => {
    if (effect.target !== "additionalDamageEvent") return effect
    const event = eventsById.get(effect.id)
    return event === undefined
      ? []
      : { ...effect, value: resolveExpectedAdditionalDamageEventCoefficient(event, effect.id) }
  })
}

/**
 * Evaluates a verified direct action whose timeline contains both ordinary direct hits and independent Moon or
 * Stellar-reaction hits. The two event families deliberately resolve their effects and formula stages separately.
 */
function evaluateDeclaredMixedSpecialReactionScenarioAction(
  input: DeclaredDirectScenarioInput
): DeclaredDirectScenarioEvaluation {
  const {
    activeEffectIds = [],
    activeEffectSourceBuildIds,
    action,
    artifactStatDeltas,
    build,
    buffs,
    enemy,
    enemyCount = 1,
    gameData,
    actionParameters,
    rotationAuras,
    rotationEffects,
    rotationElementOverrides,
    teammates = [],
    moonsignLevel = "none"
  } = input
  const fieldContext = input.fieldContext ?? resolveFieldContext(action, build, teammates)
  const talentTeam = { builds: [build, ...teammates], gameData, constellationObserver: input.constellationObserver }
  shared.assertDeclaredDirectAction(action)
  shared.getDamageTalentSlot(action)
  const resolvedActionParameters = new Map(
    resolveActionScenarioParameters(action, actionParameters, build.constellation,
      { build, teammates, fieldContext, activeEffectIds, gameData, enemyCount }, input.constellationObserver)
  )
  let parts = action.damageParts.map((part) =>
    shared.resolveDamagePart(action, build, part, gameData, resolvedActionParameters, talentTeam)
  )
  let timeline = shared.resolveDeclaredTimeline(action, build, gameData, parts, resolvedActionParameters,
    { fieldContext, teammates, activeEffectIds, enemyCount })
  let damagePartEvents = timeline.events.filter(shared.isDeclaredDamagePartTimelineEvent)
  let ordinaryEvents = damagePartEvents.filter((event) => event.specialReaction === undefined)
  let specialEvents = timeline.events.filter(shared.isDeclaredSpecialReactionTimelineEvent)
  let stellarSwirlReactionEvents = timeline.events.filter(shared.isDeclaredStellarSwirlReactionTimelineEvent)
  const ordinaryTimeline = { duration: timeline.duration, events: ordinaryEvents }
  const effectiveElements = shared.resolveDeclaredActionEffectElements(
    action,
    build.buildId,
    ordinaryTimeline,
    rotationElementOverrides
  )
  const {
    baseStats,
    primaryDifferentElementTeammateCount,
    primaryElement,
    primarySameElementTeammateCount,
    resolvedActiveEffectIds,
    sourceAttackAfterShareByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalDefenseByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    teamUniqueElementCount
  } = shared.resolveScenarioActionEffectContext({
    constellationObserver: input.constellationObserver,
    ...(input.preparation ? { preparation: input.preparation } : {}),
    action,
    fieldContext,
    activeEffectIds,
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    ...(artifactStatDeltas === undefined ? {} : { artifactStatDeltas }),
    build,
    buffs,
    enemyCount,
    gameData,
    moonsignLevel,
    resolvedActionParameters,
    teammates
  })
  const legacyScalingStat = action.scalingStat
  const candidateAmplifyingReactionKinds = shared.resolveActualDynamicAmplifyingReactionKinds(
    action,
    build.buildId,
    action.additiveReaction ?? action.amplifyingReaction,
    legacyScalingStat,
    ordinaryTimeline,
    baseStats.rotation,
    enemy,
    rotationAuras,
    rotationElementOverrides
  )
  const actionEffectContext = {
    constellationObserver: input.constellationObserver,
    resolvedActionParameters,
    action,
    fieldContext,
    activeEffectIds: resolvedActiveEffectIds,
    ...(candidateAmplifyingReactionKinds.length > 0 ? { candidateAmplifyingReactionKinds } : {}),
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    baseEnergyRecharge: baseStats.scenario.energyRecharge,
    enemyCount,
    effectiveElements,
    gameData,
    moonsignLevel,
    primary: build,
    ...(primaryElement === null ? {} : { primaryElement }),
    sourceFinalDefenseByBuildId,
    sourceAttackAfterShareByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teamElements: resolvePartyElements(build, teammates, gameData),
    teammates
  }
  const specialReactionKinds = [
    ...new Set([
      ...specialEvents.map((event) => event.specialReaction.kind),
      ...(stellarSwirlReactionEvents.length > 0 ? ["stellar_swirl" as const] : [])
    ])
  ]
  const parameterEffects = resolveCombatActionEffects({
    targetFrozen: input.targetFrozen ?? false,
    ...actionEffectContext,
    constellationObserver: undefined,
    candidateSpecialReactionKinds: specialReactionKinds
  })
  shared.applyActionParameterEffects(action, resolvedActionParameters, parameterEffects.appliedEffects)
  parts = action.damageParts.map((part) => shared.resolveDamagePart(action, build, part, gameData, resolvedActionParameters,
    talentTeam, input.constellationObserver))
  timeline = shared.resolveDeclaredTimeline(action, build, gameData, parts, resolvedActionParameters,
    { fieldContext, teammates, activeEffectIds: resolvedActiveEffectIds, enemyCount,
      constellationObserver: input.constellationObserver,
      qualifiedSourceEffectIds: new Set(parameterEffects.appliedEffects.filter(effect => effect.sourceId === build.buildId).map(effect => effect.id)) })
  damagePartEvents = timeline.events.filter(shared.isDeclaredDamagePartTimelineEvent)
  ordinaryEvents = damagePartEvents.filter((event) => event.specialReaction === undefined)
  specialEvents = timeline.events.filter(shared.isDeclaredSpecialReactionTimelineEvent)
  stellarSwirlReactionEvents = timeline.events.filter(shared.isDeclaredStellarSwirlReactionTimelineEvent)
  const resolvedOrdinaryTimeline = { duration: timeline.duration, events: ordinaryEvents }
  const ordinaryActionEffects = resolveCombatActionEffects({
    targetFrozen: input.targetFrozen ?? false,
    ...actionEffectContext,
    constellationObserver: ordinaryEvents.length ? input.constellationObserver : undefined,
    candidateSpecialReactionKinds: [],
    effectiveElements: shared.resolveDeclaredActionEffectElements(
      action,
      build.buildId,
      resolvedOrdinaryTimeline,
      rotationElementOverrides
    )
  })
  const ordinaryStats = shared.resolveStats(
    build,
    action,
    gameData,
    buffs,
    artifactStatDeltas,
    resolvedActionParameters,
    ordinaryActionEffects,
    input.preparation,
    talentTeam
  )
  const ordinaryPartIds = new Set(ordinaryEvents.map((event) => event.part.id))
  const ordinaryParts = parts.filter((part) => ordinaryPartIds.has(part.id))
  const ordinaryMultiScalingPart = ordinaryParts.find(shared.hasResolvedMultipleScalingTerms)
  const ordinaryTalentMultiplier = ordinaryMultiScalingPart
    ? null
    : ordinaryParts.reduce((total, part) => total + (part.coefficient ?? 0), 0)
  const ordinaryScenarioStats = shared.createDeclaredScenarioStats(
    action,
    resolvedActionParameters,
    ordinaryStats.scenario,
    ordinaryMultiScalingPart,
    ordinaryTalentMultiplier
  )
  const effectiveDefenseReduction = enemy.defenseReduction + ordinaryActionEffects.enemyDefenseReduction
  const additiveReaction = shared.resolveAdditiveReactionWithActionEffects(
    action.additiveReaction,
    ordinaryActionEffects.reactionDamageBonus
  )
  const amplifyingReaction = shared.resolveAmplifyingReactionWithActionEffects(
    action.amplifyingReaction,
    ordinaryActionEffects.amplifyingReactionBonus
  )
  const declaredReaction = additiveReaction ?? amplifyingReaction
  const ordinaryAppliedEffects = shared.materializeDeferredStatEffects(
    ordinaryActionEffects.appliedEffects,
    ordinaryStats.rotation.hp,
    ordinaryStats.elementalMasteryForAttackConversion
  )
  const hasConsumingEffects = ordinaryActionEffects.appliedEffects.some((effect) => consumingEffectIds.has(effect.id)) ||
    ordinaryActionEffects.matchedActionAdditiveDamageTerms.some((effect) => consumingEffectIds.has(effect.id))
  const eventStatContributions: Record<string, typeof ordinaryStats.scenario.statContributions> = {}
  const hitQuotasByEventId = new Map<string, readonly ResolvedBaseDamageFlatHitQuota[]>()
  const ordinaryEventAppliedEffects: AppliedCombatActionEffect[] = []
  const candidateTimelineEventIds = ordinaryEvents.map((event) => event.id)
  const declaredRotationEvents = expandConsumableHitGroups(ordinaryEvents, hasConsumingEffects).map(({ event, originalId, hitIndex, eventIndex }) => {
    const isArrow = action.aimedArrowDamagePartIds?.includes(event.part.id)
    const eventEffects = hasConsumingEffects || action.aimedArrowDamagePartIds?.length || action.plungeImpactDamagePartIds?.length
      ? resolveCombatActionEffects({ ...actionEffectContext, candidateSpecialReactionKinds: [],
          candidateEventId: originalId, candidateDamagePartId: event.part.id,
          candidateEventIndex: eventIndex, candidateHitIndex: hitIndex, candidateTimelineEventIds }) : ordinaryActionEffects
    const eventStats = eventEffects === ordinaryActionEffects ? ordinaryStats : shared.resolveStats(
      build, action, gameData, buffs, artifactStatDeltas, resolvedActionParameters, eventEffects, input.preparation, talentTeam)
    const eventFinalCritRate = isArrow && fieldContext.arrowHitsWeakPoint ? 1 : eventStats.rotation.critRate
    const materialized = shared.materializeDeferredStatEffects(eventEffects.appliedEffects,
      eventStats.rotation.hp, eventStats.elementalMasteryForAttackConversion)
    ordinaryEventAppliedEffects.push(...materialized)
    const resolvedEvent = shared.createDeclaredRotationEvent(
      action,
      build.buildId,
      declaredReaction,
      legacyScalingStat,
      shared.resolveMatchedActionDamageScalingTerms(eventEffects, resolvedActionParameters),
      eventEffects.baseDamageFlat,
      { ...eventStats.rotation, critRate: eventFinalCritRate },
      event,
      eventEffects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
      eventEffects.enemyDefenseIgnore,
      eventEffects.amplifyingReactionBonus
    )
    eventStatContributions[resolvedEvent.id] = eventStats.scenario.statContributions
    if (eventEffects.baseDamageFlatHitQuotas?.length) {
      hitQuotasByEventId.set(resolvedEvent.id, eventEffects.baseDamageFlatHitQuotas)
    }
    return { ...resolvedEvent, appliedEffectIds: materialized.map((effect) => effect.id) }
  })
  const rotationInput = {
    ...(input.transformCriticalStats ? { transformCriticalStats: input.transformCriticalStats } : {}),
    duration: timeline.duration,
    enemy: { defenseReduction: effectiveDefenseReduction, level: enemy.level, resistance: enemy.resistance },
    ...(rotationEffects ? { effects: rotationEffects } : {}),
    ...(rotationElementOverrides ? { elementOverrides: rotationElementOverrides } : {}),
    ...(rotationAuras ? { sustainedAuras: rotationAuras } : {})
  }
  const parentContext = prepareAdditionalDamageEventParents(
    action.id, ordinaryActionEffects.additionalDamageEvents, timeline, declaredRotationEvents, rotationInput
  )
  const additionalDamageEventAppliedEffects: AppliedCombatActionEffect[] = []
  const resolvedAdditionalDamageEventsById = new Map<string, ResolvedAdditionalDamageEvent>()
  const triggerWasRejected = timeline.events.length === 0 &&
    action.timeline?.damageEvents.some((event) => event.triggerCapability !== undefined || event.sourceOnFieldHpRequirement !== undefined ||
      event.minimumSourceAscension !== undefined || event.maximumSourceAscension !== undefined || event.minimumMoonsignLevel !== undefined ||
      event.requiredActiveEffectIds !== undefined)
  const additionalDamageRotationEvents = (triggerWasRejected ? [] : ordinaryActionEffects.additionalDamageEvents)
    .filter((event) => !event.expectedTriggerProbabilitySource ||
      parentContext.finalCritRates.has(event.expectedTriggerProbabilitySource.triggeringEventId)).map((event) => {
    const parent = event.expectedTriggerProbabilitySource
      ? timeline.events.find((candidate) => candidate.id === event.expectedTriggerProbabilitySource?.triggeringEventId)
      : ordinaryEvents[0]
    const resolvedEvent = resolveAdditionalDamageEventTriggerProbability(event, parentContext.finalCritRates)
    resolvedAdditionalDamageEventsById.set(resolvedEvent.id, resolvedEvent)
    const additionalDamageEventEffects = resolveAdditionalDamageEventEffects({
    targetFrozen: input.targetFrozen ?? false,
      ...actionEffectContext,
      additionalDamageEvent: resolvedEvent,
      candidateSpecialReactionKinds: [],
      effectiveElements: [resolvedEvent.element]
    })
    const additionalDamageEventStats = shared.resolveStats(
      build,
      action,
      gameData,
      buffs,
      artifactStatDeltas,
      resolvedActionParameters,
      additionalDamageEventEffects,
      input.preparation,
      talentTeam
    )
    const eventAppliedEffects = shared.materializeDeferredStatEffects(
      additionalDamageEventEffects.appliedEffects,
      additionalDamageEventStats.rotation.hp,
      additionalDamageEventStats.elementalMasteryForAttackConversion
    )
    additionalDamageEventAppliedEffects.push(...eventAppliedEffects)
    const additionalRotationEvent = shared.createAdditionalDamageRotationEvent(
      action.id,
      build.buildId,
      additionalDamageEventStats.additionalDamageEventRotation,
      resolvedEvent,
      eventAppliedEffects,
      parent?.time ?? 0,
      (event.expectedTriggerProbabilitySource ? parent?.time : parent?.statSnapshotTime) ?? 0,
      additionalDamageEventEffects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
      additionalDamageEventEffects.enemyDefenseIgnore,
      additionalDamageEventEffects.baseDamageFlat,
      shared.resolveMatchedActionDamageScalingTerms(additionalDamageEventEffects, resolvedActionParameters)
    )
    if (additionalDamageEventEffects.baseDamageFlatHitQuotas?.length) {
      hitQuotasByEventId.set(additionalRotationEvent.id, additionalDamageEventEffects.baseDamageFlatHitQuotas)
    }
    eventStatContributions[additionalRotationEvent.id] = additionalDamageEventStats.scenario.statContributions
    return additionalRotationEvent
  })
  const ordinaryRotation = evaluateRotationWithPreparedParents(
    rotationInput, declaredRotationEvents, additionalDamageRotationEvents, parentContext.rotation,
    hitQuotasByEventId, eventStatContributions, input.constellationObserver
  )
  const specialEffectsByEventId = new Map<string, ResolvedCombatActionEffects>()
  const specialStatsByEventId = new Map<string, ReturnType<typeof shared.resolveStats>>()
  // Damage identity is separate from the already resolved talent parameters and real field context.
  const { attackKind: _parentAttackKind, ...independentActionBase } = action
  const independentAction: CombatActionMetadata = { ...independentActionBase, talentSlot: "passive" }
  const resolveSpecialEffects = (
    event: (typeof specialEvents)[number]
  ) => {
    const known = specialEffectsByEventId.get(event.id)
    if (known) return known
    const effects = resolveCombatActionEffects({
    targetFrozen: input.targetFrozen ?? false,
      ...actionEffectContext,
      candidateEventId: event.id,
      candidateSpecialReactionKinds: [event.specialReaction.kind],
      action: event.damageCategory === "independent" ? independentAction : action,
      effectiveElements: [action.element]
    })
    specialEffectsByEventId.set(event.id, effects)
    return effects
  }
  const resolveSpecialStats = (event: (typeof specialEvents)[number]) => {
    const known = specialStatsByEventId.get(event.id)
    if (known) return known
    const stats = shared.resolveStats(
      build,
      action,
      gameData,
      buffs,
      artifactStatDeltas,
      resolvedActionParameters,
      resolveSpecialEffects(event),
      input.preparation,
      talentTeam
    )
    specialStatsByEventId.set(event.id, stats)
    return stats
  }
  const usedSpecialCharges = new Map<string, number>()
  const specialEventResults = [...specialEvents].sort((left, right) => left.time - right.time).flatMap((originalEvent) =>
    consumeSpecialReactionFlatAdditions(resolveSpecialEffects(originalEvent), originalEvent.hitCount, usedSpecialCharges)
    .map(({ effects, hitCount }, index) => {
    const event = { ...originalEvent, hitCount,
      id: index === 0 ? originalEvent.id : `${originalEvent.id}.after-charges` }
    const stats = resolveSpecialStats(originalEvent)
    const scenarioStats = shared.createDeclaredScenarioStats(
      action,
      resolvedActionParameters,
      stats.scenario,
      shared.hasResolvedMultipleScalingTerms(event.part) ? event.part : undefined,
      shared.hasResolvedMultipleScalingTerms(event.part) ? null : event.part.coefficient ?? 0
    )
    const baseDamageTerms = shared.resolveSpecialReactionBaseDamageTerms(
      action,
      event.part,
      stats.rotation,
      shared.resolveEventCoefficientMultiplierForStats(event, stats.rotation)
    )
    const baseDamage = baseDamageTerms.reduce((total, term) => total + term.coefficient * term.value, 0)
    const result = calculateDirectSpecialReactionDamage(
      shared.resolveDirectSpecialReactionInput(
        event.specialReaction,
        baseDamage,
        baseDamageTerms,
        transformSpecialCriticalStats(scenarioStats, `${action.id}.${event.id}`, build.buildId,
          effects.appliedEffects.map(effect => effect.id), input.transformCriticalStats),
        effects,
        getBuffTotal(buffs, "special_reaction_damage_bonus"),
        enemy.resistance,
        effects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
        resolvedActionParameters
      )
    )
    const appliedEffects = shared.materializeDeferredStatEffects(
      effects.appliedEffects,
      stats.rotation.hp,
      stats.elementalMasteryForAttackConversion
    ).filter(effect => shared.isSpecialReactionStatEffect(effect, build.buildId, input.constellationObserver))
    return { appliedEffects, event, result, scenarioStats }
  }))
  const party = [build, ...teammates]
  const stellarSwirlReactionEventResults = stellarSwirlReactionEvents.map((event) => {
    // Element restrictions belong to weighted slots, not to the candidate party.
    const participants = party
    const participantEvaluations = participants.map((participant) => {
      const participantTeammates = party.filter((candidate) => candidate.buildId !== participant.buildId)
      const participantAction: CombatActionMetadata = { ...action, characterId: participant.characterId }
      const participantDeltas = participant.buildId === build.buildId ? artifactStatDeltas : undefined
      const participantContext = shared.resolveScenarioParticipantContext({
        ...(input.preparation ? { preparation: input.preparation } : {}),
        action: participantAction,
        activeEffectIds: resolvedActiveEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        ...(participantDeltas === undefined ? {} : { artifactStatDeltas: participantDeltas }),
        build: participant,
        buffs,
        enemyCount,
        gameData,
        moonsignLevel,
        resolvedActionParameters,
        teammates: participantTeammates
      })
      const effects = resolveCombatActionEffects({
    targetFrozen: input.targetFrozen ?? false,
        constellationObserver: input.constellationObserver,
        action: participantAction,
        fieldContext,
        actionOwnerBuildId: build.buildId,
        activeEffectIds: participantContext.resolvedActiveEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: participantContext.baseStats.scenario.energyRecharge,
        candidateEventId: event.id,
        candidateSpecialReactionKinds: ["stellar_swirl"],
        effectiveElements: [action.element],
        enemyCount,
        gameData,
        moonsignLevel,
        primary: participant,
        ...(participantContext.primaryElement === null ? {} : { primaryElement: participantContext.primaryElement }),
        sourceAttackAfterShareByBuildId,
        sourceFinalAttackByBuildId,
        sourceFinalDefenseByBuildId,
        sourceFinalElementalMasteryByBuildId,
        sourceElementalMasteryBeforeShareByBuildId,
        sourceFinalHpByBuildId,
        sourcePanelCritRateByBuildId,
        ...(participantContext.primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount: participantContext.primaryDifferentElementTeammateCount }),
        ...(participantContext.primarySameElementTeammateCount === null
          ? {}
          : { primarySameElementTeammateCount: participantContext.primarySameElementTeammateCount }),
        ...(participantContext.teamUniqueElementCount === null
          ? {}
          : { teamUniqueElementCount: participantContext.teamUniqueElementCount }),
        teamElements: resolvePartyElements(participant, participantTeammates, gameData),
        teammates: participantTeammates
      })
      const stats = shared.resolveStats(
        participant,
        participantAction,
        gameData,
        buffs,
        participantDeltas,
        resolvedActionParameters,
        effects,
        input.preparation,
        talentTeam
      )
      const appliedEffects = shared.materializeDeferredStatEffects(
        effects.appliedEffects,
        stats.rotation.hp,
        stats.elementalMasteryForAttackConversion
      ).filter(effect => shared.isSpecialReactionStatEffect(effect, participant.buildId, input.constellationObserver))
      return {
        appliedEffects,
        input: {
          element: resolveBuildElement(participant, gameData) ?? action.element,
          ascensionBonus: effects.specialReactionElevation,
          baseDamageBonus: effects.specialReactionBaseDamageBonus,
          baseDamageFlat: effects.specialReactionBaseDamageFlat,
          baseDamageMultiplier: effects.specialReactionBaseDamageMultiplier,
          ...transformSpecialCriticalStats({ critDamage: stats.rotation.critDamage, critRate: stats.rotation.critRate },
            `${action.id}.${event.id}`, participant.buildId, appliedEffects.map(effect => effect.id), input.transformCriticalStats),
          elementalMastery: stats.rotation.elementalMastery,
          enemyResistance: enemy.resistance,
          flatDamageAddition: effects.specialReactionFlatDamageAddition,
          level: participant.level,
          participantId: participant.buildId,
          reactionDamageBonus:
            effects.specialReactionDamageBonus + getBuffTotal(buffs, "special_reaction_damage_bonus"),
          resistanceReduction:
            effects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction")
        },
        label: participant.label,
        participantId: participant.buildId,
        scenarioStats: stats.scenario
      }
    })
    const result = calculateStellarSwirlReactionExpectedDamage({
      event: event.stellarSwirlReaction.event,
      participants: participantEvaluations.map((participant) => participant.input),
      ...(event.stellarSwirlReaction.vortexLevel === undefined
        ? {}
        : { vortexLevel: event.stellarSwirlReaction.vortexLevel })
    })
    const rotationEvent = shared.createDeclaredStellarSwirlReactionRotationEvent(
      action,
      build.buildId,
      event,
      result,
      participantEvaluations
    )
    return {
      appliedEffects: participantEvaluations.flatMap((participant) => participant.appliedEffects),
      rotationEvent,
      scenarioStats: participantEvaluations.find((participant) => participant.participantId === build.buildId)?.scenarioStats
    }
  })
  const specialRotationEvents = specialEventResults.map(({ appliedEffects, event, result }) =>
    shared.createDeclaredSpecialReactionRotationEvent(action, build.buildId, event, result, appliedEffects)
  )
  const rotationEvents = [
    ...ordinaryRotation.events,
    ...specialRotationEvents,
    ...stellarSwirlReactionEventResults.map((entry) => entry.rotationEvent)
  ].sort((left, right) => left.time - right.time)
  const dpr = rotationEvents.reduce((total, event) => total + event.expectedDamage, 0)
  const rotation: RotationResult = { dpr, dps: dpr / timeline.duration, duration: timeline.duration, events: rotationEvents }
  if (input.constellationObserver) for (const event of timeline.events) {
    input.constellationObserver.event(build.buildId, action.id, event.id, "applied",
      "本段已按自身伤害类型进入正式主结果结算；分段额度不重复计作额外命座触发。")
    if (event.part) input.constellationObserver.damagePart(build.buildId, action.id, event.part.id)
    if (event.hitCount > 0 && !("expectedTriggerProbability" in event && event.expectedTriggerProbability === 0)) {
      input.constellationObserver.damageConsumption?.(build.buildId, action.id, event.id, event.part?.id)
    }
  }
  const constellationTalentBonuses = resolveActionTalentLevelBonuses(action, build, talentTeam)
  const appliedEffects = shared.deduplicateAppliedEffects([
    ...materializeAdditionalDamageEventAppliedEffects(ordinaryAppliedEffects, resolvedAdditionalDamageEventsById),
    ...materializeAdditionalDamageEventAppliedEffects(ordinaryEventAppliedEffects, resolvedAdditionalDamageEventsById),
    ...additionalDamageEventAppliedEffects,
    ...specialEventResults.flatMap((entry) => entry.appliedEffects),
    ...stellarSwirlReactionEventResults.flatMap((entry) => entry.appliedEffects),
    ...constellationTalentBonuses.map((bonus) => ({
      id: bonus.id,
      label: bonus.label,
      sourceId: bonus.sourceBuildId,
      target: "talentLevel" as const,
      value: bonus.value
    }))
  ])
  const firstSpecialScenarioStats = specialEventResults[0]?.scenarioStats ?? stellarSwirlReactionEventResults[0]?.scenarioStats
  const stats = ordinaryEvents.length > 0 || !firstSpecialScenarioStats ? ordinaryScenarioStats : firstSpecialScenarioStats
  const result: ExpectedDamageResult = {
    critDamage: rotationEvents.reduce((total, event) => total + event.critDamage, 0),
    expectedDamage: rotation.dpr,
    nonCritDamage: rotationEvents.reduce((total, event) => total + event.nonCritDamage, 0),
    trace: []
  }
  return { appliedEffects, eventStatContributions, parts, result, rotation, stats }
}

/**
 * Evaluates one explicitly declared transformative reaction without deriving aura state, hit timing, or repeated
 * reaction ticks. The content action represents exactly one resolved reaction event.
 */
