import type { RotationElementOverrideWindow } from "@gscombat/calculator"
import {
  getCombatElementOverrideEffectDefinition,
  listCombatElementOverrideEffects,
  type CombatActionMetadata,
  type CombatElementOverrideEffect
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { AnalysisInputError } from "../core/errors.js"
import { resolveFieldContext, type FieldContext } from "../core/field-presence.js"
import { resolveBuildTalentParameterOwnerId } from "../core/build-variant.js"
import { resolveEffectiveTalentLevel } from "../core/talent-levels.js"
import type { ConstellationObserver, ObservedTalentRead } from "../core/constellation-observation.js"

/** Input used to materialize maintained active effects into one target action's relative timeline. */
export interface ResolveActiveElementOverrideWindowsInput {
  readonly activeEffectIds: readonly string[]
  readonly gameData: GameDataRepository
  readonly primary: CharacterBuild
  readonly targetAction: CombatActionMetadata
  readonly teammates: readonly CharacterBuild[]
  readonly fieldContext?: FieldContext
  readonly constellationObserver?: Pick<ConstellationObserver, "elementOverridePreparation"> | undefined
}

/**
 * Resolves content-owned active effects into rotation element-override windows for the primary build.
 *
 * Selected effects and character-owned automatic preparations share source and recipient validation.
 * Each effect is verified against its source character,
 * source constellation, target weapon family, and pinned talent-duration parameter before it can
 * create a window. The window is action-relative because the current evaluator targets one action,
 * not a complete cast timeline.
 */
export function resolveActiveElementOverrideWindows(
  input: ResolveActiveElementOverrideWindowsInput
): readonly RotationElementOverrideWindow[] {
  const actionDuration = resolveActionDuration(input.targetAction)
  const windows: RotationElementOverrideWindow[] = []
  const talentReads = input.constellationObserver ? new Map<string, ObservedTalentRead>() : undefined
  const activeEffectIds = new Set<string>()
  const rejected = new Map<string, { status: "condition_unmet" | "metric_irrelevant"; reason: string }>()
  const reject = (id: string, reason: string, status: "condition_unmet" | "metric_irrelevant" = "condition_unmet") => {
    if (input.constellationObserver) rejected.set(id, { status, reason })
  }

  for (const effectId of input.activeEffectIds) {
    if (activeEffectIds.has(effectId)) {
      throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effectId} is declared more than once`)
    }
    activeEffectIds.add(effectId)
  }

  const fieldContext = input.fieldContext ?? resolveFieldContext(input.targetAction, input.primary, input.teammates)
  const party = [input.primary, ...input.teammates]
  const hasInfusibleEvent = input.targetAction.timeline?.damageEvents.some(event => event.elementOverrideTarget)
  if (hasInfusibleEvent && fieldContext.onFieldBuildId === input.primary.buildId) {
    for (const effect of listCombatElementOverrideEffects()) {
      if (effect.activation !== "automatic") continue
      const source = party.find(build => build.characterId === effect.sourceCharacterId &&
        build.constellation >= (effect.minimumSourceConstellation ?? 0))
      if (!source || (effect.recipientSourceRelation === "source" && source.buildId !== input.primary.buildId)) continue
      activeEffectIds.add(effect.id)
    }
  }

  for (const effectId of activeEffectIds) {
    const effect = getCombatElementOverrideEffectDefinition(effectId)
    if (!effect) continue
    if (!hasRequiredActiveEffects(effect, activeEffectIds)) {
      reject(effect.id, "正式附魔准备所需的领域或前置状态未启用。")
      continue
    }

    const source = resolveEffectSourceBuild(effect, input.primary, input.teammates)
    validateSourceConstellation(effect, source)
    if (effect.recipientSourceRelation === "source" &&
      (source.buildId !== input.primary.buildId || fieldContext.onFieldBuildId !== source.buildId)) {
      reject(effect.id, "正式附魔准备要求来源本人为真实前台及受益者。")
      continue
    }
    if (fieldContext.onFieldBuildId !== input.primary.buildId) {
      reject(effect.id, "附魔受益者不是本次真实前台，或真实前台未知。")
      continue
    }
    if (!input.targetAction.timeline?.damageEvents.some(event => event.elementOverrideTarget === effect.target)) {
      reject(effect.id, "本次动作没有可接受此类别附魔的伤害段。", "metric_irrelevant")
      continue
    }
    if (!isEligibleTarget(effect, input.primary, input.gameData)) {
      reject(effect.id, "受益角色武器类别不符合本次附魔要求。")
      continue
    }

    const duration = resolveEffectDuration(effect, source, input.gameData, party, talentReads)
    const existingWindow = windows.find((window) => window.target === effect.target)
    if (existingWindow) {
      throw new AnalysisInputError("invalid_effect_selection",
        `Active elemental override effects ${existingWindow.id} and ${effect.id} overlap on ${effect.target}`
      )
    }
    windows.push({
      element: effect.element,
      end: Math.min(actionDuration, duration),
      id: effect.id,
      ownerId: input.primary.buildId,
      start: 0,
      target: effect.target
    })
  }

  input.constellationObserver?.elementOverridePreparation(input.primary.buildId, {
    hasInfusibleEvent: hasInfusibleEvent === true,
    recipientOnField: fieldContext.onFieldBuildId === input.primary.buildId,
    selectedIds: activeEffectIds, preparedIds: new Set(windows.map(window => window.id)), rejected,
    ...(talentReads ? { talentReads } : {})
  })
  return windows
}

function hasRequiredActiveEffects(effect: CombatElementOverrideEffect, activeEffectIds: ReadonlySet<string>): boolean {
  return effect.requiredActiveEffectIds?.every((effectId) => activeEffectIds.has(effectId)) ?? true
}

function resolveActionDuration(action: CombatActionMetadata): number {
  const duration = action.timeline?.duration ?? 1
  if (Number.isFinite(duration) && duration > 0) return duration
  throw new Error(`Target action ${action.id} must declare a positive finite duration`)
}

function resolveEffectSourceBuild(
  effect: CombatElementOverrideEffect,
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[]
): CharacterBuild {
  const sourceBuilds = [primary, ...teammates].filter((build) => build.characterId === effect.sourceCharacterId)
  if (sourceBuilds.length === 1) return sourceBuilds[0] as CharacterBuild
  if (sourceBuilds.length === 0) {
    throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effect.id} requires ${effect.sourceCharacterId} to be present in the configured team`)
  }
  throw new AnalysisInputError("invalid_effect_selection", `Active effect ${effect.id} requires exactly one ${effect.sourceCharacterId} source build`)
}

function validateSourceConstellation(effect: CombatElementOverrideEffect, source: CharacterBuild): void {
  const requiredConstellation = effect.minimumSourceConstellation
  if (requiredConstellation === undefined || source.constellation >= requiredConstellation) return
  throw new AnalysisInputError("invalid_effect_selection",
    `Active effect ${effect.id} requires ${effect.sourceCharacterId} constellation ${requiredConstellation}, ` +
      `but source build has constellation ${source.constellation}`
  )
}

function isEligibleTarget(
  effect: CombatElementOverrideEffect,
  primary: CharacterBuild,
  gameData: GameDataRepository
): boolean {
  const targetCharacter = gameData.getCharacter(primary.characterId)
  if (!targetCharacter) throw new Error(`Missing primary character ${primary.characterId} in game data`)
  return effect.eligibleWeaponTypes.includes(targetCharacter.weaponType as (typeof effect.eligibleWeaponTypes)[number])
}

function resolveEffectDuration(
  effect: CombatElementOverrideEffect,
  source: CharacterBuild,
  gameData: GameDataRepository,
  party: readonly CharacterBuild[],
  talentReads?: Map<string, ObservedTalentRead>
): number {
  if (effect.durationSeconds !== undefined) {
    if (!Number.isFinite(effect.durationSeconds) || effect.durationSeconds <= 0) {
      throw new Error(`Missing positive duration for active effect ${effect.id}`)
    }
    return effect.durationSeconds
  }
  const resolution = resolveEffectiveTalentLevel({ build: source, talentSlot: effect.durationParameter.talentSlot,
    team: { builds: party, gameData } })
  const { talentLevel } = resolution
  const duration = gameData.getCharacterSkillParameter(
    resolveBuildTalentParameterOwnerId(source),
    effect.durationParameter.groupId,
    effect.durationParameter.parameterIndex,
    talentLevel
  )
  if (duration === undefined || !Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Missing positive duration for active effect ${effect.id} at talent level ${talentLevel}`)
  }
  talentReads?.set(effect.id, { sourceBuildId: source.buildId, slot: effect.durationParameter.talentSlot, resolution })
  return duration
}
