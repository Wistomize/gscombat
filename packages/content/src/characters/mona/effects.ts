import type { CombatActionEffect, CombatActionEffectTargetFilter } from "../../combat/types.js"

export const monaOmenEffectId = "mona.burst.stellaris_phantasm.omen.damage_bonus"
export const monaC1BackgroundTriggerOptionId = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
export const monaC4OmenEffectId = "mona.constellation.4.prophecy_of_oblivion.omen_target.crit_rate"

const c1Families: readonly {
  readonly id: string
  readonly label: string
  readonly target: "reactionDamageBonus" | "amplifyingReactionBonus" | "specialReactionDamageBonus"
  readonly targetFilter: CombatActionEffectTargetFilter
}[] = [
  { id: "electro_charged", label: "感电", target: "reactionDamageBonus", targetFilter: { reactionKinds: ["electro_charged"] } },
  { id: "hydro_swirl", label: "水元素扩散", target: "reactionDamageBonus", targetFilter: { reactionKinds: ["swirl"], elements: ["hydro"] } },
  { id: "vaporize", label: "蒸发", target: "amplifyingReactionBonus",
    targetFilter: { amplifyingReactionKinds: ["vaporize_forward", "vaporize_reverse"] } },
  { id: "lunar_charged_crystallize", label: "月感电、月结晶", target: "specialReactionDamageBonus",
    targetFilter: { specialReactionKinds: ["lunar_charged", "lunar_crystallize"] } }
]

/** One reviewed trigger-state option derives all relevant reaction families; it never infers the triggerer's presence. */
export function monaC1ReactionEffects(backgroundIncrement: boolean): readonly CombatActionEffect[] {
  return c1Families.map((family) => ({
    activation: "active",
    id: `mona.constellation.1.prophecy_of_submersion.${family.id}.${backgroundIncrement ? "background_increment" : "reaction_bonus"}`,
    label: `沉没的预言 · C1 ${family.label}${backgroundIncrement ? "后台触发额外提高9%（合计24%）" : "伤害提高15%"}`,
    requiredActiveEffectIds: backgroundIncrement
      ? [monaOmenEffectId, monaC1BackgroundTriggerOptionId] : [monaOmenEffectId],
    source: { characterId: "Mona", kind: "character", minimumSourceConstellation: 1 },
    target: family.target, targetFilter: family.targetFilter,
    value: { kind: "fixed", value: backgroundIncrement ? 0.09 : 0.15 }
  }))
}
