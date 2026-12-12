import type {
  ActionEffectOptionsRequest,
  ActionEffectOptionsResponse,
  ActiveScenarioEffectOption,
  CharacterBuild
} from "@gscombat/contracts"
import {
  getCombatActionDefinition,
  listCombatActionEffects,
  listActiveScenarioEffectOptionsForAction,
  listCharacterScenarioEffectOptionsForAction,
  supportedCharacters
} from "@gscombat/content"
import { AnalysisInputError, describeExclusiveEffectOptions, describeWeaponChoices, raidenNationalBuiltinScenario, resolveSupportFieldContext, resolveTeamState } from "@gscombat/analyzer"
import type { GameDataRepository } from "@gscombat/game-data"

function countArtifactSetPieces(build: CharacterBuild, setId: string): number {
  return build.artifacts.filter((artifact) => artifact.setId === setId).length
}

function getSourceBuilds(
  option: ActiveScenarioEffectOption,
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[]
): readonly CharacterBuild[] {
  const party = [primary, ...teammates]
  const source = option.source
  let sourceBuilds: readonly CharacterBuild[]
  if (source.kind === "character") {
    sourceBuilds = party.filter(
      (build) => build.characterId === source.characterId &&
        build.constellation >= (source.minimumSourceConstellation ?? 0)
    )
  } else if (source.kind === "weapon") {
    const holders = source.holder === "party_member" ? party : [primary]
    sourceBuilds = holders.filter((build) => build.weapon.weaponId === source.weaponId)
  } else {
    const holders = source.holder === "party_member" ? party : [primary]
    sourceBuilds = holders.filter((build) => countArtifactSetPieces(build, source.setId) >= source.minimumPieces)
  }
  if (option.recipientSourceRelation === "not_source") {
    return sourceBuilds.filter((build) => build.buildId !== primary.buildId)
  }
  if (option.recipientSourceRelation === "source") {
    return sourceBuilds.filter((build) => build.buildId === primary.buildId)
  }
  return sourceBuilds
}

/** Resolves active action snapshots and narrows them to sources equipped by the supplied party. */
export function resolveActionEffectOptions(input: ActionEffectOptionsRequest, gameData?: GameDataRepository): ActionEffectOptionsResponse | null {
  const action = getCombatActionDefinition(input.actionId)
  const character = supportedCharacters.find((candidate) =>
    input.supportMetricId
      ? candidate.supportMetrics?.some((metric) => metric.id === input.supportMetricId && metric.sourceActionId === input.actionId)
      : candidate.primaryActions.some((primaryAction) => primaryAction.id === input.actionId)
  )
  if (!action || !character) return null
  if (input.primary && input.primary.characterId !== character.characterId) return null
  if (input.supportMetricId && (!input.primary || input.primary.constellation <
    (character.supportMetrics?.find((metric) => metric.id === input.supportMetricId)?.minimumSourceConstellation ?? 0))) return null

  const teammates = input.teammates ?? []
  const primary = input.primary
  const onFieldBuildId = input.conditions?.onFieldBuildId
  if (primary && onFieldBuildId !== undefined) {
    if (![primary, ...teammates].some((build) => build.buildId === onFieldBuildId)) {
      throw new AnalysisInputError("invalid_field_presence", "前台角色必须是当前队伍成员")
    }
    if (!input.supportMetricId && ((action.fieldPresence === "off_field" && onFieldBuildId === primary.buildId) ||
      (action.fieldPresence !== "off_field" && action.fieldPresence !== "any" &&
        onFieldBuildId !== primary.buildId))) {
      throw new AnalysisInputError("invalid_field_presence", "所选前台角色与当前指标的前后台要求冲突")
    }
  }
  const options = [
    ...(primary ? listCharacterScenarioEffectOptionsForAction(action) : []),
    ...listActiveScenarioEffectOptionsForAction(action, character.weaponType)
  ]
  let filteredOptions = primary
    ? options.filter((option) => getSourceBuilds(option, primary, teammates).length > 0)
    : options
  if (primary && gameData) {
    const exclusiveIds = new Set(listCombatActionEffects().filter(effect =>
      effect.exclusivity?.autoSelection === "only_eligible_variant").map(effect => effect.id))
    const groups = describeExclusiveEffectOptions({ ...raidenNationalBuiltinScenario,
      targetActionId: input.actionId, primary, teammates,
      conditions: input.conditions ?? { activeEffectIds: [], enemyCount: 1 }
    }, gameData, resolveTeamState(primary, teammates, gameData), action,
    input.supportMetricId ? resolveSupportFieldContext(primary.buildId, input.conditions?.onFieldBuildId,
      input.conditions?.onFieldCurrentHpFraction) : undefined)
    const userChoiceIds = new Set(groups.filter(group => new Set(group.options.map(option => option.variant)).size > 1)
      .flatMap(group => group.options.map(option => option.id)))
    filteredOptions = filteredOptions.filter(option => !exclusiveIds.has(option.id) || userChoiceIds.has(option.id))
  }
  const managedIds = new Set(listCombatActionEffects().filter((effect) => effect.source.kind === "weapon" &&
    (effect.weaponChoice || effect.weaponRecipientChoice || effect.lifecycle?.kind === "excluded")).map((effect) => effect.id))
  const weaponChoices = primary ? [primary, ...teammates].map((source) => ({
    sourceBuildId: source.buildId, weaponId: source.weapon.weaponId,
    ...describeWeaponChoices({ ...raidenNationalBuiltinScenario, targetActionId: input.actionId, primary, teammates,
      conditions: input.conditions ?? { activeEffectIds: [], enemyCount: 1 } }, gameData, source.buildId,
      input.supportMetricId ? "support" : "damage")
  })).filter((entry) => entry.choiceGroups.length > 0) : []
  return { options: [...new Map(filteredOptions.filter((option) => !managedIds.has(option.id)).map((option) => [option.id, option])).values()], weaponChoices }
}
