import type {
  ActiveScenarioEffectOption,
  CatalogResponse,
  CharacterBuild,
  EvaluationScenario,
  MetricEvaluationContext
} from "@gscombat/contracts"

export type CatalogPrimaryAction = CatalogResponse["characters"][number]["primaryActions"][number]
export type CatalogSupportMetric = CatalogResponse["characters"][number]["supportMetrics"][number]
type CatalogScenarioParameter = NonNullable<CatalogSupportMetric["scenarioParameters"]>[number]
export type ScenarioEffectOption = ActiveScenarioEffectOption

export interface SupportMetricContextDraft {
  readonly actionParameters?: Record<string, number> | undefined
  readonly recipient?: {
    readonly buildId?: string | undefined
    readonly currentHpFraction?: number | undefined
    readonly isMoonsign?: boolean | undefined
    readonly isWithinSourceArea?: boolean | undefined
  }
  readonly source?: {
    readonly currentHpFraction?: number | undefined
  }
}

export function getDefaultActionParameters(action: CatalogPrimaryAction | undefined): Record<string, number> | undefined {
  if (!action?.scenarioParameters?.length) return undefined
  return Object.fromEntries(action.scenarioParameters.map((parameter) => [parameter.id, parameter.defaultValue]))
}

export function getScenarioParameterRange(
  parameter: CatalogScenarioParameter,
  sourceConstellation: number
): Pick<CatalogScenarioParameter, "defaultValue" | "maximumValue" | "minimumValue"> {
  const eligibleRanges = parameter.rangeBySourceConstellation
    ?.filter((range) => sourceConstellation >= range.minimumSourceConstellation)
    .sort((left, right) => left.minimumSourceConstellation - right.minimumSourceConstellation)
  const range = eligibleRanges?.at(-1)
  return {
    defaultValue: range?.defaultValue ?? parameter.defaultValue,
    maximumValue: range?.maximumValue ?? parameter.maximumValue,
    minimumValue: range?.minimumValue ?? parameter.minimumValue
  }
}

/** Constrain any explicitly field-bound recipient, including shields and stat buffs. */
export function getSupportRecipientFieldRequirement(metric: CatalogSupportMetric) {
  return metric.recipientRequirements?.find(
    requirement => requirement.kind === "recipient_on_field" || requirement.kind === "recipient_off_field"
  )?.kind
}

export function hasRecipientIdentityConstraint(metric: CatalogSupportMetric): boolean {
  return getSupportRecipientFieldRequirement(metric) !== undefined ||
    metric.recipientRequirements?.some(requirement => requirement.kind === "recipient_source_relation") === true
}

export function getSupportMetricRecipientCandidates(
  metric: CatalogSupportMetric,
  sourceBuild: CharacterBuild,
  partyBuilds: readonly CharacterBuild[],
  onFieldBuildId?: string
): readonly CharacterBuild[] {
  const field = getSupportRecipientFieldRequirement(metric)
  if (field && !partyBuilds.some(build => build.buildId === onFieldBuildId)) return []
  const relations = metric.recipientRequirements?.filter(
    (requirement) => requirement.kind === "recipient_source_relation"
  ) ?? []
  if (!field && relations.length === 0) return partyBuilds
  return partyBuilds.filter(candidate =>
    (!field || (field === "recipient_on_field") === (candidate.buildId === onFieldBuildId)) &&
    relations.every(requirement => (requirement.relation === "source") === (candidate.buildId === sourceBuild.buildId)))
}

export function createSupportMetricContextDraft(
  metric: CatalogSupportMetric,
  sourceBuild: CharacterBuild,
  partyBuilds: readonly CharacterBuild[],
  onFieldBuildId?: string
): SupportMetricContextDraft {
  if (!hasRecipientIdentityConstraint(metric)) return {}
  const candidates = getSupportMetricRecipientCandidates(metric, sourceBuild, partyBuilds, onFieldBuildId)
  return candidates.length === 1 ? { recipient: { buildId: candidates[0]!.buildId } } : {}
}

export function createSupportMetricEvaluationContext(
  draft: SupportMetricContextDraft,
  teammates: readonly CharacterBuild[],
  onFieldBuildId?: string,
  targetFrozen = false,
  onFieldCurrentHpFraction?: number,
  partyCurrentNightsoulPoints?: number
): MetricEvaluationContext {
  const context: MetricEvaluationContext = {
    teammates: [...teammates],
    ...(partyCurrentNightsoulPoints === undefined ? {} : { partyCurrentNightsoulPoints }),
    ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
    ...(onFieldCurrentHpFraction === undefined ? {} : { onFieldCurrentHpFraction })
  }
  if (draft.actionParameters && Object.keys(draft.actionParameters).length > 0) {
    context.actionParameters = { ...draft.actionParameters }
  }
  if (draft.source) {
    context.source = draft.source.currentHpFraction === undefined ? {} : { currentHpFraction: draft.source.currentHpFraction }
  }
  context.source = { ...context.source, targetFrozen }
  if (draft.recipient?.buildId) {
    context.recipient = {
      buildId: draft.recipient.buildId,
      ...(draft.recipient.currentHpFraction === undefined
        ? {}
        : { currentHpFraction: draft.recipient.currentHpFraction }),
      ...(draft.recipient.isMoonsign === undefined ? {} : { isMoonsign: draft.recipient.isMoonsign }),
      ...(draft.recipient.isWithinSourceArea === undefined
        ? {}
        : { isWithinSourceArea: draft.recipient.isWithinSourceArea })
    }
  }
  return context
}

export function needsRecipientInSourceArea(metric: CatalogSupportMetric): boolean {
  return metric.recipientRequirements?.some((requirement) => requirement.kind === "recipient_in_source_area") ?? false
}

export function needsRecipientHpFraction(metric: CatalogSupportMetric, sourceBuild: CharacterBuild): boolean {
  const hasBaseRequirement =
    metric.recipientRequirements?.some(
      (requirement) =>
        requirement.kind === "recipient_hp_fraction" &&
        (requirement.waivedAtSourceConstellation === undefined ||
          sourceBuild.constellation < requirement.waivedAtSourceConstellation)
    ) ?? false
  const hasConditionalRequirement =
    metric.conditionalRecipientRequirements?.some(
      (requirement) => sourceBuild.constellation >= requirement.minimumSourceConstellation
    ) ?? false
  return hasBaseRequirement || hasConditionalRequirement
}

export function needsSourceHpFraction(metric: CatalogSupportMetric): boolean {
  return metric.sourceHpRequirements?.some((requirement) => requirement.kind === "source_hp_fraction") ?? false
}

export function validateSupportMetricContext(
  metric: CatalogSupportMetric,
  sourceBuild: CharacterBuild,
  draft: SupportMetricContextDraft,
  partyBuilds: readonly CharacterBuild[],
  onFieldBuildId?: string
): string | undefined {
  if (metric.target === "friendly_recipient") {
    if (getSupportRecipientFieldRequirement(metric) && !onFieldBuildId) return "请先选择本次计算的前台角色"
    const constrained = hasRecipientIdentityConstraint(metric)
    const candidates = getSupportMetricRecipientCandidates(metric, sourceBuild, partyBuilds, onFieldBuildId)
    if (constrained && candidates.length === 0) return "当前队伍没有符合该指标身份条件的受益角色"
    const recipient = draft.recipient
    if (!recipient?.buildId) return "请选择该辅助指标的受益角色"
    if (constrained && !candidates.some((candidate) => candidate.buildId === recipient.buildId)) {
      return "请选择符合该指标身份条件的受益角色"
    }
    if (needsRecipientInSourceArea(metric) && typeof recipient.isWithinSourceArea !== "boolean") {
      return "请明确受益角色是否位于来源技能区域内"
    }
    if (needsRecipientHpFraction(metric, sourceBuild) && recipient.currentHpFraction === undefined) {
      return "请填写受益角色当前生命比例"
    }
    if (metric.recipientTargetRouting === "active_recipient_if_moonsign_else_self" && typeof recipient.isMoonsign !== "boolean") {
      return "请明确受益角色是否处于月兆状态"
    }
  }
  if (needsSourceHpFraction(metric) && draft.source?.currentHpFraction === undefined) {
    return "请填写来源角色当前生命比例"
  }
  return undefined
}

export function parseOptionalPercent(value: string): number | undefined {
  if (value.trim() === "") return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed / 100 : undefined
}

function countArtifactSetPieces(build: CharacterBuild, setId: string): number {
  return build.artifacts.filter((artifact) => artifact.setId === setId).length
}

function getScenarioEffectSourceBuilds(
  effect: ScenarioEffectOption,
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[]
): readonly CharacterBuild[] {
  const source = effect.source
  const party = [primary, ...teammates]
  let sourceBuilds: readonly CharacterBuild[]
  if (source.kind === "character") {
    sourceBuilds = party.filter(
      (build) => build.characterId === source.characterId && build.constellation >= (source.minimumSourceConstellation ?? 0)
    )
  } else if (source.kind === "weapon") {
    const holders = source.holder === "party_member" ? party : [primary]
    sourceBuilds = holders.filter((build) => build.weapon.weaponId === source.weaponId)
  } else {
    const holders = source.holder === "party_member" ? party : [primary]
    sourceBuilds = holders.filter((build) => countArtifactSetPieces(build, source.setId) >= source.minimumPieces)
  }
  if (effect.recipientSourceRelation === "not_source") {
    return sourceBuilds.filter((build) => build.buildId !== primary.buildId)
  }
  if (effect.recipientSourceRelation === "source") {
    return sourceBuilds.filter((build) => build.buildId === primary.buildId)
  }
  return sourceBuilds
}

/** Keeps explicit scenario choices, but leaves automatic artifact groups entirely to the evaluator. */
export function getSelectableScenarioEffectOptions(
  effectOptions: readonly ScenarioEffectOption[]
): readonly ScenarioEffectOption[] {
  const automaticArtifactGroups = new Set(effectOptions
    .filter((effect) => effect.source.kind === "artifact_set" && effect.automaticPreparation)
    .map((effect) => effect.exclusiveGroup ?? effect.id))
  return effectOptions.filter((effect) => effect.source.kind !== "artifact_set" ||
    !automaticArtifactGroups.has(effect.exclusiveGroup ?? effect.id))
}

export function reconcileScenarioEffectIds(
  activeEffectIds: readonly string[],
  effectOptions: readonly ScenarioEffectOption[]
): string[] {
  const selectableOptions = getSelectableScenarioEffectOptions(effectOptions)
  const effectsById = new Map(selectableOptions.map((effect) => [effect.id, effect]))
  const selectedEffectIds = new Set(
    activeEffectIds.filter((effectId) => {
      const effect = effectsById.get(effectId)
      return effect !== undefined && effect.requiredActiveEffectIds === undefined
    })
  )
  let added = true
  while (added) {
    added = false
    for (const effect of selectableOptions) {
      const requiredActiveEffectIds = effect.requiredActiveEffectIds
      if (
        selectedEffectIds.has(effect.id) ||
        requiredActiveEffectIds === undefined ||
        !requiredActiveEffectIds.every((effectId) => selectedEffectIds.has(effectId))
      ) {
        continue
      }
      selectedEffectIds.add(effect.id)
      added = true
    }
  }
  return [...selectedEffectIds]
}


export function getMaximumReachableConditions(
  conditions: EvaluationScenario["conditions"],
  effectOptions: readonly ScenarioEffectOption[],
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  selectedCharacterEffectIds: readonly string[]
): EvaluationScenario["conditions"] {
  const activeEffectIds = reconcileScenarioEffectIds(selectedCharacterEffectIds, effectOptions)
  const activeEffectSourceBuildIds = Object.fromEntries(
    effectOptions.flatMap((effect) => {
      if (!activeEffectIds.includes(effect.id)) return []
      const sourceBuilds = [...getScenarioEffectSourceBuilds(effect, primary, teammates)]
      if (sourceBuilds.length === 0) return []
      sourceBuilds.sort((left, right) => effect.source.kind === "weapon"
        ? right.weapon.refinement - left.weapon.refinement || left.buildId.localeCompare(right.buildId)
        : left.buildId.localeCompare(right.buildId))
      return [[effect.id, sourceBuilds[0]!.buildId] as const]
    })
  )
  const { activeEffectSourceBuildIds: _previousSources, ...rest } = conditions
  return {
    ...rest,
    activeEffectIds,
    ...(Object.keys(activeEffectSourceBuildIds).length > 0 ? { activeEffectSourceBuildIds } : {})
  }
}

export function removeUnavailableResonanceConditions(
  conditions: EvaluationScenario["conditions"],
  hasFrozenCondition: boolean,
  hasGeoResonance: boolean
): EvaluationScenario["conditions"] {
  let normalized = conditions
  if (!hasGeoResonance && normalized.primaryShielded !== undefined) {
    const { primaryShielded: _primaryShielded, ...withoutShield } = normalized
    normalized = withoutShield
  }
  if (!hasFrozenCondition && normalized.targetFrozen !== undefined) {
    const { targetFrozen: _targetFrozen, ...withoutFrozen } = normalized
    normalized = withoutFrozen
  }
  return normalized
}
