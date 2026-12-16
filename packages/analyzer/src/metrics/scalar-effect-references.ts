import {
  getCombatActionDefinition, getCombatActionEffectDefinition,
  type CombatActionStatEffect, type CombatScalarMetricDefinition
} from "@gscombat/content"
import type { EvaluationScenario } from "@gscombat/contracts"
import { resolveCoreCombatStats } from "../core/base-stats.js"
import { resolveBuildElement, resolveTeamUniqueElementCount } from "../core/build-variant.js"
import type { FieldContext } from "../core/field-presence.js"
import { resolveCombatActionEffectsForCandidates, selectEligibleActionEffects, type AppliedCombatActionEffect } from "../effects/action-effects.js"
import { addMaximumReachableEquipmentEffects, normalizeScenarioEffectSelections } from "../effects/effect-selection.js"
import type { ResolveCombatActionEffectCandidatesInput } from "../effects/types.js"
import { resolveComputedEffectScalar } from "../effects/value-resolution.js"
import { resolveScenarioSourceStatMaps } from "../evaluators/source-stats.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { addFormula, constantTerm, maximumFormula, minimumFormula, multiplyFormula, sourceStatTerm } from "./formula.js"
import type { CombatMetricConditionEvaluation, CombatMetricFormulaNode, EvaluateCombatMetricInput } from "./types.js"
import type { ConstellationObserver, ObservedSourceStatSnapshot } from "../core/constellation-observation.js"
import { getSourceStatObservation } from "../core/source-stat-observation.js"
import { createSupportEffectObservation } from "./constellation-effects.js"
import { supportActionSelections } from "./source-party-stats.js"

type ReferencedScalarEffect = AppliedCombatActionEffect & { readonly formula?: CombatMetricFormulaNode }

/** Checks that a referenced addition belongs to this scalar's declared contribution, not another multiplier. */
export function isScalarReferencedEffectCompatible(
  metric: CombatScalarMetricDefinition, effect: CombatActionStatEffect
): boolean {
  if (metric.semantic === "attack_speed_bonus") return effect.target === "attackSpeedBonus"
  if (metric.semantic === "elemental_mastery_buff") {
    return metric.unit === "elemental_mastery" && metric.scalingStat === undefined &&
      effect.target === "elementalMastery"
  }
  if (metric.semantic === "elemental_flat_damage_bonus") {
    const filter = effect.targetFilter
    if (metric.unit !== "damage" || metric.scalingStat !== "attack" || !metric.affectedElement ||
      effect.value.kind !== "source_final_attack" || effect.value.sourceAttackSnapshot !== metric.sourceAttackSnapshot ||
      filter?.elements?.length !== 1 || filter.elements[0] !== metric.affectedElement ||
      filter.attackKinds || filter.arrowHitsOnly || filter.plungeImpactOnly ||
      !metric.appliesTo?.length || !metric.appliesTo.every(kind =>
        filter.talentSlots?.includes(kind === "charged" || kind === "plunge" ? "normal" : kind))) return false
    return (effect.target === "baseDamageFlat" && !filter.specialReactionKinds && !filter.directSpecialReactionOnly) ||
      (effect.target === "specialReactionFlatDamageAddition" && filter.directSpecialReactionOnly === true &&
        filter.specialReactionKinds?.length === 1 && filter.specialReactionKinds[0] === "stellar_superconduct")
  }
  if (metric.semantic === "normal_attack_flat_damage_bonus") {
    const filter = effect.targetFilter
    return metric.unit === "damage" && metric.scalingStat === "defense" && metric.affectedElement === undefined &&
      effect.target === "baseDamageFlat" && effect.value.kind === "source_final_defense" &&
      filter?.attackKinds?.length === 1 && filter.attackKinds[0] === "normal" &&
      (!filter.talentSlots || (filter.talentSlots.length === 1 && filter.talentSlots[0] === "normal")) &&
      !filter.elements && !filter.arrowHitsOnly && !filter.plungeImpactOnly
  }
  if (metric.semantic === "damage_bonus" || metric.semantic === "elemental_normal_attack_damage_bonus") {
    const reaction = getCombatActionDefinition(metric.sourceActionId)?.specialReaction?.kind
    if (reaction !== undefined || effect.target === "specialReactionDamageBonus") {
      return metric.semantic === "damage_bonus" && metric.unit === "ratio" && metric.scalingStat === undefined &&
        reaction !== undefined && effect.target === "specialReactionDamageBonus" &&
        effect.targetFilter?.specialReactionKinds?.length === 1 && effect.targetFilter.specialReactionKinds[0] === reaction &&
        !effect.targetFilter.attackKinds && !effect.targetFilter.talentSlots
    }
    if (effect.target !== "damageBonus") return false
    const filter = effect.targetFilter
    if (metric.semantic === "elemental_normal_attack_damage_bonus") {
      const elements = filter?.elements
      if (metric.unit !== "ratio" || metric.scalingStat !== undefined || metric.affectedElement !== undefined ||
        metric.appliesTo?.length !== 1 || metric.appliesTo[0] !== "normal" ||
        elements?.length !== 7 || !["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"]
          .every(element => elements.some(candidate => candidate === element))) return false
    }
    if (!filter?.talentSlots && !filter?.attackKinds) return true
    return !!metric.appliesTo?.length && metric.appliesTo.every(kind => {
      const slot = kind === "charged" || kind === "plunge" ? "normal" : kind
      return (!filter.talentSlots || filter.talentSlots.includes(slot)) &&
        (!filter.attackKinds || filter.attackKinds.some(attackKind => attackKind === kind))
    })
  }
  if (metric.semantic === "attack_buff" && metric.unit === "ratio" && metric.scalingStat === undefined) {
    return effect.target === "attackPercent"
  }
  if (metric.scalingStat === "attack") {
    return effect.target === "flatAttack" && (effect.statResolutionStage === "post_source_attack_share" ||
      (metric.semantic === "attack_buff" && metric.unit === "attack" && metric.sourceAttackSnapshot === "before_share" &&
        effect.value.kind === "source_final_attack" && effect.value.sourceAttackSnapshot === "before_share"))
  }
  if (metric.scalingStat !== "elementalMastery" || effect.value.kind !== "final_elemental_mastery") return false
  if (metric.semantic === "bloom_related_reaction_flat_damage_addition") {
    const reactions = effect.targetFilter?.reactionKinds
    return metric.unit === "damage" && effect.target === "transformativeReactionFlatDamageAddition" &&
      reactions?.length === 3 && reactions.includes("bloom") && reactions.includes("hyperbloom") && reactions.includes("burgeon")
  }
  if (metric.semantic === "lunar_bloom_flat_damage_bonus") {
    const reactions = effect.targetFilter?.specialReactionKinds
    return metric.unit === "damage" && effect.target === "specialReactionFlatDamageAddition" &&
      reactions?.length === 1 && reactions[0] === "lunar_bloom"
  }
  return metric.semantic === "geo_damage_flat_bonus" ? effect.target === "baseDamageFlat"
    : metric.semantic === "lunar_crystallize_flat_damage_bonus" && effect.target === "specialReactionFlatDamageAddition"
}

/** Tests the original source effects before value resolution; no extra hit or source snapshot is created. */
export function resolveScalarEffectConditions(
  metric: CombatScalarMetricDefinition, input: EvaluateCombatMetricInput, fieldContext: FieldContext,
  recipientBuildId: string | undefined, observer?: ConstellationObserver
): readonly CombatMetricConditionEvaluation[] {
  const requirement = metric.sourceEffectRequirement
  if (!requirement) return []
  const action = getCombatActionDefinition(metric.sourceActionId)
  const party = [input.build, ...(input.context?.teammates ?? [])]
  const primary = party.find(member => member.buildId === (recipientBuildId ?? input.build.buildId))
  if (!action || !primary) throw new Error(`Missing action or recipient for ${metric.id}`)
  const ids = [...requirement.effectIds, ...(requirement.competingEffectIds ?? [])]
  const candidates = ids.map(id => {
    const effect = getCombatActionEffectDefinition(id)
    if (!effect || effect.source.kind !== "character" || effect.source.characterId !== input.build.characterId) {
      throw new Error(`Invalid source effect ${id} for ${metric.id}`)
    }
    // A potential buff is prepared, not a manual selection: missing rank/ascension must return zero, not an input error.
    return effect.activation === "maximum_reachable" ? { ...effect, activation: "automatic" as const } : effect
  })
  const eligible = selectEligibleActionEffects({
    action, fieldContext, actionOwnerBuildId: input.build.buildId, primary, gameData: input.gameData,
    teammates: party.filter(member => member.buildId !== primary.buildId),
    teamElements: party.flatMap(member => {
      const element = resolveBuildElement(member, input.gameData)
      return element === null || element === "physical" ? [] : [element]
    }),
    baseEnergyRecharge: resolveCoreCombatStats(primary, input.gameData).energyRecharge,
    enemyCount: input.context?.source?.enemyCount ?? 1,
    activeEffectIds: input.context?.activeEffectIds ?? [],
    activeEffectSourceBuildIds: Object.fromEntries(ids.map(id => [id, input.build.buildId])),
    constellationObserver: createSupportEffectObservation(observer, input.build.buildId, metric.id)?.evaluator
  }, candidates)
  const used = eligible.find(({ effect, source }) => source.buildId === input.build.buildId &&
    requirement.effectIds.includes(effect.id))
  if (used) observer?.supportEffect(input.build.buildId, metric.id, used.effect.id, "applied", requirement.label)
  return [{ kind: "source_effect", label: requirement.label, satisfied: !!used }]
}

/** Reuses source snapshots and recipient-qualified effects for opted-in support scalars. */
export function resolveScalarEffectReferences(
  metric: CombatScalarMetricDefinition,
  input: EvaluateCombatMetricInput,
  fieldContext: FieldContext,
  observer?: ConstellationObserver
): { readonly scalingValue?: number; readonly scalingObservation?: ObservedSourceStatSnapshot | undefined;
  readonly postCapEffects: readonly ReferencedScalarEffect[] } {
  if (!metric.sourceAttackSnapshot && !metric.postCapActionEffectIds?.length) return { postCapEffects: [] }
  if (metric.sourceAttackSnapshot && metric.scalingStat !== "attack") {
    throw new Error(`Metric ${metric.id} must scale with ATK to select an ATK snapshot`)
  }
  const sourceAction = getCombatActionDefinition(metric.sourceActionId)
  if (!sourceAction) throw new Error(`Metric ${metric.id} references missing action ${metric.sourceActionId}`)
  // This only supplies the declared output identity to the shared eligibility check; it evaluates no damage event.
  const action = metric.semantic === "lunar_crystallize_flat_damage_bonus"
    ? { ...sourceAction, specialReaction: { kind: "lunar_crystallize" as const } } : sourceAction
  const ids = metric.postCapActionEffectIds ?? []
  const candidates = ids.map((id): CombatActionStatEffect => {
    const effect = getCombatActionEffectDefinition(id)
    if (!effect || effect.target === "additionalDamageEvent" || effect.target === "matchedActionAdditiveDamageTerm" ||
      !isScalarReferencedEffectCompatible(metric, effect)) {
      throw new Error(`Metric ${metric.id} references incompatible post-cap effect ${id}`)
    }
    if (metric.semantic === "bloom_related_reaction_flat_damage_addition" || metric.semantic === "lunar_bloom_flat_damage_bonus") {
      // The scalar already names the validated reaction class; it is not itself a triggering hit.
      const { reactionKinds, specialReactionKinds, ...recipientFilter } = effect.targetFilter!
      return { ...effect, targetFilter: recipientFilter }
    }
    if (metric.semantic === "elemental_flat_damage_bonus") {
      // Only the validated hit scope is projected. Lifecycle, field and source gates still select the live branch.
      const { talentSlots, specialReactionKinds, directSpecialReactionOnly, ...recipientFilter } = effect.targetFilter!
      return { ...effect, targetFilter: recipientFilter }
    }
    if (metric.semantic === "normal_attack_flat_damage_bonus") {
      // The semantic and exact Normal Attack scope were validated above; do not fabricate a normal-hit event.
      const { talentSlots, attackKinds, ...recipientFilter } = effect.targetFilter!
      return { ...effect, targetFilter: recipientFilter }
    }
    if ((metric.semantic !== "damage_bonus" && metric.semantic !== "elemental_normal_attack_damage_bonus") ||
      !effect.targetFilter || !metric.appliesTo?.length) return effect
    // Scope was checked above. This is a scalar contribution, not a fabricated skill/attack event.
    const { talentSlots, attackKinds, ...recipientFilter } = effect.targetFilter
    return { ...effect, targetFilter: recipientFilter }
  })
  const party = [input.build, ...(input.context?.teammates ?? [])]
  const teammates = party.filter(member => member.buildId !== input.build.buildId)
  const enemyCount = input.context?.source?.enemyCount ?? 1
  const scenario: EvaluationScenario = {
    primary: input.build, teammates, targetActionId: action.id,
    gameDataVersion: input.gameData.getManifest().gameVersion,
    enemy: { defenseReduction: 0, level: 100, name: "辅助来源属性", resistance: 0.1 }, externalBuffs: [],
    conditions: {
      ...supportActionSelections(input.context?.activeEffectIds ?? [], input.context?.activeEffectSourceBuildIds), enemyCount,
      equipmentEffectMode: "maximum_reachable", targetFrozen: fieldContext.targetFrozen ?? false,
      ...(fieldContext.onFieldBuildId === null ? {} : { onFieldBuildId: fieldContext.onFieldBuildId })
    }
  }
  const teamState = resolveTeamState(input.build, teammates, input.gameData)
  const preparedReferences = new Set(scenario.conditions.activeEffectIds)
  addMaximumReachableEquipmentEffects(preparedReferences, scenario, action, input.gameData, teamState, candidates)
  const { conditions } = normalizeScenarioEffectSelections({ ...scenario,
    conditions: { ...scenario.conditions, activeEffectIds: [...preparedReferences] }
  }, input.gameData, teamState, action, fieldContext)
  const snapshots = resolveScenarioSourceStatMaps({
    constellationObserver: observer,
    action, fieldContext, primary: input.build, teammates, gameData: input.gameData,
    enemyCount, buffs: [], activeEffectIds: conditions.activeEffectIds, moonsignLevel: teamState.moonsign.level,
    ...(conditions.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: conditions.activeEffectSourceBuildIds } : {})
  })
  const scalingSnapshots = metric.scalingStat === "defense" ? snapshots.sourceFinalDefenseByBuildId
    : metric.scalingStat === "elementalMastery" ? snapshots.sourceFinalElementalMasteryByBuildId
    : metric.sourceAttackSnapshot === "after_share"
      ? snapshots.sourceAttackAfterShareByBuildId : snapshots.sourceFinalAttackByBuildId
  const scalingValue = scalingSnapshots.get(input.build.buildId)
  const scalingObservation = observer ? getSourceStatObservation(scalingSnapshots, input.build.buildId) : undefined
  if (scalingValue === undefined) throw new Error(`Metric ${metric.id} has no source stat snapshot`)
  if (ids.length === 0) return { scalingValue, scalingObservation, postCapEffects: [] }
  const recipientId = metric.target === "self" ? input.build.buildId : input.context?.recipient?.buildId
  const recipient = party.find(member => member.buildId === recipientId)
  if (!recipient) throw new Error(`Metric ${metric.id} requires a configured recipient for post-cap effects`)
  const teamUniqueElementCount = resolveTeamUniqueElementCount(party, input.gameData)
  const observation = createSupportEffectObservation(observer, input.build.buildId, metric.id)
  const effectInput: ResolveCombatActionEffectCandidatesInput = {
    ...(observation ? { constellationObserver: observation.evaluator } : {}),
    action, fieldContext, actionOwnerBuildId: input.build.buildId, primary: recipient,
    teammates: party.filter(member => member.buildId !== recipient.buildId),
    baseEnergyRecharge: resolveCoreCombatStats(recipient, input.gameData).energyRecharge,
    gameData: input.gameData, enemyCount, moonsignLevel: teamState.moonsign.level,
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teamElements: party.flatMap(member => {
      const element = resolveBuildElement(member, input.gameData)
      return element === null || element === "physical" ? [] : [element]
    }),
    activeEffectIds: conditions.activeEffectIds,
    activeEffectSourceBuildIds: {
      ...conditions.activeEffectSourceBuildIds,
      ...Object.fromEntries(ids.filter(id => conditions.activeEffectIds.includes(id)).map(id => [id, input.build.buildId]))
    }, ...snapshots
  }
  const effects = resolveCombatActionEffectsForCandidates(effectInput, candidates)
  // Talent-level provenance is metadata, not an additional scalar contribution.
  const postCapEffects = effects.appliedEffects.filter(effect =>
    effect.target !== "talentLevel" && ids.includes(effect.id)).map(effect => {
      const declaration = candidates.find(candidate => candidate.id === effect.id)!
      const formula = referencedSourceStatFormula(declaration, effect, effectInput)
      return formula ? { ...effect, formula } : effect
    })
  observation?.applied(postCapEffects)
  return { scalingValue, scalingObservation, postCapEffects }
}

/** Explains the same declaration and resolved snapshot, without recomputing source stats or inventing a hit. */
function referencedSourceStatFormula(
  effect: CombatActionStatEffect, applied: AppliedCombatActionEffect, input: ResolveCombatActionEffectCandidatesInput
): CombatMetricFormulaNode | undefined {
  if (effect.value.kind !== "source_final_attack" && effect.value.kind !== "final_hp" &&
    effect.value.kind !== "source_final_defense" && effect.value.kind !== "final_elemental_mastery") return undefined
  if (effect.value.kind === "final_elemental_mastery" &&
    (effect.value.aggregation === "party_max" || effect.target === "elementalMastery")) return undefined
  const source = [input.primary, ...input.teammates].find(member => member.buildId === applied.sourceId)
  const snapshots = effect.value.kind === "final_hp" ? input.sourceFinalHpByBuildId
    : effect.value.kind === "final_elemental_mastery" ? input.sourceFinalElementalMasteryByBuildId
    : effect.value.kind === "source_final_defense" ? input.sourceFinalDefenseByBuildId
    : effect.value.sourceAttackSnapshot === "after_share"
      ? input.sourceAttackAfterShareByBuildId : input.sourceFinalAttackByBuildId
  const [stat, statLabel] = ({
    final_hp: ["hp", "生命"], source_final_defense: ["defense", "防御"],
    final_elemental_mastery: ["elementalMastery", "精通"], source_final_attack: ["attack", "攻击"]
  } as const)[effect.value.kind]
  const sourceValue = snapshots?.get(applied.sourceId)
  if (!source || sourceValue === undefined) throw new Error(`Referenced effect ${effect.id} has no source ${stat} snapshot`)
  const eligibleValue = maximumFormula(`参与计算的来源${statLabel}`, [addFormula(`超过起算值的来源${statLabel}`, [
    sourceStatTerm(stat, sourceValue), constantTerm(`来源${statLabel}修正`, effect.value.offset ?? 0)
  ]), constantTerm("最低参与值", 0)])
  const contribution = multiplyFormula(effect.label, [eligibleValue,
    constantTerm("来源效果系数", resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source))])
  return effect.value.maximumValue === undefined ? contribution : minimumFormula("来源效果上限修正", [
    contribution, constantTerm("效果上限", resolveComputedEffectScalar(effect.value.maximumValue, effect.id, input, source))
  ])
}
