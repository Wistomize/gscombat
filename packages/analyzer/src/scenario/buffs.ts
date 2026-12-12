import {
  isMoonsignCharacter,
  type CombatActionMetadata,
  type ElementalResonanceId
} from "@gscombat/content"
import {
  type CharacterBuild,
  type EvaluationScenario,
  type ExternalBuffStat
} from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import type { RotationEventResult } from "@gscombat/calculator"

import { resolveCoreCombatStats } from "../core/base-stats.js"
import { resolveBuildElement } from "../core/build-variant.js"
import { resolveFieldContext } from "../core/field-presence.js"
import type { ConstellationObserver, ObservedResonanceBuffStat } from "../core/constellation-observation.js"
import { findCapabilityProviders } from "./capabilities.js"
import { getCapabilityQueryObservations } from "./capability-observation.js"
import type { ResolvedTeamState } from "./team-state.js"

export interface AppliedScenarioBuff {
  readonly label: string
  readonly sourceId: string
  readonly stat: ExternalBuffStat
  readonly value: number
}

/** Reads settled formula stages only; preparing a buff does not prove that damage consumed it. */
export function getConsumedResonanceBuffStats(events: readonly RotationEventResult[]): readonly ObservedResonanceBuffStat[] {
  const consumed = new Set<ObservedResonanceBuffStat>()
  for (const event of events) {
    if (event.hitCount <= 0 || event.trace.some(entry => entry.kind === "trigger_probability" && entry.probability === 0)) continue
    for (const entry of event.trace) {
      if (entry.kind === "damage_bonus") consumed.add("damage_bonus")
      if (entry.kind === "resistance" || (entry.kind === "special_reaction" && entry.stage === "resistance")) {
        consumed.add("enemy_resistance_reduction")
      }
    }
  }
  return [...consumed]
}

function hasResonance(teamState: ResolvedTeamState, id: ElementalResonanceId): boolean {
  return teamState.activeResonanceIds.includes(id)
}

/** The same Hydro resonance HP applies to the active recipient and every off-field source. */
export function resolveHydroResonanceHpBonus(teamState: ResolvedTeamState): number {
  return hasResonance(teamState, "resonance.hydro") ? 0.25 : 0
}

function resolveFullMoonsignReactionBonus(
  scenario: EvaluationScenario,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState
): { readonly source: CharacterBuild; readonly value: number } | undefined {
  const candidates = [scenario.primary, ...scenario.teammates].flatMap((build) => {
    if (isMoonsignCharacter(build.characterId)) return []
    const element = resolveBuildElement(build, gameData)
    if (element === null || element === "physical") return []
    const stats = resolveCoreCombatStats(build, gameData)
    const attack = stats.attack * (hasResonance(teamState, "resonance.pyro") ? 1.25 : 1)
    const hp = stats.hp + stats.baseHp * resolveHydroResonanceHpBonus(teamState)
    const elementalMastery = stats.elementalMastery + (hasResonance(teamState, "resonance.dendro") ? 50 : 0)
    const value =
      element === "pyro" || element === "electro" || element === "cryo"
        ? attack * 0.00009
        : element === "hydro"
          ? hp * 0.000006
          : element === "geo"
            ? stats.defense * 0.0001
            : elementalMastery * 0.000225
    return [{ source: build, value: Math.min(value, 0.36) }]
  })
  return candidates.reduce<(typeof candidates)[number] | undefined>(
    (best, candidate) => best === undefined || candidate.value > best.value ? candidate : best,
    undefined
  )
}

/** Lists every independent Moon or Stellar formula kind declared by an action and its damage events. */
function listActionSpecialReactionKinds(
  action: CombatActionMetadata
): readonly NonNullable<CombatActionMetadata["specialReaction"]>["kind"][] {
  return [
    ...new Set([
      ...(action.specialReaction ? [action.specialReaction.kind] : []),
      ...(action.timeline?.damageEvents.flatMap((event) => [
        ...(event.specialReaction ? [event.specialReaction.kind] : []),
        ...(event.stellarSwirlReaction ? ["stellar_swirl" as const] : [])
      ]) ?? [])
    ])
  ]
}

/** Resolves scenario-level buffs supplied by external inputs, resonances, and Moonsign. */
export function resolveTeamBuffs(
  scenario: EvaluationScenario,
  gameData: GameDataRepository,
  teamState: ResolvedTeamState,
  action: CombatActionMetadata,
  constellationObserver?: Pick<ConstellationObserver, "resonanceCapabilities">
): readonly AppliedScenarioBuff[] {
  const buffs: AppliedScenarioBuff[] = [...scenario.externalBuffs]
  if (hasResonance(teamState, "resonance.pyro")) {
    buffs.push({ label: "热诚之火", sourceId: "resonance.pyro", stat: "attack_percent", value: 0.25 })
  }
  if (hasResonance(teamState, "resonance.hydro")) {
    buffs.push({ label: "愈疗之水", sourceId: "resonance.hydro", stat: "hp_percent", value: resolveHydroResonanceHpBonus(teamState) })
  }
  if (hasResonance(teamState, "resonance.dendro")) {
    buffs.push({ label: "蔓生之草", sourceId: "resonance.dendro", stat: "elemental_mastery", value: 50 })
    const specialReactionKinds = listActionSpecialReactionKinds(action)
    let reactionKind =
      "transformativeReaction" in action
        ? action.transformativeReaction.kind
        : specialReactionKinds[0]
          ? specialReactionKinds[0]
          : "additiveReaction" in action
            ? action.additiveReaction?.kind
            : undefined
    if (
      reactionKind === undefined &&
      scenario.conditions.targetAuraWindows?.some((window) => window.element === "quicken")
    ) {
      if (action.element === "electro") reactionKind = "aggravate"
      if (action.element === "dendro") reactionKind = "spread"
    }
    if (
      ["burning", "bloom", "lunar_bloom", "quicken", "aggravate", "spread", "hyperbloom", "burgeon"].some(
        (kind) => kind === reactionKind || specialReactionKinds.includes(kind as typeof specialReactionKinds[number])
      )
    ) {
      buffs.push({ label: "蔓生之草 · 一阶反应", sourceId: "resonance.dendro", stat: "elemental_mastery", value: 30 })
    }
    if (
      ["aggravate", "spread", "hyperbloom", "burgeon"].some(
        (kind) => kind === reactionKind || specialReactionKinds.includes(kind as typeof specialReactionKinds[number])
      )
    ) {
      buffs.push({ label: "蔓生之草 · 二阶反应", sourceId: "resonance.dendro", stat: "elemental_mastery", value: 20 })
    }
  }
  const targetHasCryo =
    scenario.conditions.targetFrozen === true ||
    scenario.conditions.targetAuraWindows?.some((window) => window.element === "cryo") === true
  if (hasResonance(teamState, "resonance.cryo") && targetHasCryo) {
    buffs.push({ label: "粉碎之冰", sourceId: "resonance.cryo", stat: "crit_rate", value: 0.15 })
  }
  const specialReactionKinds = listActionSpecialReactionKinds(action)
  const nearMooncage = specialReactionKinds.includes("lunar_crystallize")
  const hasGeoResonance = hasResonance(teamState, "resonance.geo")
  const shieldRequirement = { kind: "shield", provider: "party", recipient: "recipient" } as const
  const shieldProviders = hasGeoResonance ? findCapabilityProviders({
    builds: [scenario.primary, ...scenario.teammates],
    fieldContext: resolveFieldContext(action, scenario.primary, scenario.teammates,
      scenario.conditions.onFieldBuildId, scenario.conditions.onFieldCurrentHpFraction),
    activeEffectIds: scenario.conditions.activeEffectIds,
    requirement: shieldRequirement,
    sourceBuildId: scenario.primary.buildId,
    recipientBuildId: scenario.primary.buildId,
    gameData,
    enemyCount: scenario.conditions.enemyCount,
    ...(constellationObserver?.resonanceCapabilities ? { observeEquipmentOpportunities: true } : {})
  }) : []
  const preparedShield = shieldProviders.length > 0
  if (hasGeoResonance && (scenario.conditions.primaryShielded === true || nearMooncage || preparedShield)) {
    const shieldProof = constellationObserver?.resonanceCapabilities &&
      scenario.conditions.primaryShielded !== true && !nearMooncage
      ? getCapabilityQueryObservations(shieldRequirement, shieldProviders) : []
    buffs.push({ label: "坚定之岩", sourceId: "resonance.geo", stat: "damage_bonus", value: 0.15 })
    if (shieldProof.length > 0) constellationObserver?.resonanceCapabilities?.("damage_bonus", "坚定之岩", shieldProof)
    if (action.element === "geo") {
      buffs.push({
        label: "坚定之岩 · 岩元素抗性降低",
        sourceId: "resonance.geo",
        stat: "enemy_resistance_reduction",
        value: 0.2
      })
      if (shieldProof.length > 0) {
        constellationObserver?.resonanceCapabilities?.("enemy_resistance_reduction", "坚定之岩 · 岩元素抗性降低", shieldProof)
      }
    }
  }
  const isLunarReaction = specialReactionKinds.some((kind) =>
    ["lunar_bloom", "lunar_charged", "lunar_crystallize"].includes(kind)
  )
  if (teamState.moonsign.level === "ascendant_gleam" && isLunarReaction) {
    const bonus = resolveFullMoonsignReactionBonus(scenario, gameData, teamState)
    if (bonus && bonus.value > 0) {
      buffs.push({
        label: `月兆·满辉 · ${bonus.source.label}`,
        sourceId: bonus.source.buildId,
        stat: "special_reaction_damage_bonus",
        value: bonus.value
      })
    }
  }

  return buffs
}
