import { prepareSources, type SourcePreparation } from "./source-preparation.js"
import type { ConstellationEffectObserver } from "../core/constellation-observation.js"
import { mapSourceStatSnapshots } from "../core/source-stat-observation.js"
import { resolveSourcePanelCritRateByBuildId } from "./source-crit-rate.js"
import { countArtifactSet, getArtifactSetCounts } from "../core/artifact-stats.js"
import { getCombatActionEffectDefinition, listCombatActionEffectsForSources } from "@gscombat/content"
import { resolveFieldContext, type FieldContext } from "../core/field-presence.js"
import { type CombatActionMetadata, type MoonsignLevel } from "@gscombat/content"
import type { ArtifactStat, CharacterBuild, EvaluationScenario, ExternalBuff } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"

import {
  listSelectedSourceAttackSnapshotActivationEffectIds, listSelectedSourceDefenseSnapshotActivationEffectIds, resolveCombatActionAttackEffects,
  resolveCombatActionEffectsForCandidates,
  resolveCombatActionCharacterElementalMasteryEffects,
  resolveCombatActionDefenseEffects,
  resolveCombatActionFinalElementalMasteryShareEffects,
  resolveCombatActionPartyEquipmentElementalMasteryEffects,
  resolveFinalHpToElementalMastery,
  resolveSourceCharacterHpEffects,
  resolveSelfMaximumReachableEquipmentStatEffects,
  type ResolvedCombatActionEffects
} from "../effects/action-effects.js"
import { normalizeScenarioEffectSelections } from "../effects/effect-selection.js"
import { listSourceCandidates } from "../effects/source-selection.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { resolveHydroResonanceHpBonus } from "../scenario/buffs.js"
import { getBuffTotal, getDelta, resolvePartyElements } from "./context.js"

/**
 * Resolves the selected source build's own stable equipment stat state without importing a teammate's team buff.
 *
 * Each source is temporarily the primary build only for maximum-reachable equipment selection. The effect resolver
 * then filters the selected IDs to self-owned direct stat effects, so the source can receive its own full stacks
 * (for example, Shenhe's off-field six-stack Calamity Queller) without treating that weapon as a recipient buff.
 */
function resolveSourceSelfMaximumReachableEquipmentStatEffects(
  action: CombatActionMetadata,
  source: CharacterBuild,
  sourceTeammates: readonly CharacterBuild[],
  gameData: GameDataRepository,
  enemyCount: number,
  baseEnergyRecharge: number,
  primaryElement: CombatActionMetadata["element"] | null,
  primaryDifferentElementTeammateCount: number | null,
  primarySameElementTeammateCount: number | null,
  teamUniqueElementCount: number | null,
  selectedEffectIds: readonly string[],
  fieldContext: FieldContext
): ResolvedCombatActionEffects {
  const sourceScenario: EvaluationScenario = {
    conditions: {
      activeEffectIds: [...selectedEffectIds], enemyCount, equipmentEffectMode: "maximum_reachable",
      ...(fieldContext.onFieldBuildId === null ? {} : { onFieldBuildId: fieldContext.onFieldBuildId }),
      ...(fieldContext.onFieldCurrentHpFraction === undefined
        ? {} : { onFieldCurrentHpFraction: fieldContext.onFieldCurrentHpFraction })
    },
    enemy: { defenseReduction: 0, level: 100, name: "来源属性快照", resistance: 0.1 },
    externalBuffs: [],
    gameDataVersion: gameData.getManifest().gameVersion,
    primary: source,
    targetActionId: action.id,
    teammates: [...sourceTeammates]
  }
  const normalizedScenario = normalizeScenarioEffectSelections(
    sourceScenario,
    gameData,
    resolveTeamState(source, sourceTeammates, gameData),
    action,
    fieldContext
  )
  return resolveSelfMaximumReachableEquipmentStatEffects({
    action,
    fieldContext,
    activeEffectIds: normalizedScenario.conditions.activeEffectIds,
    ...(normalizedScenario.conditions.activeEffectSourceBuildIds === undefined
      ? {}
      : { activeEffectSourceBuildIds: normalizedScenario.conditions.activeEffectSourceBuildIds }),
    baseEnergyRecharge,
    enemyCount,
    gameData,
    ...(primaryElement === null ? {} : { primaryElement }),
    primary: source,
    ...(primaryDifferentElementTeammateCount === null
      ? {}
      : { primaryDifferentElementTeammateCount }),
    ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
    ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
    teamElements: resolvePartyElements(source, sourceTeammates, gameData),
    teammates: sourceTeammates
  })
}

/** Keeps selected self equipment plus neutral parent choices needed only by preparation normalization. */
function listSourceEquipmentPreparationEffectIds(
  source: CharacterBuild,
  isScenarioPrimary: boolean,
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>>
): readonly string[] {
  return activeEffectIds.filter((effectId) => {
    const effect = getCombatActionEffectDefinition(effectId)
    if (!effect) return false
    if (effect.source.kind === "character") {
      if (effect.exclusivity?.autoSelection !== "only_eligible_variant") return false
      // A validated self-only choice is not a teammate's equipment-preparation choice.
      return effect.targetFilter?.recipientSourceRelation !== "source" ||
        listSourceCandidates(effect, source, []).length > 0
    }
    if (effect.source.holder === "party_member") return false
    const effectSource = effect.source
    const selectedSourceBuildId = activeEffectSourceBuildIds[effectId]
    if (selectedSourceBuildId !== undefined && selectedSourceBuildId !== source.buildId) return false
    if (selectedSourceBuildId === undefined && !isScenarioPrimary) return false
    if (effectSource.kind === "weapon") return source.weapon.weaponId === effectSource.weaponId
    const pieceCount = countArtifactSet(source, effectSource.setId)
    return pieceCount >= effectSource.minimumPieces
  })
}

/** Resolves every party member's selected and maximum-reachable self-equipment state for one action evaluation. */
export function resolveSourceSelfMaximumReachableEquipmentEffectsByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  enemyCount: number,
  activeEffectIds: readonly string[] = [],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> = {},
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation
): ReadonlyMap<string, ResolvedCombatActionEffects> {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  return new Map(
    party.map((source) => {
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const selectedEffectIds = listSourceEquipmentPreparationEffectIds(
        source,
        source.buildId === primary.buildId,
        activeEffectIds,
        activeEffectSourceBuildIds
      )

      return [
        source.buildId,
        resolveSourceSelfMaximumReachableEquipmentStatEffects(
          action,
          source,
          sourceTeammates,
          gameData,
          enemyCount,
          base.energyRecharge,
          primaryElement,
          primaryDifferentElementTeammateCount,
          primarySameElementTeammateCount,
          teamUniqueElementCount,
          selectedEffectIds,
          fieldContext
        )
      ] as const
    })
  )
}

/** Reads one cached source-owned equipment state, keeping source-stat resolver failures actionable. */
function getSourceSelfMaximumReachableEquipmentEffects(
  effectsByBuildId: ReadonlyMap<string, ResolvedCombatActionEffects>,
  sourceBuildId: string
): ResolvedCombatActionEffects {
  const effects = effectsByBuildId.get(sourceBuildId)
  if (effects === undefined) throw new Error(`Missing maximum-reachable equipment state for source build ${sourceBuildId}`)
  return effects
}

/** Resolves each configured source build's final HP before an active party effect reads that source stat. */
export function resolveSourceFinalHpByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  buffs: readonly ExternalBuff[],
  deltas: Partial<Readonly<Record<ArtifactStat, number>>> | undefined,
  enemyCount: number,
  sourceSelfMaximumEquipmentEffectsByBuildId: ReadonlyMap<string, ResolvedCombatActionEffects>,
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation,
  resolvedActionParameters?: ReadonlyMap<string, number>,
  activeEffectIds: readonly string[] = [],
  activeEffectSourceBuildIds?: Readonly<Record<string, string>>
): ReadonlyMap<string, number> {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  const resonanceHp = resolveHydroResonanceHpBonus(resolveTeamState(primary, teammates, gameData))
  const primaryHpBuffs = getBuffTotal(buffs, "hp_percent") -
    (resonanceHp > 0 ? getBuffTotal(buffs.filter(buff => buff.sourceId === "resonance.hydro"), "hp_percent") : 0)
  return mapSourceStatSnapshots(party, prepared.observeConstellations, "生命", (source, observation) => {
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const automaticEffects = prepared.get(source).automaticEffects()
      const characterHpEffects = resolveSourceCharacterHpEffects({
        ...(observation ? { constellationObserver: observation.evaluator } : {}),
        action,
        activeEffectIds,
        ...(activeEffectSourceBuildIds ? { activeEffectSourceBuildIds } : {}),
        ...(source.buildId === primary.buildId && resolvedActionParameters ? { resolvedActionParameters } : {}),
        fieldContext,
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: source,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teammates: sourceTeammates
      })
      const maximumReachableEffects = getSourceSelfMaximumReachableEquipmentEffects(
        sourceSelfMaximumEquipmentEffectsByBuildId,
        source.buildId
      )
      const isPrimary = source.buildId === primary.buildId
      const hpPercent =
        automaticEffects.hpPercent +
        characterHpEffects.hpPercent + resonanceHp +
        maximumReachableEffects.hpPercent +
        (isPrimary ? getDelta(deltas, "hp_percent") + primaryHpBuffs : 0)
      const flatHp =
        automaticEffects.hpFlat +
        characterHpEffects.hpFlat +
        maximumReachableEffects.hpFlat +
        (isPrimary ? getDelta(deltas, "hp") + getBuffTotal(buffs, "hp_flat") : 0)
      observation?.applied(characterHpEffects.appliedEffects)
      return base.hp + base.baseHp * hpPercent + flatHp
    })
}

/** Resolves each source build's elemental mastery immediately before and after non-recursive final-EM party shares. */
export function resolveSourceElementalMasterySnapshotsByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  buffs: readonly ExternalBuff[],
  deltas: Partial<Readonly<Record<ArtifactStat, number>>> | undefined,
  enemyCount: number,
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> | undefined,
  sourceFinalHpByBuildId: ReadonlyMap<string, number>,
  sourceFinalAttackByBuildId: ReadonlyMap<string, number>,
  sourceFinalDefenseByBuildId: ReadonlyMap<string, number>,
  sourceSelfMaximumEquipmentEffectsByBuildId: ReadonlyMap<string, ResolvedCombatActionEffects>,
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation,
  resolvedActionParameters?: ReadonlyMap<string, number>
): {
  readonly sourceElementalMasteryBeforeShareByBuildId: ReadonlyMap<string, number>
  readonly sourceFinalElementalMasteryByBuildId: ReadonlyMap<string, number>
} {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  const moonsignLevel = resolveTeamState(primary, teammates, gameData).moonsign.level
  const preShareElementalMasteryByBuildId = mapSourceStatSnapshots(party, prepared.observeConstellations,
    "分享前精通", (source, observation) => {
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const automaticEquipmentEffects = prepared.get(source).automaticEffects()
      const sourceEffectInput = {
        constellationObserver: observation?.evaluator,
        action,
        fieldContext,
        actionOwnerBuildId: primary.buildId,
        ...(source.buildId === primary.buildId && resolvedActionParameters ? { resolvedActionParameters } : {}),
        activeEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        moonsignLevel,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: source,
        sourceFinalHpByBuildId,
        sourceFinalAttackByBuildId,
        sourceFinalDefenseByBuildId,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teamElements: resolvePartyElements(source, sourceTeammates, gameData),
        teammates: sourceTeammates
      }
      const characterEffects = resolveCombatActionCharacterElementalMasteryEffects(sourceEffectInput)
      const partyEquipmentEffects = resolveCombatActionPartyEquipmentElementalMasteryEffects(sourceEffectInput)
      const maximumReachableEffects = getSourceSelfMaximumReachableEquipmentEffects(
        sourceSelfMaximumEquipmentEffectsByBuildId,
        source.buildId
      )
      const sourceFinalHp = sourceFinalHpByBuildId.get(source.buildId)
      if (sourceFinalHp === undefined) throw new Error(`Missing final HP for source build ${source.buildId}`)
      const isPrimary = source.buildId === primary.buildId
      const elementalMastery =
        base.elementalMastery +
        automaticEquipmentEffects.elementalMastery +
        characterEffects.elementalMastery +
        partyEquipmentEffects.elementalMastery +
        maximumReachableEffects.elementalMastery +
        resolveFinalHpToElementalMastery(sourceFinalHp, automaticEquipmentEffects) +
        resolveFinalHpToElementalMastery(sourceFinalHp, characterEffects) +
        resolveFinalHpToElementalMastery(sourceFinalHp, partyEquipmentEffects) +
        resolveFinalHpToElementalMastery(sourceFinalHp, maximumReachableEffects) +
        (isPrimary ? getDelta(deltas, "elemental_mastery") + getBuffTotal(buffs, "elemental_mastery") : 0)
      observation?.applied(characterEffects.appliedEffects)
      observation?.applied(partyEquipmentEffects.appliedEffects)
      if (observation && [automaticEquipmentEffects, characterEffects, partyEquipmentEffects, maximumReachableEffects]
        .some(effects => effects.appliedEffects.some(effect => effect.target === "finalHpToElementalMastery"))) {
        observation.inherit(sourceFinalHpByBuildId, source.buildId)
      }
      return elementalMastery
    })
  const sourceFinalElementalMasteryByBuildId = mapSourceStatSnapshots(party, prepared.observeConstellations,
    "分享后精通", (source, observation) => {
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const shareEffects = resolveCombatActionFinalElementalMasteryShareEffects({
        constellationObserver: observation?.evaluator,
        action,
        fieldContext,
        actionOwnerBuildId: primary.buildId,
        activeEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        moonsignLevel,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: source,
        sourceFinalElementalMasteryByBuildId: preShareElementalMasteryByBuildId,
        sourceFinalHpByBuildId,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teamElements: resolvePartyElements(source, sourceTeammates, gameData),
        teammates: sourceTeammates
      })
      const preShareElementalMastery = preShareElementalMasteryByBuildId.get(source.buildId)
      if (preShareElementalMastery === undefined) {
        throw new Error(`Missing pre-share final Elemental Mastery for source build ${source.buildId}`)
      }
      observation?.applied(shareEffects.appliedEffects)
      observation?.inherit(preShareElementalMasteryByBuildId, source.buildId)
      return preShareElementalMastery + shareEffects.elementalMastery
    })
  return {
    sourceElementalMasteryBeforeShareByBuildId: preShareElementalMasteryByBuildId,
    sourceFinalElementalMasteryByBuildId
  }
}

/** Resolves each source build's defense at the explicit state captured by a source-defense conversion. */
export function resolveSourceFinalDefenseByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  buffs: readonly ExternalBuff[],
  deltas: Partial<Readonly<Record<ArtifactStat, number>>> | undefined,
  enemyCount: number,
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> | undefined,
  sourceSelfMaximumEquipmentEffectsByBuildId: ReadonlyMap<string, ResolvedCombatActionEffects>,
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation,
  sourceFinalHpByBuildId?: ReadonlyMap<string, number>,
  moonsignLevel: MoonsignLevel = resolveTeamState(primary, teammates, gameData).moonsign.level
): ReadonlyMap<string, number> {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  const finalHp = sourceFinalHpByBuildId ?? resolveSourceFinalHpByBuildId(primary, teammates, action, gameData,
    buffs, deltas, enemyCount, sourceSelfMaximumEquipmentEffectsByBuildId, fieldContext, prepared,
    undefined, activeEffectIds, activeEffectSourceBuildIds)
  return mapSourceStatSnapshots(party, prepared.observeConstellations, "防御", (source, observation) => {
      const sourceDefenseSnapshotActivationEffectIds = listSelectedSourceDefenseSnapshotActivationEffectIds({
        activeEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        primary,
        sourceBuild: source,
        teammates
      })
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const automaticEffects = prepared.get(source).automaticEffects()
      const maximumReachableEffects = getSourceSelfMaximumReachableEquipmentEffects(
        sourceSelfMaximumEquipmentEffectsByBuildId,
        source.buildId
      )
      const sourceDefenseEffects = resolveCombatActionDefenseEffects({
        constellationObserver: observation?.evaluator,
        action,
        fieldContext,
        sourceFinalHpByBuildId: finalHp,
        actionOwnerBuildId: primary.buildId,
        activeEffectIds: [
          ...new Set([
            ...activeEffectIds,
            ...sourceDefenseSnapshotActivationEffectIds
          ])
        ],
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        moonsignLevel,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: source,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teamElements: resolvePartyElements(source, sourceTeammates, gameData),
        teammates: sourceTeammates
      })
      const isPrimary = source.buildId === primary.buildId
      const defensePercent =
        automaticEffects.defensePercent +
        maximumReachableEffects.defensePercent +
        sourceDefenseEffects.defensePercent +
        (isPrimary ? getDelta(deltas, "def_percent") + getBuffTotal(buffs, "defense_percent") : 0)
      const flatDefense =
        automaticEffects.defenseFlat +
        maximumReachableEffects.defenseFlat +
        sourceDefenseEffects.defenseFlat +
        (isPrimary ? getDelta(deltas, "def") + getBuffTotal(buffs, "defense_flat") : 0)
      observation?.applied(sourceDefenseEffects.appliedEffects)
      return base.defense + base.baseDefense * defensePercent + flatDefense
    })
}

/** Resolves each configured source build's final attack before an active party effect reads that source stat. */
export function resolveSourceFinalAttackByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  buffs: readonly ExternalBuff[],
  deltas: Partial<Readonly<Record<ArtifactStat, number>>> | undefined,
  enemyCount: number,
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> | undefined,
  sourceSelfMaximumEquipmentEffectsByBuildId: ReadonlyMap<string, ResolvedCombatActionEffects>,
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation,
  sourceFinalHpByBuildId?: ReadonlyMap<string, number>,
  moonsignLevel: MoonsignLevel = resolveTeamState(primary, teammates, gameData).moonsign.level
): ReadonlyMap<string, number> {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  const finalHp = sourceFinalHpByBuildId ?? resolveSourceFinalHpByBuildId(primary, teammates, action, gameData,
    buffs, deltas, enemyCount, sourceSelfMaximumEquipmentEffectsByBuildId, fieldContext, prepared,
    undefined, activeEffectIds, activeEffectSourceBuildIds)
  // Keep complete normalized parent choices; candidate selection enforces the non-recursive attribute stage.
  // HP is already finalized, so its conversions can feed later ATK/DEF conversions without a dependency cycle.
  // ATK- or EM-derived ATK still stays in its own non-recursive stage.
  return mapSourceStatSnapshots(party, prepared.observeConstellations, "分享前攻击", (source, observation) => {
      const sourceAttackSnapshotActivationEffectIds = listSelectedSourceAttackSnapshotActivationEffectIds({
        activeEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        primary,
        sourceBuild: source,
        teammates
      })
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(source)
      const automaticEffects = prepared.get(source).automaticEffects()
      const maximumReachableEffects = getSourceSelfMaximumReachableEquipmentEffects(
        sourceSelfMaximumEquipmentEffectsByBuildId,
        source.buildId
      )
      const sourceAttackEffects = resolveCombatActionAttackEffects({
        constellationObserver: observation?.evaluator,
        action,
        sourceFinalHpByBuildId: finalHp,
        fieldContext,
        actionOwnerBuildId: primary.buildId,
        activeEffectIds: [...new Set([
          ...activeEffectIds, ...sourceAttackSnapshotActivationEffectIds
        ])],
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        moonsignLevel,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: source,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teammates: sourceTeammates
      })
      const isPrimary = source.buildId === primary.buildId
      const attackPercent =
        automaticEffects.attackPercent +
        maximumReachableEffects.attackPercent +
        sourceAttackEffects.attackPercent +
        (isPrimary ? getDelta(deltas, "atk_percent") + getBuffTotal(buffs, "attack_percent") : 0)
      const flatAttack =
        automaticEffects.flatAttack +
        maximumReachableEffects.flatAttack +
        sourceAttackEffects.flatAttack +
        (isPrimary ? getDelta(deltas, "atk") + getBuffTotal(buffs, "attack_flat") : 0)
      const baseAttackFlat =
        automaticEffects.baseAttackFlat +
        maximumReachableEffects.baseAttackFlat +
        sourceAttackEffects.baseAttackFlat
      observation?.applied(sourceAttackEffects.appliedEffects)
      return base.attack +
          base.baseAttack * attackPercent +
          flatAttack +
          baseAttackFlat * (1 + base.attackPercent + attackPercent)
    })
}

/** Resolves one non-recursive ATK-sharing stage on top of the stable pre-share source snapshots. */
export function resolveSourceAttackAfterShareByBuildId(
  primary: CharacterBuild,
  teammates: readonly CharacterBuild[],
  action: CombatActionMetadata,
  gameData: GameDataRepository,
  enemyCount: number,
  activeEffectIds: readonly string[],
  activeEffectSourceBuildIds: Readonly<Record<string, string>> | undefined,
  sourceFinalAttackByBuildId: ReadonlyMap<string, number>,
  fieldContext: FieldContext = resolveFieldContext(action, primary, teammates),
  preparation?: SourcePreparation,
  moonsignLevel: MoonsignLevel = resolveTeamState(primary, teammates, gameData).moonsign.level
): ReadonlyMap<string, number> {
  const prepared = preparation ?? prepareSources(primary, teammates, action, gameData, enemyCount, fieldContext)
  const { party, teamUniqueElementCount } = prepared
  const afterShareCandidates = listCombatActionEffectsForSources(party.map(build => ({
    characterId: build.characterId, weaponId: build.weapon.weaponId,
    artifactSetIds: Object.keys(getArtifactSetCounts(build))
  }))).filter((effect) =>
    effect.target === "flatAttack" &&
    ((effect.value.kind === "source_final_attack" && effect.value.sourceAttackSnapshot !== "after_share") ||
      (effect.statResolutionStage === "post_source_attack_share" &&
        ["fixed", "talent_parameter", "refinement_table"].includes(effect.value.kind)))
  )
  if (afterShareCandidates.length === 0) return sourceFinalAttackByBuildId
  return mapSourceStatSnapshots(party, prepared.observeConstellations, "分享后攻击", (recipient, observation) => {
      const { sourceTeammates, base, primaryElement, primaryDifferentElementTeammateCount,
        primarySameElementTeammateCount } = prepared.get(recipient)
      const effects = resolveCombatActionEffectsForCandidates({
        constellationObserver: observation?.evaluator,
        action,
        actionOwnerBuildId: primary.buildId,
        fieldContext,
        activeEffectIds,
        ...(activeEffectSourceBuildIds === undefined ? {} : { activeEffectSourceBuildIds }),
        baseEnergyRecharge: base.energyRecharge,
        enemyCount,
        gameData,
        moonsignLevel,
        ...(primaryElement === null ? {} : { primaryElement }),
        primary: recipient,
        sourceFinalAttackByBuildId,
        ...(primaryDifferentElementTeammateCount === null
          ? {}
          : { primaryDifferentElementTeammateCount }),
        ...(primarySameElementTeammateCount === null ? {} : { primarySameElementTeammateCount }),
        ...(teamUniqueElementCount === null ? {} : { teamUniqueElementCount }),
        teamElements: resolvePartyElements(recipient, sourceTeammates, gameData),
        teammates: sourceTeammates
      }, afterShareCandidates)
      const beforeShareAttack = sourceFinalAttackByBuildId.get(recipient.buildId)
      if (beforeShareAttack === undefined) {
        throw new Error(`Missing pre-share final attack for source build ${recipient.buildId}`)
      }
      observation?.applied(effects.appliedEffects)
      observation?.inherit(sourceFinalAttackByBuildId, recipient.buildId)
      return beforeShareAttack + effects.flatAttack
    })
}

/** Resolves final source stats consumed by party effects before evaluating the selected recipient action. */
export function resolveScenarioSourceStatMaps(input: {
  readonly constellationObserver?: ConstellationEffectObserver | undefined
  readonly resolvedActionParameters?: ReadonlyMap<string, number>
  readonly fieldContext?: FieldContext
  readonly action: CombatActionMetadata
  readonly activeEffectIds: readonly string[]
  readonly activeEffectSourceBuildIds?: Readonly<Record<string, string>>
  readonly artifactStatDeltas?: Partial<Readonly<Record<ArtifactStat, number>>>
  readonly buffs: readonly ExternalBuff[]
  readonly enemyCount: number
  readonly gameData: GameDataRepository
  readonly moonsignLevel?: MoonsignLevel
  readonly primary: CharacterBuild
  readonly teammates: readonly CharacterBuild[]
}, prepared?: SourcePreparation): {
  readonly sourcePanelCritRateByBuildId: ReadonlyMap<string, number>
  readonly sourceAttackAfterShareByBuildId: ReadonlyMap<string, number>
  readonly sourceFinalAttackByBuildId: ReadonlyMap<string, number>
  readonly sourceFinalDefenseByBuildId: ReadonlyMap<string, number>
  readonly sourceFinalElementalMasteryByBuildId: ReadonlyMap<string, number>
  readonly sourceElementalMasteryBeforeShareByBuildId: ReadonlyMap<string, number>
  readonly sourceFinalHpByBuildId: ReadonlyMap<string, number>
} {
  const fieldContext = input.fieldContext ?? resolveFieldContext(input.action, input.primary, input.teammates)
  const moonsignLevel = input.moonsignLevel ?? resolveTeamState(input.primary, input.teammates, input.gameData).moonsign.level
  const originalPreparation = prepared ?? prepareSources(input.primary, input.teammates, input.action, input.gameData, input.enemyCount, fieldContext)
  const preparation = input.constellationObserver ? { ...originalPreparation, observeConstellations: true } : originalPreparation
  const sourceSelfMaximumEquipmentEffectsByBuildId = resolveSourceSelfMaximumReachableEquipmentEffectsByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.enemyCount,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds,
    fieldContext,
    preparation
  )
  const sourceFinalHpByBuildId = resolveSourceFinalHpByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.buffs,
    input.artifactStatDeltas,
    input.enemyCount,
    sourceSelfMaximumEquipmentEffectsByBuildId,
    fieldContext,
    preparation,
    input.resolvedActionParameters,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds
  )
  // Attack-derived mastery must read a complete source attack snapshot before mastery sharing starts.
  const sourceFinalAttackByBuildId = resolveSourceFinalAttackByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.buffs,
    input.artifactStatDeltas,
    input.enemyCount,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds,
    sourceSelfMaximumEquipmentEffectsByBuildId,
    fieldContext,
    preparation,
    sourceFinalHpByBuildId,
    moonsignLevel
  )
  const sourceAttackAfterShareByBuildId = resolveSourceAttackAfterShareByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.enemyCount,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds,
    sourceFinalAttackByBuildId,
    fieldContext,
    preparation,
    moonsignLevel
  )
  // DEF-derived mastery must observe the same finalized defense used by party conversions.
  const sourceFinalDefenseByBuildId = resolveSourceFinalDefenseByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.buffs,
    input.artifactStatDeltas,
    input.enemyCount,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds,
    sourceSelfMaximumEquipmentEffectsByBuildId,
    fieldContext,
    preparation,
    sourceFinalHpByBuildId,
    moonsignLevel
  )
  const {
    sourceElementalMasteryBeforeShareByBuildId,
    sourceFinalElementalMasteryByBuildId
  } = resolveSourceElementalMasterySnapshotsByBuildId(
    input.primary,
    input.teammates,
    input.action,
    input.gameData,
    input.buffs,
    input.artifactStatDeltas,
    input.enemyCount,
    input.activeEffectIds,
    input.activeEffectSourceBuildIds,
    sourceFinalHpByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalDefenseByBuildId,
    sourceSelfMaximumEquipmentEffectsByBuildId,
    fieldContext,
    preparation,
    input.resolvedActionParameters
  )
  const sourcePanelCritRateByBuildId = resolveSourcePanelCritRateByBuildId({
    ...input, fieldContext, moonsignLevel, baseEnergyRecharge: preparation.get(input.primary).base.energyRecharge,
    sourceFinalHpByBuildId, sourceFinalAttackByBuildId, sourceAttackAfterShareByBuildId,
    sourceFinalDefenseByBuildId, sourceFinalElementalMasteryByBuildId, sourceElementalMasteryBeforeShareByBuildId
  }, preparation)
  return {
    sourcePanelCritRateByBuildId,
    sourceAttackAfterShareByBuildId,
    sourceFinalAttackByBuildId,
    sourceFinalDefenseByBuildId,
    sourceFinalElementalMasteryByBuildId,
    sourceElementalMasteryBeforeShareByBuildId,
    sourceFinalHpByBuildId
  }
}
