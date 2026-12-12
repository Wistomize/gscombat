import { AsyncLocalStorage } from "node:async_hooks"
import type { CombatTalentParameterSlot } from "@gscombat/content"

/** Negative evidence only. A prepared level may still be replaced or never enter the result. */
export interface ConstellationReads {
  readonly buildId: string
  readonly talents: Set<CombatTalentParameterSlot>
  readonly capabilities: Set<string>
}

const active = new AsyncLocalStorage<ConstellationReads>()

/** Enclose the original synchronous entry, including normalization, without mutating builds or the repository. */
export function withConstellationReads<T>(buildId: string, evaluate: (reads: ConstellationReads) => T): T {
  const reads: ConstellationReads = { buildId, talents: new Set(), capabilities: new Set() }
  return active.run(reads, evaluate, reads)
}

/** Include indirect preparation (including rejected candidates), never just successful consumers. */
export function recordTalentResolution(buildId: string, slot: CombatTalentParameterSlot): void {
  const reads = active.getStore()
  if (reads?.buildId === buildId) reads.talents.add(slot)
}

/** A matching candidate was examined; only the original proof and consumer can establish application. */
export function recordCapabilityCandidate(buildId: string, capabilityId: string): void {
  const reads = active.getStore()
  if (reads?.buildId === buildId) reads.capabilities.add(capabilityId)
}
