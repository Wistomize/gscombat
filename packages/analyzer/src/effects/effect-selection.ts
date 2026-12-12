import { getCombatActionEffectDefinition } from "@gscombat/content"
import {
  canEnterNightsoulBlessing,
  getCharacterBurstEnergyCost,
  getCombatActionDefinition,
  hasHexereiSecretRite,
  isCombatActionEffectApplicable,
  listCombatActionEffects,
  resolveMaximumNightsoulBurstTriggers,
  type CombatActionEffect,
  type CombatActionMetadata
} from "@gscombat/content"
import { type CharacterBuild, type EvaluationScenario } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"

import { countArtifactSet } from "../core/artifact-stats.js"
import { AnalysisInputError } from "../core/errors.js"
import { resolveFieldContext, resolveSupportFieldContext, type FieldContext } from "../core/field-presence.js"
import { resolveCombatEffectLifecycle } from "../scenario/effect-lifecycle.js"
import {
  resolveBuildElement,
  resolvePrimaryDifferentElementOrRegionPartyCount,
  resolvePrimaryDifferentElementTeammateCount,
  resolvePrimarySameElementTeammateCount,
  resolveTeamRegionCount,
  resolveTeamUniqueElementCount
} from "../core/build-variant.js"
import type { ResolvedTeamState } from "../scenario/team-state.js"
import { getMaximumReachableEffectPriority, resolveDependentActiveEffectIds } from "./action-effects.js"

function getEquipmentEffectSourceBuilds(
  effect: CombatActionEffect,
  scenario: EvaluationScenario
): readonly CharacterBuild[] {
  const source = effect.source
  const party = [scenario.primary, ...scenario.teammates]
  const candidates = source.kind === "character" || source.holder === "party_member" ? party : [scenario.primary]
  const matching = candidates.filter((build) => {
    if (
      effect.condition?.kind === "source_nightsoul_blessing" &&
      canEnterNightsoulBlessing(build) !== effect.condition.required
    ) return false
    if (source.kind === "weapon") return build.weapon.weaponId === source.weaponId
    if (source.kind === "artifact_set") return countArtifactSet(build, source.setId) >= source.minimumPieces
    return (
      build.characterId === source.characterId &&
      (source.travelerElement === undefined ||
        (build.variant?.kind === "traveler" && build.variant.element === source.travelerElement)) &&
      (source.minimumSourceAscension === undefined || build.ascension >= source.minimumSourceAscension) &&
      (source.minimumSourceConstellation === undefined || build.constellation >= source.minimumSourceConstellation)
    )
  })
  const relation = effect.targetFilter?.recipientSourceRelation
  if (relation === "source") return matching.filter((build) => build.buildId === scenario.primary.buildId)
  if (relation === "not_source") return matching.filter((build) => build.buildId !== scenario.primary.buildId)
  return matching
}

function isMaximumReachableEffectConditionSatisfied(
  effect: CombatActionEffect,
  scenario: EvaluationScenario,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState
): boolean {
  const condition = effect.condition
  if (!condition) return true
  if (condition.kind === "on_field_hp_fraction") {
    const action = getCombatActionDefinition(scenario.targetActionId)
    const onFieldBuildId = scenario.conditions.onFieldBuildId ??
      (action?.kind === "damage" && action.fieldPresence !== "off_field" ? scenario.primary.buildId : null)
    if (onFieldBuildId !== scenario.primary.buildId) return false
    const currentHpFraction = scenario.conditions.onFieldCurrentHpFraction ?? 1
    if (condition.comparison === "less_than") return currentHpFraction < condition.threshold
    return condition.comparison === "at_most"
      ? currentHpFraction <= condition.threshold
      : currentHpFraction > condition.threshold
  }
  if (condition.kind === "hexerei_secret_rite") {
    return hasHexereiSecretRite([scenario.primary, ...scenario.teammates].map((build) => build.characterId))
  }
  if (condition.kind === "moonsign_level") {
    const rank = { ascendant_gleam: 2, nascent_gleam: 1, none: 0 } as const
    return rank[teamState.moonsign.level] >= rank[condition.minimum] &&
      (condition.maximum === undefined || rank[teamState.moonsign.level] <= rank[condition.maximum])
  }
  if (condition.kind === "source_nightsoul_blessing") return true
  if (condition.kind === "primary_nightsoul_blessing") {
    return canEnterNightsoulBlessing(scenario.primary) === condition.required
  }
  if (condition.kind === "team_nightsoul_burst") {
    return (
      resolveMaximumNightsoulBurstTriggers(
        [scenario.primary, ...scenario.teammates],
        condition.windowSeconds
      ) >= condition.minimumTriggers
    )
  }
  if (condition.kind === "team_unique_element_count") {
    const count = resolveTeamUniqueElementCount([scenario.primary, ...scenario.teammates], gameData)
    return count !== null && count >= condition.minimum
  }
  if (condition.kind === "team_element_count") {
    const elements = [scenario.primary, ...scenario.teammates].flatMap((build) => {
      const element = resolveBuildElement(build, gameData)
      return element === null ? [] : [element]
    })
    const count = elements.filter((element) => condition.elements.some((candidate) => candidate === element)).length
    return count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (condition.kind === "team_element_subset") {
    const elements = [scenario.primary, ...scenario.teammates].flatMap((build) => {
      const element = resolveBuildElement(build, gameData)
      return element === null || element === "physical" ? [] : [element]
    })
    if (elements.length !== scenario.teammates.length + 1) return false
    if (!elements.every((element) => condition.allowedElements.includes(element))) return false
    return condition.requiredElements?.every((required) => elements.includes(required)) ?? true
  }
  if (condition.kind === "primary_different_element_teammate_count") {
    const count = resolvePrimaryDifferentElementTeammateCount(scenario.primary, scenario.teammates, gameData)
    return count !== null && count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (condition.kind === "primary_same_element_teammate_count") {
    const count = resolvePrimarySameElementTeammateCount(scenario.primary, scenario.teammates, gameData)
    return count !== null && count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (condition.kind === "primary_burst_energy_cost") {
    const energyCost = getCharacterBurstEnergyCost(scenario.primary)
    if (energyCost === undefined || (condition.minimum !== undefined && energyCost < condition.minimum)) return false
    return condition.maximum === undefined || energyCost <= condition.maximum
  }
  if (condition.kind === "team_region_count") {
    const count = resolveTeamRegionCount([scenario.primary, ...scenario.teammates], condition.region, gameData)
    return count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (condition.kind === "primary_different_element_or_region_party_count") {
    const count = resolvePrimaryDifferentElementOrRegionPartyCount(
      scenario.primary,
      scenario.teammates,
      condition.region,
      gameData
    )
    return count !== null && count >= condition.minimum && (condition.maximum === undefined || count <= condition.maximum)
  }
  if (condition.minimum !== undefined && scenario.conditions.enemyCount < condition.minimum) return false
  return condition.maximum === undefined || scenario.conditions.enemyCount <= condition.maximum
}

/** Prepares eligible maximum-reachable declarations, including a caller's scope-checked scalar references. */
export function addMaximumReachableEquipmentEffects(
  selectedEffectIds: Set<string>,
  scenario: EvaluationScenario,
  action: CombatActionMetadata | undefined,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState,
  effects: readonly CombatActionEffect[] = listCombatActionEffects()
): void {
  if (!action) return
  const selectedExclusivityGroups = new Set(
    effects.flatMap((effect) =>
      selectedEffectIds.has(effect.id) &&
      effect.exclusivity &&
      isCombatActionEffectApplicable(effect, action) &&
      isMaximumReachableEffectConditionSatisfied(effect, scenario, gameData, teamState) &&
      getEquipmentEffectSourceBuilds(effect, scenario).length > 0
        ? [effect.exclusivity.group]
        : []
    )
  )
  const eligibleEffects = effects.flatMap((effect, declarationIndex) => {
    if (
      (effect.activation !== "active" && effect.activation !== "maximum_reachable") ||
      (effect.source.kind === "character" && effect.activation !== "maximum_reachable") ||
      effect.selectionMode !== undefined ||
      effect.lifecycle !== undefined ||
      (effect.target === "additionalDamageEvent" && effect.source.kind !== "character") ||
      (effect.target === "matchedActionAdditiveDamageTerm" &&
        (effect.source.kind !== "character" || effect.activation !== "maximum_reachable")) ||
      effect.requiredActiveEffectIds !== undefined ||
      effect.deterministicSnapshotActivation !== undefined ||
      !isCombatActionEffectApplicable(effect, action) ||
      !isMaximumReachableEffectConditionSatisfied(effect, scenario, gameData, teamState) ||
      getEquipmentEffectSourceBuilds(effect, scenario).length === 0
    ) {
      return []
    }
    return [{ declarationIndex, effect }]
  })

  const bestByExclusivityGroup = new Map<string, (typeof eligibleEffects)[number]>()
  // Exclusivity chooses one state variant, not one stat contribution. A selected stack can grant several effects.
  for (const candidate of eligibleEffects) {
    const group = candidate.effect.exclusivity?.group
    if (!group) {
      selectedEffectIds.add(candidate.effect.id)
      continue
    }
    if (selectedExclusivityGroups.has(group)) continue
    const current = bestByExclusivityGroup.get(group)
    if (
      !current ||
      getMaximumReachableEffectPriority(candidate.effect, candidate.declarationIndex) >
        getMaximumReachableEffectPriority(current.effect, current.declarationIndex)
    ) {
      bestByExclusivityGroup.set(group, candidate)
    }
  }
  for (const candidate of eligibleEffects) {
    const group = candidate.effect.exclusivity?.group
    if (!group) continue
    const selectedCandidate = bestByExclusivityGroup.get(group)
    if (selectedCandidate?.effect.exclusivity?.variant === candidate.effect.exclusivity?.variant) {
      selectedEffectIds.add(candidate.effect.id)
    }
  }
}

function selectAutomaticEffectSources(
  effectIds: readonly string[],
  scenario: EvaluationScenario
): Record<string, string> {
  const selectedSources = { ...(scenario.conditions.activeEffectSourceBuildIds ?? {}) }
  for (const effectId of effectIds) {
    const effect = getCombatActionEffectDefinition(effectId)
    if (
      !effect ||
      (effect.source.kind === "artifact_set" && effect.source.resolveOneMatchingPartySource === true) ||
      effect.source.kind === "character" ||
      (effect.source.kind === "weapon" && effect.source.resolveAllMatchingPartySources === true)
    ) continue
    const sources = [...getEquipmentEffectSourceBuilds(effect, scenario)]
    if (sources.length === 0 || selectedSources[effectId] !== undefined) continue
    sources.sort((left, right) => right.weapon.refinement - left.weapon.refinement)
    selectedSources[effectId] = sources[0]!.buildId
  }
  return selectedSources
}

/** Describes composition-qualified alternatives without choosing an arbitrary branch or treating each recipient as foreground. */
export function describeExclusiveEffectOptions(
  scenario: EvaluationScenario,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState,
  action: CombatActionMetadata | undefined = getCombatActionDefinition(scenario.targetActionId),
  sharedFieldContext?: FieldContext
): readonly { readonly group: string; readonly label: string; readonly options: readonly { readonly id: string; readonly variant: string }[] }[] {
  if (!action) return []
  const candidates = listCombatActionEffects().filter(effect =>
    effect.exclusivity?.autoSelection === "only_eligible_variant" &&
    isCombatActionEffectApplicable(effect, action) &&
    isMaximumReachableEffectConditionSatisfied(effect, scenario, gameData, teamState) &&
    getEquipmentEffectSourceBuilds(effect, scenario).length > 0)
  if (candidates.length === 0) return []
  const fieldContext = sharedFieldContext ?? (action.kind === "damage"
    ? resolveFieldContext(action, scenario.primary, scenario.teammates, scenario.conditions.onFieldBuildId)
    : resolveSupportFieldContext(scenario.primary.buildId, scenario.conditions.onFieldBuildId))
  const groups = new Map<string, { group: string; label: string; options: { id: string; variant: string }[] }>()
  for (const effect of candidates) {
    if (effect.exclusivity?.autoSelection !== "only_eligible_variant") continue
    if (!isCombatActionEffectApplicable(effect, action) ||
      !isMaximumReachableEffectConditionSatisfied(effect, scenario, gameData, teamState)) continue
    const eligible = getEquipmentEffectSourceBuilds(effect, scenario).some(source =>
      resolveCombatEffectLifecycle({ ...(effect.lifecycle ? { lifecycle: effect.lifecycle } : {}), source, recipient: scenario.primary,
        builds: [scenario.primary, ...scenario.teammates], fieldContext,
        activeEffectIds: scenario.conditions.activeEffectIds, selected: true, gameData,
        enemyCount: scenario.conditions.enemyCount }).eligible)
    if (!eligible) continue
    const group = groups.get(effect.exclusivity.group) ?? {
      group: effect.exclusivity.group, label: effect.label.split(" · ")[0]!, options: []
    }
    group.options.push({ id: effect.id, variant: effect.exclusivity.variant })
    groups.set(group.group, group)
  }
  return [...groups.values()]
}

function prepareExclusiveEffectOptions(
  selected: Set<string>, scenario: EvaluationScenario, gameData: GameDataRepository, teamState: ResolvedTeamState,
  action: CombatActionMetadata | undefined,
  sharedFieldContext?: FieldContext
): void {
  const groups = describeExclusiveEffectOptions(scenario, gameData, teamState, action, sharedFieldContext)
  const eligibleIds = new Set(groups.flatMap(group => group.options.map(option => option.id)))
  const managed = listCombatActionEffects().filter(effect => effect.exclusivity?.autoSelection === "only_eligible_variant")
  for (const effect of managed) if (selected.has(effect.id) && !eligibleIds.has(effect.id)) {
    throw new AnalysisInputError("invalid_effect_selection", `所选准备条件不满足当前队伍：${effect.label}`)
  }
  for (const group of groups) {
    const selectedVariants = new Set(group.options.filter(option => selected.has(option.id)).map(option => option.variant))
    if (selectedVariants.size > 1) {
      throw new AnalysisInputError("invalid_effect_selection", `${group.label}只能选择一种`)
    }
    if (selectedVariants.size === 0 && group.options.every(option =>
      getCombatActionEffectDefinition(option.id)?.selectionMode === "optional")) continue
    const variants = new Set(group.options.map(option => option.variant))
    const chosen = selectedVariants.values().next().value ?? (variants.size === 1 ? variants.values().next().value : undefined)
    if (chosen === undefined) {
      throw new AnalysisInputError("invalid_effect_selection", `当前队伍可触发多种${group.label}，请选择一种`)
    }
    for (const option of group.options) if (option.variant === chosen) selected.add(option.id)
  }
}

/** Normalizes implicit, dependent, and maximum-reachable effect selections for a scenario. */
export function normalizeScenarioEffectSelections(
  scenario: EvaluationScenario,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState,
  action: CombatActionMetadata | undefined = getCombatActionDefinition(scenario.targetActionId),
  sharedFieldContext?: FieldContext
): EvaluationScenario {
  const activeEffectIds = new Set(scenario.conditions.activeEffectIds)
  prepareExclusiveEffectOptions(activeEffectIds, scenario, gameData, teamState, action, sharedFieldContext)
  if (scenario.conditions.equipmentEffectMode === "maximum_reachable") {
    addMaximumReachableEquipmentEffects(activeEffectIds, scenario, action, gameData, teamState)
  }
  const automaticEffectSources = selectAutomaticEffectSources([...activeEffectIds], scenario)
  const resolvedActiveEffectIds = resolveDependentActiveEffectIds({
    activeEffectIds: [...activeEffectIds],
    ...(Object.keys(automaticEffectSources).length === 0
      ? {}
      : { activeEffectSourceBuildIds: automaticEffectSources }),
    ...(action === undefined ? {} : { action }),
    primary: scenario.primary,
    teammates: scenario.teammates
  })
  const selectedEffectIds = new Set(resolvedActiveEffectIds)
  const resolvedEffectSources = selectAutomaticEffectSources(resolvedActiveEffectIds, {
    ...scenario,
    conditions: { ...scenario.conditions, activeEffectSourceBuildIds: automaticEffectSources }
  })
  const activeEffectSourceBuildIds = Object.fromEntries(
    Object.entries(resolvedEffectSources).filter(([effectId]) => selectedEffectIds.has(effectId))
  )
  const conditions = { ...scenario.conditions, activeEffectIds: resolvedActiveEffectIds }
  if (Object.keys(activeEffectSourceBuildIds).length > 0) {
    conditions.activeEffectSourceBuildIds = activeEffectSourceBuildIds
  } else {
    delete conditions.activeEffectSourceBuildIds
  }
  return { ...scenario, conditions }
}
