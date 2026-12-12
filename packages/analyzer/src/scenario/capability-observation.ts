import type { CombatCapabilityRequirement } from "@gscombat/content"
import type { ObservedCapabilityRead, ObservedTalentRead } from "../core/constellation-observation.js"

const queryObservations = Symbol("queryObservations")
const dependencyObservations = Symbol("dependencyObservations")
type ObservedProviders = readonly ObservedProvider[] & {
  readonly [queryObservations]?: readonly ObservedCapabilityRead[]
}
/** Only the provenance identity is needed here, not the capability resolver's result model. */
type ObservedProvider = {
  readonly sourceBuildId: string
  readonly capability: { readonly id: string }
  readonly [dependencyObservations]?: readonly ObservedCapabilityRead[]
}

/** Reads the witness retained by the original bounded or multi-kind query, without repeating it. */
export function getOpportunityObservations(providers: readonly ObservedProvider[]): readonly ObservedCapabilityRead[] {
  return (providers as ObservedProviders)[queryObservations] ?? []
}

/** Attaches request-local evidence without changing enumerable provider results. */
export function attachOpportunityObservations(providers: readonly ObservedProvider[], reads: readonly ObservedCapabilityRead[]): void {
  if (reads.length > 0) Object.defineProperty(providers, queryObservations, { value: uniqueReads(reads) })
}

/** Keeps dependencies on one qualified provider; shared reaction candidates must not mutate each other. */
export function withCapabilityDependencies<T extends ObservedProvider>(provider: T,
  reads: readonly ObservedCapabilityRead[] | undefined): T {
  if (!reads?.length) return provider
  const result = { ...provider }
  Object.defineProperty(result, dependencyObservations, {
    value: uniqueReads([...(provider[dependencyObservations] ?? []), ...reads])
  })
  return result
}

/** Records only a provider selected by the existing result branch, including its proven prerequisites. */
export function recordProvider(reads: ObservedCapabilityRead[] | undefined, provider: ObservedProvider,
  talentRead?: ObservedTalentRead): void {
  if (!reads) return
  reads.push({ capabilityId: provider.capability.id, sourceBuildId: provider.sourceBuildId,
    ...(talentRead ? { talentReads: [talentRead] } : {}) },
    ...(provider[dependencyObservations] ?? []))
}

/** Selects one existing witness for existence, or the already retained aggregate proof. */
export function getCapabilityQueryObservations(requirement: CombatCapabilityRequirement,
  providers: readonly ObservedProvider[]): readonly ObservedCapabilityRead[] {
  if (requirement.present === false) return []
  if (requirement.opportunityWindow || requirement.distinctHitKinds) return getOpportunityObservations(providers)
  const reads: ObservedCapabilityRead[] = []
  if (providers[0]) recordProvider(reads, providers[0])
  return uniqueReads(reads)
}

function uniqueReads(reads: readonly ObservedCapabilityRead[]): readonly ObservedCapabilityRead[] {
  const unique = new Map<string, ObservedCapabilityRead>()
  for (const read of reads) {
    const key = JSON.stringify([read.sourceBuildId, read.capabilityId])
    const previous = unique.get(key)
    if (!previous) unique.set(key, read)
    else if (read.talentReads?.length) {
      // A later identity-only witness must not erase a cooldown parameter read from the same provider.
      const talents = new Map([...(previous.talentReads ?? []), ...read.talentReads]
        .map(talent => [JSON.stringify([talent.sourceBuildId, talent.slot]), talent]))
      unique.set(key, { ...previous, talentReads: [...talents.values()] })
    }
  }
  return [...unique.values()]
}
