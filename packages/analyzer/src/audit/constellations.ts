import {
  auditCombatConstellations,
  characterCombatCoverageRegistry,
  combatConstellationSourceId,
  getCharacterCombatDefinition,
  listCombatConstellationExecutions,
  type CharacterCombatCoverage,
  type CombatConstellationAuditIssue,
  type CombatConstellationClause,
  type CombatConstellationRank,
  type CombatConstellationStatus
} from "@gscombat/content"
import type { CharacterConstellationRecord, GameDataRepository } from "@gscombat/game-data"

type ConstellationClauseSummary = Pick<CombatConstellationClause, "id" | "summary" | "status" | "evidence" | "reason" | "sourceSection">

/** Source availability, reviewed scope, and executable coverage are deliberately separate facts. */
export interface ConstellationCoverageEntry {
  readonly id: string
  readonly characterId: string
  readonly travelerElement?: CharacterConstellationRecord["travelerElement"]
  readonly rank: CombatConstellationRank
  readonly source: CharacterConstellationRecord | null
  readonly clauses: readonly ConstellationClauseSummary[]
  readonly unreviewedSections: readonly ("base" | "upgraded")[]
  readonly status: "unreviewed" | "incomplete" | "accounted_for" | "unavailable"
  readonly declaredExecutionCount: number
}

/** An offline authoring inventory, not a claim that all enumerated constellations are implemented. */
export interface ConstellationCoverageReport {
  readonly entries: readonly ConstellationCoverageEntry[]
  readonly issues: readonly (CombatConstellationAuditIssue & { readonly characterId: string })[]
  readonly sourceCount: number
  readonly supplementCount: number
  readonly characterFormCount: number
  readonly statusCounts: Readonly<Record<ConstellationCoverageEntry["status"], number>>
  readonly clauseStatusCounts: Readonly<Record<CombatConstellationStatus, number>>
}

const ranks = [1, 2, 3, 4, 5, 6] as const

export interface CharacterConstellationCoverage {
  readonly characterId: string
  readonly travelerElement?: NonNullable<CharacterConstellationRecord["travelerElement"]>
  readonly entries: readonly ConstellationCoverageEntry[]
  readonly issues: readonly CombatConstellationAuditIssue[]
}

/** Reads only the requested character/form; it never evaluates a combat scenario or loads the full text inventory. */
export function getCharacterConstellationCoverage(
  gameData: GameDataRepository,
  characterId: string,
  travelerElement?: NonNullable<CharacterConstellationRecord["travelerElement"]>
): CharacterConstellationCoverage | undefined {
  if (!gameData.getCharacter(characterId)) return undefined
  const coverage = getCharacterCombatDefinition(characterId)
  const declaredForms = new Set(coverage?.constellations?.map((definition) => definition.source.travelerElement))
  if (declaredForms.size > 0 && !declaredForms.has(travelerElement)) return undefined
  const sources = gameData.getCharacterConstellations(characterId, travelerElement)
  const { entries, issues } = describeCharacterConstellations(characterId, coverage, sources, [travelerElement])
  return { characterId, ...(travelerElement ? { travelerElement } : {}), entries, issues }
}

function describeCharacterConstellations(
  characterId: string,
  coverage: CharacterCombatCoverage | undefined,
  sources: readonly CharacterConstellationRecord[],
  forms: readonly (NonNullable<CharacterConstellationRecord["travelerElement"]> | undefined)[]
): Pick<CharacterConstellationCoverage, "entries" | "issues"> {
  const definitions = coverage?.constellations
  const audit = coverage && definitions ? auditCombatConstellations(coverage, definitions) : undefined
  const issues: CombatConstellationAuditIssue[] = [...(audit?.errors ?? [])]
  const entries: ConstellationCoverageEntry[] = []
  const inventory = coverage ? listCombatConstellationExecutions(coverage) : []
  for (const travelerElement of forms) for (const rank of ranks) {
    const issueCountBefore = issues.length
    const id = combatConstellationSourceId({ characterId, rank, ...(travelerElement ? { travelerElement } : {}) })
    const source = sources.find((item) => item.id === id) ?? null
    const definition = definitions?.find((item) => item.source.rank === rank && item.source.travelerElement === travelerElement)
    const clauses: ConstellationClauseSummary[] = (definition?.clauses ?? []).map((clause) => ({
      id: clause.id, summary: clause.summary, status: clause.status, evidence: [...clause.evidence],
      sourceSection: clause.sourceSection ?? "base",
      ...(clause.status === "implemented" ? {} : { reason: clause.reason })
    }))
    const requiredSections = new Set<"base" | "upgraded">(["base", ...(source?.supplements ?? []).map((item) => item.section)])
    const unreviewedSections = [...requiredSections].filter((section) => !clauses.some((clause) => clause.sourceSection === section))
    if (!source) issues.push({ code: "invalid_source", sourceId: id,
      message: `Missing pinned constellation text ${id}; source availability does not follow numeric parameter rows` })
    if (source?.unlockable === false && definition?.clauses.some((clause) => clause.execution !== undefined)) {
      issues.push({ code: "invalid_source", sourceId: id,
        message: `Unobtainable constellation ${id} cannot own implemented clauses` })
    }
    for (const clause of clauses) if (!requiredSections.has(clause.sourceSection ?? "base")) {
      issues.push({ code: "invalid_source", sourceId: id, clauseId: clause.id,
        message: `Clause ${clause.id} references a missing source section ${clause.sourceSection}` })
    }
    const status: ConstellationCoverageEntry["status"] = source?.unlockable === false ? "unavailable"
      : !definition || unreviewedSections.length > 0 || clauses.some((clause) => clause.status === "unreviewed") ? "unreviewed"
      : !source || issues.length > issueCountBefore || (audit?.errors.length ?? 0) > 0 || clauses.some((clause) => clause.status === "unimplemented")
        ? "incomplete" : "accounted_for"
    entries.push({ id, characterId, ...(travelerElement ? { travelerElement } : {}), rank, source,
      clauses, unreviewedSections, status, declaredExecutionCount: inventory.filter((item) =>
        item.rank === rank && item.travelerElement === travelerElement).length })
  }
  return { entries, issues }
}

/** Joins six-rank source texts with character-owned declarations; missing declarations remain unreviewed. */
export function createConstellationCoverageReport(
  gameData: GameDataRepository,
  registry: readonly CharacterCombatCoverage[] = characterCombatCoverageRegistry
): ConstellationCoverageReport {
  const coverageById = new Map(registry.map((coverage) => [coverage.characterId, coverage]))
  const sourceById = new Map(gameData.listCharacterConstellations().map((source) => [source.id, source]))
  const issues: Array<CombatConstellationAuditIssue & { characterId: string }> = []
  const entries: ConstellationCoverageEntry[] = []
  const statusCounts: Record<ConstellationCoverageEntry["status"], number> = {
    unreviewed: 0, incomplete: 0, accounted_for: 0, unavailable: 0
  }
  const clauseStatusCounts: Record<CombatConstellationStatus, number> = {
    implemented: 0, unimplemented: 0, unreviewed: 0, out_of_scope: 0, unavailable: 0
  }
  for (const character of gameData.listCharacters()) {
    const coverage = coverageById.get(character.id)
    const declaredForms = coverage?.actions.flatMap((action) => action.travelerElement ? [action.travelerElement] : []) ?? []
    const sources = [...sourceById.values()].filter((source) => source.characterId === character.id)
    const sourceForms = sources.flatMap((source) => source.travelerElement ? [source.travelerElement] : [])
    const knownForms = [...new Set([...declaredForms, ...sourceForms])]
    const forms = knownForms.length ? knownForms : [undefined]
    const described = describeCharacterConstellations(character.id, coverage, sources, forms)
    issues.push(...described.issues.map((issue) => ({ ...issue, characterId: character.id })))
    for (const entry of described.entries) {
      statusCounts[entry.status] += 1
      for (const clause of entry.clauses) clauseStatusCounts[clause.status] += 1
      entries.push(entry)
    }
  }
  return { entries, issues, sourceCount: sourceById.size,
    supplementCount: [...sourceById.values()].reduce((total, source) => total + source.supplements.length, 0),
    characterFormCount: entries.length / 6, statusCounts, clauseStatusCounts }
}
