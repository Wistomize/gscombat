import { getCharacterCombatDefinition, type CombatScalarMetricDefinition } from "@gscombat/content"
import { resolveSupportFieldContext, type FieldContext } from "../core/field-presence.js"
import { normalizeScenarioEffectSelections } from "../effects/effect-selection.js"
import { findCapabilityProviders } from "../scenario/capabilities.js"
import { recordProvider } from "../scenario/capability-observation.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { supportActionSelections } from "./source-party-stats.js"
import type { CombatMetricConditionEvaluation, EvaluateCombatMetricInput } from "./types.js"
import type { ConstellationObserver, ObservedCapabilityRead } from "../core/constellation-observation.js"

/** Validates a shield's source capability using the same prepared party state and actual foreground as damage effects. */
export function resolveShieldCapabilityConditions(
  metric: CombatScalarMetricDefinition, input: EvaluateCombatMetricInput,
  recipientBuildId: string | undefined, fieldContext: FieldContext = resolveSupportFieldContext(input.build.buildId),
  observer?: ConstellationObserver
): readonly CombatMetricConditionEvaluation[] {
  const id = metric.sourceShieldCapabilityId
  if (id === undefined) return []
  const capability = getCharacterCombatDefinition(input.build.characterId)?.capabilities?.find(entry => entry.id === id)
  if (!capability || capability.kind !== "shield") throw new Error(`Invalid shield capability ${id} for ${metric.id}`)
  const teammates = input.context?.teammates ?? []
  const scenario = normalizeScenarioEffectSelections({
    primary: input.build, teammates: [...teammates], targetActionId: metric.sourceActionId,
    gameDataVersion: input.gameData.getManifest().gameVersion, externalBuffs: [],
    enemy: { level: 100, name: "护盾准备", resistance: 0.1, defenseReduction: 0 },
    conditions: { ...supportActionSelections(input.context?.activeEffectIds ?? [], input.context?.activeEffectSourceBuildIds),
      enemyCount: input.context?.source?.enemyCount ?? 1,
      ...(input.context?.onFieldBuildId ? { onFieldBuildId: input.context.onFieldBuildId } : {}) }
  }, input.gameData, resolveTeamState(input.build, teammates, input.gameData))
  const providers = recipientBuildId === undefined ? [] : findCapabilityProviders({
    ...(observer?.supportConditionCapabilities ? { observeEquipmentOpportunities: true } : {}),
    builds: [input.build, ...teammates], fieldContext, activeEffectIds: scenario.conditions.activeEffectIds,
    requirement: { kind: "shield", provider: "source", recipient: "recipient" },
    sourceBuildId: input.build.buildId, recipientBuildId, gameData: input.gameData
  })
  const provider = providers.find(provider => provider.capability.id === id)
  const conditions: CombatMetricConditionEvaluation[] = [{ kind: "source_shield_capability", capabilityId: id, label: capability.label,
    satisfied: provider !== undefined }]
  if (provider && observer?.supportConditionCapabilities) {
    const reads: ObservedCapabilityRead[] = []
    recordProvider(reads, provider)
    observer.supportConditionCapabilities(input.build.buildId, metric.id, reads)
  }
  observer?.supportCapability(input.build.buildId, metric.id, id, conditions)
  return conditions
}
