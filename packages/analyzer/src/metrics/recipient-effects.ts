import { getCombatActionDefinition, listCombatActionEffectsForSources, type CombatMetricDefinition } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { getArtifactSetCounts } from "../core/artifact-stats.js"
import { resolveCoreCombatStats } from "../core/base-stats.js"
import { resolveBuildElement } from "../core/build-variant.js"
import type { FieldContext } from "../core/field-presence.js"
import { resolveCombatActionEffectsForCandidates } from "../effects/action-effects.js"
import type { AppliedCombatActionEffect } from "../effects/types.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"
import { createSupportEffectObservation } from "./constellation-effects.js"

/** Resolves party-owned recipient bonuses without re-evaluating damage or changing the actual foreground. */
export function resolvePartyRecipientEffects(input: {
  readonly target: "incomingHealingBonus" | "shieldStrength"
  readonly metric: CombatMetricDefinition
  readonly source: CharacterBuild
  readonly teammates: readonly CharacterBuild[]
  readonly recipientBuildId: string
  readonly fieldContext: FieldContext
  readonly activeEffectIds: readonly string[]
  readonly activeEffectSourceBuildIds?: Readonly<Record<string, string>>
  readonly gameData: GameDataRepository
  readonly observer?: ConstellationObserver | undefined
}): readonly AppliedCombatActionEffect[] {
  const party = [input.source, ...input.teammates]
  const recipient = party.find((build) => build.buildId === input.recipientBuildId)
  const sourceAction = getCombatActionDefinition(input.metric.sourceActionId)
  if (!recipient || !sourceAction) return []
  const candidates = listCombatActionEffectsForSources(party.map((build) => ({
    characterId: build.characterId, weaponId: build.weapon.weaponId, artifactSetIds: Object.keys(getArtifactSetCounts(build))
  })), input.activeEffectIds).filter((effect) => effect.target === input.target &&
    (input.target === "incomingHealingBonus" || effect.source.kind === "character"))
  if (candidates.length === 0) return []
  const activeEffectIds = input.activeEffectIds.filter((id) => candidates.some((effect) => effect.id === id))
  const activeEffectSourceBuildIds = Object.fromEntries(Object.entries(input.activeEffectSourceBuildIds ?? {})
    .filter(([id]) => activeEffectIds.includes(id)))
  const observation = createSupportEffectObservation(input.observer, input.source.buildId, input.metric.id)
  const result = resolveCombatActionEffectsForCandidates({
    ...(observation ? { constellationObserver: observation.evaluator } : {}),
    action: { ...sourceAction, kind: "support", characterId: recipient.characterId,
      element: resolveBuildElement(recipient, input.gameData) ?? sourceAction.element },
    primary: recipient,
    teammates: party.filter((build) => build.buildId !== recipient.buildId),
    baseEnergyRecharge: resolveCoreCombatStats(recipient, input.gameData).energyRecharge,
    fieldContext: input.fieldContext,
    activeEffectIds,
    activeEffectSourceBuildIds,
    gameData: input.gameData
  }, candidates)
  const effects = result.appliedEffects.filter((effect) => effect.target === input.target)
  observation?.applied(effects)
  return effects
}
