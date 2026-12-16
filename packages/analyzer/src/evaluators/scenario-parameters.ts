import { getCharacterCombatDefinition, type CombatActionMetadata } from "@gscombat/content"
import type { ConstellationObserver, ObservedCapabilityRead } from "../core/constellation-observation.js"
import { AnalysisInputError } from "../core/errors.js"
import { assertPreparedParameterGate, matchesPreparedParameterGate, resolvePreparedActionParameters,
  type PreparedActionParameterContext } from "./prepared-parameters.js"

/** Resolves manual inputs and read-only preparations into one integer snapshot map. */
export function resolveActionScenarioParameters(
  action: CombatActionMetadata,
  selectedParameters: Readonly<Record<string, number>> | undefined,
  sourceConstellation: number,
  preparationContext?: PreparedActionParameterContext,
  observer?: Pick<ConstellationObserver, "scenarioParameter" | "preparedParameter" | "parameterCapabilities">
): ReadonlyMap<string, number> {
  if (!Number.isInteger(sourceConstellation) || sourceConstellation < 0 || sourceConstellation > 6) {
    throw new AnalysisInputError("invalid_action_parameters", `Declared action ${action.id} requires a source constellation from 0 to 6`)
  }
  const definitions = action.scenarioParameters ?? []
  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]))
  if (definitionsById.size !== definitions.length) {
    throw new Error(`Declared action ${action.id} has duplicate scenario parameter IDs`)
  }
  if (preparationContext && preparationContext.build.constellation !== sourceConstellation) {
    throw new Error(`Declared action ${action.id} has inconsistent preparation source constellation`)
  }
  const preparedParameters = resolvePreparedActionParameters(action, preparationContext, observer)
  for (const parameterId of Object.keys(selectedParameters ?? {})) {
    if (preparedParameters.has(parameterId)) {
      throw new AnalysisInputError("invalid_action_parameters", `Read-only prepared parameter ${parameterId} for action ${action.id} cannot be overridden`)
    }
    if (!definitionsById.has(parameterId)) {
      throw new AnalysisInputError("invalid_action_parameters", `Declared action ${action.id} does not declare scenario parameter ${parameterId}`)
    }
  }

  const resolved = new Map<string, number>(preparedParameters)
  const observations = observer && preparationContext ? new Map<string, {
    definition: ActionScenarioParameterDefinition; range: ResolvedActionScenarioParameterRange; input: number; eligible: boolean
  }>() : undefined
  for (const definition of definitions) {
    assertScenarioParameterDefinition(action.id, definition)
    const hasSelectedValue = Object.prototype.hasOwnProperty.call(selectedParameters ?? {}, definition.id)
    const range = resolveActionScenarioParameterRange(definition, sourceConstellation)
    const selectedValue = hasSelectedValue ? selectedParameters?.[definition.id] : range.defaultValue
    if (
      typeof selectedValue !== "number" ||
      !Number.isInteger(selectedValue) ||
      selectedValue < range.minimumValue ||
      selectedValue > range.maximumValue ||
      (definition.allowedValues !== undefined && !definition.allowedValues.includes(selectedValue))
    ) {
      throw new AnalysisInputError("invalid_action_parameters",
        `Scenario parameter ${definition.id} for action ${action.id} must be an allowed integer from ${range.minimumValue} to ${range.maximumValue}`
      )
    }
    const requiredConstellation = getScenarioParameterMinimumSourceConstellation(definition, selectedValue)
    if (requiredConstellation !== undefined && sourceConstellation < requiredConstellation) {
      throw new AnalysisInputError("invalid_action_parameters",
        `Scenario parameter ${definition.id} value ${selectedValue} for action ${action.id} requires source constellation ` +
          `${requiredConstellation}, but build has constellation ${sourceConstellation}`
      )
    }
    resolved.set(definition.id, selectedValue)
    observations?.set(definition.id, { definition, range, input: selectedValue, eligible: true })
  }
  for (const definition of definitions) {
    const maximumByParameter = definition.maximumValueByParameter
    if (!maximumByParameter) continue
    const sourceValue = resolved.get(maximumByParameter.parameterId)
    const matchingMaximum = maximumByParameter.values.find((entry) => entry.parameterValue === sourceValue)
    if (!matchingMaximum) {
      throw new Error(
        `Scenario parameter ${definition.id} for action ${action.id} has no maximum for ${maximumByParameter.parameterId}=${sourceValue}`
      )
    }
    const value = resolved.get(definition.id)
    if (value === undefined || value > matchingMaximum.maximumValue) {
      throw new AnalysisInputError("invalid_action_parameters",
        `Scenario parameter ${definition.id} for action ${action.id} must not exceed ${matchingMaximum.maximumValue} when ${maximumByParameter.parameterId}=${sourceValue}`
      )
    }
  }
  // Gate only after validating all original values, including dependent bounds. Never mutate caller input.
  for (const definition of definitions) {
    if (!definition.effectiveWhen) continue
    if (!preparationContext) throw new Error(`Action ${action.id} requires actual party context for effective parameters`)
    const reads: ObservedCapabilityRead[] | undefined = observer?.parameterCapabilities ? [] : undefined
    if (!matchesPreparedParameterGate(definition.effectiveWhen, preparationContext, reads)) {
      resolved.set(definition.id, 0)
      const observation = observations?.get(definition.id)
      if (observation) observation.eligible = false
    } else if (reads) {
      observer?.parameterCapabilities?.(preparationContext.build.buildId, action.id, definition.id, reads)
    }
  }
  if (definitions.length && preparationContext) applyStellarPreparation(action, preparationContext, resolved)
  if (observations && observer && preparationContext) for (const { definition, range, input, eligible } of observations.values()) {
    const rejected = `参数“${definition.label}”的正式有效资格不满足，本次有效值置0，不改保存输入。`
    definition.rangeBySourceConstellation?.forEach((candidate, index) => {
      const selected = index === range.constellationRangeIndex
      observer.scenarioParameter(preparationContext.build.buildId, action.id, definition.id,
        "rangeBySourceConstellation", index, eligible && selected ? "applied" : "condition_unmet",
        !eligible ? rejected : selected
          ? `正式输入校验采用C${candidate.minimumSourceConstellation}范围${range.minimumValue}～${range.maximumValue}，默认${range.defaultValue}，本次输入${input}；后续效果调整另行解释。`
          : "本次输入校验未采用此命座范围，使用了其他阶的有效范围。")
    })
    definition.minimumSourceConstellationByValue?.forEach((candidate, index) => {
      const selected = candidate.value === input
      observer.scenarioParameter(preparationContext.build.buildId, action.id, definition.id,
        "minimumSourceConstellationByValue", index, eligible && selected ? "applied" : "condition_unmet",
        !eligible ? rejected : selected
          ? `正式输入值${input}已通过C${candidate.minimumSourceConstellation}门槛；后续效果调整不属于此输入校验。`
          : `本次输入${input}未选用此条款限定的值${candidate.value}；后续效果调整由效果引用另行解释。`)
    })
  }
  return resolved
}

type ActionScenarioParameterDefinition = NonNullable<CombatActionMetadata["scenarioParameters"]>[number]
type ActionScenarioParameterConstellationRange = NonNullable<
  ActionScenarioParameterDefinition["rangeBySourceConstellation"]
>[number]

interface ResolvedActionScenarioParameterRange {
  readonly constellationRangeIndex?: number
  readonly defaultValue: number
  readonly maximumValue: number
  readonly minimumValue: number
}

/** Resolve one clean snapshot per parameter, even if several hits reference the same count. */
function applyStellarPreparation(action: CombatActionMetadata, context: PreparedActionParameterContext,
  resolved: Map<string, number>): void {
  const events = action.timeline?.damageEvents ?? []
  const applications = action.specialReaction?.stellarStoredElementalApplicationsParameterId ??
    events.find(event => event.specialReaction?.stellarStoredElementalApplicationsParameterId)
      ?.specialReaction?.stellarStoredElementalApplicationsParameterId
  const vortex = events.find(event => event.stellarSwirlReaction?.event === "vortex")?.stellarSwirlReaction?.vortexLevel
  if (!applications && typeof vortex !== "object") return
  const party = [context.build, ...context.teammates]
  const preparation = party.flatMap(member => {
    const rule = getCharacterCombatDefinition(member.characterId)?.stellarPreparation
    return rule && member.ascension >= rule.minimumSourceAscension ? [rule] : []
  })[0]
  if (typeof vortex === "object" && preparation) {
    const count = resolved.get(vortex.parameterId)
    if (count !== undefined) resolved.set(vortex.parameterId, Math.max(count, preparation.minimumVortexStacks))
  }
  if (!applications) return
  const definition = action.scenarioParameters?.find(entry => entry.id === applications)
  const input = resolved.get(applications)
  if (!definition || input === undefined || (!preparation && !action.requiresPolarStarField)) return
  const field = matchesPreparedParameterGate({ triggerCapability: {
    kind: "polar_star_field", provider: "party", recipient: "source"
  } }, context) || matchesPreparedParameterGate({ triggerCapability: {
    kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct"
  } }, context)
  if (field && preparation) resolved.set(applications, Math.min(definition.maximumValue, input + preparation.additionalApplications))
  else if (!field && action.requiresPolarStarField) resolved.set(applications, 0)
}

/** Resolves the highest applicable constellation-specific bounds for one action snapshot input. */
function resolveActionScenarioParameterRange(
  definition: ActionScenarioParameterDefinition,
  sourceConstellation: number
): ResolvedActionScenarioParameterRange {
  let selectedRange: ActionScenarioParameterConstellationRange | undefined
  for (const candidate of definition.rangeBySourceConstellation ?? []) {
    if (candidate.minimumSourceConstellation > sourceConstellation) continue
    if (
      selectedRange === undefined ||
      candidate.minimumSourceConstellation > selectedRange.minimumSourceConstellation
    ) {
      selectedRange = candidate
    }
  }
  return {
    ...(selectedRange ? { constellationRangeIndex: definition.rangeBySourceConstellation!.indexOf(selectedRange) } : {}),
    defaultValue: selectedRange?.defaultValue ?? definition.defaultValue,
    maximumValue: selectedRange?.maximumValue ?? definition.maximumValue,
    minimumValue: selectedRange?.minimumValue ?? definition.minimumValue
  }
}

function assertScenarioParameterDefinition(
  actionId: string,
  definition: NonNullable<CombatActionMetadata["scenarioParameters"]>[number]
): void {
  if (definition.effectiveWhen) {
    assertPreparedParameterGate(actionId, definition.id, definition.effectiveWhen)
    const ranges = [definition, ...(definition.rangeBySourceConstellation ?? []).map(range => ({
      minimumValue: range.minimumValue ?? definition.minimumValue,
      maximumValue: range.maximumValue ?? definition.maximumValue
    }))]
    if (ranges.some(range => range.minimumValue > 0 || range.maximumValue < 0) ||
      (definition.allowedValues && !definition.allowedValues.includes(0))) {
      throw new Error(`Scenario parameter ${definition.id} for action ${actionId} must allow zero for its effective gate`)
    }
  }
  if (!definition.id || !Number.isInteger(definition.defaultValue) || !Number.isInteger(definition.minimumValue)) {
    throw new Error(`Scenario parameter declaration for action ${actionId} must use a non-empty integer ID and bounds`)
  }
  if (!Number.isInteger(definition.maximumValue) || definition.minimumValue > definition.maximumValue) {
    throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has invalid bounds`)
  }
  if (definition.defaultValue < definition.minimumValue || definition.defaultValue > definition.maximumValue) {
    throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an out-of-range default`)
  }
  const constellationRanges = definition.rangeBySourceConstellation
  if (constellationRanges) {
    const thresholds = new Set<number>()
    for (const range of constellationRanges) {
      if (
        !Number.isInteger(range.minimumSourceConstellation) ||
        range.minimumSourceConstellation < 1 ||
        range.minimumSourceConstellation > 6
      ) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an invalid constellation range threshold`)
      }
      if (thresholds.has(range.minimumSourceConstellation)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has duplicate constellation range thresholds`)
      }
      thresholds.add(range.minimumSourceConstellation)
      if (range.defaultValue === undefined && range.maximumValue === undefined && range.minimumValue === undefined) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an empty constellation range`)
      }
      if (
        (range.defaultValue !== undefined && !Number.isInteger(range.defaultValue)) ||
        (range.maximumValue !== undefined && !Number.isInteger(range.maximumValue)) ||
        (range.minimumValue !== undefined && !Number.isInteger(range.minimumValue))
      ) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has non-integer constellation range bounds`)
      }
      const minimumValue = range.minimumValue ?? definition.minimumValue
      const maximumValue = range.maximumValue ?? definition.maximumValue
      const defaultValue = range.defaultValue ?? definition.defaultValue
      if (minimumValue > maximumValue || defaultValue < minimumValue || defaultValue > maximumValue) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has invalid constellation range bounds`)
      }
    }
  }
  if (definition.allowedValues) {
    const allowedValues = new Set<number>()
    for (const value of definition.allowedValues) {
      if (!Number.isInteger(value) || !isScenarioParameterValueWithinAnyDeclaredRange(definition, value)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an out-of-range allowed value`)
      }
      if (allowedValues.has(value)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has duplicate allowed values`)
      }
      allowedValues.add(value)
    }
    if (!allowedValues.has(definition.defaultValue)) {
      throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has a disallowed default`)
    }
    for (const range of constellationRanges ?? []) {
      const defaultValue = range.defaultValue ?? definition.defaultValue
      if (!allowedValues.has(defaultValue)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has a disallowed constellation default`)
      }
    }
  }
  const constellationRequirements = definition.minimumSourceConstellationByValue
  if (constellationRequirements) {
    const gatedValues = new Set<number>()
    for (const requirement of constellationRequirements) {
      if (
        !Number.isInteger(requirement.minimumSourceConstellation) ||
        requirement.minimumSourceConstellation < 1 ||
        requirement.minimumSourceConstellation > 6
      ) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an invalid constellation threshold`)
      }
      if (
        !Number.isInteger(requirement.value) ||
        !isScenarioParameterValueWithinRangeAtConstellation(
          definition,
          requirement.value,
          requirement.minimumSourceConstellation
        )
      ) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an out-of-range constellation-gated value`)
      }
      if (definition.allowedValues && !definition.allowedValues.includes(requirement.value)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} gates a disallowed value`)
      }
      if (gatedValues.has(requirement.value)) {
        throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has duplicate constellation-gated values`)
      }
      gatedValues.add(requirement.value)
    }
  }
  const maximumByParameter = definition.maximumValueByParameter
  if (!maximumByParameter) return
  if (!maximumByParameter.parameterId || maximumByParameter.values.length === 0) {
    throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an invalid dependent maximum`)
  }
  const sourceValues = new Set<number>()
  for (const entry of maximumByParameter.values) {
    if (!Number.isInteger(entry.parameterValue) || !Number.isInteger(entry.maximumValue)) {
      throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has non-integer dependent bounds`)
    }
    if (!isScenarioParameterValueWithinAnyDeclaredRange(definition, entry.maximumValue)) {
      throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has an out-of-range dependent maximum`)
    }
    if (sourceValues.has(entry.parameterValue)) {
      throw new Error(`Scenario parameter ${definition.id} for action ${actionId} has duplicate dependent bounds`)
    }
    sourceValues.add(entry.parameterValue)
  }
}

function isScenarioParameterValueWithinAnyDeclaredRange(
  definition: ActionScenarioParameterDefinition,
  value: number
): boolean {
  if (value >= definition.minimumValue && value <= definition.maximumValue) return true
  return (definition.rangeBySourceConstellation ?? []).some((range) => {
    const minimumValue = range.minimumValue ?? definition.minimumValue
    const maximumValue = range.maximumValue ?? definition.maximumValue
    return value >= minimumValue && value <= maximumValue
  })
}

function isScenarioParameterValueWithinRangeAtConstellation(
  definition: ActionScenarioParameterDefinition,
  value: number,
  sourceConstellation: number
): boolean {
  const range = resolveActionScenarioParameterRange(definition, sourceConstellation)
  return value >= range.minimumValue && value <= range.maximumValue
}

/** Returns the source-constellation threshold for one declared snapshot value, when it has one. */
export function getScenarioParameterMinimumSourceConstellation(
  definition: NonNullable<CombatActionMetadata["scenarioParameters"]>[number],
  value: number
): number | undefined {
  return definition.minimumSourceConstellationByValue?.find((entry) => entry.value === value)?.minimumSourceConstellation
}
