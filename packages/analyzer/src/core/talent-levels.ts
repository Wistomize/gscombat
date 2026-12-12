import {
  listCharacterTalentLevelConstellationBonuses, listTeamTalentLevelBonuses,
  type CombatActionMetadata, type CombatActionTalentLevelConstellationBonus,
  type CombatTalentParameterSlot
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { resolveBuildElement } from "./build-variant.js"
import type { ConstellationObserver } from "./constellation-observation.js"
import { recordTalentResolution } from "./constellation-reads.js"

export interface TalentLevelTeamContext {
  readonly constellationObserver?: Pick<ConstellationObserver, "talent"> | undefined
  readonly builds: readonly CharacterBuild[]
  readonly gameData: GameDataRepository
}

export interface ResolvedTalentLevelBonus {
  readonly constellationRank?: number
  readonly id: string
  readonly label: string
  readonly sourceBuildId: string
  readonly talentSlot: Exclude<CombatTalentParameterSlot, "passive">
  readonly value: number
  readonly kind: "constellation" | "team"
}

export interface ResolvedEffectiveTalentLevel {
  readonly configuredLevel: number
  readonly talentLevel: number
  readonly bonuses: readonly ResolvedTalentLevelBonus[]
}

/** Keeps legacy action overrides and entity-owned cumulative bonuses as one non-duplicated inventory. */
export function resolveOwnTalentLevelBonuses(
  build: CharacterBuild, action?: CombatActionMetadata
): readonly CombatActionTalentLevelConstellationBonus[] {
  const declared = action?.talentLevelConstellationBonuses ?? []
  const slotOf = (bonus: CombatActionTalentLevelConstellationBonus) => resolveOwnBonusSlot(bonus, action)
  const keys = new Set(declared.map((bonus) => `${bonus.minimumSourceConstellation}:${slotOf(bonus) ?? "none"}`))
  const element = build.variant?.kind === "traveler" ? build.variant.element : undefined
  const prefix = action?.id.split(".")[0] ?? build.characterId.toLowerCase()
  const character = listCharacterTalentLevelConstellationBonuses(build.characterId, element)
    .filter((bonus) => !keys.has(`${bonus.minimumSourceConstellation}:${bonus.talentSlot}`))
    .map((bonus) => ({
      id: `${prefix}.constellation.${bonus.minimumSourceConstellation}.${bonus.talentSlot}-talent-level`,
      label: `C${bonus.minimumSourceConstellation} · ${talentSlotLabel(bonus.talentSlot)}天赋等级 +${bonus.value}`,
      minimumSourceConstellation: bonus.minimumSourceConstellation,
      talentSlot: bonus.talentSlot,
      value: bonus.value
    }))
  return [...declared, ...character].filter((bonus) => build.constellation >= bonus.minimumSourceConstellation)
    .sort((left, right) => left.minimumSourceConstellation - right.minimumSourceConstellation || left.id.localeCompare(right.id))
}

/** Resolves configured, own-constellation and qualified team levels once, capped at fifteen. */
export function resolveEffectiveTalentLevel(input: {
  readonly build: CharacterBuild
  readonly talentSlot: CombatTalentParameterSlot
  readonly action?: CombatActionMetadata
  readonly team?: TalentLevelTeamContext
}): ResolvedEffectiveTalentLevel {
  const { build, talentSlot, action, team } = input
  if (talentSlot === "passive") return { configuredLevel: 1, talentLevel: 1, bonuses: [] }
  recordTalentResolution(build.buildId, talentSlot)
  const configuredLevel = build.talents[talentSlot]
  const ownBonuses: ResolvedTalentLevelBonus[] = resolveOwnTalentLevelBonuses(build, action)
    .filter((bonus) => resolveOwnBonusSlot(bonus, action) === talentSlot)
    .map((bonus) => ({ id: bonus.id, label: bonus.label, value: bonus.value, talentSlot,
      constellationRank: bonus.minimumSourceConstellation,
      sourceBuildId: build.buildId, kind: "constellation" }))
  const teamBonuses = resolveTeamTalentLevelBonuses(build, talentSlot, team)
  const bonuses = [...ownBonuses, ...teamBonuses]
  const resolved = { configuredLevel, talentLevel: Math.min(15, configuredLevel + bonuses.reduce((sum, bonus) => sum + bonus.value, 0)), bonuses }
  team?.constellationObserver?.talent(build.buildId, talentSlot, resolved)
  return resolved
}

/** Resolves only team qualification, avoiding an unnecessary own-constellation pass for provenance. */
export function resolveTeamTalentLevelBonuses(
  build: CharacterBuild, talentSlot: CombatTalentParameterSlot, team?: TalentLevelTeamContext
): readonly ResolvedTalentLevelBonus[] {
  if (!team || talentSlot === "passive") return []
  // Context describes the real party; a foreign source or recipient cannot borrow its team increase.
  if (!team.builds.some((member) => member.buildId === build.buildId)) return []
  const bonuses: ResolvedTalentLevelBonus[] = []
  let elements: readonly ReturnType<typeof resolveBuildElement>[] | undefined
  for (const bonus of listTeamTalentLevelBonuses()) {
    if (bonus.talentSlot !== talentSlot) continue
    const source = team.builds.find((member) => member.characterId === bonus.source.characterId &&
      member.ascension >= (bonus.source.minimumSourceAscension ?? 0) &&
      member.constellation >= (bonus.source.minimumSourceConstellation ?? 0) &&
      (bonus.source.travelerElement === undefined ||
        (member.variant?.kind === "traveler" && member.variant.element === bonus.source.travelerElement)))
    if (!source) continue
    if (bonus.recipientSourceRelation === "source" && source.buildId !== build.buildId) continue
    const condition = bonus.condition
    if (condition) {
      // No candidate source or levelled slot means no party stat/element reads at all.
      elements ??= team.builds.map((member) => resolveBuildElement(member, team.gameData))
      if (!elements.every((element) => element !== null && element !== "physical" && condition.elements.includes(element)) ||
          !(condition.requiredElements?.every((element) => elements!.includes(element)) ?? true)) continue
    }
    bonuses.push({ id: bonus.id, label: bonus.label, value: bonus.value, talentSlot,
      sourceBuildId: source.buildId, kind: "team" })
  }
  return bonuses
}

/** Lists applicable level sources for only the talent tables actually referenced by this action. */
export function resolveActionTalentLevelBonuses(
  action: CombatActionMetadata, build: CharacterBuild, team?: TalentLevelTeamContext
): readonly ResolvedTalentLevelBonus[] {
  const slots = new Set((action.parameterReferences ?? []).flatMap((reference) =>
    reference.source === "talent" && reference.talentSlot !== "passive" ? [reference.talentSlot] : []))
  const declaredIds = new Set(action.talentLevelConstellationBonuses?.map((bonus) => bonus.id))
  const own = resolveOwnTalentLevelBonuses(build, action)
    .filter((bonus) => {
      const slot = resolveOwnBonusSlot(bonus, action)
      return declaredIds.has(bonus.id) || (slot !== undefined && slot !== "passive" && slots.has(slot))
    })
    .flatMap((bonus): ResolvedTalentLevelBonus[] => {
      const talentSlot = resolveOwnBonusSlot(bonus, action)
      return talentSlot === undefined || talentSlot === "passive" ? [] : [{ id: bonus.id, label: bonus.label, value: bonus.value,
        talentSlot, sourceBuildId: build.buildId, kind: "constellation" }]
    })
  const teamBonuses = [...slots].flatMap((talentSlot) => resolveTeamTalentLevelBonuses(build, talentSlot, team))
  return [...own, ...teamBonuses]
}

function resolveOwnBonusSlot(
  bonus: CombatActionTalentLevelConstellationBonus, action?: CombatActionMetadata
): CombatTalentParameterSlot | undefined {
  if (bonus.talentSlot) return bonus.talentSlot
  const slot = action?.talentSlot
  return slot === "normal" || slot === "skill" || slot === "burst" ? slot : undefined
}

function talentSlotLabel(slot: CombatTalentParameterSlot): string {
  return slot === "normal" ? "普通攻击" : slot === "skill" ? "元素战技" : slot === "burst" ? "元素爆发" : "固有天赋"
}
