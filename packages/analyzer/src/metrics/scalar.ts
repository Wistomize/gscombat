import {
  normalizeProjectedMetricLabel, type CombatScalarMetricDefinition
} from "@gscombat/content"
import {
  addFormula,
  applyConditions,
  constantTerm,
  maximumFormula,
  minimumFormula,
  modifierTerm,
  multiplyFormula, sourceStatTerm
} from "./formula.js"


import type {
  CombatMetricFormulaNode, CombatScalarMetricEvaluation,
  EvaluateCombatMetricInput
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

import type { ResolvedFriendlyRecipient, ResolvedRecipientEquipmentEffect } from "./runtime.js"
import * as runtime from "./runtime.js"
import { resolveOnFieldCurrentHpFraction, resolveSupportFieldContext } from "../core/field-presence.js"
import { AnalysisInputError } from "../core/errors.js"
import { resolveShieldCapabilityConditions } from "./shield-capability.js"
import { resolveScalarEffectConditions, resolveScalarEffectReferences } from "./scalar-effect-references.js"
import { resolvePartyRecipientEffects } from "./recipient-effects.js"
import { resolveHealingCapabilityConditions } from "./healing-capability.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import { createSupportSourceStatObservation, supportStatTargets } from "./source-stat-observation.js"

export function evaluateScalarMetric(
  metric: CombatScalarMetricDefinition,
  input: EvaluateCombatMetricInput,
  observer?: ConstellationObserver
): CombatScalarMetricEvaluation {
  const label = normalizeProjectedMetricLabel(metric.label)
  const sourceObservation = createSupportSourceStatObservation(observer, input.build.buildId, metric.id)
  const fieldContext = {
    ...resolveSupportFieldContext(input.build.buildId, input.context?.onFieldBuildId,
      resolveOnFieldCurrentHpFraction(input.context ?? {})),
    ...(input.context?.source?.targetFrozen === undefined ? {} : { targetFrozen: input.context.source.targetFrozen }),
    ...(input.context?.partyCurrentNightsoulPoints === undefined ? {}
      : { partyCurrentNightsoulPoints: input.context.partyCurrentNightsoulPoints }),
    ...(input.context?.weaponEffectChoices ? { weaponEffectChoices: input.context.weaponEffectChoices } : {})
  }
  const stats = runtime.resolveMetricSourceCombatStats(
    metric,
    input.build,
    input.context?.source,
    input.context?.teammates,
    input.gameData,
    fieldContext,
    input.context?.activeEffectIds ?? [],
    input.context?.activeEffectSourceBuildIds,
    sourceObservation
  )
  const referenceEffects = resolveScalarEffectReferences(metric, input, fieldContext, observer)
  const ratioParameterDefinition = metric.ratioParameter
  const flatParameterDefinition = metric.flatParameter
  const maximumValueParameterDefinition = metric.maximumValueParameter
  const ratioScenarioParameterDefinition = metric.ratioScenarioParameter
  const ratioParameter = ratioParameterDefinition
    ? runtime.resolveMetricParameter(metric, ratioParameterDefinition, input.build, input.gameData, input.context?.teammates)
    : undefined
  const flatParameter = flatParameterDefinition
    ? runtime.resolveMetricParameter(metric, flatParameterDefinition, input.build, input.gameData, input.context?.teammates)
    : undefined
  const maximumValueParameter = maximumValueParameterDefinition
    ? runtime.resolveMetricParameter(metric, maximumValueParameterDefinition, input.build, input.gameData, input.context?.teammates)
    : undefined
  const ratioScenarioParameter = ratioScenarioParameterDefinition
    ? runtime.resolveMetricRatioScenarioParameter(metric, ratioScenarioParameterDefinition, input.build, input.context,
      input.gameData, observer)
    : undefined
  const ratioConstellationBonus = (metric.ratioConstellationBonuses ?? []).reduce(
    (total, bonus, index) => {
      const satisfied = input.build.constellation >= bonus.minimumConstellation
      observer?.supportTerm(input.build.buildId, metric.id, "ratioConstellationBonuses", index,
        [{ satisfied, label: `需要C${bonus.minimumConstellation}` }])
      return total + (satisfied ? bonus.value : 0)
    },
    0
  )
  const baseRatio = (metric.ratio ?? 0) + (ratioParameter?.value ?? 0) + ratioConstellationBonus
  const ratio = baseRatio * (ratioScenarioParameter?.value ?? 1)
  const flatOverride = metric.flatConstellationOverrides?.filter(entry =>
    input.build.constellation >= entry.minimumSourceConstellation
  ).reduce<(NonNullable<typeof metric.flatConstellationOverrides>)[number] | undefined>((highest, entry) =>
    !highest || entry.minimumSourceConstellation > highest.minimumSourceConstellation ? entry : highest, undefined)
  const flatAmount = flatOverride?.value ?? ((metric.flat ?? 0) + (flatParameter?.value ?? 0))
  if (observer) metric.flatConstellationOverrides?.forEach((entry, index) => observer.supportTerm(
    input.build.buildId, metric.id, "flatConstellationOverrides", index,
    [{ satisfied: input.build.constellation >= entry.minimumSourceConstellation,
      label: `需要C${entry.minimumSourceConstellation}` }], entry === flatOverride))
  const operands: CombatMetricFormulaNode[] = []
  let scalingValue: number | undefined
  const ratioOperands: CombatMetricFormulaNode[] = []
  if (metric.ratio !== undefined) ratioOperands.push(constantTerm("固定倍率", metric.ratio))
  if (ratioParameter && ratioParameterDefinition) {
    ratioOperands.push(runtime.talentParameterTerm("天赋倍率", ratioParameterDefinition, ratioParameter, observer))
  }
  if (ratioConstellationBonus !== 0) {
    ratioOperands.push({
      kind: "term",
      label: "命之座额外倍率",
      role: "source_constellation",
      value: ratioConstellationBonus
    })
  }
  const ratioFormula = addFormula("最终倍率", ratioOperands)
  const effectiveRatioFormula = ratioScenarioParameter
    ? multiplyFormula("动作快照后的倍率", [ratioFormula, runtime.actionScenarioParameterTerm(ratioScenarioParameter)])
    : ratioFormula

  if (metric.scalingStat) {
    scalingValue = referenceEffects.scalingValue ?? runtime.getMetricScalingValue(metric.scalingStat, stats)
    if (referenceEffects.scalingObservation) observer?.supportSourceStat?.(
      input.build.buildId, metric.id, referenceEffects.scalingObservation)
    const scalingFloor = metric.minimumScalingValue ?? 0
    const eligibleScalingFormula = maximumFormula("参与计算的来源属性", [
      addFormula("超过起算值的来源属性", [
        sourceStatTerm(metric.scalingStat, scalingValue),
        constantTerm("起算值", -scalingFloor)
      ]),
      constantTerm("最低参与值", 0)
    ])
    operands.push(multiplyFormula("来源属性贡献", [eligibleScalingFormula, effectiveRatioFormula]))
  } else if (ratioOperands.length > 0) {
    operands.push(effectiveRatioFormula)
  }
  if (ratioScenarioParameter && (metric.scalingStat || ratioOperands.length > 0)) {
    observer?.parameterUse?.(input.build.buildId, metric.sourceActionId, ratioScenarioParameter.parameterId,
      { kind: "support_metric", id: metric.id })
  }
  if (flatOverride) {
    operands.push({ kind: "term", label: flatOverride.label, role: "source_constellation", value: flatOverride.value })
  } else if (metric.flat !== undefined) operands.push(constantTerm("固定值", metric.flat))
  if (!flatOverride && flatParameter && flatParameterDefinition) {
    operands.push(runtime.talentParameterTerm("天赋固定值", flatParameterDefinition, flatParameter, observer))
  }

  const uncappedFormula = addFormula(label, operands)
  const maximumValue = metric.maximumValue ?? maximumValueParameter?.value
  const maximumValueFormula = maximumValueParameter && maximumValueParameterDefinition
    ? runtime.talentParameterTerm("天赋效果上限", maximumValueParameterDefinition, maximumValueParameter, observer)
    : maximumValue === undefined
      ? undefined
      : constantTerm("效果上限", maximumValue)
  const cappedFormula = maximumValueFormula
    ? minimumFormula("上限修正", [uncappedFormula, maximumValueFormula])
    : uncappedFormula
  const basePotentialFormula = referenceEffects.postCapEffects.length === 0 ? cappedFormula
    : addFormula("封顶后额外加成", [cappedFormula, ...referenceEffects.postCapEffects.map(effect =>
        effect.formula ?? modifierTerm("source_modifier", effect.label, effect.value))])
  const shieldAbsorptionMultipliers = metric.semantic === "shield"
    ? (metric.shieldAbsorptionMultipliers ?? []).filter((entry, index) => {
        const satisfied = input.build.constellation >= entry.minimumSourceConstellation
        observer?.supportTerm(input.build.buildId, metric.id, "shieldAbsorptionMultipliers", index,
          [{ satisfied, label: `需要C${entry.minimumSourceConstellation}` }])
        return satisfied
      })
    : []
  const shieldAbsorptionFormula = shieldAbsorptionMultipliers.length > 0
    ? multiplyFormula("角色命座整盾吸收倍率", [
        basePotentialFormula,
        ...shieldAbsorptionMultipliers.map((entry): CombatMetricFormulaNode => ({
          kind: "term", label: entry.label, role: "source_constellation", value: entry.value
        }))
      ])
    : basePotentialFormula
  const recipient = metric.target === "friendly_recipient" ? runtime.resolveFriendlyRecipient(metric, input, observer) : undefined
  const target = resolveScalarMetricTarget(metric, input, recipient)
  const shieldStrengthEffects = [
    ...resolveShieldStrengthEffects(metric, target, recipient),
    ...(metric.semantic === "shield" && target.kind === "friendly_recipient" ? resolvePartyRecipientEffects({
      target: "shieldStrength", metric, source: input.build, teammates: input.context?.teammates ?? [],
      recipientBuildId: target.buildId, fieldContext, activeEffectIds: input.context?.activeEffectIds ?? [],
      ...(input.context?.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: input.context.activeEffectSourceBuildIds } : {}),
      gameData: input.gameData, observer
    }) : [])
  ]
  const shieldStrengthMultiplier =
    shieldStrengthEffects.length === 0
      ? undefined
      : addFormula("护盾承受者护盾强效", [
          constantTerm("基础倍率", 1),
          ...shieldStrengthEffects.map((effect) => modifierTerm("recipient_modifier", effect.label, effect.value))
        ])
  const potentialFormula = shieldStrengthMultiplier
    ? multiplyFormula("护盾强效后的吸收量", [shieldAbsorptionFormula, shieldStrengthMultiplier])
    : shieldAbsorptionFormula
  const sourceContribution = runtime.applySourceAscensionRequirement(
    label,
    metric.minimumSourceAscension,
    input.build,
    potentialFormula
  )
  const shieldConditions = resolveShieldCapabilityConditions(metric, input, recipient?.recipient.buildId, fieldContext, observer)
  const healingConditions = metric.sourceHealingCapabilityId === undefined ? [] : resolveHealingCapabilityConditions(
    metric, input.build, recipient?.recipient.buildId ?? input.build.buildId, input.context?.teammates ?? [],
    input.gameData, fieldContext, input.context?.activeEffectIds ?? [], observer
  )
  const effectConditions = resolveScalarEffectConditions(metric, input, fieldContext, recipient?.recipient.buildId, observer)
  const applicabilityConditions = [...shieldConditions, ...healingConditions, ...effectConditions, ...(recipient?.conditions ?? [])]
  const conditions = [...sourceContribution.conditions, ...applicabilityConditions]
  const formula = applyConditions(sourceContribution.formula, applicabilityConditions)
  // A statless scalar never consumes this local panel, even when its effect references prepare shared stats.
  // Actual indirect consumers keep their own shared-snapshot evidence and take precedence over this exclusion.
  if (!metric.scalingStat || referenceEffects.scalingValue === undefined) {
    sourceObservation?.finish(metric.scalingStat ? [metric.scalingStat] : [])
  } else if (referenceEffects.scalingObservation) {
    observer?.supportStatTargets?.(input.build.buildId, metric.id, supportStatTargets([metric.scalingStat]))
  }
  observer?.supportMetric(input.build.buildId, metric.id, conditions)
  return {
    ...(metric.affectedElement === undefined ? {} : { affectedElement: metric.affectedElement }),
    ...(metric.appliesTo === undefined ? {} : { appliesTo: metric.appliesTo }),
    conditions,
    flatAmount,
    formula,
    id: metric.id,
    kind: "scalar",
    label,
    ...(maximumValue === undefined ? {} : { maximumValue }),
    potentialValue: potentialFormula.value,
    ratio,
    ...(metric.scalingStat === undefined || scalingValue === undefined
      ? {}
      : { scalingStat: metric.scalingStat, scalingValue }),
    semantic: metric.semantic,
    sourceActionId: metric.sourceActionId,
    target,
    uncappedValue: uncappedFormula.value,
    unit: metric.unit,
    value: formula.value
  }
}

/** Resolves shield strength only from the build that will actually receive the calculated shield. */
function resolveShieldStrengthEffects(
  metric: CombatScalarMetricDefinition,
  target: CombatScalarMetricEvaluation["target"],
  recipient: ResolvedFriendlyRecipient | undefined
): readonly ResolvedRecipientEquipmentEffect[] {
  if (metric.semantic !== "shield" || target.kind !== "friendly_recipient") return []
  return runtime.selectRecipientEquipmentEffects(recipient?.recipientEquipmentEffects ?? [], "shieldStrength")
}

function resolveScalarMetricTarget(
  metric: CombatScalarMetricDefinition,
  input: EvaluateCombatMetricInput,
  recipient: ResolvedFriendlyRecipient | undefined
): CombatScalarMetricEvaluation["target"] {
  if (metric.target === "enemy") return { kind: "enemy" }
  if (metric.target === "self") return { characterId: input.build.characterId, kind: "self" }
  if (!recipient) throw new AnalysisInputError("invalid_metric_context", `Combat metric ${metric.id} requires a friendly recipient context`)
  const routing = metric.recipientTargetRouting
  if (!routing) return recipient.recipient
  if (routing !== "active_recipient_if_moonsign_else_self") {
    throw new Error(`Combat metric ${metric.id} declares an unsupported recipient target route`)
  }
  if (typeof recipient.recipientContext.isMoonsign !== "boolean") {
    throw new AnalysisInputError("invalid_metric_context", `Combat metric ${metric.id} requires the active recipient Moonsign state`)
  }
  return recipient.recipientContext.isMoonsign
    ? recipient.recipient
    : { characterId: input.build.characterId, kind: "self" }
}
