import type { TravelerElement } from "@gscombat/contracts"
import type { CombatCapability } from "./capabilities.js"
import type { CombatTeamTalentLevelBonus } from "./talent-levels.js"
import type {
  CharacterCombatCoverage,
  CombatActionEffect,
  CombatCharacterTalentLevelConstellationBonus
} from "./types.js"

export type CombatConstellationRank = 1 | 2 | 3 | 4 | 5 | 6
export type CombatConstellationStatus = "implemented" | "unimplemented" | "unreviewed" | "out_of_scope" | "unavailable"

/** Stable identity shared with the pinned constellation text, without importing the data implementation. */
export interface CombatConstellationSource {
  readonly characterId: string
  readonly travelerElement?: TravelerElement
  readonly rank: CombatConstellationRank
}

type ActionReference = { readonly actionId: string }
type MetricReference = { readonly metricId: string }
type IndexedReference = { readonly index: number }

/** Typed locations in existing declarations. Indices only address legacy nested entries that have no IDs. */
export type CombatConstellationExecutionReference =
  | { readonly kind: "action_effect"; readonly effectId: string }
  | { readonly kind: "effect_hit_quota_exemption"; readonly effectId: string }
  | { readonly kind: "capability"; readonly capabilityId: string }
  | { readonly kind: "talent_bonus"; readonly talentSlot: CombatCharacterTalentLevelConstellationBonus["talentSlot"] }
  | { readonly kind: "team_talent_bonus"; readonly bonusId: string }
  | (ActionReference & { readonly kind: "event"; readonly eventId: string; readonly gate?: "minimum" | "replacement" })
  | (ActionReference & IndexedReference & { readonly kind: "scaling_term"; readonly damagePartId: string })
  | (ActionReference & { readonly kind: "action_talent_bonus"; readonly bonusId: string })
  | (ActionReference & IndexedReference & {
      readonly kind: "scenario_parameter"
      readonly parameterId: string
      readonly field: "rangeBySourceConstellation" | "minimumSourceConstellationByValue"
    })
  | (ActionReference & {
      readonly kind: "prepared_parameter"
      readonly parameterId: string
      /** Only gated parameters have indexed cases; provider-count gates belong to the parameter itself. */
      readonly index?: number
      readonly gate?: "minimum" | "replacement"
    })
  | (MetricReference & { readonly kind: "metric" })
  | (MetricReference & IndexedReference & {
      readonly kind: "metric_term"
      readonly field: "ratioConstellationBonuses" | "additionalScalingTerms" | "conditionalScalingBonuses" |
        "recipientIncomingHealingBonuses" | "conditionalHealingMultipliers" | "expectedHealingMultipliers" |
        "sourceHealingMultipliers" | "shieldAbsorptionMultipliers" | "flatConstellationOverrides" | "recipientRequirements"
    })
  | (IndexedReference & { readonly kind: "effect_value_bonus"; readonly effectId: string })
  | { readonly kind: "element_override"; readonly effectId: string }
  | { readonly kind: "scenario_effect_option"; readonly optionId: string }

/** Execution stays in existing typed declarations; this object owns or links them, never copies their formulas. */
export interface CombatConstellationExecution {
  readonly actionEffects?: readonly CombatActionEffect[]
  readonly talentLevelConstellationBonuses?: readonly CombatCharacterTalentLevelConstellationBonus[]
  readonly teamTalentLevelBonuses?: readonly CombatTeamTalentLevelBonus[]
  readonly capabilities?: readonly CombatCapability[]
  readonly references?: readonly CombatConstellationExecutionReference[]
}

interface CombatConstellationClauseBase {
  readonly id: string
  readonly summary: string
  /** Links the original or upgraded text under the same canonical rank; omitted legacy clauses use base. */
  readonly sourceSection?: "base" | "upgraded"
  /** Reviewed source section, parameter mapping or integration evidence; not an alternative calculation rule. */
  readonly evidence: readonly string[]
}

export type CombatConstellationClause = CombatConstellationClauseBase & (
  | { readonly status: "implemented"; readonly execution: CombatConstellationExecution; readonly reason?: never }
  | { readonly status: "unreviewed"; readonly reason: string; readonly execution?: CombatConstellationExecution }
  | { readonly status: "unimplemented" | "out_of_scope" | "unavailable"; readonly reason: string; readonly execution?: never }
)

/** One rank's reviewed clauses; the six-rank inventory does not itself imply that its text is fully reviewed. */
export interface CombatConstellationDefinition {
  readonly source: CombatConstellationSource
  readonly clauses: readonly CombatConstellationClause[]
}

export interface CombatConstellationExecutionEntry {
  readonly reference: CombatConstellationExecutionReference
  readonly rank: number
  readonly travelerElement?: TravelerElement
}

export interface CombatConstellationAuditIssue {
  readonly code: "invalid_source" | "missing_rank" | "duplicate_rank" | "invalid_clause" | "duplicate_clause" |
    "missing_execution" | "duplicate_execution" | "rank_mismatch" | "unowned_execution" | "unprojected_execution"
  readonly message: string
  readonly sourceId?: string
  readonly clauseId?: string
}

export interface CombatConstellationAudit {
  readonly errors: readonly CombatConstellationAuditIssue[]
  readonly pending: readonly {
    readonly sourceId: string
    readonly sourceSection: "base" | "upgraded"
    readonly clauseId: string
    readonly status: "unimplemented" | "unreviewed"
    readonly reason: string
  }[]
  readonly complete: boolean
}

/** Returns the canonical SQLite source identity for one character/form and rank. */
export function combatConstellationSourceId(source: CombatConstellationSource): string {
  return `${source.characterId}${source.travelerElement ? `.${source.travelerElement}` : ""}.constellation.${source.rank}`
}

/** Projects only owned execution declarations; it neither resolves Build conditions nor changes numeric values. */
export function projectCombatConstellations(definitions: readonly CombatConstellationDefinition[]): {
  actionEffects: CombatActionEffect[]
  talentLevelConstellationBonuses: CombatCharacterTalentLevelConstellationBonus[]
  teamTalentLevelBonuses: CombatTeamTalentLevelBonus[]
  capabilities: CombatCapability[]
} {
  const execution = definitions.flatMap((definition) => definition.clauses.flatMap((clause) =>
    clause.execution ? [clause.execution] : []))
  return {
    actionEffects: execution.flatMap((entry) => entry.actionEffects ?? []),
    talentLevelConstellationBonuses: execution.flatMap((entry) => entry.talentLevelConstellationBonuses ?? []),
    teamTalentLevelBonuses: execution.flatMap((entry) => entry.teamTalentLevelBonuses ?? []),
    capabilities: execution.flatMap((entry) => entry.capabilities ?? [])
  }
}

/** Enumerates actual typed constellation gates, not names or inferred effects from text. */
export function listCombatConstellationExecutions(coverage: CharacterCombatCoverage): CombatConstellationExecutionEntry[] {
  const entries: CombatConstellationExecutionEntry[] = []
  const add = (reference: CombatConstellationExecutionReference, rank: number | undefined, travelerElement?: TravelerElement) => {
    if (rank !== undefined && rank > 0) entries.push({ reference, rank, ...(travelerElement ? { travelerElement } : {}) })
  }
  for (const effect of coverage.actionEffects ?? []) {
    if (effect.source.kind !== "character") continue
    const element = effect.source.travelerElement
    add({ kind: "action_effect", effectId: effect.id }, effect.source.minimumSourceConstellation, element)
    if ("hitQuota" in effect && effect.hitQuota?.nonConsuming) {
      add({ kind: "effect_hit_quota_exemption", effectId: effect.id },
        effect.hitQuota.nonConsuming.minimumSourceConstellation, element)
    }
    if (effect.value.kind === "talent_parameter") effect.value.constellationMultiplierBonuses?.forEach((bonus, index) =>
      add({ kind: "effect_value_bonus", effectId: effect.id, index }, bonus.minimumSourceConstellation, element))
    if (effect.value.kind === "party_nightsoul_points") effect.value.constellationPointBonuses?.forEach((bonus, index) =>
      add({ kind: "effect_value_bonus", effectId: effect.id, index }, bonus.minimumSourceConstellation, element))
  }
  for (const capability of coverage.capabilities ?? []) {
    add({ kind: "capability", capabilityId: capability.id }, capability.minimumSourceConstellation, capability.travelerElement)
  }
  for (const bonus of coverage.talentLevelConstellationBonuses ?? []) {
    add({ kind: "talent_bonus", talentSlot: bonus.talentSlot }, bonus.minimumSourceConstellation, bonus.travelerElement)
  }
  for (const bonus of coverage.teamTalentLevelBonuses ?? []) {
    add({ kind: "team_talent_bonus", bonusId: bonus.id },
      bonus.source.minimumSourceConstellation, bonus.source.travelerElement)
  }
  for (const effect of coverage.effects ?? []) add({ kind: "element_override", effectId: effect.id }, effect.minimumSourceConstellation)
  for (const option of coverage.scenarioEffectOptions ?? []) {
    add({ kind: "scenario_effect_option", optionId: option.id }, option.minimumSourceConstellation)
  }
  for (const action of coverage.actions) {
    const element = action.travelerElement
    const actionId = action.id
    for (const event of action.timeline?.damageEvents ?? []) {
      add({ kind: "event", actionId, eventId: event.id }, event.minimumSourceConstellation, element)
      if (event.maximumSourceConstellation !== undefined) {
        add({ kind: "event", actionId, eventId: event.id, gate: "replacement" }, event.maximumSourceConstellation + 1, element)
      }
    }
    for (const part of action.damageParts ?? []) part.scalingTerms?.forEach((term, index) =>
      add({ kind: "scaling_term", actionId, damagePartId: part.id, index }, term.minimumSourceConstellation, element))
    for (const bonus of action.talentLevelConstellationBonuses ?? []) {
      add({ kind: "action_talent_bonus", actionId, bonusId: bonus.id }, bonus.minimumSourceConstellation, element)
    }
    for (const parameter of action.scenarioParameters ?? []) {
      for (const field of ["rangeBySourceConstellation", "minimumSourceConstellationByValue"] as const) {
        parameter[field]?.forEach((range, index) => add({ kind: "scenario_parameter", actionId,
          parameterId: parameter.id, field, index }, range.minimumSourceConstellation, element))
      }
    }
    for (const parameter of action.preparedParameters ?? []) {
      const gates = parameter.kind === "gated"
        ? parameter.cases.map((gate, index) => ({ gate, index }))
        : [{ gate: parameter }]
      for (const entry of gates) {
        const reference = { kind: "prepared_parameter" as const, actionId, parameterId: parameter.id,
          ...("index" in entry ? { index: entry.index } : {}) }
        add(reference, entry.gate.minimumSourceConstellation, element)
        if (entry.gate.maximumSourceConstellation !== undefined) {
          add({ ...reference, gate: "replacement" }, entry.gate.maximumSourceConstellation + 1, element)
        }
      }
    }
  }
  for (const metric of coverage.metrics ?? []) {
    const element = coverage.actions.find((action) => action.id === metric.sourceActionId)?.travelerElement
    const metricId = metric.id
    add({ kind: "metric", metricId }, metric.minimumSourceConstellation, element)
    if (metric.kind === "scalar" || metric.kind === "stat_buff") {
      metric.ratioConstellationBonuses?.forEach((bonus, index) =>
        add({ kind: "metric_term", metricId, field: "ratioConstellationBonuses", index }, bonus.minimumConstellation, element))
    }
    if (metric.kind === "scalar") metric.shieldAbsorptionMultipliers?.forEach((bonus, index) =>
      add({ kind: "metric_term", metricId, field: "shieldAbsorptionMultipliers", index }, bonus.minimumSourceConstellation, element))
    if (metric.kind === "scalar") metric.flatConstellationOverrides?.forEach((entry, index) =>
      add({ kind: "metric_term", metricId, field: "flatConstellationOverrides", index }, entry.minimumSourceConstellation, element))
    if (metric.kind === "healing") {
      for (const field of ["additionalScalingTerms", "conditionalScalingBonuses", "recipientIncomingHealingBonuses",
        "conditionalHealingMultipliers", "expectedHealingMultipliers", "sourceHealingMultipliers"] as const) {
        metric[field]?.forEach((term, index) =>
          add({ kind: "metric_term", metricId, field, index }, term.minimumSourceConstellation, element))
      }
    }
    if (metric.target === "friendly_recipient") metric.recipientRequirements.forEach((requirement, index) => {
      if (requirement.kind === "recipient_hp_fraction") add({ kind: "metric_term", metricId,
        field: "recipientRequirements", index }, requirement.waivedAtSourceConstellation, element)
    })
  }
  return entries
}

function referenceKey(reference: CombatConstellationExecutionReference, element?: TravelerElement): string {
  const normalized = reference.kind === "event" || reference.kind === "prepared_parameter"
    ? { ...reference, gate: reference.gate ?? "minimum" } : reference
  return `${element ?? ""}:${JSON.stringify(Object.entries(normalized).sort(([left], [right]) => left.localeCompare(right)))}`
}

/** Checks six-rank inventory and bidirectional execution ownership, keeping unreviewed work visibly pending. */
export function auditCombatConstellations(
  coverage: CharacterCombatCoverage,
  definitions: readonly CombatConstellationDefinition[]
): CombatConstellationAudit {
  const errors: CombatConstellationAuditIssue[] = []
  const pending: Array<CombatConstellationAudit["pending"][number]> = []
  const inventory = listCombatConstellationExecutions(coverage)
  const executionByKey = new Map<string, CombatConstellationExecutionEntry>()
  for (const entry of inventory) {
    const key = referenceKey(entry.reference, entry.travelerElement)
    if (executionByKey.has(key)) errors.push({ code: "duplicate_execution", message: `Duplicate execution location ${key}` })
    executionByKey.set(key, entry)
  }
  const ownership = new Set<string>()
  const clauseIds = new Set<string>()
  const ranksByForm = new Map<string, Set<number>>()
  for (const definition of definitions) {
    const source = definition.source
    const sourceId = combatConstellationSourceId(source)
    const addError = (code: CombatConstellationAuditIssue["code"], message: string, clauseId?: string) =>
      errors.push({ code, message, sourceId, ...(clauseId ? { clauseId } : {}) })
    if (source.characterId !== coverage.characterId || !Number.isInteger(source.rank) || source.rank < 1 || source.rank > 6) {
      addError("invalid_source", `Constellation source does not match ${coverage.characterId}: ${sourceId}`)
    }
    const form = source.travelerElement ?? ""
    const ranks = ranksByForm.get(form) ?? new Set<number>()
    if (ranks.has(source.rank)) addError("duplicate_rank", `Duplicate constellation rank ${sourceId}`)
    ranks.add(source.rank)
    ranksByForm.set(form, ranks)
    if (definition.clauses.length === 0) addError("invalid_clause", `${sourceId} must record at least an explicit unreviewed clause`)
    for (const clause of definition.clauses) {
      if (clauseIds.has(clause.id)) addError("duplicate_clause", `Duplicate clause ID ${clause.id}`, clause.id)
      clauseIds.add(clause.id)
      if (!clause.id.trim() || !clause.summary.trim() || clause.evidence.length === 0 || clause.evidence.some((item) => !item.trim())) {
        addError("invalid_clause", `Clause ${clause.id} requires identity, summary and evidence`, clause.id)
      }
      if (clause.status !== "implemented") {
        if (!clause.reason.trim()) addError("invalid_clause", `Clause ${clause.id} requires a reason`, clause.id)
        if (clause.status === "unreviewed" || clause.status === "unimplemented") {
          pending.push({ sourceId, sourceSection: clause.sourceSection ?? "base",
            clauseId: clause.id, status: clause.status, reason: clause.reason })
        }
      }
      const execution = clause.execution
      if (!execution) continue
      const references: CombatConstellationExecutionReference[] = [...execution.references ?? []]
      const own = (reference: CombatConstellationExecutionReference, projected: boolean) => {
        references.push(reference)
        if (!projected) addError("unprojected_execution", `Clause ${clause.id} owns a declaration not projected by identity`, clause.id)
      }
      for (const effect of execution.actionEffects ?? []) {
        if (effect.source.kind !== "character" || effect.source.characterId !== source.characterId) {
          addError("invalid_source", `Effect ${effect.id} has a different source owner`, clause.id)
        }
        own({ kind: "action_effect", effectId: effect.id }, coverage.actionEffects?.includes(effect) === true)
      }
      for (const capability of execution.capabilities ?? []) {
        own({ kind: "capability", capabilityId: capability.id }, coverage.capabilities?.includes(capability) === true)
      }
      for (const bonus of execution.talentLevelConstellationBonuses ?? []) {
        own({ kind: "talent_bonus", talentSlot: bonus.talentSlot }, coverage.talentLevelConstellationBonuses?.includes(bonus) === true)
      }
      for (const bonus of execution.teamTalentLevelBonuses ?? []) {
        if (bonus.source.characterId !== source.characterId) {
          addError("invalid_source", `Team talent bonus ${bonus.id} has a different source owner`, clause.id)
        }
        own({ kind: "team_talent_bonus", bonusId: bonus.id }, coverage.teamTalentLevelBonuses?.includes(bonus) === true)
      }
      if (references.length === 0) addError("missing_execution", `Implemented clause ${clause.id} has no execution`, clause.id)
      for (const reference of references) {
        const key = referenceKey(reference, source.travelerElement)
        const actual = executionByKey.get(key)
        if (!actual) addError("missing_execution", `Unknown or ungated execution ${key}`, clause.id)
        else if (actual.rank !== source.rank) addError("rank_mismatch", `Execution ${key} unlocks at C${actual.rank}, not C${source.rank}`, clause.id)
        if (ownership.has(key)) addError("duplicate_execution", `Execution ${key} belongs to multiple clauses`, clause.id)
        ownership.add(key)
      }
    }
  }
  if (ranksByForm.size === 0) ranksByForm.set("", new Set())
  for (const [form, ranks] of ranksByForm) for (let rank = 1; rank <= 6; rank += 1) {
    if (!ranks.has(rank)) errors.push({ code: "missing_rank", message: `Missing ${coverage.characterId}${form ? `.${form}` : ""}.constellation.${rank}` })
  }
  for (const [key] of executionByKey) {
    if (!ownership.has(key)) errors.push({ code: "unowned_execution", message: `Constellation execution ${key} has no clause owner` })
  }
  return { errors, pending, complete: errors.length === 0 && pending.length === 0 }
}
