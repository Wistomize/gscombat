import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

export const durinFormEffectIds = {
  white: "durin.burst.form.white_flame_dragon",
  dark: "durin.burst.form.dark_decay_dragon"
} as const

export const durinReactionElements = ["anemo", "cryo", "dendro", "electro", "geo", "hydro"] as const
export type DurinReactionElement = typeof durinReactionElements[number]
export const durinElementLabels = { anemo: "风", cryo: "冰", dendro: "草", electro: "雷", geo: "岩", hydro: "水", pyro: "火" } as const

/** One explicit source-owned form, independent of the selected action and actual foreground. */
export const durinFormEffects: readonly CombatActionEffect[] = (["white", "dark"] as const).map(form => ({
  activation: "active", selectionMode: "required",
  exclusivity: { group: "durin-light-spirit-manifestation", variant: form === "white" ? "white-flame-dragon" : "dark-decay-dragon" },
  id: durinFormEffectIds[form], label: `杜林力量形态 · ${form === "white" ? "白焰之龙" : "黑蚀之龙"}`,
  source: { characterId: "Durin", kind: "character" },
  // A form grants no stat by itself; all dependent effects share this mutually exclusive selection.
  target: "damageBonus", value: { kind: "fixed", value: 0 }
}))

/** Only a real Pyro reaction pair prepares a bonus; the other element must have its own hit capability. */
export function prepareDurinPyroReaction(elements: readonly DurinReactionElement[]): CombatEffectLifecycle {
  return { kind: "any_of", alternatives: elements.map(element => ({
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "any", capability: {
      kind: "reaction_trigger", reactionFamily: "any", provider: "party", recipient: "source",
      elements: [element], counterpartElements: ["pyro"]
    } },
    explanation: `队伍具备火与${durinElementLabels[element]}的实际反应能力，默认此前已触发且仍在6秒增益窗口；前后台保留。`
  })) }
}
