import type { CombatActionMetadata, CombatActionPreparedParameter, CombatPreparedParameterGate } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import type { ConstellationObserver, ObservedCapabilityRead } from "../core/constellation-observation.js"
import type { FieldContext } from "../core/field-presence.js"
import { assertQualifiedProviderCountSelector, countQualifiedCapabilityProviders, findCapabilityProviders } from "../scenario/capabilities.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { getCapabilityQueryObservations } from "../scenario/capability-observation.js"

/** Actual party and source context, kept separate from caller-editable action parameters. */
export interface PreparedActionParameterContext {
  readonly build: CharacterBuild
  readonly teammates: readonly CharacterBuild[]
  readonly fieldContext: FieldContext
  readonly activeEffectIds: readonly string[]
  readonly gameData: GameDataRepository
  readonly enemyCount?: number
}

/** Resolves finite read-only preparations into the existing action-parameter map, without cross-value dependencies. */
export function resolvePreparedActionParameters(
  action: CombatActionMetadata,
  context: PreparedActionParameterContext | undefined,
  observer?: Pick<ConstellationObserver, "preparedParameter" | "parameterCapabilities">
): ReadonlyMap<string, number> {
  const definitions = action.preparedParameters ?? []
  const ids = new Set((action.scenarioParameters ?? []).map(parameter => parameter.id))
  for (const definition of definitions) {
    assertPreparedParameterDefinition(action.id, definition)
    if (ids.has(definition.id)) throw new Error(`Action ${action.id} has duplicate or conflicting parameter ${definition.id}`)
    ids.add(definition.id)
  }
  if (definitions.length === 0) return new Map()
  if (!context) throw new Error(`Action ${action.id} requires actual party context for read-only preparation`)
  const resolved = new Map<string, number>()
  const capabilityInput = {
    builds: [context.build, ...context.teammates], fieldContext: context.fieldContext,
    activeEffectIds: context.activeEffectIds, sourceBuildId: context.build.buildId,
    recipientBuildId: context.build.buildId, gameData: context.gameData,
    ...(context.enemyCount === undefined ? {} : { enemyCount: context.enemyCount })
  }
  for (const definition of definitions) {
    let value: number
    let selectedReads: ObservedCapabilityRead[] | undefined = observer?.parameterCapabilities ? [] : undefined
    if (definition.kind === "qualified_provider_count") {
      const eligible = matchesPreparedParameterGate(definition, context, selectedReads)
      value = eligible ? countQualifiedCapabilityProviders({ ...capabilityInput, selector: definition.selector }, selectedReads) : 0
      if (!eligible) selectedReads = []
      observer?.preparedParameter(context.build.buildId, action.id, definition.id, undefined,
        eligible ? "applied" : context.build.constellation > (definition.maximumSourceConstellation ?? 6)
          ? "constellation_replaced" : "condition_unmet",
        eligible ? `自动准备“${definition.label}”采用合格来源数${value}；仅说明动作准备取值，具体伤害段资格另行解释。`
          : `自动准备“${definition.label}”的来源资格不满足，本次取0。`)
    } else {
      value = definition.defaultValue
      const matchedCases: boolean[] | undefined = observer ? [] : undefined
      let selectedIndex: number | undefined
      for (const candidate of definition.cases) {
        const reads: ObservedCapabilityRead[] | undefined = observer?.parameterCapabilities ? [] : undefined
        const eligible = matchesPreparedParameterGate(candidate, context, reads)
        matchedCases?.push(eligible)
        if (eligible) {
          value = candidate.value
          selectedReads = reads
          if (matchedCases) selectedIndex = matchedCases.length - 1
        }
      }
      if (observer && matchedCases) definition.cases.forEach((candidate, index) => {
        const selected = index === selectedIndex
        const replaced = context.build.constellation > (candidate.maximumSourceConstellation ?? 6)
        observer.preparedParameter(context.build.buildId, action.id, definition.id, index,
          selected ? "applied" : replaced ? "constellation_replaced" : "condition_unmet",
          selected ? `自动准备“${definition.label}”采用第${index + 1}档，取值${value}；仅说明动作准备取值，具体伤害段资格另行解释。`
            : matchedCases[index] ? `自动准备“${definition.label}”的第${index + 1}档虽满足资格，但被后续档位覆盖，本次取值${value}。`
              : replaced ? `自动准备“${definition.label}”的第${index + 1}档已超出最高命座，由更高命座替换。`
                : `自动准备“${definition.label}”的第${index + 1}档来源／队伍资格不满足，本次取值${value}。`)
      })
    }
    if (!Number.isSafeInteger(value) || value < 0) throw new Error(`Action ${action.id} resolved invalid preparation ${definition.id}`)
    resolved.set(definition.id, value)
    if (selectedReads) observer?.parameterCapabilities?.(context.build.buildId, action.id, definition.id, selectedReads)
  }
  return resolved
}

/** Tests one finite preparation gate using the actual source and party, without changing field identity. */
export function matchesPreparedParameterGate(gate: CombatPreparedParameterGate, context: PreparedActionParameterContext,
  observations?: ObservedCapabilityRead[]): boolean {
  const { build } = context
  if (build.ascension < (gate.minimumSourceAscension ?? 0) || build.ascension > (gate.maximumSourceAscension ?? 6) ||
    build.constellation < (gate.minimumSourceConstellation ?? 0) || build.constellation > (gate.maximumSourceConstellation ?? 6)) return false
  if (gate.minimumMoonsignLevel || gate.condition) {
    const teamState = resolveTeamState(build, context.teammates, context.gameData)
    if (gate.condition && !teamState.hexereiSecretRite) return false
    if (gate.minimumMoonsignLevel) {
      const rank = { none: 0, nascent_gleam: 1, ascendant_gleam: 2 }
      if (rank[teamState.moonsign.level] < rank[gate.minimumMoonsignLevel]) return false
    }
  }
  if (!gate.triggerCapability) return true
  const providers = findCapabilityProviders({
    builds: [build, ...context.teammates], fieldContext: context.fieldContext,
    activeEffectIds: context.activeEffectIds, sourceBuildId: build.buildId, recipientBuildId: build.buildId,
    requirement: gate.triggerCapability, gameData: context.gameData,
    ...(observations ? { observeEquipmentOpportunities: true } : {}),
    ...(context.enemyCount === undefined ? {} : { enemyCount: context.enemyCount })
  })
  const present = providers.length > 0
  if (present === (gate.triggerCapability.present ?? true)) {
    observations?.push(...getCapabilityQueryObservations(gate.triggerCapability, providers))
  }
  return present === (gate.triggerCapability.present ?? true)
}

function assertPreparedParameterDefinition(actionId: string, definition: CombatActionPreparedParameter): void {
  if (!definition.id || !definition.label) throw new Error(`Action ${actionId} has an unnamed read-only parameter`)
  if (definition.kind === "qualified_provider_count") {
    assertQualifiedProviderCountSelector(definition.selector)
    assertPreparedParameterGate(actionId, definition.id, definition)
    return
  }
  if (definition.kind !== "gated" || !Number.isSafeInteger(definition.defaultValue) || definition.defaultValue < 0 ||
    definition.cases.length === 0) throw new Error(`Action ${actionId} has invalid preparation ${definition.id}`)
  for (const candidate of definition.cases) {
    if (!Number.isSafeInteger(candidate.value) || candidate.value < 0) {
      throw new Error(`Action ${actionId} has a non-integer preparation case for ${definition.id}`)
    }
    assertPreparedParameterGate(actionId, definition.id, candidate)
  }
}

/** Rejects malformed finite source, Moonsign and shared party conditions before resolving a preparation. */
export function assertPreparedParameterGate(actionId: string, parameterId: string, gate: CombatPreparedParameterGate): void {
  const valid = (value: number | undefined, minimum: number, maximum: number) =>
    value === undefined || (Number.isInteger(value) && value >= minimum && value <= maximum)
  if (!valid(gate.minimumSourceAscension, 0, 6) || !valid(gate.maximumSourceAscension, 0, 6) ||
    !valid(gate.minimumSourceConstellation, 1, 6) || !valid(gate.maximumSourceConstellation, 0, 5) ||
    (gate.minimumSourceAscension ?? 0) > (gate.maximumSourceAscension ?? 6) ||
    (gate.minimumSourceConstellation ?? 0) > (gate.maximumSourceConstellation ?? 6) ||
    (gate.minimumMoonsignLevel !== undefined && !["nascent_gleam", "ascendant_gleam"].includes(gate.minimumMoonsignLevel)) ||
    (gate.condition !== undefined && (!gate.condition || gate.condition.kind !== "hexerei_secret_rite" ||
      Object.keys(gate.condition).some(key => key !== "kind")))) {
    throw new Error(`Action ${actionId} has invalid source gates for parameter ${parameterId}`)
  }
}
