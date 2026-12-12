import {
  getCharacterBurstEnergyCost,
  type CombatActionEffect,
  type CombatActionEffectComputedScalar,
  type CombatActionEffectScalar,
  type CombatActionStatEffect
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { resolveBuildRegion, resolveBuildTalentParameterOwnerId } from "../core/build-variant.js"
import { resolveEffectiveTalentLevel, resolveTeamTalentLevelBonuses } from "../core/talent-levels.js"
import { countQualifiedCapabilityProviders, findCapabilityProviders } from "../scenario/capabilities.js"
import { AnalysisInputError } from "../core/errors.js"
import { observeSourceStatRead } from "../core/source-stat-observation.js"
import { resolveActionScenarioParameters } from "../evaluators/scenario-parameters.js"

import type {
  AppliedCombatActionEffect,
  ResolveCombatActionEffectCandidatesInput,
  ResolvedAdditionalDamageEvent,
  ResolvedFinalHpSourcedDamageBonus,
  ResolvedMatchedActionAdditiveDamageTerm
} from "./types.js"

export function resolveEffectValue(
  effect: CombatActionStatEffect,
  input: ResolveCombatActionEffectCandidatesInput,
  energyRecharge: number,
  source: CharacterBuild
): number {
  if (effect.value.kind === "fixed" || effect.value.kind === "refinement_table") {
    return resolveEffectScalar(effect.value, source)
  }
  if (effect.value.kind === "action_parameter_lookup") {
    const value = effect.value
    if (effect.source.kind !== "character" || source.characterId !== input.action.characterId ||
      source.buildId !== input.primary.buildId || effect.targetFilter?.recipientSourceRelation !== "source" ||
      !effect.targetFilter.actionIds?.includes(input.action.id) || !["hpPercent", "critRate", "critDamage", "elementalMastery"].includes(effect.target) ||
      !input.action.scenarioParameters?.some(parameter => parameter.id === value.parameterId) ||
      value.values.some(entry => !Number.isInteger(entry.parameterValue) || !Number.isFinite(entry.value) || entry.value < 0) ||
      new Set(value.values.map(entry => entry.parameterValue)).size !== value.values.length) {
      throw new Error(`Action-parameter effect ${effect.id} requires a self-owned action parameter and finite lookup values`)
    }
    const parameters = input.resolvedActionParameters ?? resolveActionScenarioParameters(input.action, undefined,
      source.constellation, input.gameData ? { build: source, teammates: input.teammates,
        fieldContext: input.fieldContext ?? { actionOwnerBuildId: source.buildId, onFieldBuildId: null },
        activeEffectIds: input.activeEffectIds, gameData: input.gameData } : undefined)
    const parameterValue = parameters.get(value.parameterId)
    input.constellationObserver?.parameterUse?.(input.primary.buildId, input.action.id, value.parameterId,
      { kind: "effect", id: effect.id, sourceBuildId: source.buildId })
    const entry = value.values.find(candidate => candidate.parameterValue === parameterValue)
    if (!entry) throw new Error(`Action-parameter effect ${effect.id} has no value for ${value.parameterId}=${parameterValue}`)
    return entry.value
  }
  if (effect.value.kind === "qualified_provider_count_lookup") {
    const value = effect.value
    if (value.values.length !== (value.selector.excludeSource ? 4 : 5) ||
      value.values.some(entry => !Number.isFinite(entry) || entry < 0)) {
      throw new Error(`Qualified-provider effect ${effect.id} requires a finite value for every possible party count`)
    }
    const count = countQualifiedCapabilityProviders({
      selector: value.selector, builds: [input.primary, ...input.teammates],
      sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      fieldContext: input.fieldContext ?? { actionOwnerBuildId: input.actionOwnerBuildId ?? input.primary.buildId,
        onFieldBuildId: null }, activeEffectIds: input.activeEffectIds,
      ...(input.gameData ? { gameData: input.gameData } : {}),
      ...(input.enemyCount === undefined ? {} : { enemyCount: input.enemyCount })
    })
    const result = value.values[count]
    if (result === undefined) throw new Error(`Qualified-provider effect ${effect.id} has no value for ${count} providers`)
    return result
  }
  if (effect.value.kind === "party_nightsoul_points") {
    const points = input.fieldContext?.partyCurrentNightsoulPoints ?? 80
    if (!Number.isInteger(points) || points < 0 || points > 100000) {
      throw new AnalysisInputError("invalid_metric_context", "全队当前夜魂值必须是0至100000的整数")
    }
    const bonuses = (effect.value.constellationPointBonuses ?? [])
      .filter((bonus, index) => {
        const included = source.constellation >= bonus.minimumSourceConstellation
        input.constellationObserver?.effectValueBonus(source.buildId, effect.id, index,
          included ? "applied" : "condition_unmet", included
            ? "正式效果取值已采用此命座的点数换算与上限调整；零点数或封顶不表示未参与。"
            : "正式效果取值未达到此命座的点数换算门槛。")
        return included
      })
    const converted = points + bonuses.reduce((total, bonus) =>
      total + Math.max(points - bonus.threshold, 0) * bonus.extraPointsPerPoint, 0)
    const maximum = effect.value.maximumPoints + bonuses.reduce((total, bonus) => total + bonus.maximumPointsBonus, 0)
    return Math.min(converted, maximum) * resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
  }
  if (effect.value.kind === "prepared_stack_refinement_table") {
    const value = effect.value
    const snapshot = source.buildId === (input.actionOwnerBuildId ?? input.primary.buildId)
      ? input.action.preparationAtSnapshot : undefined
    let count = value.includeBurstCast && snapshot?.burstCast !== false ? 1 : 0
    if (value.includeEnergyNotFull && snapshot?.energyNotFull !== false &&
      ((getCharacterBurstEnergyCost(source) ?? 0) > 0 ||
        value.specialEnergyNotFullCharacterIds?.includes(source.characterId))) count += 1
    if (value.capability && snapshot?.elementalNormalHit !== false && findCapabilityProviders({
      builds: [input.primary, ...input.teammates],
      fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      activeEffectIds: input.activeEffectIds, requirement: value.capability,
      sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      ...(input.gameData ? { gameData: input.gameData } : {})
    }).length > 0) count += 1
    const row = value.valuesByStack[count]
    if (!row) throw new Error(`Prepared effect ${effect.id} has no value for ${count} stacks`)
    return resolveEffectScalar({ kind: "refinement_table", values: row }, source)
  }
  if (effect.value.kind === "talent_parameter") {
    if (effect.source.kind !== "character") {
      throw new Error(`Talent-parameter effect ${effect.id} must use a character source`)
    }
    const maximumValue = effect.value.maximumValue
    if (maximumValue !== undefined && (!Number.isFinite(maximumValue) || maximumValue < 0)) {
      throw new Error(`Talent-parameter effect ${effect.id} requires a finite non-negative maximum value`)
    }
    const parameter = resolveComputedEffectScalar(
      { kind: "talent_parameter", parameter: effect.value.parameter },
      effect.id,
      input,
      source
    )
    const constellationMultiplier = (effect.value.constellationMultiplierBonuses ?? [])
      .filter((bonus, index) => {
        const included = source.constellation >= bonus.minimumSourceConstellation
        input.constellationObserver?.effectValueBonus(source.buildId, effect.id, index,
          included ? "applied" : "condition_unmet", included
            ? "正式效果取值已将此命座加值计入天赋参数的乘数；仅在所属效果实际使用时报告应用。"
            : "正式效果取值未达到此命座的乘数加值门槛。")
        return included
      })
      .reduce((total, bonus) => total + bonus.value, 0)
    const value = parameter * ((effect.value.multiplier ?? 1) + constellationMultiplier)
    return maximumValue === undefined ? value : Math.min(value, maximumValue)
  }
  if (effect.value.kind === "team_region_count") {
    const value = effect.value
    const gameData = input.gameData
    if (!gameData) throw new Error(`Team-region effect ${effect.id} requires game data`)
    const count = [input.primary, ...input.teammates].reduce((total, build) => {
      if (value.excludeSource && build.buildId === source.buildId) return total
      const region = resolveBuildRegion(build, gameData)
      const matches = region !== null && (value.relation === "matches"
        ? region === value.region
        : region !== value.region)
      return total + (matches ? 1 : 0)
    }, 0)
    return count * resolveComputedEffectScalar(value.multiplier, effect.id, input, source)
  }
  if (effect.value.kind === "final_hp") {
    const multiplier = resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
    if (
      effect.target === "finalHpToFlatAttack" ||
      effect.target === "finalHpToElementalMastery" ||
      effect.target === "finalHpToDamageBonus" ||
      effect.target === "finalHpToOwnElementDamageBonus"
    ) return multiplier
    const finalHp = input.sourceFinalHpByBuildId?.get(source.buildId)
    if (finalHp === undefined) {
      throw new Error(`Source final-HP conversion ${effect.id} requires final HP for ${source.buildId}`)
    }
    observeSourceStatRead(input.constellationObserver, effect.id, source.buildId, input.sourceFinalHpByBuildId)
    const value = Math.max(finalHp + (effect.value.offset ?? 0), 0) * multiplier
    const maximumValue = effect.value.maximumValue
    return maximumValue === undefined ? value : Math.min(value, resolveEffectScalar(maximumValue, source))
  }
  if (effect.value.kind === "final_elemental_mastery") {
    const multiplier = resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
    if (effect.target === "finalElementalMasteryToFlatAttack") return multiplier
    const elementalMasteryByBuildId = effect.target === "elementalMastery"
      ? input.sourceElementalMasteryBeforeShareByBuildId ?? input.sourceFinalElementalMasteryByBuildId
      : input.sourceFinalElementalMasteryByBuildId
    const finalElementalMastery = resolveElementalMasterySnapshot(effect.value, effect.id, input, source,
      elementalMasteryByBuildId)
    const value = Math.max(finalElementalMastery + (effect.value.offset ?? 0), 0) * multiplier
    const maximumValue = effect.value.maximumValue
    return maximumValue === undefined
      ? value
      : Math.min(value, resolveComputedEffectScalar(maximumValue, effect.id, input, source))
  }
  if (effect.value.kind === "source_panel_crit_rate") {
    const critRate = input.sourcePanelCritRateByBuildId?.get(source.buildId)
    if (critRate === undefined) throw new Error(`Source panel-critical-rate conversion ${effect.id} requires a snapshot for ${source.buildId}`)
    observeSourceStatRead(input.constellationObserver, effect.id, source.buildId, input.sourcePanelCritRateByBuildId)
    const value = Math.max(0, critRate) * resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
    return effect.value.maximumValue === undefined ? value
      : Math.min(value, resolveComputedEffectScalar(effect.value.maximumValue, effect.id, input, source))
  }
  if (effect.value.kind === "source_final_defense") {
    const finalDefense = input.sourceFinalDefenseByBuildId?.get(source.buildId)
    if (finalDefense === undefined) {
      throw new Error(`Source final-defense conversion ${effect.id} requires defense for ${source.buildId}`)
    }
    observeSourceStatRead(input.constellationObserver, effect.id, source.buildId, input.sourceFinalDefenseByBuildId)
    const value = Math.max(finalDefense + (effect.value.offset ?? 0), 0) *
      resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
    const maximumValue = effect.value.maximumValue
    return maximumValue === undefined
      ? value
      : Math.min(value, resolveComputedEffectScalar(maximumValue, effect.id, input, source))
  }
  if (effect.value.kind === "source_final_attack") {
    const snapshots = effect.value.sourceAttackSnapshot === "after_share"
      ? input.sourceAttackAfterShareByBuildId
      : input.sourceFinalAttackByBuildId
    const finalAttack = snapshots?.get(source.buildId)
    if (finalAttack === undefined) {
      throw new Error(`Source final-attack conversion ${effect.id} requires attack for ${source.buildId}`)
    }
    observeSourceStatRead(input.constellationObserver, effect.id, source.buildId, snapshots)
    const value = Math.max(finalAttack + (effect.value.offset ?? 0), 0) *
      resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
    const maximumValue = effect.value.maximumValue
    return maximumValue === undefined
      ? value
      : Math.min(value, resolveComputedEffectScalar(maximumValue, effect.id, input, source))
  }
  if (effect.value.kind === "source_base_attack") {
    const gameData = input.gameData
    if (!gameData) throw new Error(`Source base-attack effect ${effect.id} requires game data`)
    const characterAttack = gameData.getCharacterStat(source.characterId, "atk", source.level, source.ascension)
    const weaponAttack = gameData.getWeaponStat(
      source.weapon.weaponId,
      "atk",
      source.weapon.level,
      source.weapon.ascension
    )
    if (characterAttack === undefined || weaponAttack === undefined) {
      throw new Error(`Source base-attack effect ${effect.id} is missing base attack for ${source.buildId}`)
    }
    return (characterAttack + weaponAttack) *
      resolveComputedEffectScalar(effect.value.multiplier, effect.id, input, source)
  }
  if (effect.value.kind === "source_stat") {
    const value = (energyRecharge + (effect.value.offset ?? 0)) * resolveEffectScalar(effect.value.multiplier, source)
    const minimumValue = effect.value.minimumValue
    const maximumValue = effect.value.maximumValue
    const lowerBoundedValue = minimumValue === undefined ? value : Math.max(value, resolveEffectScalar(minimumValue, source))
    return maximumValue === undefined
      ? lowerBoundedValue
      : Math.min(lowerBoundedValue, resolveEffectScalar(maximumValue, source))
  }
  const teamBurstEnergyCost = resolveTeamBurstEnergyCost(input.primary, input.teammates, effect.id)
  const value = teamBurstEnergyCost * resolveEffectScalar(effect.value.multiplier, source)
  const maximumValue = effect.value.maximumValue
  return maximumValue === undefined ? value : Math.min(value, resolveEffectScalar(maximumValue, source))
}

export function resolveFinalHpMaximumValue(effect: CombatActionEffect, source: CharacterBuild): number | undefined {
  if (
    (effect.target !== "finalHpToFlatAttack" &&
      effect.target !== "finalHpToElementalMastery" &&
      effect.target !== "finalHpToDamageBonus" &&
      effect.target !== "finalHpToOwnElementDamageBonus") ||
    effect.value.kind !== "final_hp"
  ) {
    return undefined
  }
  const maximumValue = effect.value.maximumValue
  return maximumValue === undefined ? undefined : resolveEffectScalar(maximumValue, source)
}

export function listFinalHpSourcedDamageBonuses(
  effects: readonly AppliedCombatActionEffect[],
  target: "finalHpToDamageBonus" | "finalHpToOwnElementDamageBonus"
): readonly ResolvedFinalHpSourcedDamageBonus[] {
  return effects.flatMap((effect) => {
    if (effect.target !== target) return []
    if (effect.finalHpMaximumValue === undefined) return [{ multiplier: effect.value }]
    return [{ maximumValue: effect.finalHpMaximumValue, multiplier: effect.value }]
  })
}

export function resolveAdditionalDamageEvent(
  effect: Extract<CombatActionEffect, { readonly target: "additionalDamageEvent" }>,
  source: CharacterBuild,
  input: ResolveCombatActionEffectCandidatesInput
): ResolvedAdditionalDamageEvent {
  const event = effect.value
  const triggerProbability = event.expectedTriggerProbability
  const expectedTriggerProbabilitySource =
    typeof triggerProbability === "object" && triggerProbability.kind === "action_final_crit_rate"
      ? triggerProbability
      : undefined
  const expectedTriggerProbability =
    typeof triggerProbability === "number"
      ? triggerProbability
      : triggerProbability.kind === "action_final_crit_rate"
        ? 1
        : resolveEffectScalar(triggerProbability, source)
  if (
    !Number.isFinite(expectedTriggerProbability) ||
    expectedTriggerProbability < 0 ||
    expectedTriggerProbability > 1
  ) {
    throw new Error(`Additional damage event ${effect.id} must use a probability from zero to one`)
  }
  const recipientMultiplier = event.recipientFinalAttackFlatDamageMultiplier
  const sourceMultiplier = event.sourceFinalAttackFlatDamageMultiplier
  // Recipient-owned procs use the final event panel, including action-state HP/DEF/EM-to-ATK conversions.
  // A pre-share source map cannot stand in for that final panel; defer the opted-in term as an ATK coefficient.
  const deferRecipientAttack = event.sourceAttackSnapshot === "after_share" &&
    recipientMultiplier !== undefined && event.scalingStat === "attack"
  const recipientRatio = recipientMultiplier === undefined ? 0
    : resolveComputedEffectScalar(recipientMultiplier, effect.id, input, source)
  const attackSnapshots = event.sourceAttackSnapshot === "after_share"
    ? input.sourceAttackAfterShareByBuildId
    : input.sourceFinalAttackByBuildId
  const recipientFinalAttack = attackSnapshots?.get(input.primary.buildId)
  const sourceFinalAttack = attackSnapshots?.get(source.buildId)
  if (recipientMultiplier !== undefined && !deferRecipientAttack && recipientFinalAttack === undefined) {
    throw new Error(`Additional damage event ${effect.id} requires the recipient's final attack`)
  }
  if (sourceMultiplier !== undefined && sourceFinalAttack === undefined) {
    throw new Error(`Additional damage event ${effect.id} requires the source's final attack`)
  }
  if (recipientMultiplier !== undefined && !deferRecipientAttack) observeSourceStatRead(
    input.constellationObserver, effect.id, source.buildId, attackSnapshots, input.primary.buildId)
  if (sourceMultiplier !== undefined) observeSourceStatRead(input.constellationObserver, effect.id, source.buildId, attackSnapshots)
  const flatDamage =
    (deferRecipientAttack ? 0 : (recipientFinalAttack ?? 0) * recipientRatio) +
    (sourceFinalAttack ?? 0) *
      (sourceMultiplier === undefined ? 0 : resolveComputedEffectScalar(sourceMultiplier, effect.id, input, source))
  const usesRecipientNativeElement = event.element === "recipient_native"
  const element = usesRecipientNativeElement ? input.primaryElement : event.element
  if (element === undefined || (usesRecipientNativeElement && element === "physical")) {
    throw new Error(`Additional damage event ${effect.id} requires the recipient's native elemental identity`)
  }
  return {
    ...(event.attackKind === undefined ? {} : { attackKind: event.attackKind }),
    canCrit: event.canCrit,
    ...(event.critPolicy === undefined ? {} : { critPolicy: event.critPolicy }),
    coefficient: resolveEffectScalar(event.coefficient, source) + (deferRecipientAttack ? recipientRatio : 0),
    element,
    expectedTriggerProbability,
    ...(expectedTriggerProbabilitySource === undefined ? {} : { expectedTriggerProbabilitySource }),
    ...(event.inheritedActionEffectIds === undefined ? {} : { inheritedActionEffectIds: event.inheritedActionEffectIds }),
    ...(flatDamage === 0 ? {} : { flatDamage }),
    id: effect.id,
    label: effect.label,
    reactionPolicy: event.reactionPolicy,
    scalingStat: event.scalingStat,
    sourceId: source.buildId,
    ...(event.talentSlot === undefined ? {} : { talentSlot: event.talentSlot })
  }
}

/** Materializes an action-final-Crit trigger only after the named parent event's action effects have resolved. */
export function resolveAdditionalDamageEventTriggerProbability(
  event: ResolvedAdditionalDamageEvent,
  actionFinalCritRateByEventId: ReadonlyMap<string, number>
): ResolvedAdditionalDamageEvent {
  const source = event.expectedTriggerProbabilitySource
  if (source === undefined) return event
  const finalCritRate = actionFinalCritRateByEventId.get(source.triggeringEventId)
  if (finalCritRate === undefined || !Number.isFinite(finalCritRate)) {
    throw new Error(
      `Additional damage event ${event.id} requires final Crit Rate for triggering event ${source.triggeringEventId}`
    )
  }
  const { expectedTriggerProbabilitySource: _source, ...resolved } = event
  return { ...resolved, expectedTriggerProbability: Math.min(Math.max(finalCritRate, 0), 1) }
}

export function resolveMatchedActionAdditiveDamageTerm(
  effect: Extract<CombatActionEffect, { readonly target: "matchedActionAdditiveDamageTerm" }>,
  source: CharacterBuild,
  input: ResolveCombatActionEffectCandidatesInput
): ResolvedMatchedActionAdditiveDamageTerm {
  const coefficient = effect.value.coefficient
  return {
    coefficient:
      coefficient.kind === "final_elemental_mastery"
        ? resolveFinalElementalMasteryScalar(coefficient, effect.id, input, source)
        : resolveEffectScalar(coefficient, source),
    ...(effect.value.coefficientMultiplierScenarioParameterId === undefined
      ? {}
      : { coefficientMultiplierScenarioParameterId: effect.value.coefficientMultiplierScenarioParameterId }),
    ...(effect.value.coefficientMultiplierScenarioParameterScale === undefined
      ? {}
      : { coefficientMultiplierScenarioParameterScale: effect.value.coefficientMultiplierScenarioParameterScale }),
    id: effect.id,
    label: effect.label,
    scalingStat: effect.value.scalingStat,
    sourceId: source.buildId
  }
}

export function resolveExpectedAdditionalDamageEventCoefficient(
  event: ResolvedAdditionalDamageEvent | undefined,
  effectId: string
): number {
  if (!event) throw new Error(`Missing resolved additional damage event ${effectId}`)
  return (event.coefficient + (event.flatDamage ?? 0)) * event.expectedTriggerProbability
}

export function resolveMatchedActionAdditiveDamageTermCoefficient(
  term: ResolvedMatchedActionAdditiveDamageTerm | undefined,
  effectId: string
): number {
  if (!term) throw new Error(`Missing resolved same-hit additive damage term ${effectId}`)
  return term.coefficient
}

function resolveEffectScalar(value: CombatActionEffectScalar, primary: CharacterBuild): number {
  if (value.kind === "fixed") return value.value
  const index = Math.min(Math.max(primary.weapon.refinement, 1), value.values.length) - 1
  return value.values[index] ?? 0
}

/** Keeps team level sources visible when a teammate's talent table supplies an effect value. */
export function resolveEffectTalentLevelSources(
  effect: CombatActionEffect,
  input: ResolveCombatActionEffectCandidatesInput,
  source: CharacterBuild
): readonly AppliedCombatActionEffect[] {
  if (!input.gameData) return []
  const value = effect.value
  const scalars: CombatActionEffectComputedScalar[] = []
  if (value.kind === "talent_parameter") scalars.push(value)
  if ("multiplier" in value && typeof value.multiplier === "object") scalars.push(value.multiplier)
  if ("maximumValue" in value && typeof value.maximumValue === "object") scalars.push(value.maximumValue)
  if (value.kind === "additional_damage_event") {
    if (value.recipientFinalAttackFlatDamageMultiplier) scalars.push(value.recipientFinalAttackFlatDamageMultiplier)
    if (value.sourceFinalAttackFlatDamageMultiplier) scalars.push(value.sourceFinalAttackFlatDamageMultiplier)
  }
  if (value.kind === "matched_action_additive_damage_term" && value.coefficient.kind === "final_elemental_mastery") {
    scalars.push(value.coefficient.multiplier)
    if (value.coefficient.maximumValue) scalars.push(value.coefficient.maximumValue)
  }
  const slots = new Set(scalars.flatMap((scalar) => scalar.kind === "talent_parameter" ? [scalar.parameter.talentSlot] : []))
  return [...slots].flatMap((talentSlot) => resolveTeamTalentLevelBonuses(source, talentSlot,
    { builds: [input.primary, ...input.teammates], gameData: input.gameData! })
    .map((bonus) => ({ id: bonus.id, label: bonus.label, sourceId: bonus.sourceBuildId,
      target: "talentLevel" as const, value: bonus.value })))
}

/** Resolves declaration-owned scalars for evaluation and its formula explanation. */
export function resolveComputedEffectScalar(
  value: CombatActionEffectComputedScalar,
  effectId: string,
  input: ResolveCombatActionEffectCandidatesInput,
  source: CharacterBuild
): number {
  if (value.kind !== "talent_parameter") return resolveEffectScalar(value, source)
  const gameData = input.gameData
  if (!gameData) throw new Error(`Talent-parameter effect ${effectId} requires game data`)
  const reference = value.parameter
  const resolution = resolveEffectiveTalentLevel({ build: source, talentSlot: reference.talentSlot,
    team: { builds: [input.primary, ...input.teammates], gameData } })
  const { talentLevel } = resolution
  const parameter = gameData.getCharacterSkillParameter(
    resolveBuildTalentParameterOwnerId(source),
    reference.groupId,
    reference.parameterIndex,
    talentLevel
  )
  if (parameter === undefined) {
    throw new Error(`Missing talent parameter ${reference.id} for ${source.characterId} at level ${talentLevel}`)
  }
  const observer = input.constellationObserver
  if (observer?.effectTalent) observer.effectTalent(effectId, source.buildId, reference.talentSlot, resolution)
  else observer?.talent(source.buildId, reference.talentSlot, resolution)
  return parameter * (value.multiplier ?? 1)
}

function resolveFinalElementalMasteryScalar(
  value: Extract<CombatActionEffect["value"], { readonly kind: "final_elemental_mastery" }>,
  effectId: string,
  input: ResolveCombatActionEffectCandidatesInput,
  source: CharacterBuild
): number {
  const finalElementalMastery = input.sourceFinalElementalMasteryByBuildId?.get(source.buildId)
  if (finalElementalMastery === undefined) {
    throw new Error(`Source final-elemental-mastery coefficient ${effectId} requires elemental mastery for ${source.buildId}`)
  }
  observeSourceStatRead(input.constellationObserver, effectId, source.buildId, input.sourceFinalElementalMasteryByBuildId)
  const multiplier = resolveComputedEffectScalar(value.multiplier, effectId, input, source)
  const coefficient = Math.max(finalElementalMastery + (value.offset ?? 0), 0) * multiplier
  return value.maximumValue === undefined
    ? coefficient
    : Math.min(coefficient, resolveComputedEffectScalar(value.maximumValue, effectId, input, source))
}

/** Reads the existing resolved snapshot; never reevaluates the party or feeds a share into itself. */
function resolveElementalMasterySnapshot(
  value: Extract<CombatActionEffect["value"], { readonly kind: "final_elemental_mastery" }>,
  effectId: string,
  input: ResolveCombatActionEffectCandidatesInput,
  source: CharacterBuild,
  snapshots: ReadonlyMap<string, number> | undefined
): number {
  const owners = value.aggregation === "party_max" ? [input.primary, ...input.teammates] : [source]
  const values = owners.map((owner) => {
    const mastery = snapshots?.get(owner.buildId)
    if (mastery === undefined) {
      throw new Error(`Source final-elemental-mastery conversion ${effectId} requires elemental mastery for ${owner.buildId}`)
    }
    return mastery
  })
  const maximum = Math.max(...values)
  // Only a maximum contributor supplies this conversion; inspected losing candidates are not consumed.
  if (input.constellationObserver?.sourceStat) owners.forEach((owner, index) => {
    if (values[index] === maximum) observeSourceStatRead(input.constellationObserver, effectId,
      source.buildId, snapshots, owner.buildId)
  })
  return maximum
}

function resolveTeamBurstEnergyCost(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  effectId: string
): number {
  const party = [primary, ...teammates]
  return party.reduce((total, build) => {
    const burstEnergyCost = getCharacterBurstEnergyCost(build)
    if (burstEnergyCost === undefined) {
      throw new Error(`Burst energy cost for ${build.characterId} is not maintained (${effectId})`)
    }
    return total + burstEnergyCost
  }, 0)
}
