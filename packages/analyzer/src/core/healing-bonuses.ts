import { getCharacterCombatDefinition, listHealingEquipmentEffects, resolveHealingEquipmentEffectValue } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { resolveCoreCombatStats } from "./base-stats.js"

/** Resolves static kit and weapon outgoing healing without duplicating artifact bonuses already in the panel. */
export function resolveSourceHealingBonuses(build: CharacterBuild): readonly { readonly label: string; readonly value: number }[] {
  const kit = (getCharacterCombatDefinition(build.characterId)?.sourceHealingBonuses ?? [])
    .filter((bonus) => build.ascension >= (bonus.minimumSourceAscension ?? 0))
  const weapon = listHealingEquipmentEffects().flatMap((effect) =>
    effect.source.kind === "weapon" && effect.source.weaponId === build.weapon.weaponId
      ? [{ label: effect.label, value: resolveHealingEquipmentEffectValue(effect, build.weapon.refinement) }] : [])
  return [...kit, ...weapon]
}

/** Supplies one canonical outgoing-healing stat for coefficient conversions, never recipient incoming healing. */
export function resolveSourceOutgoingHealingBonus(build: CharacterBuild, gameData: GameDataRepository): number {
  return resolveCoreCombatStats(build, gameData).healingBonus +
    resolveSourceHealingBonuses(build).reduce((sum, bonus) => sum + bonus.value, 0)
}
