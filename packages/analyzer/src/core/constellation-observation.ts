import type { CombatActionEffect, CombatConstellationExecutionReference, CombatTalentParameterSlot } from "@gscombat/content"

export type ObservedMetricTermField = Extract<CombatConstellationExecutionReference, { kind: "metric_term" }>["field"]
export type ObservedScenarioParameterField = Extract<CombatConstellationExecutionReference, { kind: "scenario_parameter" }>["field"]
export interface ObservedMetricCondition {
  readonly satisfied: boolean
  readonly label: string
}

/** Minimal evidence shape, not another talent resolver or dependency on a higher subsystem. */
export interface ObservedTalentLevel {
  readonly configuredLevel: number
  readonly talentLevel: number
  readonly bonuses: readonly { readonly kind: "constellation" | "team"; readonly constellationRank?: number }[]
}

/** A level already used to read one parameter; no resolver is retained or invoked for explanation. */
export interface ObservedTalentRead {
  readonly sourceBuildId: string
  readonly slot: CombatTalentParameterSlot
  readonly resolution: ObservedTalentLevel
}

/** A parameter read belongs to its consuming effect, not every prepared attribute in the request. */
export interface ObservedEffectTalentRead extends ObservedTalentRead {
  readonly effectId: string
}

/** The actual provider of a selected opportunity proof, not necessarily the equipment wearer. */
export interface ObservedCapabilityRead {
  readonly capabilityId: string
  readonly sourceBuildId: string
  readonly talentReads?: readonly ObservedTalentRead[]
}

/** Only the existing Geo resonance contributions can currently consume a capability proof. */
export type ObservedResonanceBuffStat = "damage_bonus" | "enemy_resistance_reduction"

export interface ObservedEffectCapabilityRead {
  readonly effectId: string
  readonly sourceBuildId: string
  readonly capabilities: readonly ObservedCapabilityRead[]
}

/** The existing consumer that read a prepared value, not a new parameter evaluator. */
export type ObservedParameterConsumer =
  | { readonly kind: "event" | "damage_part" | "support_metric"; readonly id: string }
  | { readonly kind: "effect"; readonly id: string; readonly sourceBuildId: string }

export interface ObservedEffectParameterRead {
  readonly buildId: string
  readonly actionId: string
  readonly parameterId: string
  readonly effectId: string
  readonly sourceBuildId: string
}

/** Existing window preparation decisions; actual consumption comes from settled event results. */
export interface ObservedElementOverridePreparation {
  readonly hasInfusibleEvent: boolean
  readonly recipientOnField: boolean
  readonly selectedIds: ReadonlySet<string>
  readonly preparedIds: ReadonlySet<string>
  readonly rejected: ReadonlyMap<string, { readonly status: "condition_unmet" | "metric_irrelevant"; readonly reason: string }>
  readonly talentReads?: ReadonlyMap<string, ObservedTalentRead>
}

/** Read-only evidence from one existing numeric snapshot; no evaluator or database handle is retained. */
export interface ObservedSourceStatSnapshot {
  readonly buildId: string
  readonly label: string
  readonly effects: readonly {
    readonly id: string
    readonly sourceId: string
    readonly status: "applied" | "condition_unmet" | "metric_irrelevant"
    readonly reason: string
  }[]
  readonly valueBonuses: readonly {
    readonly buildId: string
    readonly effectId: string
    readonly index: number
    readonly status: "applied" | "condition_unmet"
    readonly reason: string
  }[]
  readonly dependencies: readonly ObservedSourceStatSnapshot[]
  readonly talents: readonly ObservedEffectTalentRead[]
  readonly capabilities: readonly ObservedEffectCapabilityRead[]
  readonly parameters: readonly ObservedEffectParameterRead[]
}

/** Request-local sink, supplied only to observed primary evaluation calls. */
export interface ConstellationObserver {
  eventCapabilities?(buildId: string, actionId: string, eventId: string, capabilities: readonly ObservedCapabilityRead[]): void
  parameterCapabilities?(buildId: string, actionId: string, parameterId: string, capabilities: readonly ObservedCapabilityRead[]): void
  parameterUse?(buildId: string, actionId: string, parameterId: string, consumer: ObservedParameterConsumer): void
  damageConsumption?(buildId: string, actionId: string, eventId: string | undefined, damagePartId?: string): void
  supportConditionCapabilities?(buildId: string, metricId: string, capabilities: readonly ObservedCapabilityRead[]): void
  resonanceCapabilities?(stat: ObservedResonanceBuffStat, label: string, capabilities: readonly ObservedCapabilityRead[]): void
  effectCapabilities?(effectId: string, sourceBuildId: string, capabilities: readonly ObservedCapabilityRead[]): void
  effectTalent?(effectId: string, sourceBuildId: string, slot: CombatTalentParameterSlot, resolution: ObservedTalentLevel): void
  sourceStat?(effectId: string, sourceBuildId: string, snapshot: ObservedSourceStatSnapshot): void
  supportSourceStat?(buildId: string, metricId: string, snapshot: ObservedSourceStatSnapshot): void
  supportStatTargets?(buildId: string, metricId: string, targets: ReadonlySet<CombatActionEffect["target"]>): void
  effect(effectId: string, recipientBuildId: string, status: "condition_unmet" | "metric_irrelevant", reason: string,
    target?: CombatActionEffect["target"]): void
  effectValueBonus(buildId: string, effectId: string, index: number,
    status: "applied" | "condition_unmet", reason: string): void
  elementOverridePreparation(buildId: string, preparation: ObservedElementOverridePreparation): void
  hitQuotaExemption(effectId: string, sourceBuildId: string, recipientBuildId: string,
    status: "applied" | "condition_unmet" | "metric_irrelevant", reason: string): void
  talent(buildId: string, slot: CombatTalentParameterSlot, resolution: ObservedTalentLevel): void
  event(buildId: string, actionId: string, eventId: string,
    outcome: "applied" | "condition_unmet" | "constellation_replaced", reason: string): void
  scalingTerm(buildId: string, actionId: string, damagePartId: string, index: number,
    status: "applied" | "condition_unmet", reason: string): void
  damagePart(buildId: string, actionId: string, damagePartId: string): void
  scenarioParameter(buildId: string, actionId: string, parameterId: string, field: ObservedScenarioParameterField,
    index: number, status: "applied" | "condition_unmet", reason: string): void
  preparedParameter(buildId: string, actionId: string, parameterId: string, index: number | undefined,
    outcome: "applied" | "condition_unmet" | "constellation_replaced", reason: string): void
  supportMetric(buildId: string, metricId: string, conditions: readonly ObservedMetricCondition[]): void
  supportTerm(buildId: string, metricId: string, field: ObservedMetricTermField, index: number,
    conditions: readonly ObservedMetricCondition[], included?: boolean): void
  supportEffect(buildId: string, metricId: string, effectId: string,
    status: "applied" | "condition_unmet" | "metric_irrelevant", reason: string): void
  supportCapability(buildId: string, metricId: string, capabilityId: string,
    conditions: readonly ObservedMetricCondition[]): void
}

/** Effect evaluation emits eligibility, value bonuses and actual talent reads, not other subsystem observations. */
export type ConstellationEffectObserver = Pick<ConstellationObserver,
  "effect" | "effectValueBonus" | "talent" | "sourceStat" | "effectTalent" | "effectCapabilities" | "parameterUse">
