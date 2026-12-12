import type { createCombatAuthoringAuditReport, createCombatCoverageReport } from "@gscombat/analyzer"
import {
  normalizeProjectedMetricLabel,
  type CombatActionMetadata,
  type CombatActionPreparedParameter,
  type CombatDamagePart,
  type CombatElementOverrideEffect,
  type CombatMetricDefinition,
  type CombatPreparedParameterGate,
  type CombatTeamTalentLevelBonus,
  type MultiScalingCombatDamagePart
} from "@gscombat/content"
import type { CombatAuthoringAuditReport, CombatCoverageReport } from "@gscombat/contracts"

type SerializedCombatAction = CombatCoverageReport["characters"][number]["actions"][number]
type SerializedCombatTimelineEvent = NonNullable<SerializedCombatAction["timeline"]>["damageEvents"][number]
type SerializedPreparedParameter = NonNullable<SerializedCombatAction["preparedParameters"]>[number]

function hasMultipleScalingTerms(part: CombatDamagePart): part is MultiScalingCombatDamagePart {
  return part.scalingTerms !== undefined
}

/** Projects immutable combat content into mutable JSON-safe coverage response data. */
export function serializeCombatAction(
  action: CombatActionMetadata
): SerializedCombatAction {
  const {
    damageParts,
    intrinsicEffects,
    legacyAutomaticEffectIds,
    parameterReferences,
    preparedParameters,
    scenarioParameters,
    timeline,
    ...baseAction
  } = action
  return {
    ...baseAction,
    ...(preparedParameters ? { preparedParameters: preparedParameters.map(serializePreparedParameter) } : {}),
    ...(legacyAutomaticEffectIds ? { legacyAutomaticEffectIds: [...legacyAutomaticEffectIds] } : {}),
    ...(damageParts
      ? {
          damageParts: damageParts.map((part) => {
            if (hasMultipleScalingTerms(part)) {
              return {
                id: part.id,
                scalingTerms: part.scalingTerms.map(
                  ({ coefficientMultiplierSnapshotChecks: _multiplierChecks, snapshotChecks: _snapshotChecks, ...term }) => ({
                    ...term
                  })
                )
              }
            }
            const { snapshotChecks: _snapshotChecks, ...serializedPart } = part
            return { ...serializedPart }
          })
        }
      : {}),
    ...(intrinsicEffects ? { intrinsicEffects: intrinsicEffects.map(serializeCombatIntrinsicEffect) } : {}),
    ...(timeline
      ? {
          timeline: {
            damageEvents: timeline.damageEvents.map(serializeCombatTimelineEvent),
            duration: timeline.duration
          }
        }
      : {}),
    ...(parameterReferences
      ? {
          parameterReferences: parameterReferences.map((reference) =>
            reference.source === "raw" ? { ...reference, path: [...reference.path] } : { ...reference }
          )
        }
      : {}),
    ...(scenarioParameters
      ? {
          scenarioParameters: scenarioParameters.map(({
            allowedValues,
            maximumValueByParameter,
            minimumSourceConstellationByValue,
            rangeBySourceConstellation,
            ...parameter
          }) => ({
            ...parameter,
            ...(allowedValues ? { allowedValues: [...allowedValues] } : {}),
            ...(minimumSourceConstellationByValue
              ? { minimumSourceConstellationByValue: minimumSourceConstellationByValue.map(value => ({ ...value })) } : {}),
            ...(maximumValueByParameter
              ? {
                  maximumValueByParameter: {
                    ...maximumValueByParameter,
                    values: maximumValueByParameter.values.map((value) => ({ ...value }))
                  }
                }
              : {}),
            ...(rangeBySourceConstellation
              ? { rangeBySourceConstellation: rangeBySourceConstellation.map((range) => ({ ...range })) }
              : {})
          }))
        }
      : {})
  }
}

/** Copies only the finite authored gate; no player value or execution state is exposed. */
function serializePreparedGate(gate: CombatPreparedParameterGate) {
  const query = gate.triggerCapability
  return {
    ...(gate.minimumSourceAscension === undefined ? {} : { minimumSourceAscension: gate.minimumSourceAscension }),
    ...(gate.maximumSourceAscension === undefined ? {} : { maximumSourceAscension: gate.maximumSourceAscension }),
    ...(gate.minimumSourceConstellation === undefined ? {} : { minimumSourceConstellation: gate.minimumSourceConstellation }),
    ...(gate.maximumSourceConstellation === undefined ? {} : { maximumSourceConstellation: gate.maximumSourceConstellation }),
    ...(query ? { triggerCapability: serializePreparedCapabilityRequirement(query) } : {})
  }
}

/** Deep-copies the finite capability predicate into JSON-owned collections. */
function serializePreparedCapabilityRequirement(query: NonNullable<CombatPreparedParameterGate["triggerCapability"]>) {
  const { elements, counterpartElements, reactionElements, hitKinds, specialReactions,
    distinctHitKinds, opportunityWindow, ...base } = query
  return {
    ...base,
    ...(elements ? { elements: [...elements] } : {}),
    ...(counterpartElements ? { counterpartElements: [...counterpartElements] } : {}),
    ...(reactionElements ? { reactionElements: [...reactionElements] } : {}),
    ...(hitKinds ? { hitKinds: [...hitKinds] } : {}),
    ...(specialReactions ? { specialReactions: [...specialReactions] } : {}),
    ...(distinctHitKinds ? { distinctHitKinds: { ...distinctHitKinds } } : {}),
    ...(opportunityWindow ? { opportunityWindow: { ...opportunityWindow } } : {})
  }
}

/** Keeps read-only preparation metadata separate from editable scenario parameters. */
function serializePreparedParameter(parameter: CombatActionPreparedParameter): SerializedPreparedParameter {
  const identity = { id: parameter.id, label: parameter.label }
  if (parameter.kind === "qualified_provider_count") return {
    ...identity,
    ...serializePreparedGate(parameter),
    kind: parameter.kind,
    selector: { ...parameter.selector, nativeElements: [...parameter.selector.nativeElements] }
  }
  return {
    ...identity,
    kind: parameter.kind,
    defaultValue: parameter.defaultValue,
    cases: parameter.cases.map((entry) => ({ ...serializePreparedGate(entry), value: entry.value }))
  }
}

/** Clones source-owned team levels without changing saved Build talent levels. */
function serializeTeamTalentLevelBonus(
  bonus: CombatTeamTalentLevelBonus
): NonNullable<CombatCoverageReport["characters"][number]["teamTalentLevelBonuses"]>[number] {
  const { condition, ...base } = bonus
  return {
    ...base,
    source: { ...bonus.source },
    ...(condition ? { condition: {
      kind: condition.kind,
      elements: [...condition.elements],
      ...(condition.requiredElements ? { requiredElements: [...condition.requiredElements] } : {})
    } } : {})
  }
}

/** Copies one discriminated timeline event without leaking maintainer-only snapshot checks. */
function serializeCombatTimelineEvent(
  event: NonNullable<CombatActionMetadata["timeline"]>["damageEvents"][number]
): SerializedCombatTimelineEvent {
  const baseTiming = {
    at: event.at,
    ...(event.requiredActiveEffectIds === undefined ? {} : { requiredActiveEffectIds: [...event.requiredActiveEffectIds] }),
    ...(event.minimumMoonsignLevel === undefined ? {} : { minimumMoonsignLevel: event.minimumMoonsignLevel }),
    ...(event.minimumSourceAscension === undefined ? {} : { minimumSourceAscension: event.minimumSourceAscension }),
    ...(event.maximumSourceAscension === undefined ? {} : { maximumSourceAscension: event.maximumSourceAscension }),
    ...(event.sourceOnFieldHpRequirement === undefined ? {} : {
      sourceOnFieldHpRequirement: { ...event.sourceOnFieldHpRequirement }
    }),
    ...(event.hitCount === undefined
      ? {}
      : { hitCount: typeof event.hitCount === "number" ? event.hitCount
        : event.hitCount.kind === "scenario_parameter_lookup"
          ? { ...event.hitCount, values: event.hitCount.values.map(entry => ({ ...entry })) }
          : { ...event.hitCount } }),
    id: event.id,
    ...(event.maximumSourceConstellation === undefined
      ? {}
      : { maximumSourceConstellation: event.maximumSourceConstellation }),
    ...(event.minimumSourceConstellation === undefined
      ? {}
      : { minimumSourceConstellation: event.minimumSourceConstellation })
  }
  const timing = event.snapshot === "time"
    ? { ...baseTiming, snapshot: "time" as const, snapshotAt: event.snapshotAt }
    : { ...baseTiming, snapshot: event.snapshot }
  if (event.stellarSwirlReaction !== undefined) {
    const stellarSwirlReaction = event.stellarSwirlReaction.event === "trigger"
      ? { event: "trigger" as const }
      : {
          event: "vortex" as const,
          vortexLevel: requireStellarVortexLevel(event.stellarSwirlReaction.vortexLevel, event.id)
        }
    return {
      ...timing,
      stellarSwirlReaction
    }
  }

  const coefficientMultiplier = event.coefficientMultiplier
  const elementalApplication = event.elementalApplication
  return {
    ...timing,
    ...(coefficientMultiplier
      ? {
          coefficientMultiplier:
            coefficientMultiplier.kind === "fixed"
              ? { kind: "fixed", multiplier: coefficientMultiplier.multiplier }
              : coefficientMultiplier.kind === "source_final_attack_bonus"
              ? { ...coefficientMultiplier }
              : coefficientMultiplier.kind === "scenario_parameter_lookup"
              ? {
                  ...coefficientMultiplier,
                  values: coefficientMultiplier.values.map((value) => ({ ...value }))
                }
              : {
                  base: coefficientMultiplier.base,
                  kind: coefficientMultiplier.kind,
                  parameterId: coefficientMultiplier.parameterId,
                  perParameterTalentCoefficientId: coefficientMultiplier.perParameterTalentCoefficientId
                }
        }
      : {}),
    damagePartId: event.damagePartId,
    ...(event.damageCategory === undefined ? {} : { damageCategory: event.damageCategory }),
    ...(elementalApplication
      ? {
          elementalApplication: {
            ...elementalApplication,
            icd: { ...elementalApplication.icd }
          }
        }
      : {}),
    ...(event.elementOverrideTarget === undefined ? {} : { elementOverrideTarget: event.elementOverrideTarget }),
    ...(event.specialReaction === undefined ? {} : { specialReaction: { ...event.specialReaction } })
  }
}

/** Narrows an audited Stellar-Vortex level for the public discriminated response schema. */
function requireStellarVortexLevel(
  level: number | { readonly parameterId: string } | undefined,
  eventId: string
): number | { parameterId: string } {
  if (typeof level === "number" && Number.isInteger(level) && level >= 1 && level <= 6) return level
  if (typeof level === "object" && level.parameterId.length > 0) return { parameterId: level.parameterId }
  throw new Error(`Stellar-Swirl vortex event ${eventId} must declare level 1 through 6 or a parameter reference`)
}

/** Copies one action-owned intrinsic effect into the mutable JSON coverage response. */
function serializeCombatIntrinsicEffect(
  effect: NonNullable<CombatActionMetadata["intrinsicEffects"]>[number]
) {
  if (effect.kind === "flat") {
    const { scenarioParameterMultiplier, snapshotChecks, ...baseEffect } = effect
    return {
      ...baseEffect,
      ...(snapshotChecks ? { snapshotChecks: snapshotChecks.map((check) => ({ ...check })) } : {}),
      ...(scenarioParameterMultiplier
        ? { scenarioParameterMultiplier: serializeCombatIntrinsicEffectScenarioMultiplier(scenarioParameterMultiplier) }
        : {})
    }
  }
  const {
    maximumValueSnapshotChecks,
    scenarioParameterMultiplier,
    snapshotChecks,
    sourceStatMaximumSnapshotChecks,
    sourceStatOffsetSnapshotChecks,
    ...baseEffect
  } = effect
  return {
    ...baseEffect,
    ...(snapshotChecks ? { snapshotChecks: snapshotChecks.map((check) => ({ ...check })) } : {}),
    ...(maximumValueSnapshotChecks
      ? { maximumValueSnapshotChecks: maximumValueSnapshotChecks.map((check) => ({ ...check })) }
      : {}),
    ...(sourceStatMaximumSnapshotChecks
      ? { sourceStatMaximumSnapshotChecks: sourceStatMaximumSnapshotChecks.map((check) => ({ ...check })) }
      : {}),
    ...(sourceStatOffsetSnapshotChecks
      ? { sourceStatOffsetSnapshotChecks: sourceStatOffsetSnapshotChecks.map((check) => ({ ...check })) }
      : {}),
    ...(scenarioParameterMultiplier
      ? { scenarioParameterMultiplier: serializeCombatIntrinsicEffectScenarioMultiplier(scenarioParameterMultiplier) }
      : {})
  }
}

/** Copies one action-owned scenario multiplier into the mutable JSON coverage response. */
function serializeCombatIntrinsicEffectScenarioMultiplier(
  multiplier: NonNullable<NonNullable<CombatActionMetadata["intrinsicEffects"]>[number]["scenarioParameterMultiplier"]>
) {
  if (!("values" in multiplier)) return { ...multiplier }
  return { ...multiplier, values: multiplier.values.map((value) => ({ ...value })) }
}

/** Copies one content-owned elemental override effect into the mutable JSON API response. */
export function serializeCombatElementOverrideEffect(
  effect: CombatElementOverrideEffect
): CombatCoverageReport["characters"][number]["effects"][number] {
  const { requiredActiveEffectIds, ...declaration } = effect
  const dependencies = requiredActiveEffectIds ? { requiredActiveEffectIds: [...requiredActiveEffectIds] } : {}
  if (declaration.durationSeconds !== undefined) return { ...declaration, ...dependencies,
    eligibleWeaponTypes: [...declaration.eligibleWeaponTypes] }
  return {
    ...declaration,
    ...dependencies,
    durationChecks: declaration.durationChecks.map((check) => ({ ...check })),
    durationParameter: { ...declaration.durationParameter },
    eligibleWeaponTypes: [...declaration.eligibleWeaponTypes]
  }
}

/** Projects a content-owned metric declaration into the stable public selection catalog. */
export function serializeCombatMetric(
  metric: CombatMetricDefinition
): CombatCoverageReport["characters"][number]["metrics"][number] {
  return {
    id: metric.id,
    kind: metric.kind,
    label: normalizeProjectedMetricLabel(metric.label),
    ...(metric.minimumSourceConstellation === undefined
      ? {}
      : { minimumSourceConstellation: metric.minimumSourceConstellation }),
    sourceActionId: metric.sourceActionId,
    status: metric.status,
    target: metric.target
  }
}

/** Serializes a complete combat-coverage report without leaking readonly domain collections. */
export function serializeCombatCoverageReport(
  report: ReturnType<typeof createCombatCoverageReport>
): CombatCoverageReport {
  return {
    characterStatusCounts: { ...report.characterStatusCounts },
    characters: report.characters.map(({ teamTalentLevelBonuses, ...character }) => ({
      ...character,
      actions: character.actions.map(serializeCombatAction),
      effects: character.effects.map(serializeCombatElementOverrideEffect),
      metrics: character.metrics.map(serializeCombatMetric),
      ...(teamTalentLevelBonuses
        ? { teamTalentLevelBonuses: teamTalentLevelBonuses.map(serializeTeamTalentLevelBonus) } : {}),
      parameterGroups: [...character.parameterGroups]
    })),
    totalCharacters: report.totalCharacters,
    verifiedActionCount: report.verifiedActionCount,
    verifiedMetricCount: report.verifiedMetricCount
  }
}

/** Serializes a complete combat-authoring audit report into mutable response values. */
export function serializeCombatAuthoringAuditReport(
  report: ReturnType<typeof createCombatAuthoringAuditReport>
): CombatAuthoringAuditReport {
  return {
    characters: report.characters.map((character) => ({
      ...character,
      candidateTalentParameterOwners: character.candidateTalentParameterOwners.map((owner) => ({
        ...owner,
        coreTalentGroups: { ...owner.coreTalentGroups }
      })),
      declaredActionIds: [...character.declaredActionIds],
      inherentBaseStats: { ...character.inherentBaseStats }
    })),
    readinessCounts: { ...report.readinessCounts },
    totalStaticCharacters: report.totalStaticCharacters,
    unboundTalentParameterOwnerIds: [...report.unboundTalentParameterOwnerIds]
  }
}
