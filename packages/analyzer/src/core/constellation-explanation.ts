import { getCharacterCombatDefinition, type CombatActionEffect, type CombatConstellationExecution,
  type CombatConstellationExecutionReference, type CombatMetricDefinition } from "@gscombat/content"
import type { CharacterBuild, ConstellationExplanation } from "@gscombat/contracts"
import type { CombatTalentParameterSlot } from "@gscombat/content"
import type { ConstellationReads } from "./constellation-reads.js"
import type { ConstellationObserver, ObservedElementOverridePreparation, ObservedMetricCondition, ObservedMetricTermField,
  ObservedScenarioParameterField, ObservedTalentLevel, ObservedSourceStatSnapshot, ObservedCapabilityRead,
  ObservedResonanceBuffStat, ObservedParameterConsumer } from "./constellation-observation.js"

type ObservationStatus = "condition_unmet" | "metric_irrelevant"
type ExplanationReference = ConstellationExplanation["clauses"][number]["references"][number]
type SupportObservation = { status: "applied" | "condition_unmet"; reason: string }
type SupportMetricDefinition = Exclude<CombatMetricDefinition, { readonly kind: "damage" }>

// These stages never feed source attributes. A support scalar can still explicitly reference their contribution.
const damageFormulaTargets: ReadonlySet<CombatActionEffect["target"]> = new Set([
  "additionalDamageEvent", "matchedActionAdditiveDamageTerm", "baseDamageFlat", "damageBonus",
  "amplifyingReactionBonus", "reactionDamageBonus", "transformativeReactionFlatDamageAddition",
  "transformativeReactionCritRate", "transformativeReactionCritDamage", "specialReactionDamageBonus",
  "specialReactionBaseDamageFlat", "specialReactionBaseDamageMultiplier", "specialReactionBaseDamageBonus",
  "specialReactionFlatDamageAddition", "specialReactionElevation", "enemyDefenseIgnore", "enemyDefenseReduction",
  "enemyResistanceReduction", "finalHpToDamageBonus", "finalHpToOwnElementDamageBonus",
  "sourceFinalDefenseToDamageBonus", "sourceFinalAttackToDamageBonus"
])

/** Labels unsupported report entry points without inventing applicability or evaluating anything. */
export function getUnconnectedConstellationExplanation(build: CharacterBuild, metricId: string): ConstellationExplanation {
  return new ConstellationExplanationCollector(build, metricId).finish([], false)
}

/** Retains existing decisions only; it cannot resolve stats, conditions or damage. */
export class ConstellationExplanationCollector implements ConstellationObserver {
  private readonly definitions
  private readonly effectDefinitions: ReadonlyMap<string, CombatActionEffect>
  private readonly effectIds: ReadonlySet<string>
  private readonly selectedEffectOptions: ReadonlySet<string> | undefined
  private readonly effects = new Map<string, { status: ObservationStatus; reason: string }>()
  private readonly effectValueBonuses = new Map<string, SupportObservation>()
  private readonly sourceStatReads = new Map<string, Set<ObservedSourceStatSnapshot>>()
  private readonly effectTalentReads = new Map<string, Map<CombatTalentParameterSlot, ObservedTalentLevel>>()
  private readonly effectCapabilityReads = new Map<string, readonly ObservedCapabilityRead[]>()
  private readonly consumedCapabilities = new Map<string, SupportObservation>()
  private readonly eventCapabilityReads = new Map<string, readonly ObservedCapabilityRead[]>()
  private readonly parameterCapabilityReads = new Map<string, readonly ObservedCapabilityRead[]>()
  private readonly parameterConsumers = new Map<string, Map<string, ObservedParameterConsumer>>()
  private readonly effectiveEvents = new Set<string>()
  private readonly effectiveDamageParts = new Set<string>()
  private readonly supportConditionReads: ObservedCapabilityRead[] = []
  private readonly resonanceCapabilityReads: {
    stat: ObservedResonanceBuffStat; label: string; capabilities: readonly ObservedCapabilityRead[]
  }[] = []
  private readonly consumedSupportSources = new Set<string>()
  private readonly consumedSupportStats = new Set<ObservedSourceStatSnapshot>()
  private readonly sourceEffects = new Map<string, { status: "applied" | ObservationStatus; reason: string }>()
  private elementOverrides: ObservedElementOverridePreparation | undefined
  private readonly consumedElementOverrides = new Set<string>()
  private readonly hitQuotaExemptions = new Map<string, { status: "applied" | ObservationStatus; reason: string }>()
  private readonly talents = new Map<CombatTalentParameterSlot, ObservedTalentLevel>()
  private eventActionId: string | undefined
  private readonly events = new Map<string, {
    outcome: "applied" | "condition_unmet" | "constellation_replaced"; reason: string
  }>()
  private supportResult: SupportObservation | undefined
  private supportActionId: string | undefined
  private supportDefinition: SupportMetricDefinition | undefined
  private supportTargets: ReadonlySet<CombatActionEffect["target"]> | undefined
  private readonly supportTerms = new Map<string, SupportObservation>()
  private readonly supportEffects = new Map<string, { status: "applied" | ObservationStatus; reason: string }>()
  private readonly supportCapabilities = new Map<string, SupportObservation>()
  private scalingActionId: string | undefined
  private readonly scalingTerms = new Map<string, SupportObservation>()
  private readonly consumedDamageParts = new Set<string>()
  private damageResult: { actionId: string; metricIds: ReadonlySet<string>; hasEvents: boolean } | undefined
  private parameterActionId: string | undefined
  private readonly scenarioParameters = new Map<string, SupportObservation>()
  private preparedActionId: string | undefined
  private readonly preparedParameters = new Map<string, {
    outcome: "applied" | "condition_unmet" | "constellation_replaced"; reason: string
  }>()

  constructor(private readonly build: CharacterBuild, private readonly metricId: string,
    normalizedActiveEffectIds?: readonly string[], private readonly reads?: ConstellationReads) {
    this.selectedEffectOptions = normalizedActiveEffectIds === undefined ? undefined : new Set(normalizedActiveEffectIds)
    const character = getCharacterCombatDefinition(build.characterId)
    this.effectDefinitions = new Map((character?.actionEffects ?? []).map(effect => [effect.id, effect]))
    this.definitions = character?.constellations?.filter(definition =>
      definition.source.travelerElement === build.variant?.element) ?? []
    this.effectIds = new Set(this.definitions.flatMap(definition => definition.clauses.flatMap(clause => [
      ...(clause.execution?.actionEffects ?? []).map(effect => effect.id),
      ...(clause.execution?.references ?? []).flatMap(reference =>
        reference.kind === "action_effect" || reference.kind === "effect_value_bonus" ||
        reference.kind === "effect_hit_quota_exemption" ? [reference.effectId] : [])
    ])))
  }

  effect(effectId: string, recipientBuildId: string, status: ObservationStatus, reason: string): void {
    if (recipientBuildId !== this.build.buildId || !this.effectIds.has(effectId)) return
    const previous = this.effects.get(effectId)
    // A relevant event's rejected condition is more useful than a different event's category mismatch.
    if (!previous || (previous.status === "metric_irrelevant" && status === "condition_unmet")) {
      this.effects.set(effectId, { status, reason })
    }
  }

  sourceStat(effectId: string, sourceBuildId: string, snapshot: ObservedSourceStatSnapshot): void {
    const key = JSON.stringify([effectId, sourceBuildId])
    let reads = this.sourceStatReads.get(key)
    if (!reads) { reads = new Set(); this.sourceStatReads.set(key, reads) }
    reads.add(snapshot)
  }

  supportSourceStat(buildId: string, metricId: string, snapshot: ObservedSourceStatSnapshot): void {
    if (buildId === this.build.buildId && metricId === this.metricId) this.consumedSupportStats.add(snapshot)
  }

  supportStatTargets(buildId: string, metricId: string, targets: ReadonlySet<CombatActionEffect["target"]>): void {
    if (buildId === this.build.buildId && metricId === this.metricId) this.supportTargets = targets
  }

  talent(buildId: string, slot: CombatTalentParameterSlot, resolution: ObservedTalentLevel): void {
    if (buildId === this.build.buildId) this.talents.set(slot, resolution)
  }

  effectTalent(effectId: string, sourceBuildId: string, slot: CombatTalentParameterSlot, resolution: ObservedTalentLevel): void {
    if (sourceBuildId !== this.build.buildId) return
    const key = JSON.stringify([effectId, sourceBuildId])
    let reads = this.effectTalentReads.get(key)
    if (!reads) { reads = new Map(); this.effectTalentReads.set(key, reads) }
    reads.set(slot, resolution)
  }

  effectCapabilities(effectId: string, sourceBuildId: string, capabilities: readonly ObservedCapabilityRead[]): void {
    this.effectCapabilityReads.set(JSON.stringify([effectId, sourceBuildId]), capabilities)
  }

  eventCapabilities(buildId: string, actionId: string, eventId: string, capabilities: readonly ObservedCapabilityRead[]): void {
    if (buildId === this.build.buildId) this.eventCapabilityReads.set(JSON.stringify([actionId, eventId]), capabilities)
  }

  parameterCapabilities(buildId: string, actionId: string, parameterId: string, capabilities: readonly ObservedCapabilityRead[]): void {
    if (buildId === this.build.buildId) this.parameterCapabilityReads.set(JSON.stringify([actionId, parameterId]), capabilities)
  }

  parameterUse(buildId: string, actionId: string, parameterId: string, consumer: ObservedParameterConsumer): void {
    if (buildId !== this.build.buildId) return
    const key = JSON.stringify([actionId, parameterId])
    let consumers = this.parameterConsumers.get(key)
    if (!consumers) { consumers = new Map(); this.parameterConsumers.set(key, consumers) }
    consumers.set(JSON.stringify(consumer), consumer)
  }

  damageConsumption(buildId: string, actionId: string, eventId: string | undefined, damagePartId?: string): void {
    if (buildId !== this.build.buildId) return
    if (eventId !== undefined) this.effectiveEvents.add(JSON.stringify([actionId, eventId]))
    if (damagePartId !== undefined) this.effectiveDamageParts.add(JSON.stringify([actionId, damagePartId]))
  }

  supportConditionCapabilities(buildId: string, metricId: string, capabilities: readonly ObservedCapabilityRead[]): void {
    if (buildId === this.build.buildId && metricId === this.metricId) this.supportConditionReads.push(...capabilities)
  }

  resonanceCapabilities(stat: ObservedResonanceBuffStat, label: string, capabilities: readonly ObservedCapabilityRead[]): void {
    this.resonanceCapabilityReads.push({ stat, label, capabilities })
  }

  effectValueBonus(buildId: string, effectId: string, index: number,
    status: "applied" | "condition_unmet", reason: string): void {
    if (buildId !== this.build.buildId || !this.effectIds.has(effectId)) return
    this.effectValueBonuses.set(`${effectId}:${index}`, { status, reason })
  }

  elementOverridePreparation(buildId: string, preparation: ObservedElementOverridePreparation): void {
    if (buildId === this.build.buildId) this.elementOverrides = preparation
  }

  hitQuotaExemption(effectId: string, sourceBuildId: string, recipientBuildId: string,
    status: "applied" | ObservationStatus, reason: string): void {
    if (sourceBuildId !== this.build.buildId || recipientBuildId !== this.build.buildId || !this.effectIds.has(effectId)) return
    const previous = this.hitQuotaExemptions.get(effectId)
    if (!previous || status === "applied" ||
      (previous.status === "metric_irrelevant" && status === "condition_unmet")) {
      this.hitQuotaExemptions.set(effectId, { status, reason })
    }
  }

  event(buildId: string, actionId: string, eventId: string,
    outcome: "applied" | "condition_unmet" | "constellation_replaced", reason: string): void {
    if (buildId !== this.build.buildId) return
    this.eventActionId = actionId
    this.events.set(eventId, { outcome, reason })
  }

  supportMetric(buildId: string, metricId: string, conditions: readonly ObservedMetricCondition[]): void {
    if (buildId !== this.build.buildId || metricId !== this.metricId) return
    this.supportResult = this.supportObservation(conditions, true)
  }

  scalingTerm(buildId: string, actionId: string, damagePartId: string, index: number,
    status: "applied" | "condition_unmet", reason: string): void {
    if (buildId !== this.build.buildId) return
    this.scalingActionId = actionId
    this.scalingTerms.set(`${damagePartId}:${index}`, { status, reason })
  }

  damagePart(buildId: string, actionId: string, damagePartId: string): void {
    if (buildId !== this.build.buildId) return
    this.scalingActionId = actionId
    this.consumedDamageParts.add(damagePartId)
  }

  scenarioParameter(buildId: string, actionId: string, parameterId: string, field: ObservedScenarioParameterField,
    index: number, status: "applied" | "condition_unmet", reason: string): void {
    if (buildId !== this.build.buildId) return
    this.parameterActionId = actionId
    this.scenarioParameters.set(`${parameterId}:${field}:${index}`, { status, reason })
  }

  preparedParameter(buildId: string, actionId: string, parameterId: string, index: number | undefined,
    outcome: "applied" | "condition_unmet" | "constellation_replaced", reason: string): void {
    if (buildId !== this.build.buildId) return
    this.preparedActionId = actionId
    this.preparedParameters.set(`${parameterId}:${index ?? "gate"}`, { outcome, reason })
  }

  supportTerm(buildId: string, metricId: string, field: ObservedMetricTermField, index: number,
    conditions: readonly ObservedMetricCondition[], included = true): void {
    if (buildId !== this.build.buildId || metricId !== this.metricId) return
    this.supportTerms.set(`${field}:${index}`, this.supportObservation(conditions, included))
  }

  supportEffect(buildId: string, metricId: string, effectId: string,
    status: "applied" | ObservationStatus, reason: string): void {
    if (metricId === this.metricId && status === "applied") {
      this.consumedSupportSources.add(JSON.stringify([effectId, buildId]))
    }
    if (buildId !== this.build.buildId || metricId !== this.metricId || !this.effectIds.has(effectId)) return
    const previous = this.supportEffects.get(effectId)
    if (!previous || status === "applied" ||
      (previous.status === "metric_irrelevant" && status === "condition_unmet")) {
      this.supportEffects.set(effectId, { status, reason })
    }
  }

  supportCapability(buildId: string, metricId: string, capabilityId: string,
    conditions: readonly ObservedMetricCondition[]): void {
    if (buildId !== this.build.buildId || metricId !== this.metricId) return
    this.supportCapabilities.set(capabilityId, this.supportObservation(conditions, true))
  }

  /** Reuses the formal support entry's validated identity, without resolving its action or parameters again. */
  finishSupport(sourceActionId?: string, definition?: SupportMetricDefinition): ConstellationExplanation {
    this.supportActionId = sourceActionId
    this.supportDefinition = definition
    return this.finish([], true, true, "support_execution")
  }

  /** Uses only the metric identities validated by the formal damage entry, after its result has settled. */
  finishDamage(applied: readonly { readonly id: string; readonly sourceId: string }[], actionId: string,
    metricIds: readonly string[], hasEvents: boolean, consumedElementOverrideIds: readonly string[] = [],
    consumedResonanceStats: readonly ObservedResonanceBuffStat[] = []): ConstellationExplanation {
    this.damageResult = { actionId, metricIds: new Set(metricIds), hasEvents }
    for (const id of consumedElementOverrideIds) {
      this.consumedElementOverrides.add(id)
      const read = hasEvents ? this.elementOverrides?.talentReads?.get(id) : undefined
      if (read) this.talent(read.sourceBuildId, read.slot, read.resolution)
    }
    if (hasEvents) for (const proof of this.resonanceCapabilityReads) {
      if (!consumedResonanceStats.includes(proof.stat)) continue
      this.consumeCapabilityReads(proof.capabilities,
        `原共鸣查询实际采用此能力；${proof.label}已进入当前伤害的${proof.stat === "damage_bonus" ? "增伤区" : "抗性区"}。`)
    }
    return this.finish(applied, true, hasEvents)
  }

  finish(applied: readonly { readonly id: string; readonly sourceId: string }[], connected = true,
    hasDamageEvents = true, scope: "damage_execution" | "support_execution" = "damage_execution"): ConstellationExplanation {
    const appliedIds = new Set(applied.filter(effect => effect.sourceId === this.build.buildId).map(effect => effect.id))
    if (connected && hasDamageEvents && this.supportResult?.status !== "condition_unmet") {
      this.consumeSourceStats(applied)
      this.consumeExecutionCapabilities(applied)
      for (const [id, observation] of this.sourceEffects) if (observation.status === "applied") appliedIds.add(id)
    }
    return {
      buildId: this.build.buildId, characterId: this.build.characterId, constellation: this.build.constellation,
      metricId: this.metricId, ...(this.build.variant ? { travelerElement: this.build.variant.element } : {}),
      scope: connected ? scope : "not_connected",
      clauses: this.definitions.flatMap(definition => definition.clauses.map(clause => {
        const execution = clause.execution
        const references: CombatConstellationExecutionReference[] = [
          ...(execution?.references ?? []),
          ...(execution?.actionEffects ?? []).map(effect => ({ kind: "action_effect" as const, effectId: effect.id })),
          ...(execution?.talentLevelConstellationBonuses ?? []).map(bonus => ({ kind: "talent_bonus" as const,
            talentSlot: bonus.talentSlot })),
          ...(execution?.teamTalentLevelBonuses ?? []).map(bonus => ({ kind: "team_talent_bonus" as const, bonusId: bonus.id })),
          ...(execution?.capabilities ?? []).map(capability => ({ kind: "capability" as const, capabilityId: capability.id }))
        ]
        return { id: clause.id, rank: definition.source.rank, summary: clause.summary,
          coverage: clause.status, unlocked: this.build.constellation >= definition.source.rank,
          references: references.map(reference => this.explain(reference, definition.source.rank, appliedIds,
            connected, hasDamageEvents, execution)) }
      }))
    }
  }

  private explain(reference: CombatConstellationExecutionReference, rank: number,
    appliedIds: ReadonlySet<string>, connected: boolean, hasDamageEvents: boolean,
    execution: CombatConstellationExecution | undefined): ExplanationReference {
    const id = "effectId" in reference ? reference.effectId : "bonusId" in reference ? reference.bonusId :
      reference.kind === "talent_bonus" ? reference.talentSlot : JSON.stringify(reference)
    const base = { kind: reference.kind, id }
    if (this.build.constellation < rank) return { ...base, status: "locked", reason: `需要C${rank}，当前C${this.build.constellation}` }
    if (!connected) return { ...base, status: "not_connected", reason: "辅助指标的正式求值观察尚未接通，不推断本次是否生效。" }
    // Formal result identity proves these formula boundaries without querying another action or capability.
    if (this.supportResult && (reference.kind === "event" || reference.kind === "scaling_term")) {
      return { ...base, status: "metric_irrelevant", reason: "当前辅助公式不结算伤害事件或其基础伤害倍率项。" }
    }
    if (this.supportResult && reference.kind === "action_effect") {
      const rejection = this.supportFormulaExclusion(reference.effectId)
      if (rejection) return { ...base, ...rejection }
      const effect = execution?.actionEffects?.find(effect => effect.id === reference.effectId)
      if (effect?.target === "additionalDamageEvent" || effect?.target === "matchedActionAdditiveDamageTerm") {
        return { ...base, status: "metric_irrelevant", reason: "当前辅助公式不结算额外伤害事件或同段基础伤害追加项。" }
      }
    }
    if (reference.kind === "metric_term" && this.damageResult &&
      !this.damageResult.metricIds.has(reference.metricId)) return { ...base, status: "metric_irrelevant",
      reason: "此辅助公式项属于其他指标，不是本次正式结算的伤害指标。" }
    if (reference.kind === "scenario_effect_option") return { ...base,
      ...this.explainEffectOption(reference.optionId, execution, appliedIds, hasDamageEvents) }
    if (reference.kind === "element_override") {
      if (this.supportResult) return { ...base, status: "metric_irrelevant", reason: "当前辅助公式不创建附魔伤害事件。" }
      if (this.consumedElementOverrides.has(reference.effectId)) return { ...base, status: "applied",
        reason: "正式伤害结果已记录此附魔转换；不是仅凭窗口已准备推断生效。" }
      const preparation = this.elementOverrides
      if (!preparation) return { ...base, status: "not_connected", reason: "此入口未取得正式附魔窗口与命中消费的观察。" }
      if (!preparation.hasInfusibleEvent) return { ...base, status: "metric_irrelevant",
        reason: "本次动作没有声明可接受附魔的伤害段。" }
      const rejected = preparation.rejected.get(reference.effectId)
      if (rejected) return { ...base, ...rejected }
      if (!preparation.recipientOnField) return { ...base, status: "condition_unmet",
        reason: "附魔受益者不是本次真实前台，或真实前台未知。" }
      if (!preparation.selectedIds.has(reference.effectId)) return { ...base, status: "condition_unmet",
        reason: "未启用本次附魔状态。" }
      if (preparation.preparedIds.has(reference.effectId)) return { ...base, status: "condition_unmet",
        reason: "附魔窗口已准备，但本次没有命中实际使用它。" }
      return { ...base, status: "not_connected", reason: "此附魔未取得完整的准备与消费观察，不推断生效。" }
    }
    if (reference.kind === "effect_hit_quota_exemption") {
      if (this.supportResult) return { ...base, status: "metric_irrelevant",
        reason: "当前辅助公式只显示单次加值，不执行伤害命中及额度扣除。" }
      if (!hasDamageEvents) return { ...base, status: "condition_unmet",
        reason: "本次没有生成可结算伤害段，不把次数豁免标为已应用。" }
      const observation = this.hitQuotaExemptions.get(reference.effectId) ?? this.effects.get(reference.effectId)
      return observation ? { ...base, ...observation } : { ...base, status: "not_connected",
        reason: "此次数豁免未取得当前角色正式命中的额度分配观察。" }
    }
    if (reference.kind === "effect_value_bonus") {
      const rejection = this.supportFormulaExclusion(reference.effectId)
      if (rejection) return { ...base, ...rejection }
      const parent = this.sourceEffects.get(reference.effectId) ??
        (this.supportResult ? this.supportEffects.get(reference.effectId) : this.effects.get(reference.effectId))
      if (this.supportResult?.status === "condition_unmet") return { ...base, ...this.supportResult }
      const consumed = this.supportResult ? parent?.status === "applied" : hasDamageEvents && appliedIds.has(reference.effectId)
      if (consumed) {
        const observation = this.effectValueBonuses.get(`${reference.effectId}:${reference.index}`)
        if (observation) return { ...base, ...observation }
      } else if (parent && parent.status !== "applied") return { ...base, ...parent }
      if (this.damageResult?.hasEvents === false) return { ...base, status: "condition_unmet",
        reason: "正式主结果未生成可结算伤害段，此数值加成没有参与本次伤害；具体资格见事件解释。" }
      return { ...base, status: "not_connected",
        reason: "尚未取得此数值加成与所属效果实际消费的完整观察；预备求值不等于本次应用。" }
    }
    if (reference.kind === "capability") {
      const consumed = this.consumedCapabilities.get(reference.capabilityId)
      if (consumed) return { ...base, ...consumed }
    }
    if (this.supportResult) {
      const contribution = reference.kind === "action_effect" ?
        this.sourceEffects.get(reference.effectId) ?? this.supportEffects.get(reference.effectId)
        : reference.kind === "capability" ? this.supportCapabilities.get(reference.capabilityId) : undefined
      if (contribution) return { ...base, ...(this.supportResult.status === "condition_unmet"
        ? this.supportResult : contribution) }
      if (reference.kind === "metric" || reference.kind === "metric_term") {
        if (reference.metricId !== this.metricId) return { ...base, status: "metric_irrelevant",
          reason: "此引用属于其他指标，不是本次正式求值的辅助指标。" }
        if (reference.kind === "metric" || this.supportResult.status === "condition_unmet") {
          return { ...base, ...this.supportResult }
        }
        const observation = this.supportTerms.get(`${reference.field}:${reference.index}`)
        if (observation) return { ...base, ...observation }
      }
      if (reference.kind === "talent_bonus" && this.talents.has(reference.talentSlot) &&
        this.supportResult.status === "condition_unmet") return { ...base, ...this.supportResult }
    }
    if (reference.kind === "metric" && this.damageResult) {
      if (!this.damageResult.metricIds.has(reference.metricId)) return { ...base, status: "metric_irrelevant",
        reason: "此引用不是本次正式入口已核验的伤害指标。" }
      return this.damageResult.hasEvents
        ? { ...base, status: "applied", reason: "正式入口已核验此指标，且已生成参与结算的伤害段；最终伤害为0不代表未应用。" }
        : { ...base, status: "condition_unmet", reason: "此指标已解锁，但本次没有生成可结算伤害段；各事件的具体门槛另行说明。" }
    }
    if (reference.kind === "scenario_parameter") {
      const actionId = this.parameterActionId ?? this.damageResult?.actionId ?? this.supportActionId
      if (actionId !== undefined && reference.actionId !== actionId) return { ...base, status: "metric_irrelevant",
        reason: "此输入范围属于其他动作，不是本次正式解析的动作。" }
      const observation = this.scenarioParameters.get(`${reference.parameterId}:${reference.field}:${reference.index}`)
      if (reference.actionId === actionId && observation) {
        const supportRejection = this.supportParameterRejection(reference.actionId, reference.parameterId)
        if (supportRejection) return { ...base, ...supportRejection }
        return observation.status === "applied" && !hasDamageEvents
          ? { ...base, status: "condition_unmet", reason: "本次输入已完成校验，但没有生成可结算伤害段，不把参数准备标为已应用。" }
          : { ...base, ...observation }
      }
      if (this.supportResult && this.supportDefinition?.kind === "healing" &&
        reference.actionId === this.supportActionId &&
        !this.parameterConsumers.get(JSON.stringify([reference.actionId, reference.parameterId]))?.size) {
        return { ...base, status: "metric_irrelevant",
          reason: "本次单次治疗公式不读取来源伤害动作的准备或命中次数输入；治疗触发条件仍按原声明单独判定。" }
      }
      return { ...base, status: "not_connected", reason: "此输入范围未取得正式主结果的解析观察，暂不推断。" }
    }
    if (reference.kind === "prepared_parameter") {
      const actionId = this.preparedActionId ?? this.damageResult?.actionId ?? this.supportActionId
      if (actionId !== undefined && reference.actionId !== actionId) return { ...base, status: "metric_irrelevant",
        reason: "此自动准备参数属于其他动作，不是本次正式解析的动作。" }
      const observation = this.preparedParameters.get(`${reference.parameterId}:${reference.index ?? "gate"}`)
      if (reference.actionId === actionId && observation) {
        const supportRejection = this.supportParameterRejection(reference.actionId, reference.parameterId)
        if (supportRejection) return { ...base, ...supportRejection }
        const applied = reference.gate === "replacement"
          ? observation.outcome === "constellation_replaced" : observation.outcome === "applied"
        if (applied && reference.gate !== "replacement" && !hasDamageEvents) return { ...base, status: "condition_unmet",
          reason: "本次自动准备已完成，但没有生成可结算伤害段，不把参数准备标为已应用。" }
        return { ...base, status: applied ? "applied" : "condition_unmet", reason: observation.reason }
      }
      return { ...base, status: "not_connected", reason: "此自动准备参数未取得正式主结果的解析观察，暂不推断。" }
    }
    if (reference.kind === "event") {
      const observedActionId = this.eventActionId ?? this.damageResult?.actionId
      if (observedActionId !== undefined && reference.actionId !== observedActionId) {
        return { ...base, status: "metric_irrelevant", reason: "此伤害事件属于其他动作，不是本次正式结算的动作。" }
      }
      const observation = this.events.get(reference.eventId)
      if (reference.actionId === this.eventActionId && observation) {
        const applied = reference.gate === "replacement"
          ? observation.outcome === "constellation_replaced" : observation.outcome === "applied"
        return { ...base, status: applied ? "applied" : "condition_unmet", reason: observation.reason }
      }
      return { ...base, status: "not_connected", reason: "此事件未取得当前正式求值入口的观察，暂不推断。" }
    }
    if (reference.kind === "scaling_term") {
      const observedActionId = this.scalingActionId ?? this.eventActionId ?? this.damageResult?.actionId
      if (observedActionId !== undefined && reference.actionId !== observedActionId) {
        return { ...base, status: "metric_irrelevant", reason: "此倍率项属于其他动作，不是本次正式结算的动作。" }
      }
      const observation = this.scalingTerms.get(`${reference.damagePartId}:${reference.index}`)
      if (reference.actionId === observedActionId && observation) {
        if (observation.status === "condition_unmet") return { ...base, ...observation }
        return this.consumedDamageParts.has(reference.damagePartId)
          ? { ...base, ...observation }
          : { ...base, status: "condition_unmet", reason: "此倍率项所属伤害部件没有进入本次正式结算；不把预备读取标为已应用。" }
      }
      return { ...base, status: "not_connected", reason: "此倍率项未取得正式解析及部件消费的观察，暂不推断。" }
    }
    if (!hasDamageEvents) return { ...base, status: this.damageResult ? "condition_unmet" : "not_connected",
      reason: this.damageResult
        ? "正式主结果未生成可结算伤害段，预备效果、天赋或能力没有参与本次伤害；具体资格见事件解释。"
        : "此入口没有正式伤害结果证明，不推断预备效果、天赋或能力是否应用。" }
    if (reference.kind === "action_effect") {
      const sourceObservation = this.sourceEffects.get(reference.effectId)
      if (sourceObservation?.status === "applied") return { ...base, ...sourceObservation }
      if (appliedIds.has(reference.effectId)) return { ...base, status: "applied",
        reason: "正式主结果已记录此效果；表示参与本次结算，不代表所有伤害段均适用或必然增加最终数值。" }
      if (sourceObservation) return { ...base, ...sourceObservation }
      const observation = this.effects.get(reference.effectId)
      if (observation) return { ...base, ...observation }
      return { ...base, status: "not_connected", reason: "此效果未取得当前主结果入口的完整观察，暂不推断。" }
    }
    if (reference.kind === "capability" && this.reads?.buildId === this.build.buildId) {
      return this.reads.capabilities.has(reference.capabilityId)
        ? { ...base, status: "not_connected", reason: "这项能力进入了候选筛选，但没有证据表明本次主结果采用了它。" }
        : { ...base, status: "metric_irrelevant", reason: "本次主结果及其准备过程均未查询这项能力。" }
    }
    if (reference.kind === "talent_bonus") {
      const resolution = this.talents.get(reference.talentSlot)
      if (!resolution && this.reads?.buildId === this.build.buildId) {
        return this.reads.talents.has(reference.talentSlot)
          ? { ...base, status: "not_connected", reason: "本次读取了这项天赋等级，但没有证据表明最终公式采用了它。" }
          : { ...base, status: "metric_irrelevant", reason: "本次主结果及其准备过程均未读取该角色的这项天赋等级。" }
      }
      if (!resolution) return { ...base, status: "not_connected",
        reason: "已接通的主结果入口未观察到这项天赋的实际消费；未覆盖的间接路径仍不推断为指标无关。" }
      const included = resolution.bonuses.some(bonus => bonus.kind === "constellation" && bonus.constellationRank === rank)
      return { ...base, status: included ? "applied" : "condition_unmet", reason: included
        ? `正式参数读取：配置${resolution.configuredLevel}级，有效${resolution.talentLevel}级（包含适用加级，最高15级）。`
        : "正式天赋等级解析未纳入此加级。" }
    }
    return { ...base, status: "not_connected", reason: "此类执行引用尚未接通运行时观察；不能用已实现状态代替本次生效。" }
  }

  private explainEffectOption(optionId: string, execution: CombatConstellationExecution | undefined,
    appliedIds: ReadonlySet<string>, hasDamageEvents: boolean): Pick<ExplanationReference, "status" | "reason"> {
    const effects = execution?.actionEffects?.filter(effect => effect.requiredActiveEffectIds?.includes(optionId)) ?? []
    // Only owned, explicit dependencies establish consumption. Other reference kinds need their own formal observer.
    const capabilities = execution?.capabilities ?? []
    const otherConsumers = (execution?.talentLevelConstellationBonuses?.length ?? 0) > 0 ||
      (execution?.teamTalentLevelBonuses?.length ?? 0) > 0 ||
      execution?.references?.some(reference => reference.kind !== "scenario_effect_option") === true
    if (!otherConsumers && !capabilities.length && effects.length > 0 && effects.every(effect => this.supportFormulaExclusion(effect.id))) {
      return { status: "metric_irrelevant", reason: "当前辅助公式不使用此选项在本条款中控制的效果。" }
    }
    if (!this.selectedEffectOptions) return { status: "not_connected",
      reason: "此入口未取得正式准备后的可选状态，不能从请求或覆盖状态推断生效。" }
    if (!this.selectedEffectOptions.has(optionId)) return { status: "condition_unmet", reason: "本次未开启此可选状态。" }
    if (!hasDamageEvents) return { status: "condition_unmet",
      reason: "此状态已开启，但本次没有可结算伤害段，不把选择本身标为应用。" }
    if (effects.some(effect => appliedIds.has(effect.id))) return { status: "applied",
      reason: "此状态已开启，且同条款中依赖它的本人来源效果已参与正式主结果；不是仅凭勾选推断。" }
    if (capabilities.some(capability => capability.requiredActiveEffectIds?.includes(optionId) &&
      this.consumedCapabilities.has(capability.id))) return { status: "applied",
      reason: "此状态已开启，依赖它的本人命座能力已有原查询采用及正式主结果消费的证明。" }
    const reads = this.reads
    if (!otherConsumers && !execution?.actionEffects?.length && capabilities.length && reads?.buildId === this.build.buildId &&
      capabilities.every(capability => capability.requiredActiveEffectIds?.includes(optionId) &&
        !reads.capabilities.has(capability.id))) return { status: "metric_irrelevant",
      reason: "此状态已开启，但本条款仅控制本次主结果未查询的能力。" }
    const observations = effects.map(effect => this.effects.get(effect.id))
    if (!otherConsumers && !capabilities.length && observations.length > 0 && observations.every(observation => observation !== undefined)) {
      const rejection = observations.find(observation => observation.status === "condition_unmet") ?? observations[0]!
      return { status: rejection.status, reason: `此状态已开启，但依赖效果未参与本次结果：${rejection.reason}` }
    }
    return { status: "not_connected", reason: "此状态已开启，但相关能力或效果的实际消费尚未完整接通；勾选不等于已应用。" }
  }

  /** Uses the completed formula and already-loaded declarations, never absence of observation, as exclusion proof. */
  private supportFormulaExclusion(effectId: string): Pick<ExplanationReference, "status" | "reason"> | undefined {
    const metric = this.supportDefinition
    if (!this.supportResult || !metric || metric.id !== this.metricId) return undefined
    if (this.sourceEffects.get(effectId)?.status === "applied" || this.supportEffects.get(effectId)?.status === "applied") {
      return undefined
    }
    if (metric.kind === "scalar" && (metric.postCapActionEffectIds?.includes(effectId) ||
      metric.sourceEffectRequirement?.effectIds.includes(effectId))) return undefined
    const effect = this.effectDefinitions.get(effectId)
    if (!effect) return undefined
    if ((effect.target === "critRate" || effect.target === "critDamage") && this.supportActionId === metric.sourceActionId) {
      const actions = effect.targetFilter?.actionIds
      if (actions?.length && !actions.includes(metric.sourceActionId)) return { status: "metric_irrelevant",
        reason: "这项暴击加成只用于指定动作，不作用于当前辅助指标。" }
      // This is the HP-scaled bonus percentage, not a hit or a reaction's crit calculation.
      if (metric.kind === "scalar" && metric.semantic === "bloom_related_reaction_damage_bonus" &&
        metric.scalingStat === "hp" && !metric.ratioScenarioParameter && !metric.postCapActionEffectIds?.length) {
        return { status: "metric_irrelevant", reason: "此指标按生命上限计算伤害加成比例，不使用暴击率或暴击伤害。" }
      }
    }
    if (damageFormulaTargets.has(effect.target)) return { status: "metric_irrelevant",
      reason: "此效果作用于伤害或反应公式；当前辅助公式没有引用这份效果，不作为本次辅助数值的加成。" }
    if (effect.target === "incomingHealingBonus" && metric.kind !== "healing") return { status: "metric_irrelevant",
      reason: "此效果只影响受治疗量，当前辅助公式不计算治疗。" }
    if (effect.target === "shieldStrength" && !(metric.kind === "scalar" && metric.semantic === "shield")) {
      return { status: "metric_irrelevant", reason: "护盾强效只影响受盾者的护盾吸收量，当前指标不计算护盾。" }
    }
    // Speed can enter a support result only through an explicit scalar effect reference (handled above).
    if (effect.target === "attackSpeedBonus") return { status: "metric_irrelevant",
      reason: "此效果提供攻击速度，当前辅助公式没有引用这份攻速加成。" }
    if (metric.sourceActionId !== this.supportActionId || !this.supportTargets ||
      this.supportEffects.has(effectId) || this.sourceEffects.has(effectId)) return undefined
    // These direct panel outputs cannot modify HP, healing bonus or shield strength. The selected
    // formula and any consumed source dependencies above take precedence over the local panel.
    if (effect.target === "critRate" || effect.target === "critDamage" || effect.target === "flatAttack" ||
      effect.target === "attackPercent" || effect.target === "defenseFlat" || effect.target === "elementalMastery") {
      if (!this.supportTargets.has(effect.target) || effect.targetFilter?.recipientSourceRelation === "not_source") {
        return { status: "metric_irrelevant",
          reason: "此属性加成不作用于当前辅助公式使用的来源属性，受益队友的属性不会回填给来源角色。" }
      }
      if (this.supportResult.status === "condition_unmet") return this.supportResult
    }
    return undefined
  }

  private supportParameterRejection(actionId: string, parameterId: string):
    Pick<ExplanationReference, "status" | "reason"> | undefined {
    if (!this.supportResult) return undefined
    const consumers = this.parameterConsumers.get(JSON.stringify([actionId, parameterId]))
    if (![...(consumers?.values() ?? [])].some(consumer =>
      consumer.kind === "support_metric" && consumer.id === this.metricId)) {
      return { status: "metric_irrelevant", reason: "参数已解析，但未作为操作数纳入当前辅助公式，不把预备读取标为已应用。" }
    }
    return this.supportResult.status === "condition_unmet" ? this.supportResult : undefined
  }

  /** Follows retained evidence only after an effect/stat reached the selected result. */
  private consumeSourceStats(applied: readonly { readonly id: string; readonly sourceId: string }[]): void {
    const consumed = new Set([...this.consumedSupportSources,
      ...applied.map(effect => JSON.stringify([effect.id, effect.sourceId]))])
    const pending = [...this.consumedSupportStats,
      ...[...consumed].flatMap(key => [...(this.sourceStatReads.get(key) ?? [])])]
    const visited = new Set<ObservedSourceStatSnapshot>()
    while (pending.length > 0) {
      const snapshot = pending.pop()!
      if (visited.has(snapshot)) continue
      visited.add(snapshot)
      pending.push(...snapshot.dependencies)
      for (const effect of snapshot.effects) {
        if (effect.sourceId !== this.build.buildId || !this.effectIds.has(effect.id)) continue
        const previous = this.sourceEffects.get(effect.id)
        if (!previous || effect.status === "applied" ||
          (previous.status === "metric_irrelevant" && effect.status === "condition_unmet")) {
          this.sourceEffects.set(effect.id, { status: effect.status, reason: effect.reason })
        }
      }
      for (const bonus of snapshot.valueBonuses) {
        this.effectValueBonus(bonus.buildId, bonus.effectId, bonus.index, bonus.status, bonus.reason)
      }
      for (const read of snapshot.talents) this.talent(read.sourceBuildId, read.slot, read.resolution)
      for (const read of snapshot.capabilities) this.consumeEffectCapabilities(read.effectId, read.sourceBuildId, read.capabilities)
      for (const read of snapshot.parameters) {
        if (read.buildId === this.build.buildId) this.consumeParameterCapabilities(read.actionId, read.parameterId)
      }
    }
    for (const key of consumed) {
      const [effectId, sourceBuildId] = JSON.parse(key) as [string, string]
      this.consumeEffectCapabilities(effectId, sourceBuildId, this.effectCapabilityReads.get(key) ?? [])
      for (const [slot, resolution] of this.effectTalentReads.get(key) ?? []) {
        this.talent(this.build.buildId, slot, resolution)
      }
    }
  }

  private consumeEffectCapabilities(effectId: string, sourceBuildId: string, reads: readonly ObservedCapabilityRead[]): void {
    this.consumeCapabilityReads(reads,
      `原效果查询实际采用此能力；${sourceBuildId}的效果${effectId}已进入主结果或其实际使用的来源属性。`)
  }

  private consumeExecutionCapabilities(applied: readonly { readonly id: string; readonly sourceId: string }[]): void {
    for (const key of this.effectiveEvents) {
      this.consumeCapabilityReads(this.eventCapabilityReads.get(key) ?? [], `原伤害段资格查询采用此能力；${key}已有有效命中。`)
    }
    if (this.supportResult?.status === "applied") this.consumeCapabilityReads(this.supportConditionReads,
      "原辅助条件查询采用此能力及其前置来源；本次辅助公式整体资格满足并已使用该条件。")
    const consumedEffects = new Set([...this.consumedSupportSources,
      ...applied.map(effect => JSON.stringify([effect.id, effect.sourceId])),
      ...[...this.sourceEffects].filter(([, result]) => result.status === "applied")
        .map(([id]) => JSON.stringify([id, this.build.buildId]))])
    for (const [key, consumers] of this.parameterConsumers) {
      const [actionId, parameterId] = JSON.parse(key) as [string, string]
      const used = [...consumers.values()].some(consumer => consumer.kind === "effect"
        ? consumedEffects.has(JSON.stringify([consumer.id, consumer.sourceBuildId]))
        : consumer.kind === "support_metric" ? consumer.id === this.metricId && this.supportResult?.status === "applied"
        : (consumer.kind === "event" ? this.effectiveEvents : this.effectiveDamageParts)
          .has(JSON.stringify([actionId, consumer.id])))
      if (used) this.consumeParameterCapabilities(actionId, parameterId)
    }
  }

  private consumeParameterCapabilities(actionId: string, parameterId: string): void {
    this.consumeCapabilityReads(this.parameterCapabilityReads.get(JSON.stringify([actionId, parameterId])) ?? [],
      `原参数准备采用此能力；参数${parameterId}已由本次有效伤害、已消费效果或辅助公式读取。`)
  }

  private consumeCapabilityReads(reads: readonly ObservedCapabilityRead[], reason: string): void {
    for (const read of reads) {
      for (const talent of read.talentReads ?? []) this.talent(talent.sourceBuildId, talent.slot, talent.resolution)
      if (read.sourceBuildId !== this.build.buildId) continue
      this.consumedCapabilities.set(read.capabilityId, { status: "applied", reason })
    }
  }

  private supportObservation(conditions: readonly ObservedMetricCondition[], included: boolean): SupportObservation {
    const rejected = conditions.filter(condition => !condition.satisfied)
    if (rejected.length > 0) return { status: "condition_unmet",
      reason: `正式辅助求值条件未满足：${rejected.map(condition => condition.label).join("；")}。` }
    return included
      ? { status: "applied", reason: "正式辅助公式已纳入此项；零值、封顶或满血不代表没有参与计算。" }
      : { status: "condition_unmet", reason: "正式辅助公式未选用此项，已被更高阶的同类数值替换。" }
  }
}
