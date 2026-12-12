import { getCharacterCombatDefinition, type CombatScaledHealingMetricDefinition } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import type { FieldContext } from "../core/field-presence.js"
import { findCapabilityProviders } from "../scenario/capabilities.js"
import { recordProvider } from "../scenario/capability-observation.js"
import type { CombatMetricConditionEvaluation } from "./types.js"
import type { ConstellationObserver, ObservedCapabilityRead } from "../core/constellation-observation.js"

/** Gates a source-owned heal or its probability without accepting another kit or recipient as proof. */
export function resolveHealingCapabilityConditions(
  metric: Pick<CombatScaledHealingMetricDefinition, "id" | "sourceHealingCapabilityId">,
  build: CharacterBuild,
  recipientBuildId: string,
  teammates: readonly CharacterBuild[],
  gameData: GameDataRepository,
  fieldContext: FieldContext,
  activeEffectIds: readonly string[],
  observer?: ConstellationObserver
): readonly CombatMetricConditionEvaluation[] {
  const capabilityId = metric.sourceHealingCapabilityId
  if (capabilityId === undefined) return []
  const capability = getCharacterCombatDefinition(build.characterId)?.capabilities?.find(entry => entry.id === capabilityId)
  if (!capability || capability.kind !== "healing") {
    throw new Error(`Healing metric ${metric.id} references an invalid source healing capability ${capabilityId}`)
  }
  const providers = findCapabilityProviders({ builds: [build, ...teammates], fieldContext, activeEffectIds,
    ...(observer?.supportConditionCapabilities ? { observeEquipmentOpportunities: true } : {}),
    requirement: { kind: "healing", provider: "source", recipient: "recipient" },
    sourceBuildId: build.buildId, recipientBuildId, gameData })
  const provider = providers.find(provider => provider.capability.id === capabilityId)
  const conditions: CombatMetricConditionEvaluation[] = [{ kind: "source_healing_capability", capabilityId, label: capability.label,
    satisfied: provider !== undefined }]
  if (provider && observer?.supportConditionCapabilities) {
    const reads: ObservedCapabilityRead[] = []
    recordProvider(reads, provider)
    observer.supportConditionCapabilities(build.buildId, metric.id, reads)
  }
  observer?.supportCapability(build.buildId, metric.id, capabilityId, conditions)
  return conditions
}
