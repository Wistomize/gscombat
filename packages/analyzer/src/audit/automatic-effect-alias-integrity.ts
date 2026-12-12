import { listCombatActionEffects, listCombatElementOverrideEffects, type CharacterCombatCoverage } from "@gscombat/content"

import type { CombatRegistryIntegrityIssue } from "./types.js"

/** Checks explicit discard-only aliases without allowing them to mask any current state or effect. */
export function validateLegacyAutomaticEffectIds(
  registry: readonly CharacterCombatCoverage[],
  issues: CombatRegistryIntegrityIssue[]
): void {
  const activeStateIds = new Set([
    ...[...listCombatActionEffects(), ...listCombatElementOverrideEffects()].flatMap((effect) =>
      [effect.id, ...(effect.requiredActiveEffectIds ?? [])]),
    ...registry.flatMap((coverage) => [
      ...(coverage.scenarioEffectOptions ?? []).map((option) => option.id),
      ...[...(coverage.actionEffects ?? []), ...(coverage.effects ?? [])].flatMap((effect) =>
        [effect.id, ...(effect.requiredActiveEffectIds ?? [])])
    ])
  ])
  const owners = new Map<string, string>()
  for (const coverage of registry) for (const action of coverage.actions) {
    const seen = new Set<string>()
    for (const id of action.legacyAutomaticEffectIds ?? []) {
      const owner = owners.get(id)
      if (!id.trim() || seen.has(id) || activeStateIds.has(id) ||
        (owner !== undefined && owner !== coverage.characterId)) {
        issues.push({ characterId: coverage.characterId, actionId: action.id, effectId: id,
          code: "invalid-legacy-automatic-effect-id",
          message: `Legacy automatic effect ${id} must be non-empty, unique within its action, owned by one character and absent from all active states` })
      }
      seen.add(id)
      owners.set(id, coverage.characterId)
    }
  }
}
