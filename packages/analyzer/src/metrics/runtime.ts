import { AnalysisInputError } from "../core/errors.js"
import {
  getCombatActionEffectDefinition,
  listCharacterScenarioEffectOptionsForAction,
  type CombatActionEffect,
  getCombatActionDefinition, listRecipientEquipmentEffects, resolveRecipientEquipmentEffectValue, type CombatDamageMetricDefinition, type CombatHealingAdditionalScalingTerm,
  type CombatHealingConditionalScalingBonus,
  type CombatHealingRecipientIncomingHealingBonus,
  type CombatHealingSourceBonus,
  type CombatMetricDefinition,
  type CombatMetricRatioScenarioParameter,
  type CombatMetricRecipientRequirement,
  type CombatMetricScalingStat,
  type CombatMetricSourceHpFractionRequirement,
  type CombatMetricTalentParameter,
  type CombatScalarMetricDefinition, type CombatScaledHealingMetricDefinition,
  type RecipientEquipmentEffect
} from "@gscombat/content"
import {
  validateCharacterBuild,
  type CharacterBuild
} from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import {
  applyConditions, constantTerm, minimumFormula, modifierTerm,
  multiplyFormula, sourceStatTerm
} from "./formula.js"

import { countArtifactSet } from "../core/artifact-stats.js"
import {
  getBuildFieldPresence,
  meetsHpThreshold,
  resolveOnFieldCurrentHpFraction,
  resolveSupportFieldContext,
  type FieldContext
} from "../core/field-presence.js"
import { resolveCombatEffectLifecycle } from "../scenario/effect-lifecycle.js"
import { resolveCoreCombatStats, type ResolvedCoreCombatStats } from "../core/base-stats.js"
import {
  resolvePrimaryDifferentElementTeammateCount,
  resolvePrimarySameElementTeammateCount,
  resolveTalentParameterOwnerId,
  resolveTeamUniqueElementCount
} from "../core/build-variant.js"
import { resolveFinalHpToFlatAttack, resolveFinalHpToElementalMastery, resolveSelfAutomaticEquipmentEffects } from "../effects/action-effects.js"
import { resolveActionScenarioParameters } from "../evaluators/scenario-parameters.js"
import { resolveSupportSourcePartyStats } from "./source-party-stats.js"
import { resolveHydroResonanceHpBonus } from "../scenario/buffs.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { resolveEffectiveTalentLevel, type ResolvedEffectiveTalentLevel, type TalentLevelTeamContext } from "../core/talent-levels.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import type { SupportSourceStatObservation } from "./source-stat-observation.js"

import type {
  CombatMetricConditionEvaluation, CombatMetricEvaluationContext, CombatMetricFormulaNode,
  CombatMetricFormulaTerm,
  CombatMetricFriendlyRecipient,
  CombatMetricFriendlyRecipientContext,
  CombatMetricSourceContext, EvaluateCombatMetricInput
} from "./types.js"

export type {
  CombatDamageMetricEvaluation,
  CombatDamageMetricFormula,
  CombatFlatStatBuffMetricEvaluation,
  CombatHealingMetricEvaluation,
  CombatMetricConditionEvaluation,
  CombatMetricEvaluation,
  CombatMetricEvaluationContext,
  CombatMetricFormula,
  CombatMetricFormulaAdd,
  CombatMetricFormulaCondition,
  CombatMetricFormulaMaximum,
  CombatMetricFormulaMinimum,
  CombatMetricFormulaMultiply,
  CombatMetricFormulaNode,
  CombatMetricFormulaTerm,
  CombatMetricFriendlyRecipient,
  CombatMetricFriendlyRecipientContext,
  CombatMetricSourceContext,
  CombatScalarMetricEvaluation,
  EvaluateCombatMetricInput
} from "./types.js"

interface ResolvedMetricParameter {
  readonly sourceBuildId: string
  readonly talentLevel: number
  readonly value: number
  readonly levelResolution: ResolvedEffectiveTalentLevel
}

interface ResolvedMetricRatioScenarioParameter {
  readonly label: string
  readonly parameterId: string
  readonly value: number
}

export interface ResolvedFriendlyRecipient {
  readonly conditions: readonly CombatMetricConditionEvaluation[]
  readonly incomingHealingBonus: number
  readonly manualIncomingHealingBonus: number
  readonly missingHp?: number
  readonly recipient: CombatMetricFriendlyRecipient
  readonly recipientContext: CombatMetricFriendlyRecipientContext
  readonly recipientEquipmentEffects: readonly ResolvedRecipientEquipmentEffect[]
}

/** One recipient-owned equipment effect after its holder and refinement have both been resolved. */
export interface ResolvedRecipientEquipmentEffect {
  readonly id: string
  readonly label: string
  /** Build whose equipped effect supplied this recipient-side modifier. */
  readonly sourceBuildId: string
  readonly target: RecipientEquipmentEffect["target"]
  readonly value: number
}

/** One source-owned healing equipment effect after the equipped weapon refinement is resolved. */
export interface ResolvedSourceHealingEquipmentEffect {
  readonly label: string
  readonly value: number
}

/** Resolves one optional source-kit contribution while preserving any state gates in the formula trace. */
interface ResolvedHealingSourceContribution {
  readonly conditions: readonly CombatMetricConditionEvaluation[]
  readonly formula: CombatMetricFormulaNode
}

/** Evaluates one maintainer-selected metric with its explicit damage or party context. */
export function assertMetricBuild(
  metric: CombatMetricDefinition,
  build: CharacterBuild
): void {
  assertValidBuild(build, "source character")
  if (metric.status !== "verified") throw new AnalysisInputError("invalid_metric", `Combat metric ${metric.id} is not verified`)
  if (metric.characterId !== build.characterId) {
    throw new AnalysisInputError("invalid_metric", `Combat metric ${metric.id} belongs to ${metric.characterId}, not ${build.characterId}`)
  }
  if (
    metric.minimumSourceConstellation !== undefined &&
    build.constellation < metric.minimumSourceConstellation
  ) {
    throw new AnalysisInputError("invalid_metric",
      `Combat metric ${metric.id} requires source constellation ${metric.minimumSourceConstellation}, ` +
        `but build has constellation ${build.constellation}`
    )
  }
  const sourceAction = getCombatActionDefinition(metric.sourceActionId)
  if (!sourceAction) throw new Error(`Combat metric ${metric.id} references missing source action ${metric.sourceActionId}`)
  resolveTalentParameterOwnerId(sourceAction, build)
}

/** Validates the persisted build shape without coupling it to the current game-data snapshot version. */
export function assertValidBuild(build: CharacterBuild, description: string): void {
  const validationErrors = validateCharacterBuild(build)
  if (validationErrors.length > 0) {
    throw new AnalysisInputError("invalid_build", `Invalid ${description} build ${build.buildId}: ${validationErrors.join("; ")}`)
  }
}

export function resolveFriendlyRecipient(
  metric: Extract<CombatMetricDefinition, { readonly target: "friendly_recipient" }>,
  input: EvaluateCombatMetricInput,
  observer?: ConstellationObserver
): ResolvedFriendlyRecipient {
  const context = input.context
  const recipientContext = context?.recipient
  if (!recipientContext) throw new AnalysisInputError("invalid_metric_context", `Combat metric ${metric.id} requires a friendly recipient context`)

  const party = [input.build, ...(context?.teammates ?? [])]
  const buildIds = new Set<string>()
  for (const member of party) {
    if (buildIds.has(member.buildId)) throw new AnalysisInputError("invalid_metric_context", `Metric party contains duplicate build ${member.buildId}`)
    buildIds.add(member.buildId)
    if (member.buildId !== input.build.buildId) assertValidBuild(member, "teammate")
  }

  const recipientBuild = party.find((member) => member.buildId === recipientContext.buildId)
  if (!recipientBuild) {
    throw new AnalysisInputError("invalid_metric_context", `Metric recipient ${recipientContext.buildId} is not the source character or a selected teammate`)
  }

  const manualIncomingHealingBonus = recipientContext.incomingHealingBonus ?? 0
  if (!Number.isFinite(manualIncomingHealingBonus) || manualIncomingHealingBonus <= -1) {
    throw new AnalysisInputError("invalid_metric_context", `Metric recipient ${recipientBuild.buildId} has an invalid incoming healing bonus`)
  }
  const fieldContext = resolveSupportFieldContext(input.build.buildId, context?.onFieldBuildId,
    resolveOnFieldCurrentHpFraction({
      ...(context?.onFieldBuildId === undefined ? {} : { onFieldBuildId: context.onFieldBuildId }),
      ...(context?.onFieldCurrentHpFraction === undefined ? {} : { onFieldCurrentHpFraction: context.onFieldCurrentHpFraction }),
      recipient: recipientContext
    }))
  const recipientEquipmentEffects = [
    ...resolveRecipientEquipmentEffects(recipientBuild),
    ...resolveActiveRecipientEquipmentEffects(
      party,
      context?.activeEffectIds ?? [],
      context?.activeEffectSourceBuildIds,
      { recipient: recipientBuild, gameData: input.gameData, sourceActionId: metric.sourceActionId, fieldContext }
    )
  ]
  const incomingHealingBonus =
    manualIncomingHealingBonus +
    sumRecipientEquipmentEffectValues(
      selectRecipientEquipmentEffects(recipientEquipmentEffects, "incomingHealingBonus")
    )
  const missingHp = recipientContext.missingHp
  if (missingHp !== undefined && (!Number.isFinite(missingHp) || missingHp < 0)) {
    throw new AnalysisInputError("invalid_metric_context", `Metric recipient ${recipientBuild.buildId} has an invalid missing HP value`)
  }

  return {
    conditions: metric.recipientRequirements.map((requirement, index) => {
      const condition = evaluateRecipientRequirement(requirement, recipientContext, input.build, fieldContext)
      observer?.supportTerm(input.build.buildId, metric.id, "recipientRequirements", index, [condition])
      return condition
    }),
    incomingHealingBonus,
    manualIncomingHealingBonus,
    ...(missingHp === undefined ? {} : { missingHp }),
    recipient: {
      buildId: recipientBuild.buildId,
      characterId: recipientBuild.characterId,
      kind: "friendly_recipient"
    },
    recipientContext,
    recipientEquipmentEffects
  }
}

/** Resolves static equipment effects owned by one build when it receives a support metric result. */
export function resolveRecipientEquipmentEffects(build: CharacterBuild): readonly ResolvedRecipientEquipmentEffect[] {
  const resolvedEffects: ResolvedRecipientEquipmentEffect[] = []
  for (const effect of listRecipientEquipmentEffects()) {
    if (effect.activation !== undefined) continue
    if (!isRecipientEquipmentEffectEquipped(effect, build)) continue
    resolvedEffects.push({
      id: effect.id,
      label: effect.label,
      sourceBuildId: build.buildId,
      target: effect.target,
      value: resolveRecipientEquipmentEffectValue(effect, build.weapon.refinement)
    })
  }
  return resolvedEffects
}

/** Resolves party recipient equipment with the same source/preparation/retention gates as damage effects. */
export function resolveActiveRecipientEquipmentEffects(
  party: readonly CharacterBuild[],
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> | undefined,
  context?: { readonly recipient: CharacterBuild; readonly gameData: GameDataRepository;
    readonly fieldContext: FieldContext; readonly sourceActionId?: string }
): readonly ResolvedRecipientEquipmentEffect[] {
  const activeEffectIdSet = new Set(activeEffectIds)
  const duplicateEffectId = activeEffectIds.find((effectId, index) => activeEffectIds.indexOf(effectId) !== index)
  if (duplicateEffectId !== undefined) {
    throw new AnalysisInputError("invalid_effect_selection", `Metric equipment snapshots contain duplicate active effect ${duplicateEffectId}`)
  }
  const unmatchedSourceSelectionEffectId = Object.keys(activeEffectSourceBuildIds ?? {}).find(
    (effectId) => !activeEffectIdSet.has(effectId)
  )
  if (unmatchedSourceSelectionEffectId !== undefined) {
    throw new AnalysisInputError("invalid_effect_selection",
      `Metric equipment source selection ${unmatchedSourceSelectionEffectId} has no matching active effect`
    )
  }
  const allEffects = listRecipientEquipmentEffects()
  const allEffectsById = new Map(allEffects.map((effect) => [effect.id, effect]))
  const action = context?.sourceActionId === undefined ? undefined : getCombatActionDefinition(context.sourceActionId)
  const characterStates = new Map((action && activeEffectIds.length > 0
    ? listCharacterScenarioEffectOptionsForAction(action) : []).map(option => [option.id, option]))
  if (context?.fieldContext.onFieldBuildId && !party.some((build) => build.buildId === context.fieldContext.onFieldBuildId)) {
    throw new AnalysisInputError("invalid_field_presence", "Metric foreground must belong to the configured party")
  }
  for (const effectId of activeEffectIds) {
    const effect = allEffectsById.get(effectId)
    if (!effect) {
      const characterEffect = getCombatActionEffectDefinition(effectId)
      const stateSource = characterStates.get(effectId)?.source
      const source: Extract<CombatActionEffect["source"], { kind: "character" }> | undefined =
        characterEffect?.source.kind === "character" ? characterEffect.source
          : stateSource?.kind === "character" ? stateSource : undefined
      if (!source) {
        throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effectId} is not registered`)
      }
      const holders = party.filter((build) => build.characterId === source.characterId &&
        (source.travelerElement === undefined ||
          (build.variant?.kind === "traveler" && build.variant.element === source.travelerElement)))
      const chosen = activeEffectSourceBuildIds?.[effectId]
      const eligible = holders.filter((build) => (chosen === undefined || chosen === build.buildId) &&
        build.ascension >= (source.minimumSourceAscension ?? 0) &&
        build.constellation >= (source.minimumSourceConstellation ?? 0))
      if (eligible.length === 0) {
        throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} has no eligible character source`)
      }
      if (eligible.length > 1) {
        throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} has multiple eligible character sources; select one explicitly`)
      }
      // Legal character snapshots are evaluated in source-stat assembly, not as recipient equipment bonuses.
      continue
    }
    if (effect.activation === undefined) throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effectId} is automatic and cannot be selected`)
  }
  return allEffects.flatMap((effect) => {
    if (effect.activation === undefined) return []
    const selected = activeEffectIdSet.has(effect.id)
    const defaultAllowed = effect.activation === "automatic" ||
      (effect.lifecycle?.kind === "conditional" && effect.lifecycle.preparation === "qualified_or_selected")
    if (!selected && !defaultAllowed) return []
    const holders = party.filter((build) => isRecipientEquipmentEffectEquipped(effect, build))
    if (holders.length === 0) {
      if (selected) throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effect.id} has no eligible party source`)
      return []
    }
    const sources = holders.filter((source) => resolveCombatEffectLifecycle({
      ...(effect.lifecycle === undefined ? {} : { lifecycle: effect.lifecycle }), source,
      recipient: context?.recipient ?? source, builds: party,
      fieldContext: context?.fieldContext ?? resolveSupportFieldContext(source.buildId),
      ...(context === undefined ? {} : { gameData: context.gameData }), activeEffectIds,
      ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
      selected: selected && (activeEffectSourceBuildIds?.[effect.id] === undefined || activeEffectSourceBuildIds[effect.id] === source.buildId)
    }).eligible)
    if (sources.length === 0) return []
    const source = resolveActiveRecipientEquipmentEffectSource(
      effect,
      sources,
      activeEffectSourceBuildIds?.[effect.id]
    )
    return [{
      id: effect.id,
      label: effect.label,
      sourceBuildId: source.buildId,
      target: effect.target,
      value: resolveRecipientEquipmentEffectValue(effect, source.weapon.refinement)
    }]
  })
}

/** Selects one eligible party holder without inferring which same-set teammate created the active snapshot. */
export function resolveActiveRecipientEquipmentEffectSource(
  effect: RecipientEquipmentEffect,
  candidates: readonly CharacterBuild[],
  selectedSourceBuildId: string | undefined
): CharacterBuild {
  if (candidates.length === 0) {
    throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effect.id} has no eligible party source`)
  }
  if (selectedSourceBuildId !== undefined) {
    const selected = candidates.find((build) => build.buildId === selectedSourceBuildId)
    if (!selected) {
      throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effect.id} cannot use source ${selectedSourceBuildId}`)
    }
    return selected
  }
  if (candidates.length > 1) {
    if (effect.lifecycle) return [...candidates].sort((a, b) => a.buildId.localeCompare(b.buildId))[0]!
    throw new AnalysisInputError("invalid_effect_selection", `Metric equipment effect ${effect.id} has multiple eligible party sources; select one explicitly`)
  }
  return candidates[0]!
}

/** Checks whether one recipient-owned effect belongs to the exact build receiving the metric result. */
export function isRecipientEquipmentEffectEquipped(effect: RecipientEquipmentEffect, build: CharacterBuild): boolean {
  if (effect.source.kind === "artifact_set") {
    return countArtifactSet(build, effect.source.setId) >= effect.source.minimumPieces
  }
  return build.weapon.weaponId === effect.source.weaponId
}

/** Returns recipient-owned equipment effects that contribute to one explicitly typed metric modifier. */
export function selectRecipientEquipmentEffects(
  effects: readonly ResolvedRecipientEquipmentEffect[],
  target: RecipientEquipmentEffect["target"]
): readonly ResolvedRecipientEquipmentEffect[] {
  return effects.filter((effect) => effect.target === target)
}

/** Sums one homogeneous recipient-side modifier after its equipment ownership has been resolved. */
export function sumRecipientEquipmentEffectValues(effects: readonly ResolvedRecipientEquipmentEffect[]): number {
  return effects.reduce((total, effect) => total + effect.value, 0)
}

export function evaluateRecipientRequirement(
  requirement: CombatMetricRecipientRequirement,
  recipient: CombatMetricFriendlyRecipientContext,
  sourceBuild: CharacterBuild,
  fieldContext?: FieldContext
): CombatMetricConditionEvaluation {
  if (requirement.kind === "recipient_on_field" || requirement.kind === "recipient_off_field") {
    const requiredPresence = requirement.kind === "recipient_on_field" ? "on_field" : "off_field"
    return { kind: requirement.kind, label: requirement.label,
      satisfied: fieldContext !== undefined && getBuildFieldPresence(fieldContext, recipient.buildId) === requiredPresence }
  }
  if (requirement.kind === "recipient_in_source_area") {
    if (typeof recipient.isWithinSourceArea !== "boolean") {
      throw new AnalysisInputError("invalid_metric_context", `Metric recipient ${recipient.buildId} must declare whether they are within the source area`)
    }
    return { kind: requirement.kind, label: requirement.label, satisfied: recipient.isWithinSourceArea }
  }
  if (requirement.kind === "recipient_source_relation") {
    const isSource = recipient.buildId === sourceBuild.buildId
    return {
      kind: requirement.kind,
      label: requirement.label,
      relation: requirement.relation,
      satisfied: requirement.relation === "source" ? isSource : !isSource
    }
  }

  const waived =
    requirement.waivedAtSourceConstellation !== undefined &&
    sourceBuild.constellation >= requirement.waivedAtSourceConstellation
  if (waived) {
    return {
      comparison: requirement.comparison,
      kind: requirement.kind,
      label: requirement.label,
      satisfied: true,
      threshold: requirement.threshold,
      waived: true
    }
  }

  const currentHpFraction = recipient.currentHpFraction
  if (!Number.isFinite(currentHpFraction) || currentHpFraction === undefined || currentHpFraction < 0 || currentHpFraction > 1) {
    throw new AnalysisInputError("invalid_metric_context", `Metric recipient ${recipient.buildId} must declare a current HP fraction between zero and one`)
  }
  const satisfied = meetsHpThreshold(currentHpFraction, requirement)
  return {
    comparison: requirement.comparison,
    currentHpFraction,
    kind: requirement.kind,
    label: requirement.label,
    satisfied,
    threshold: requirement.threshold,
    waived: false
  }
}

/** Resolves contextualized support-source stats without repeating self-owned bonuses. */
export function resolveMetricSourceCombatStats(
  metric: Exclude<CombatMetricDefinition, { readonly kind: "damage" }>,
  build: CharacterBuild,
  sourceContext: CombatMetricSourceContext | undefined,
  teammates: readonly CharacterBuild[] | undefined,
  gameData: GameDataRepository,
  fieldContext?: FieldContext,
  activeEffectIds: readonly string[] = [],
  activeEffectSourceBuildIds?: Readonly<Record<string, string>>,
  observation?: SupportSourceStatObservation
): ResolvedCoreCombatStats {
  const coreStats = resolveCoreCombatStats(build, gameData)
  const action = getCombatActionDefinition(metric.sourceActionId)
  if (!action) return coreStats

  const configuredTeammates = teammates ?? []
  const teamUniqueElementCount = resolveTeamUniqueElementCount([build, ...configuredTeammates], gameData)
  const primaryDifferentElementTeammateCount = resolvePrimaryDifferentElementTeammateCount(
    build,
    configuredTeammates,
    gameData
  )
  const primarySameElementTeammateCount = resolvePrimarySameElementTeammateCount(build, configuredTeammates, gameData)
  const effectiveFieldContext = { ...(fieldContext ?? resolveSupportFieldContext(build.buildId)),
    targetFrozen: sourceContext?.targetFrozen ?? fieldContext?.targetFrozen ?? false }
  const effects = resolveSelfAutomaticEquipmentEffects({
    action,
    ...(observation ? { constellationObserver: observation.evaluator } : {}),
    activeEffectIds,
    ...(activeEffectSourceBuildIds ? { activeEffectSourceBuildIds } : {}),
    baseEnergyRecharge: coreStats.energyRecharge,
    gameData,
    includeMaximumReachableCharacterStatEffects: true,
    enemyCount: sourceContext?.enemyCount ?? 1,
    primary: build,
    fieldContext: effectiveFieldContext,
    ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teammates: configuredTeammates
  })
  observation?.resolved(effects)
  const baseAttack = coreStats.baseAttack + effects.baseAttackFlat
  const partyStats = resolveSupportSourcePartyStats({
    constellationObserver: observation?.evaluator,
    includeSourceShares: metric.kind !== "scalar" ||
      (!metric.sourceAttackSnapshot && !metric.postCapActionEffectIds?.length),
    action, source: build, teammates: configuredTeammates, gameData, activeEffectIds,
    baseEnergyRecharge: coreStats.energyRecharge,
    fieldContext: effectiveFieldContext,
    ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    ...(sourceContext?.enemyCount === undefined ? {} : { enemyCount: sourceContext.enemyCount }),
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds })
  })
  observation?.resolved(partyStats)
  const resonanceHp = resolveHydroResonanceHpBonus(resolveTeamState(build, configuredTeammates, gameData))
  const hp = coreStats.hp + coreStats.baseHp * (effects.hpPercent + partyStats.hpPercent + resonanceHp) +
    effects.hpFlat + partyStats.hpFlat
  const attackPercent = coreStats.attackPercent + effects.attackPercent + partyStats.attackPercent
  const flatAttack = coreStats.flatAttack + effects.flatAttack + resolveFinalHpToFlatAttack(hp, effects) + partyStats.flatAttack
  return {
    ...coreStats,
    attack: baseAttack * (1 + attackPercent) + flatAttack,
    baseAttack,
    attackPercent,
    critDamage: coreStats.critDamage + effects.critDamage,
    critRate: coreStats.critRate + effects.critRate + partyStats.critRate,
    defense: coreStats.defense + coreStats.baseDefense * (effects.defensePercent + partyStats.defensePercent) +
      effects.defenseFlat + partyStats.defenseFlat,
    elementalMastery: coreStats.elementalMastery + effects.elementalMastery +
      resolveFinalHpToElementalMastery(hp, effects) + partyStats.elementalMastery,
    energyRecharge: coreStats.energyRecharge + effects.energyRecharge,
    flatAttack,
    healingBonus: coreStats.healingBonus + effects.healingBonus,
    hp
  }
}

export function resolveHealingAdditionalScalingTerm(
  term: CombatHealingAdditionalScalingTerm,
  build: CharacterBuild,
  stats: ResolvedCoreCombatStats
): ResolvedHealingSourceContribution {
  const scalingValue = getMetricScalingValue(term.scalingStat, stats)
  const uncappedFormula = multiplyFormula(term.label, [
    sourceStatTerm(term.scalingStat, scalingValue),
    modifierTerm("source_modifier", "额外治疗倍率", term.ratio)
  ])
  const formula =
    term.maximumValue === undefined
      ? uncappedFormula
      : minimumFormula(`${term.label}（单项上限）`, [
          uncappedFormula,
          constantTerm("单项治疗上限", term.maximumValue)
        ])
  const ascensionContribution = applySourceAscensionRequirement(
    term.label,
    term.minimumSourceAscension,
    build,
    formula
  )
  const constellationContribution = applySourceConstellationRequirement(
    term.label,
    term.minimumSourceConstellation,
    build,
    ascensionContribution.formula
  )
  return {
    conditions: [...ascensionContribution.conditions, ...constellationContribution.conditions],
    formula: constellationContribution.formula
  }
}

export function resolveHealingSourceBonus(
  bonus: CombatHealingSourceBonus,
  build: CharacterBuild,
  sourceContext: CombatMetricSourceContext | undefined,
  stats: ResolvedCoreCombatStats
): ResolvedHealingSourceContribution {
  let bonusFormula: CombatMetricFormulaNode
  if (bonus.sourceStatScaling) {
    const scaling = bonus.sourceStatScaling
    const stat = sourceStatTerm(scaling.scalingStat, getMetricScalingValue(scaling.scalingStat, stats))
    const preparedValue = scaling.sourceMultiplier
      ? multiplyFormula(scaling.sourceMultiplier.label, [stat,
          constantTerm("来源属性比例", scaling.sourceMultiplier.value)])
      : stat
    const uncapped = multiplyFormula(bonus.label, [preparedValue,
      modifierTerm("source_modifier", "每点来源值的治疗加成", scaling.ratio)])
    bonusFormula = scaling.maximumValue === undefined ? uncapped
      : minimumFormula(`${bonus.label}（上限）`, [uncapped, constantTerm("治疗加成上限", scaling.maximumValue)])
  } else {
    bonusFormula = modifierTerm("source_modifier", bonus.label, bonus.value)
  }
  const initial = applySourceAscensionRequirement(
    bonus.label,
    bonus.minimumSourceAscension,
    build,
    bonusFormula
  )
  if (initial.conditions.some((condition) => !condition.satisfied) || !bonus.sourceRequirement) return initial

  const sourceCondition = evaluateSourceHpFractionRequirement(bonus.sourceRequirement, sourceContext, build)
  return {
    conditions: [...initial.conditions, sourceCondition],
    formula: applyConditions(initial.formula, [sourceCondition])
  }
}

export function applySourceAscensionRequirement(
  label: string,
  minimumSourceAscension: number | undefined,
  build: CharacterBuild,
  formula: CombatMetricFormulaNode
): ResolvedHealingSourceContribution {
  if (minimumSourceAscension === undefined) return { conditions: [], formula }

  const condition: CombatMetricConditionEvaluation = {
    actualAscension: build.ascension,
    kind: "source_ascension",
    label: `${label}（需要${minimumSourceAscension}阶突破）`,
    minimumAscension: minimumSourceAscension,
    satisfied: build.ascension >= minimumSourceAscension
  }
  return { conditions: [condition], formula: applyConditions(formula, [condition]) }
}

export function applySourceConstellationRequirement(
  label: string,
  minimumSourceConstellation: number | undefined,
  build: CharacterBuild,
  formula: CombatMetricFormulaNode
): ResolvedHealingSourceContribution {
  if (minimumSourceConstellation === undefined) return { conditions: [], formula }

  const condition: CombatMetricConditionEvaluation = {
    actualConstellation: build.constellation,
    kind: "source_constellation",
    label: `${label}（需要${minimumSourceConstellation}命）`,
    minimumConstellation: minimumSourceConstellation,
    satisfied: build.constellation >= minimumSourceConstellation
  }
  return { conditions: [condition], formula: applyConditions(formula, [condition]) }
}

export function evaluateSourceHpFractionRequirement(
  requirement: CombatMetricSourceHpFractionRequirement,
  sourceContext: CombatMetricSourceContext | undefined,
  sourceBuild: CharacterBuild
): CombatMetricConditionEvaluation {
  const currentHpFraction = sourceContext?.currentHpFraction
  if (!Number.isFinite(currentHpFraction) || currentHpFraction === undefined || currentHpFraction < 0 || currentHpFraction > 1) {
    throw new AnalysisInputError("invalid_metric_context", `Metric source ${sourceBuild.buildId} must declare a current HP fraction between zero and one`)
  }
  const satisfied =
    requirement.comparison === "at_most"
      ? currentHpFraction <= requirement.threshold
      : currentHpFraction > requirement.threshold
  return {
    comparison: requirement.comparison,
    currentHpFraction,
    kind: requirement.kind,
    label: requirement.label,
    satisfied,
    threshold: requirement.threshold
  }
}

export function resolveConditionalHealingScalingBonus(
  metric: CombatScaledHealingMetricDefinition,
  bonus: CombatHealingConditionalScalingBonus,
  build: CharacterBuild,
  recipient: ResolvedFriendlyRecipient,
  scalingValue: number
): ResolvedHealingSourceContribution {
  const conditionalFormula = multiplyFormula(bonus.label, [
    sourceStatTerm(metric.scalingStat, scalingValue),
    modifierTerm("source_modifier", "条件追加治疗倍率", bonus.ratio)
  ])
  const constellationContribution = applySourceConstellationRequirement(
    bonus.label,
    bonus.minimumSourceConstellation,
    build,
    conditionalFormula
  )
  if (constellationContribution.conditions.some((condition) => !condition.satisfied)) {
    return constellationContribution
  }
  const condition = evaluateRecipientRequirement(bonus.recipientRequirement, recipient.recipientContext, build)
  return {
    conditions: [...constellationContribution.conditions, condition],
    formula: applyConditions(constellationContribution.formula, [condition])
  }
}

export function resolveHealingRecipientIncomingBonus(
  bonus: CombatHealingRecipientIncomingHealingBonus,
  build: CharacterBuild,
  recipient: ResolvedFriendlyRecipient
): ResolvedHealingSourceContribution {
  const constellationContribution = applySourceConstellationRequirement(
    bonus.label,
    bonus.minimumSourceConstellation,
    build,
    modifierTerm("recipient_modifier", bonus.label, bonus.value)
  )
  if (constellationContribution.conditions.some((condition) => !condition.satisfied)) {
    return constellationContribution
  }
  const recipientCondition = evaluateRecipientRequirement(
    bonus.recipientRequirement,
    recipient.recipientContext,
    build
  )
  return {
    conditions: [...constellationContribution.conditions, recipientCondition],
    formula: applyConditions(constellationContribution.formula, [recipientCondition])
  }
}

export function talentParameterTerm(
  label: string,
  parameter: CombatMetricTalentParameter,
  resolved: ResolvedMetricParameter,
  observer?: ConstellationObserver
): CombatMetricFormulaTerm {
  const valueMultiplier = parameter.valueMultiplier ?? 1
  const level = resolved.levelResolution
  observer?.talent(resolved.sourceBuildId, parameter.reference.talentSlot, level)
  const levelDetail = level.bonuses.some((bonus) => bonus.kind === "team")
    ? `（天赋等级：配置 ${level.configuredLevel}；${level.bonuses.map((bonus) => bonus.label).join("；")}；最终 ${level.talentLevel}）`
    : ""
  return {
    kind: "term",
    label: (valueMultiplier === 1 ? label : `${label}（天赋原始值 × ${valueMultiplier}）`) + levelDetail,
    parameterId: parameter.reference.id,
    role: "source_talent_parameter",
    talentLevel: resolved.talentLevel,
    value: resolved.value
  }
}

export function actionScenarioParameterTerm(
  parameter: ResolvedMetricRatioScenarioParameter
): CombatMetricFormulaTerm {
  return {
    kind: "term",
    label: parameter.label,
    parameterId: parameter.parameterId,
    role: "source_action_snapshot",
    value: parameter.value
  }
}

export function resolveMetricRatioScenarioParameter(
  metric: CombatScalarMetricDefinition,
  parameter: CombatMetricRatioScenarioParameter,
  build: CharacterBuild,
  context: CombatMetricEvaluationContext | undefined,
  gameData?: GameDataRepository,
  observer?: Pick<ConstellationObserver, "scenarioParameter" | "preparedParameter" | "parameterCapabilities">
): ResolvedMetricRatioScenarioParameter {
  const sourceAction = getCombatActionDefinition(metric.sourceActionId)
  if (!sourceAction) throw new Error(`Combat metric ${metric.id} references missing source action ${metric.sourceActionId}`)
  const definition = sourceAction.scenarioParameters?.find((candidate) => candidate.id === parameter.parameterId) ??
    sourceAction.preparedParameters?.find((candidate) => candidate.id === parameter.parameterId)
  if (!definition) {
    throw new Error(`Metric ${metric.id} references missing action snapshot ${parameter.parameterId}`)
  }

  // The parser still validates the whole action, but this formula owns only its referenced parameter read.
  const parameterObserver: typeof observer = observer ? {
    scenarioParameter(...args) {
      if (args[2] === parameter.parameterId) observer.scenarioParameter(...args)
    },
    preparedParameter(...args) {
      if (args[2] === parameter.parameterId) observer.preparedParameter(...args)
    },
    ...(observer.parameterCapabilities ? { parameterCapabilities(...args: Parameters<NonNullable<
      ConstellationObserver["parameterCapabilities"]>>) {
      if (args[2] === parameter.parameterId) observer.parameterCapabilities?.(...args)
    } } : {})
  } : undefined
  const resolvedActionParameters = resolveActionScenarioParameters(
    sourceAction,
    context?.actionParameters,
    build.constellation,
    gameData ? { build, teammates: context?.teammates ?? [], gameData,
      activeEffectIds: context?.activeEffectIds ?? [],
      fieldContext: resolveSupportFieldContext(build.buildId, context?.onFieldBuildId,
        context?.onFieldCurrentHpFraction),
      ...(context?.source?.enemyCount === undefined ? {} : { enemyCount: context.source.enemyCount })
    } : undefined,
    parameterObserver
  )
  const value = resolvedActionParameters.get(parameter.parameterId)
  if (value === undefined) throw new Error(`Metric ${metric.id} has no action snapshot ${parameter.parameterId}`)
  return { label: definition.label, parameterId: definition.id, value }
}

export function resolveMetricParameter(
  metric: Exclude<CombatMetricDefinition, CombatDamageMetricDefinition>,
  parameter: CombatMetricTalentParameter,
  build: CharacterBuild,
  gameData: GameDataRepository,
  teammates?: readonly CharacterBuild[]
): ResolvedMetricParameter {
  const sourceAction = getCombatActionDefinition(metric.sourceActionId)
  if (!sourceAction) throw new Error(`Combat metric ${metric.id} references missing source action ${metric.sourceActionId}`)

  const levelResolution = resolveEffectiveTalentLevel({ build, talentSlot: parameter.reference.talentSlot,
    ...(teammates ? { team: { builds: [build, ...teammates], gameData } } : {}) })
  const { talentLevel } = levelResolution
  const talentParameterOwnerId = resolveTalentParameterOwnerId(sourceAction, build)
  const rawValue = gameData.getCharacterSkillParameter(
    talentParameterOwnerId,
    parameter.reference.groupId,
    parameter.reference.parameterIndex,
    talentLevel
  )
  if (rawValue === undefined) {
    throw new Error(
      `Missing metric parameter ${parameter.reference.id} for ${talentParameterOwnerId} at level ${talentLevel}`
    )
  }
  return { sourceBuildId: build.buildId, talentLevel, value: rawValue * (parameter.valueMultiplier ?? 1), levelResolution }
}

export function getMetricTalentLevel(
  _metric: Exclude<CombatMetricDefinition, CombatDamageMetricDefinition>,
  build: CharacterBuild,
  parameter: CombatMetricTalentParameter,
  team?: TalentLevelTeamContext
): number {
  return resolveEffectiveTalentLevel({ build, talentSlot: parameter.reference.talentSlot,
    ...(team ? { team } : {}) }).talentLevel
}

export function getMetricScalingValue(stat: CombatMetricScalingStat, stats: ResolvedCoreCombatStats): number {
  if (stat === "attack") return stats.attack
  if (stat === "base_attack") return stats.baseAttack
  if (stat === "defense") return stats.defense
  if (stat === "elementalMastery") return stats.elementalMastery
  return stats.hp
}
