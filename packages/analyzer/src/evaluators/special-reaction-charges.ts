import { getCombatActionEffectDefinition } from "@gscombat/content"
import type { ResolvedCombatActionEffects } from "../effects/types.js"

/** Splits only at Fpost charge boundaries; counts matching hits, never estimates casts or recharges. */
export function consumeSpecialReactionFlatAdditions(
  effects: ResolvedCombatActionEffects, hitCount: number, used: Map<string, number>
): readonly { readonly effects: ResolvedCombatActionEffects; readonly hitCount: number }[] {
  const limited = effects.appliedEffects.flatMap(effect => {
    const definition = getCombatActionEffectDefinition(effect.id)
    const limit = definition && "specialReactionFlatDamageHitLimit" in definition
      ? definition.specialReactionFlatDamageHitLimit : undefined
    return limit === undefined ? [] : [{ effect, key: `${effect.id}:${effect.sourceId}`, limit }]
  })
  if (limited.length === 0) return [{ effects, hitCount }]
  const boundaries = [...new Set([0, hitCount, ...limited.map(({ key, limit }) =>
    Math.max(0, Math.min(hitCount, limit - (used.get(key) ?? 0))))])].sort((a, b) => a - b)
  const segments = boundaries.slice(0, -1).map((start, index) => {
    const exhausted = limited.filter(({ key, limit }) => (used.get(key) ?? 0) + start >= limit)
    const excluded = new Set(exhausted.map(({ effect }) => effect))
    return { hitCount: boundaries[index + 1]! - start, effects: exhausted.length === 0 ? effects : {
      ...effects,
      appliedEffects: effects.appliedEffects.filter(effect => !excluded.has(effect)),
      specialReactionFlatDamageAddition: effects.specialReactionFlatDamageAddition -
        exhausted.reduce((total, { effect }) => total + effect.value, 0)
    } }
  })
  for (const { key, limit } of limited) used.set(key, Math.min(limit, (used.get(key) ?? 0) + hitCount))
  return segments
}
