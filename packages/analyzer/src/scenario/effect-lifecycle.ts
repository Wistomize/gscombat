import { getCharacterBurstEnergyCost, getCombatActionEffectDefinition, hasHexereiSecretRite, isHexereiCharacter, isMoonsignCharacter, type CombatEffectLifecycle } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { canReceiveOnFieldStatEffect, getBuildFieldPresence, type FieldContext } from "../core/field-presence.js"
import { resolveBuildElement } from "../core/build-variant.js"
import { listSourceCandidates } from "../effects/source-selection.js"
import { findCapabilityProviders } from "./capabilities.js"
import { getCapabilityQueryObservations } from "./capability-observation.js"
import type { ObservedCapabilityRead } from "../core/constellation-observation.js"

/** Evaluates reviewed lifecycle rules for damage and support consumers against the same field context. */
export function resolveCombatEffectLifecycle(input: {
  readonly lifecycle?: CombatEffectLifecycle
  readonly targetFrozen?: boolean
  readonly requiresSourceOnField?: boolean
  readonly requiresRecipientOnField?: boolean
  readonly recipientSnapshotStat?: NonNullable<FieldContext["actionOwnerSnapshotStats"]>[number]
  readonly source: CharacterBuild
  readonly recipient: CharacterBuild
  readonly builds: readonly CharacterBuild[]
  readonly fieldContext: FieldContext
  readonly activeEffectIds: readonly string[]
  readonly activeEffectSourceBuildIds?: Readonly<Record<string, string>>
  readonly selected: boolean
  readonly gameData?: GameDataRepository
  readonly enemyCount?: number
  readonly observeEquipmentCapabilities?: boolean
}): { readonly eligible: boolean; readonly reason: string; readonly capabilitySourceIds: readonly string[];
  readonly equipmentCapabilities?: readonly ObservedCapabilityRead[] } {
  const deny = (reason: string) => ({ eligible: false, reason, capabilitySourceIds: [] })
  const capabilitySourceIds = new Set<string>()
  const equipmentCapabilities: ObservedCapabilityRead[] | undefined = input.observeEquipmentCapabilities ? [] : undefined
  const lifecycle = input.lifecycle
  if (lifecycle?.kind === "all_of") {
    const outcomes = lifecycle.alternatives.map((alternative) => resolveCombatEffectLifecycle({ ...input, lifecycle: alternative }))
    const failure = outcomes.find((outcome) => !outcome.eligible)
    return failure ?? { eligible: true, reason: outcomes.map((outcome) => outcome.reason).join("；"),
      capabilitySourceIds: [...new Set(outcomes.flatMap((outcome) => outcome.capabilitySourceIds))],
      ...(equipmentCapabilities ? { equipmentCapabilities: outcomes.flatMap(outcome => outcome.equipmentCapabilities ?? []) } : {}) }
  }
  if (lifecycle?.kind === "any_of") {
    const outcomes = lifecycle.alternatives.map((alternative) => resolveCombatEffectLifecycle({ ...input, lifecycle: alternative }))
    return outcomes.find((outcome) => outcome.eligible) ?? deny(outcomes.map((outcome) => outcome.reason).join("；"))
  }
  if (lifecycle?.kind === "excluded") return deny(lifecycle.reason)
  const applicability = lifecycle?.kind === "conditional" ? lifecycle.applicability : undefined
  if (applicability?.recipientSourceRelation &&
    (input.source.buildId === input.recipient.buildId) !== (applicability.recipientSourceRelation === "source")) {
    return deny("受益者与来源角色关系不满足条件")
  }
  if (applicability?.onFieldMoonsign !== undefined) {
    const foreground = input.builds.find((build) => build.buildId === input.fieldContext.onFieldBuildId)
    if (!foreground) return deny("实际前台未知，不能判定月兆身份")
    if (isMoonsignCharacter(foreground.characterId) !== applicability.onFieldMoonsign) {
      return deny("实际前台的月兆身份不满足条件")
    }
  }
  if (applicability?.onFieldNativeElements || applicability?.onFieldSourceRelation) {
    const foreground = input.builds.find((build) => build.buildId === input.fieldContext.onFieldBuildId)
    if (!foreground) return deny("实际前台未知，不能判定减益来源资格")
    if (applicability.onFieldSourceRelation &&
      (foreground.buildId === input.source.buildId) !== (applicability.onFieldSourceRelation === "source")) {
      return deny("实际前台与效果来源关系不满足条件")
    }
    if (applicability.onFieldNativeElements) {
      const element = input.gameData ? resolveBuildElement(foreground, input.gameData) : null
      if (!element || element === "physical" || !applicability.onFieldNativeElements.includes(element)) {
        return deny("实际前台固有元素不满足条件")
      }
    }
  }
  if (applicability?.sourceHomework && !isHexereiCharacter(input.source.characterId)) return deny("装备者没有魔女的课业机制")
  if (applicability?.hexereiSecretRite !== undefined &&
    hasHexereiSecretRite(input.builds.map((build) => build.characterId)) !== applicability.hexereiSecretRite) return deny("队伍魔导秘仪状态不匹配")
  if (applicability?.elementRelationship) {
    if (!input.gameData) return deny("缺少元素数据，不能证明来源元素关系")
    const { element, includeOnField } = applicability.elementRelationship
    const foreground = input.builds.find((build) => build.buildId === input.fieldContext.onFieldBuildId)
    if (resolveBuildElement(input.source, input.gameData) !== element &&
      !(includeOnField && foreground && resolveBuildElement(foreground, input.gameData) === element)) return deny("元素不属于装备者或实际前台")
  }
  if (applicability?.targetFrozen && input.targetFrozen !== true) return deny("目标冻结状态未开启")
  if (applicability?.targetIsSlime && !input.fieldContext.targetIsSlime) return deny("目标不是史莱姆")
  if (applicability?.arrowHitsWeakPoint && !input.fieldContext.arrowHitsWeakPoint) return deny("本次箭未命中要害")
  if (applicability?.energyResource) {
    const capacity = getCharacterBurstEnergyCost(input.source)
    if (capacity === undefined || (applicability.energyResource === "elemental" ? capacity < 15 : capacity !== 0)) {
      return deny("来源元素能量机制不满足准备条件")
    }
  }
  if (applicability?.teamElements !== undefined) {
    if (!input.gameData) return deny("缺少队伍元素数据，不能证明准备资格")
    const elements = input.builds.map((build) => resolveBuildElement(build, input.gameData!))
    if (!applicability.teamElements.every((element) => elements.includes(element))) return deny("队伍元素组合不满足准备条件")
  }
  if ((input.requiresSourceOnField && applicability?.sourceFieldPresence === "off_field") ||
    (input.requiresRecipientOnField && applicability?.recipientFieldPresence === "off_field")) {
    throw new Error("效果生命周期与旧前台限制冲突")
  }
  const sourcePresence = input.requiresSourceOnField ? "on_field" : applicability?.sourceFieldPresence
  const recipientPresence = input.requiresRecipientOnField ? "on_field" : applicability?.recipientFieldPresence
  const actualSourcePresence = applicability?.sourceFieldPresenceAt === "stat_capture" &&
    input.source.buildId === input.fieldContext.actionOwnerBuildId
    ? input.fieldContext.actionOwnerStatCaptureFieldPresence ?? getBuildFieldPresence(input.fieldContext, input.source.buildId)
    : getBuildFieldPresence(input.fieldContext, input.source.buildId)
  const reviewedUnknownPreparation = applicability?.allowUnknownSourceFieldPresence === true &&
    sourcePresence === "off_field" && lifecycle?.kind === "conditional" && lifecycle.retention === "retain_on_exit" &&
    actualSourcePresence === "unknown"
  if (sourcePresence && sourcePresence !== "any" &&
    actualSourcePresence !== sourcePresence && !reviewedUnknownPreparation) return deny("来源前后台状态不满足条件")
  if (recipientPresence === "on_field" &&
    !canReceiveOnFieldStatEffect(input.fieldContext, input.recipient.buildId, input.recipientSnapshotStat)) {
    return deny("受益者不在前台，且没有该属性的合法前台取值快照")
  }
  if (recipientPresence === "off_field" &&
    getBuildFieldPresence(input.fieldContext, input.recipient.buildId) !== "off_field") return deny("受益者站位不满足条件")
  if (!lifecycle || lifecycle.kind === "constant") return { eligible: true, reason: "常驻或兼容条件", capabilitySourceIds: [] }
  if (lifecycle.retention === "clear_on_exit" &&
    getBuildFieldPresence(input.fieldContext, input.source.buildId) !== "on_field") return deny("来源退场后不保留")
  if (lifecycle.preparation === "selected" && !input.selected) return deny("尚未选择准备状态")
  if (lifecycle.preparation === "qualified_or_selected" && !input.selected) {
    const hasAlternative = lifecycle.manualAlternatives?.some((id) => {
      if (!input.activeEffectIds.includes(id)) return false
      const boundSourceId = input.activeEffectSourceBuildIds?.[id]
      if (boundSourceId !== undefined) return boundSourceId === input.source.buildId
      const alternative = getCombatActionEffectDefinition(id)
      if (alternative?.source.kind === "character") {
        // A character choice remains owned by its source when the evaluated recipient changes.
        const candidates = listSourceCandidates(alternative, input.source,
          input.builds.filter((build) => build.buildId !== input.source.buildId))
        return candidates.length === 1 && candidates[0]?.buildId === input.source.buildId
      }
      return input.fieldContext.actionOwnerBuildId === input.source.buildId
    })
    if (hasAlternative) return deny("显式层数覆盖默认准备")
    if (!lifecycle.defaultCapability) return deny("未声明可自动准备的能力")
    const providers = findCapabilityProviders({
      builds: input.builds, fieldContext: input.fieldContext, activeEffectIds: input.activeEffectIds,
      requirement: lifecycle.defaultCapability, sourceBuildId: input.source.buildId,
      recipientBuildId: input.recipient.buildId, ...(input.gameData ? { gameData: input.gameData } : {}),
      ...(equipmentCapabilities ? { observeEquipmentOpportunities: true } : {}),
      enemyCount: input.enemyCount ?? 1
    })
    if (providers.length === 0) return deny("缺少默认准备所需的能力来源")
    for (const provider of providers) capabilitySourceIds.add(provider.sourceBuildId)
    equipmentCapabilities?.push(...getCapabilityQueryObservations(lifecycle.defaultCapability, providers))
  }
  // Retained preparations do not promote their source to the actual foreground at this hit.
  if (lifecycle.retention === "while_applicable" && lifecycle.trigger.sourceFieldPresence !== "any" &&
    getBuildFieldPresence(input.fieldContext, input.source.buildId) !== lifecycle.trigger.sourceFieldPresence) {
    return deny("当前触发来源站位不满足条件")
  }
  const requirement = lifecycle.trigger.capability
  // Only the eligibility query sees the declared preparation stance. The real hit/recipient context is unchanged.
  const preparationFieldContext = lifecycle.retention === "retain_on_exit" && lifecycle.trigger.sourceFieldPresence === "on_field"
    ? { ...input.fieldContext, onFieldBuildId: input.source.buildId } : input.fieldContext
  const providers = requirement ? findCapabilityProviders({
    builds: input.builds, fieldContext: preparationFieldContext, activeEffectIds: input.activeEffectIds,
    requirement, sourceBuildId: input.source.buildId, recipientBuildId: input.recipient.buildId,
    enemyCount: input.enemyCount ?? 1,
    ...(equipmentCapabilities ? { observeEquipmentOpportunities: true } : {}),
    ...(input.gameData ? { gameData: input.gameData } : {})
  }) : []
  if (requirement && (providers.length > 0) !== (requirement.present ?? true)) return deny("能力来源不满足准备条件")
  for (const provider of providers) capabilitySourceIds.add(provider.sourceBuildId)
  if (requirement) equipmentCapabilities?.push(...getCapabilityQueryObservations(requirement, providers))
  return { eligible: true, reason: `${lifecycle.explanation}${reviewedUnknownPreparation ? "；实际前台未指定，按已审阅的来源后台准备默认处理" : ""}`,
    capabilitySourceIds: [...capabilitySourceIds], ...(equipmentCapabilities ? { equipmentCapabilities } : {}) }
}
