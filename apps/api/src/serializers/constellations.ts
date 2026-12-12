import type { CharacterConstellationCoverage } from "@gscombat/analyzer"
import type { CharacterConstellationsResponse } from "@gscombat/contracts"

/** Projects maintained coverage and pinned wording without evaluating any gameplay condition. */
export function serializeCharacterConstellations(
  coverage: CharacterConstellationCoverage,
  constellation: number,
  gameVersion: string
): CharacterConstellationsResponse {
  return {
    characterId: coverage.characterId,
    ...(coverage.travelerElement ? { travelerElement: coverage.travelerElement } : {}),
    constellation, gameVersion,
    entries: coverage.entries.map((entry) => ({
      id: entry.id, rank: entry.rank, status: entry.status,
      unlocked: entry.source?.unlockable === true && entry.rank <= constellation,
      source: entry.source ? {
        name: entry.source.name, description: entry.source.description, unlockable: entry.source.unlockable,
        source: { ...entry.source.source },
        supplements: entry.source.supplements.map((supplement) => ({
          section: supplement.section, name: supplement.name, description: supplement.description,
          source: { ...supplement.source }
        }))
      } : null,
      clauses: entry.clauses.map((clause) => ({
        id: clause.id, summary: clause.summary, status: clause.status, sourceSection: clause.sourceSection ?? "base",
        evidence: [...clause.evidence], ...(clause.reason ? { reason: clause.reason } : {})
      })),
      unreviewedSections: [...entry.unreviewedSections]
    })),
    issues: coverage.issues.map((issue) => ({ ...issue }))
  }
}
