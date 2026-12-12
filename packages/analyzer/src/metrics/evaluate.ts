import {
  getCombatMetricDefinition
} from "@gscombat/content"


import type {
  CombatMetricEvaluation, EvaluateCombatMetricInput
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

import { evaluateDamageMetric } from "./damage.js"
import { resolveOnFieldCurrentHpFraction, resolveSupportFieldContext } from "../core/field-presence.js"
import { evaluateHealingMetric } from "./healing.js"
import * as runtime from "./runtime.js"
import { evaluateScalarMetric } from "./scalar.js"
import { evaluateFlatStatBuffMetric } from "./stat-buff.js"
import { validateWeaponChoices } from "../effects/weapon-state.js"
import { AnalysisInputError } from "../core/errors.js"
import { ConstellationExplanationCollector } from "../core/constellation-explanation.js"
import { withConstellationReads, type ConstellationReads } from "../core/constellation-reads.js"

export function evaluateCombatMetric(input: EvaluateCombatMetricInput): CombatMetricEvaluation {
  return input.collectConstellationExplanation
    ? withConstellationReads(input.build.buildId, reads => evaluateMetricResult(input, reads))
    : evaluateMetricResult(input)
}

function evaluateMetricResult(input: EvaluateCombatMetricInput, reads?: ConstellationReads): CombatMetricEvaluation {
  const metric = getCombatMetricDefinition(input.metricId)
  if (!metric) throw new AnalysisInputError("invalid_metric", `Combat metric ${input.metricId} is not registered`)

  runtime.assertMetricBuild(metric, input.build)
  validateWeaponChoices({ primary: input.build, teammates: [...(input.context?.teammates ?? [])],
    conditions: input.context?.weaponEffectChoices ? { weaponEffectChoices: input.context.weaponEffectChoices } : {} })
  if (input.context?.onFieldBuildId !== undefined &&
    ![input.build, ...(input.context.teammates ?? [])].some((build) => build.buildId === input.context!.onFieldBuildId)) {
    throw new AnalysisInputError("invalid_field_presence", "前台角色必须是当前队伍成员")
  }
  if (metric.kind === "damage") return evaluateDamageMetric(metric, input)
  const observer = reads ? new ConstellationExplanationCollector(input.build, metric.id, undefined, reads) : undefined
  const complete = (result: CombatMetricEvaluation): CombatMetricEvaluation => observer
    ? { ...result, constellationExplanation: observer.finishSupport(metric.sourceActionId, metric) } : result
  if (metric.kind === "scalar") return complete(evaluateScalarMetric(metric, input, observer))

  const recipient = runtime.resolveFriendlyRecipient(metric, input, observer)
  const fieldContext = { ...resolveSupportFieldContext(
    input.build.buildId,
    input.context?.onFieldBuildId,
    resolveOnFieldCurrentHpFraction({
      ...(input.context?.onFieldBuildId === undefined ? {} : { onFieldBuildId: input.context.onFieldBuildId }),
      ...(input.context?.onFieldCurrentHpFraction === undefined
        ? {}
        : { onFieldCurrentHpFraction: input.context.onFieldCurrentHpFraction }),
      ...(input.context?.recipient === undefined ? {} : { recipient: input.context.recipient })
    })
  ),
    ...(input.context?.partyCurrentNightsoulPoints === undefined ? {}
      : { partyCurrentNightsoulPoints: input.context.partyCurrentNightsoulPoints }),
    ...(input.context?.weaponEffectChoices ? { weaponEffectChoices: input.context.weaponEffectChoices } : {}) }
  if (metric.kind === "healing") {
    return complete(evaluateHealingMetric(
      metric,
      input.build,
      recipient,
      input.context?.source,
      input.context?.teammates,
      input.gameData,
      fieldContext,
      input.context?.activeEffectIds ?? [],
      input.context?.activeEffectSourceBuildIds,
      observer
    ))
  }
  return complete(evaluateFlatStatBuffMetric(
    metric,
    input.build,
    recipient,
    input.context?.source,
    input.context?.teammates,
    input.gameData,
    fieldContext,
    input.context?.activeEffectIds ?? [],
    input.context?.activeEffectSourceBuildIds,
    observer
  ))
}
