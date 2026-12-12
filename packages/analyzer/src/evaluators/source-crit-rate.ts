import { listCombatActionEffectsForSources, type CombatActionEffect } from "@gscombat/content"
import type { ArtifactStat, ExternalBuff, EvaluationScenario } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { getArtifactSetCounts } from "../core/artifact-stats.js"
import type { FieldContext } from "../core/field-presence.js"
import { resolveCombatActionEffectsForCandidates } from "../effects/action-effects.js"
import { normalizeScenarioEffectSelections } from "../effects/effect-selection.js"
import type { ResolveCombatActionEffectCandidatesInput } from "../effects/types.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { getBuffTotal, getDelta, resolvePartyElements } from "./context.js"
import type { SourcePreparation } from "./source-preparation.js"
import { mapSourceStatSnapshots } from "../core/source-stat-observation.js"

/** Panel eligibility is semantic, never a list of character or equipment IDs. */
function isPanelCriticalRateEffect(effect: CombatActionEffect): boolean {
  if (effect.target !== "critRate" || effect.critRateScope === "hit" || effect.value.kind === "source_panel_crit_rate") return false
  const filter = effect.targetFilter
  return !filter || !(filter.actionIds || filter.eventIds || filter.excludedActionIds || filter.attackKinds ||
    filter.elements || filter.talentSlots || filter.amplifyingReactionKinds || filter.reactionKinds ||
    filter.specialReactionKinds || filter.directSpecialReactionOnly || filter.arrowHitsOnly || filter.plungeImpactOnly)
}

/** Freezes panel CR once before percentage sharing; reuses source preparation and the normal effect resolver. */
export function resolveSourcePanelCritRateByBuildId(input: ResolveCombatActionEffectCandidatesInput & {
  readonly gameData: GameDataRepository
  readonly fieldContext: FieldContext
  readonly buffs: readonly ExternalBuff[]
  readonly artifactStatDeltas?: Partial<Readonly<Record<ArtifactStat, number>>>
}, preparation: SourcePreparation): ReadonlyMap<string, number> {
  const effects = listCombatActionEffectsForSources(preparation.party.map(build => ({
    characterId: build.characterId, weaponId: build.weapon.weaponId, artifactSetIds: Object.keys(getArtifactSetCounts(build))
  })))
  if (!effects.some(effect => "kind" in effect.value && effect.value.kind === "source_panel_crit_rate")) return new Map()
  const candidates = effects.filter(isPanelCriticalRateEffect)
  return mapSourceStatSnapshots(preparation.party, preparation.observeConstellations, "面板暴击率", (source, observation) => {
    const { base, sourceTeammates, primaryElement, primaryDifferentElementTeammateCount,
      primarySameElementTeammateCount } = preparation.get(source)
    const scenario: EvaluationScenario = {
      primary: source, teammates: [...sourceTeammates], targetActionId: input.action.id,
      gameDataVersion: input.gameData.getManifest().gameVersion,
      enemy: { defenseReduction: 0, level: 100, name: "来源面板暴击率", resistance: 0.1 }, externalBuffs: [],
      conditions: {
        activeEffectIds: [...input.activeEffectIds], enemyCount: input.enemyCount ?? 1, equipmentEffectMode: "maximum_reachable",
        ...(input.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: { ...input.activeEffectSourceBuildIds } } : {}),
        ...(input.fieldContext.onFieldBuildId === null ? {} : { onFieldBuildId: input.fieldContext.onFieldBuildId }),
        ...(input.fieldContext.onFieldCurrentHpFraction === undefined ? {} : { onFieldCurrentHpFraction: input.fieldContext.onFieldCurrentHpFraction })
      }
    }
    const teamState = resolveTeamState(source, sourceTeammates, input.gameData)
    const { conditions } = normalizeScenarioEffectSelections(scenario, input.gameData, teamState, input.action, input.fieldContext)
    const panelEffects = resolveCombatActionEffectsForCandidates({
      ...input, primary: source, teammates: sourceTeammates, actionOwnerBuildId: input.primary.buildId,
      constellationObserver: observation?.evaluator,
      baseEnergyRecharge: base.energyRecharge, activeEffectIds: conditions.activeEffectIds,
      ...(conditions.activeEffectSourceBuildIds ? { activeEffectSourceBuildIds: conditions.activeEffectSourceBuildIds } : {}),
      ...(primaryElement === null ? {} : { primaryElement }),
      ...(primaryDifferentElementTeammateCount === null ? {} : { primaryDifferentElementTeammateCount }),
      ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
      ...(preparation.teamUniqueElementCount === null ? {} : { teamUniqueElementCount: preparation.teamUniqueElementCount }),
      teamElements: resolvePartyElements(source, sourceTeammates, input.gameData)
    }, candidates)
    // Cryo resonance is a hit-against-affected-enemy bonus, not a panel buff. External food remains a panel buff.
    const primaryBonus = source.buildId === input.primary.buildId
      ? getDelta(input.artifactStatDeltas, "crit_rate") + getBuffTotal(input.buffs.filter(buff => buff.sourceId !== "resonance.cryo"), "crit_rate") : 0
    observation?.applied(panelEffects.appliedEffects)
    return base.critRate + panelEffects.critRate + primaryBonus
  })
}
