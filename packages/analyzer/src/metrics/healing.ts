import {
  normalizeProjectedMetricLabel,
  type CombatScaledHealingMetricDefinition
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { resolveSupportFieldContext, type FieldContext } from "../core/field-presence.js"
import { resolveSourceHealingBonuses } from "../core/healing-bonuses.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import {
  addFormula,
  applyConditions,
  constantTerm,
  minimumFormula,
  maximumFormula,
  modifierTerm,
  multiplyFormula,
  recipientStateTerm,
  sourceStatTerm
} from "./formula.js"
import type { CombatHealingMetricEvaluation, CombatMetricConditionEvaluation, CombatMetricFormulaNode, CombatMetricSourceContext } from "./types.js"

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

import type { ResolvedFriendlyRecipient } from "./runtime.js"
import * as runtime from "./runtime.js"
import { resolvePartyRecipientEffects } from "./recipient-effects.js"
import { resolveSourceHealingMultipliers } from "./source-healing-multipliers.js"
import { resolveHealingCapabilityConditions } from "./healing-capability.js"
import { createSupportSourceStatObservation } from "./source-stat-observation.js"

export function evaluateHealingMetric(
  metric: CombatScaledHealingMetricDefinition,
  build: CharacterBuild,
  recipient: ResolvedFriendlyRecipient,
  sourceContext: CombatMetricSourceContext | undefined,
  teammates: readonly CharacterBuild[] | undefined,
  gameData: GameDataRepository,
  fieldContext?: FieldContext,
  activeEffectIds: readonly string[] = [],
  activeEffectSourceBuildIds?: Readonly<Record<string, string>>,
  observer?: ConstellationObserver
): CombatHealingMetricEvaluation {
  const label = normalizeProjectedMetricLabel(metric.label)
  const sourceObservation = createSupportSourceStatObservation(observer, build.buildId, metric.id)
  const stats = runtime.resolveMetricSourceCombatStats(metric, build, sourceContext, teammates, gameData, fieldContext,
    activeEffectIds, activeEffectSourceBuildIds, sourceObservation)
  const percentageParameter = metric.percentageParameter
  const resolvedPercentageParameter = percentageParameter
    ? runtime.resolveMetricParameter(metric, percentageParameter, build, gameData, teammates)
    : undefined
  const percentage = resolvedPercentageParameter?.value ?? metric.ratio
  if (percentage === undefined) {
    throw new Error(`Combat metric ${metric.id} must declare one fixed or talent-derived healing ratio`)
  }
  const flatParameter = metric.flatParameter
  const resolvedFlatParameter = flatParameter
    ? runtime.resolveMetricParameter(metric, flatParameter, build, gameData, teammates)
    : undefined
  const flatAmount = (metric.flat ?? 0) + (resolvedFlatParameter?.value ?? 0)
  if (
    resolvedFlatParameter &&
    resolvedPercentageParameter &&
    resolvedPercentageParameter.talentLevel !== resolvedFlatParameter.talentLevel
  ) {
    throw new Error(`Combat metric ${metric.id} resolves its healing parameters at inconsistent talent levels`)
  }

  const scalingValue = runtime.getMetricScalingValue(metric.scalingStat, stats)
  const additionalScalingTerms = (metric.additionalScalingTerms ?? []).map((term) =>
    runtime.resolveHealingAdditionalScalingTerm(term, build, stats)
  )
  const sourceHealingBonuses = metric.includeHealingBonus
    ? (metric.sourceHealingBonuses ?? []).map((bonus) => runtime.resolveHealingSourceBonus(bonus, build, sourceContext, stats))
    : []
  const staticSourceHealingEffects = metric.includeHealingBonus
    ? resolveSourceHealingBonuses(build)
    : []
  const sourceHealingMultipliers = resolveSourceHealingMultipliers(metric.sourceHealingMultipliers ?? [],
    build, teammates ?? [], gameData)
  const sourceConditions = [
    ...additionalScalingTerms.flatMap((term) => term.conditions),
    ...sourceHealingBonuses.flatMap((bonus) => bonus.conditions),
    ...sourceHealingMultipliers.flatMap((entry) => entry.conditions)
  ]
  const kitHealingBonus = sourceHealingBonuses.reduce((total, bonus) => total + bonus.formula.value, 0)
  const staticSourceHealingBonus = staticSourceHealingEffects.reduce((total, effect) => total + effect.value, 0)
  const healingBonus = metric.includeHealingBonus ? stats.healingBonus + kitHealingBonus + staticSourceHealingBonus : 0
  const artifactSetHealingBonus = metric.includeHealingBonus ? stats.artifactSetHealingBonus : 0
  const sourceScaling = multiplyFormula("治疗百分比部分", [
    sourceStatTerm(metric.scalingStat, scalingValue),
    percentageParameter && resolvedPercentageParameter
      ? runtime.talentParameterTerm("单跳治疗百分比", percentageParameter, resolvedPercentageParameter, observer)
      : constantTerm("单跳治疗固定倍率", percentage)
  ])
  const conditionalScalingBonuses = (metric.conditionalScalingBonuses ?? []).map((bonus) =>
    runtime.resolveConditionalHealingScalingBonus(metric, bonus, build, recipient, scalingValue)
  )
  const recipientIncomingHealingBonuses = (metric.recipientIncomingHealingBonuses ?? []).map((bonus) =>
    runtime.resolveHealingRecipientIncomingBonus(bonus, build, recipient)
  )
  const conditionalMultipliers = (metric.conditionalHealingMultipliers ?? []).map(bonus =>
    runtime.resolveHealingRecipientIncomingBonus(bonus, build, recipient)
  )
  if (observer) {
    for (const [field, contributions] of [
      ["additionalScalingTerms", additionalScalingTerms],
      ["conditionalScalingBonuses", conditionalScalingBonuses],
      ["recipientIncomingHealingBonuses", recipientIncomingHealingBonuses],
      ["conditionalHealingMultipliers", conditionalMultipliers],
      ["sourceHealingMultipliers", sourceHealingMultipliers]
    ] as const) contributions.forEach((contribution, index) =>
      observer.supportTerm(build.buildId, metric.id, field, index, contribution.conditions))
  }
  sourceConditions.push(
    ...conditionalScalingBonuses.flatMap((bonus) => bonus.conditions),
    ...recipientIncomingHealingBonuses.flatMap((bonus) => bonus.conditions),
    ...conditionalMultipliers.flatMap(bonus => bonus.conditions)
  )
  const baseHealing = addFormula("基础单跳治疗", [
    sourceScaling,
    ...(flatParameter && resolvedFlatParameter
      ? [runtime.talentParameterTerm("单跳固定治疗", flatParameter, resolvedFlatParameter, observer)]
      : []),
    ...(metric.flat === undefined ? [] : [constantTerm("单跳固定治疗", metric.flat)]),
    ...additionalScalingTerms.map((term) => term.formula),
    ...conditionalScalingBonuses.map((bonus) => bonus.formula)
  ])
  const sourceHealingBonusOperands: CombatMetricFormulaNode[] = [
    constantTerm("基础倍率", 1),
    modifierTerm(
      "source_modifier",
      "来源治疗加成（非两件套）",
      (metric.includeHealingBonus ? stats.healingBonus : 0) - artifactSetHealingBonus
    )
  ]
  if (artifactSetHealingBonus !== 0) {
    sourceHealingBonusOperands.push(
      modifierTerm("source_modifier", "两件套治疗加成", artifactSetHealingBonus)
    )
  }
  sourceHealingBonusOperands.push(...sourceHealingBonuses.map((bonus) => bonus.formula))
  sourceHealingBonusOperands.push(
    ...staticSourceHealingEffects.map((effect) => modifierTerm("source_modifier", effect.label, effect.value))
  )
  const sourceHealingMultiplier = addFormula("来源治疗加成", sourceHealingBonusOperands)
  const expectedMultipliers = (metric.expectedHealingMultipliers ?? []).map((entry, index) => {
    const condition: CombatMetricConditionEvaluation = { kind: "source_constellation", label: entry.label,
      actualConstellation: build.constellation, minimumConstellation: entry.minimumSourceConstellation,
      satisfied: build.constellation >= entry.minimumSourceConstellation }
    sourceConditions.push(condition)
    observer?.supportTerm(build.buildId, metric.id, "expectedHealingMultipliers", index, [condition])
    const probability = minimumFormula("有效触发概率（最高100%）", [
      maximumFormula("有效触发概率（最低0%）", [
        modifierTerm("source_modifier", "来源最终暴击率", stats.critRate), constantTerm("概率下限", 0)
      ]), constantTerm("概率上限", 1)
    ])
    return addFormula(entry.label, [constantTerm("基础倍率", 1), applyConditions(
      multiplyFormula("概率加权额外治疗", [probability, constantTerm("触发时额外治疗倍率", entry.extraRatio)]), [condition])])
  })
  const independentSourceMultipliers = sourceHealingMultipliers.map(entry => entry.formula)
  const sourceFormula = multiplyFormula("来源治疗量", [baseHealing, sourceHealingMultiplier,
    ...expectedMultipliers, ...independentSourceMultipliers])
  const recipientIncomingHealingEffects = runtime.selectRecipientEquipmentEffects(
    recipient.recipientEquipmentEffects,
    "incomingHealingBonus"
  )
  const partyIncomingHealingEffects = resolvePartyRecipientEffects({ target: "incomingHealingBonus", metric, source: build, teammates: teammates ?? [],
    recipientBuildId: recipient.recipient.buildId, fieldContext: fieldContext ?? resolveSupportFieldContext(build.buildId),
    activeEffectIds, ...(activeEffectSourceBuildIds ? { activeEffectSourceBuildIds } : {}), gameData, observer })
  const recipientIncomingHealingBonusFormula = addFormula("受益角色受疗加成", [
    modifierTerm("recipient_modifier", "手填受益角色受疗加成", recipient.manualIncomingHealingBonus),
    ...recipientIncomingHealingEffects.map((effect) =>
      modifierTerm("recipient_modifier", effect.label, effect.value)
    ),
    ...recipientIncomingHealingBonuses.map((bonus) => bonus.formula),
    ...partyIncomingHealingEffects.map((effect) => modifierTerm("recipient_modifier", effect.label, effect.value))
  ])
  const combinedHealingMultiplier = addFormula("来源与受益角色治疗加成", [
    sourceHealingMultiplier,
    recipientIncomingHealingBonusFormula
  ])
  const recipientFormula = multiplyFormula("受益角色单跳治疗量", [
    baseHealing,
    combinedHealingMultiplier,
    ...expectedMultipliers,
    ...independentSourceMultipliers
  ])
  const selfRecipientMultiplier = recipient.recipient.buildId === build.buildId ? metric.selfRecipientMultiplier : undefined
  const selfFormula = selfRecipientMultiplier
    ? multiplyFormula("来源本人专属治疗倍率", [
        recipientFormula,
        modifierTerm("recipient_modifier", selfRecipientMultiplier.label, selfRecipientMultiplier.value)
      ])
    : recipientFormula
  const potentialFormula = conditionalMultipliers.length
    ? multiplyFormula("本次治疗条件倍率", [selfFormula, ...conditionalMultipliers.map(bonus =>
        addFormula("条件治疗倍率", [constantTerm("基础倍率", 1), bonus.formula]))])
    : selfFormula
  const capabilityConditions = resolveHealingCapabilityConditions(metric, build, recipient.recipient.buildId, teammates ?? [],
    gameData, fieldContext ?? resolveSupportFieldContext(build.buildId), activeEffectIds, observer)
  const formula = applyConditions(potentialFormula, [...capabilityConditions, ...recipient.conditions])
  sourceObservation?.finish([
    metric.scalingStat,
    ...(metric.additionalScalingTerms ?? []).flatMap((term, index) =>
      additionalScalingTerms[index]!.conditions.every(condition => condition.satisfied) ? [term.scalingStat] : []),
    ...(metric.sourceHealingBonuses ?? []).flatMap((bonus, index) =>
      metric.includeHealingBonus && bonus.sourceStatScaling &&
        sourceHealingBonuses[index]!.conditions.every(condition => condition.satisfied) ? [bonus.sourceStatScaling.scalingStat] : []),
    ...(metric.includeHealingBonus ? ["healingBonus" as const] : []),
    ...((metric.expectedHealingMultipliers ?? []).some(entry => build.constellation >= entry.minimumSourceConstellation)
      ? ["critRate" as const] : [])
  ])
  observer?.supportMetric(build.buildId, metric.id, [...capabilityConditions, ...recipient.conditions])
  const actualRestoredFormula =
    recipient.missingHp === undefined
      ? undefined
      : minimumFormula("实际恢复生命", [
          formula,
          recipientStateTerm("受益角色当前生命缺口", recipient.missingHp)
        ])
  return {
    ...(actualRestoredFormula === undefined
      ? {}
      : {
          actualRestoredFormula,
          actualRestoredValue: actualRestoredFormula.value,
          missingHp: recipient.missingHp
        }),
    conditions: [...sourceConditions, ...capabilityConditions, ...recipient.conditions],
    flatAmount,
    formula,
    healingBonus,
    id: metric.id,
    incomingHealingBonus:
      recipient.incomingHealingBonus +
      partyIncomingHealingEffects.reduce((total, effect) => total + effect.value, 0) +
      recipientIncomingHealingBonuses.reduce((total, bonus) => total + bonus.formula.value, 0),
    kind: "healing",
    label,
    percentage,
    potentialValue: potentialFormula.value,
    recipient: recipient.recipient,
    scalingStat: metric.scalingStat,
    scalingValue,
    sourceActionId: metric.sourceActionId,
    sourceValue: sourceFormula.value,
    ...(resolvedPercentageParameter === undefined ? {} : { talentLevel: resolvedPercentageParameter.talentLevel }),
    unit: "hp",
    value: formula.value
  }
}
