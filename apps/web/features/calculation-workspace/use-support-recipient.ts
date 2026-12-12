import type { CharacterBuild } from "@gscombat/contracts"
import { useEffect, type Dispatch, type SetStateAction } from "react"

import {
  getSupportMetricRecipientCandidates,
  hasRecipientIdentityConstraint,
  type CatalogSupportMetric,
  type SupportMetricContextDraft
} from "../calculation-setup/model"

/** Reconciles recipient identity without changing the actual foreground or unrelated context. */
export function useSupportRecipient(
  metric: CatalogSupportMetric | undefined,
  source: CharacterBuild | undefined,
  party: readonly CharacterBuild[],
  onFieldBuildId: string | undefined,
  setContext: Dispatch<SetStateAction<SupportMetricContextDraft>>
): void {
  const partyKey = party.map((build) => build.buildId).join("|")
  useEffect(() => {
    if (!metric || !source || !hasRecipientIdentityConstraint(metric)) return
    const candidates = getSupportMetricRecipientCandidates(metric, source, party, onFieldBuildId)
    setContext((current) => {
      if (candidates.some((candidate) => candidate.buildId === current.recipient?.buildId)) return current
      if (candidates.length !== 1 && !current.recipient) return current
      const { recipient: _previous, ...rest } = current
      return candidates.length === 1 ? { ...rest, recipient: { buildId: candidates[0]!.buildId } } : rest
    })
  }, [metric?.id, source?.buildId, partyKey, onFieldBuildId, setContext])
}
