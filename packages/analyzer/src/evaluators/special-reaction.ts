import {
  calculateDirectSpecialReactionDamage
} from "@gscombat/calculator"

import {
  resolveCombatActionEffects, type AppliedCombatActionEffect
} from "../effects/action-effects.js"
import { getBuffTotal, resolvePartyElements } from "./context.js"
import { resolveActionTalentLevelBonuses } from "../core/talent-levels.js"
import { resolveActionScenarioParameters } from "./scenario-parameters.js"

export { getScenarioParameterMinimumSourceConstellation, resolveActionScenarioParameters } from "./scenario-parameters.js"

import type {
  PreparedDeclaredDirectScenarioInput as DeclaredDirectScenarioInput,
  DeclaredSpecialReactionScenarioEvaluation, ResolvedDeclaredScenarioStats
} from "./types.js"

export type {
  DeclaredDirectActionPartEvaluation,
  DeclaredDirectActionScalingTermEvaluation,
  DeclaredDirectScenarioEvaluation,
  DeclaredDirectScenarioInput,
  DeclaredSpecialReactionScenarioEvaluation,
  DeclaredTransformativeScenarioEvaluation,
  ResolvedDeclaredScenarioStats,
  ResolvedStatContribution,
  ResolvedStatContributionStage
} from "./types.js"

import { resolveFieldContext } from "../core/field-presence.js"
import * as shared from "./shared.js"
import { transformSpecialCriticalStats } from "./critical-stats.js"

export function evaluateDeclaredSpecialReactionScenarioAction(
  input: DeclaredDirectScenarioInput
): DeclaredSpecialReactionScenarioEvaluation {
  const {
    activeEffectIds = [],
    activeEffectSourceBuildIds,
    action,
    artifactStatDeltas,
    build,
    buffs,
    enemy,
    enemyCount = 1,
    gameData,
    actionParameters,
    teammates = [],
    moonsignLevel = "none"
  } = input
  const fieldContext = input.fieldContext ?? resolveFieldContext(action, build, teammates)
  const talentTeam = { builds: [build, ...teammates], gameData, constellationObserver: input.constellationObserver }
  shared.assertDeclaredSpecialReactionAction(action)
  const resolvedActionParameters = resolveActionScenarioParameters(action, actionParameters, build.constellation,
    { build, teammates, fieldContext, activeEffectIds, gameData, enemyCount }, input.constellationObserver)
  const parts = action.damageParts.map((part) =>
    shared.resolveDamagePart(action, build, part, gameData, resolvedActionParameters, talentTeam, input.constellationObserver)
  )
  const {
    baseStats,
    primaryDifferentElementTeammateCount,
    primaryElement,
    primarySameElementTeammateCount,
    resolvedActiveEffectIds,
    sourceFinalAttackByBuildId,
    sourceFinalDefenseByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    teamUniqueElementCount
  } = shared.resolveScenarioActionEffectContext({
    constellationObserver: input.constellationObserver,
    ...(input.preparation ? { preparation: input.preparation } : {}),
    action,
    fieldContext,
    activeEffectIds,
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    ...(artifactStatDeltas === undefined ? {} : { artifactStatDeltas }),
    build,
    buffs,
    enemyCount,
    gameData,
    moonsignLevel,
    resolvedActionParameters,
    teammates
  })
  const actionEffects = resolveCombatActionEffects({
    constellationObserver: input.constellationObserver,
    targetFrozen: input.targetFrozen ?? false,
    action,
    fieldContext,
    activeEffectIds: resolvedActiveEffectIds,
    ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
    baseEnergyRecharge: baseStats.scenario.energyRecharge,
    enemyCount,
    effectiveElements: [action.element],
    gameData,
    moonsignLevel,
    primary: build,
    ...(primaryElement === null ? {} : { primaryElement }),
    sourceFinalDefenseByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalHpByBuildId,
    sourcePanelCritRateByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teamElements: resolvePartyElements(build, teammates, gameData),
    teammates
  })
  const stats = shared.resolveStats(
    build,
    action,
    gameData,
    buffs,
    artifactStatDeltas,
    resolvedActionParameters,
    actionEffects,
    input.preparation,
    talentTeam
  )
  const part = parts[0]
  if (!part) throw new Error(`Declared special-reaction action ${action.id} did not resolve a damage part`)
  const multiScalingPart = shared.hasResolvedMultipleScalingTerms(part) ? part : undefined
  const scenarioStats: ResolvedDeclaredScenarioStats = {
    ...stats.scenario,
    ...(action.scenarioParameters && action.scenarioParameters.length > 0
      ? { actionParameters: Object.fromEntries(resolvedActionParameters) }
      : {}),
    ...(multiScalingPart ? { scalingTerms: multiScalingPart.terms } : {}),
    talentMultiplier: multiScalingPart ? null : part.coefficient ?? 0
  }
  const baseDamageTerms = shared.resolveSpecialReactionBaseDamageTerms(action, part, stats.rotation)
  const baseDamage = shared.resolveSpecialReactionBaseDamage(action, part, stats.rotation)
  const result = calculateDirectSpecialReactionDamage(
    shared.resolveDirectSpecialReactionInput(
      action.specialReaction,
      baseDamage,
      baseDamageTerms,
      transformSpecialCriticalStats(scenarioStats, `${action.id}.single-special-reaction`, build.buildId,
        actionEffects.appliedEffects.map(effect => effect.id), input.transformCriticalStats),
      actionEffects,
      getBuffTotal(buffs, "special_reaction_damage_bonus"),
      enemy.resistance,
      actionEffects.enemyResistanceReduction + getBuffTotal(buffs, "enemy_resistance_reduction"),
      resolvedActionParameters
    )
  )
  const constellationTalentBonuses = resolveActionTalentLevelBonuses(action, build, talentTeam)
  const appliedEffects: readonly AppliedCombatActionEffect[] = shared.deduplicateAppliedEffects([
    ...shared.materializeDeferredStatEffects(
      actionEffects.appliedEffects,
      stats.rotation.hp,
      stats.elementalMasteryForAttackConversion
    ).filter(effect => shared.isSpecialReactionStatEffect(effect, build.buildId, input.constellationObserver)),
    ...constellationTalentBonuses.map((bonus) => ({
      id: bonus.id,
      label: bonus.label,
      sourceId: bonus.sourceBuildId,
      target: "talentLevel" as const,
      value: bonus.value
    }))
  ])
  const rotation = shared.createDirectSpecialReactionRotation(action, build.buildId, result, appliedEffects)
  input.constellationObserver?.damagePart(build.buildId, action.id, part.id)
  if (rotation.events.some(event => event.hitCount > 0)) {
    input.constellationObserver?.damageConsumption?.(build.buildId, action.id, undefined, part.id)
  }

  return { appliedEffects, parts, result, rotation, stats: scenarioStats }
}

/** Resolves the shared stat and source context used by direct and standalone transformative action metrics. */
