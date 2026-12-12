import {
  normalizeProjectedMetricLabel, type CombatFlatStatBuffMetricDefinition
} from "@gscombat/content"
import {
  type CharacterBuild
} from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import type { FieldContext } from "../core/field-presence.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import {
  addFormula,
  applyConditions, multiplyFormula, sourceStatTerm
} from "./formula.js"


import type {
  CombatFlatStatBuffMetricEvaluation, CombatMetricFormulaNode, CombatMetricSourceContext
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

import type { ResolvedFriendlyRecipient } from "./runtime.js"
import * as runtime from "./runtime.js"
import { createSupportSourceStatObservation } from "./source-stat-observation.js"

export function evaluateFlatStatBuffMetric(
  metric: CombatFlatStatBuffMetricDefinition,
  build: CharacterBuild,
  recipient: ResolvedFriendlyRecipient,
  sourceContext: CombatMetricSourceContext | undefined,
  teammates: readonly CharacterBuild[] | undefined,
  gameData: GameDataRepository,
  fieldContext?: FieldContext,
  activeEffectIds: readonly string[] = [],
  activeEffectSourceBuildIds?: Readonly<Record<string, string>>,
  observer?: ConstellationObserver
): CombatFlatStatBuffMetricEvaluation {
  const label = normalizeProjectedMetricLabel(metric.label)
  const sourceObservation = createSupportSourceStatObservation(observer, build.buildId, metric.id)
  const stats = runtime.resolveMetricSourceCombatStats(metric, build, sourceContext, teammates, gameData, fieldContext,
    activeEffectIds, activeEffectSourceBuildIds, sourceObservation)
  const ratio = runtime.resolveMetricParameter(metric, metric.ratioParameter, build, gameData, teammates)
  const ratioConstellationBonus = (metric.ratioConstellationBonuses ?? []).reduce(
    (total, bonus, index) => {
      const satisfied = build.constellation >= bonus.minimumConstellation
      observer?.supportTerm(build.buildId, metric.id, "ratioConstellationBonuses", index,
        [{ satisfied, label: `需要C${bonus.minimumConstellation}` }])
      return total + (satisfied ? bonus.value : 0)
    },
    0
  )
  const scalingValue = runtime.getMetricScalingValue(metric.scalingStat, stats)
  const ratioOperands: CombatMetricFormulaNode[] = [
    runtime.talentParameterTerm("领域加攻倍率", metric.ratioParameter, ratio, observer)
  ]
  if (ratioConstellationBonus !== 0) {
    ratioOperands.push({
      kind: "term",
      label: "命之座额外倍率",
      role: "source_constellation",
      value: ratioConstellationBonus
    })
  }
  const ratioFormula = addFormula("最终领域加攻倍率", ratioOperands)
  const potentialFormula = multiplyFormula("领域加攻值", [
    sourceStatTerm(metric.scalingStat, scalingValue),
    ratioFormula
  ])
  const formula = applyConditions(potentialFormula, recipient.conditions)
  sourceObservation?.finish([metric.scalingStat])
  observer?.supportMetric(build.buildId, metric.id, recipient.conditions)
  return {
    affectedStat: metric.affectedStat,
    conditions: recipient.conditions,
    formula,
    id: metric.id,
    kind: "stat_buff",
    label,
    potentialValue: potentialFormula.value,
    ratio: ratio.value,
    ratioConstellationBonus,
    recipient: recipient.recipient,
    scalingStat: metric.scalingStat,
    scalingValue,
    sourceActionId: metric.sourceActionId,
    talentLevel: ratio.talentLevel,
    unit: "attack",
    value: formula.value
  }
}
