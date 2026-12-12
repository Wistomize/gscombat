import { afterSkillUntilExit } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { ifaRescueEffectIds, ifaRescuePointBonuses } from "./constellations.js"

/** Rescue Essentials is one bounded resource conversion consumed by the appropriate reaction multiplier. */
export const ifaRescueEffects: readonly CombatActionEffect[] = [
  { id: ifaRescueEffectIds[0], target: "reactionDamageBonus" as const,
    targetFilter: { reactionKinds: ["swirl", "electro_charged"] as const }, multiplier: 0.015,
    label: "场中医者视野 · 救援要义：扩散/感电反应增伤" },
  { id: ifaRescueEffectIds[1], target: "specialReactionDamageBonus" as const,
    targetFilter: { specialReactionKinds: ["lunar_charged"] as const }, multiplier: 0.002,
    label: "场中医者视野 · 救援要义：月感电反应增伤" },
  { id: ifaRescueEffectIds[2], target: "specialReactionDamageBonus" as const,
    targetFilter: { specialReactionKinds: ["stellar_swirl"] as const }, multiplier: 0.0024,
    label: "场中医者视野 · 救援要义：星扩散反应增伤" }
].map(({ multiplier, ...effect }) => ({ ...effect, activation: "automatic", requiresSourceOnField: true,
  lifecycle: afterSkillUntilExit("伊法本人前台已施放E并处于夜魂加持；退场即清除救援要义，不能靠任意贡献者的前台身份续存。"),
  source: { characterId: "Ifa", kind: "character", minimumSourceAscension: 1 },
  value: { kind: "party_nightsoul_points", maximumPoints: 150, multiplier: { kind: "fixed", value: multiplier },
    constellationPointBonuses: ifaRescuePointBonuses }
}))
