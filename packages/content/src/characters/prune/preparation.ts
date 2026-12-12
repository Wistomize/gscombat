import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

/** The converted hammer requires Prune's own reaction, not merely somebody else's Anemo damage. */
export const pruneRallyPreparation: CombatEffectLifecycle = {
  kind: "any_of", alternatives: (["swirl", "stellar_swirl"] as const).map(reactionFamily =>
    prepareWeaponEffect({ kind: "reaction_trigger", reactionFamily, provider: "source", recipient: "source" },
      "本人可触发扩散/星扩散，默认转化锤已命中且振铃鼓舞仍在5秒窗口"))
}

/** Composes existing typed queries without moving another actor into the actual foreground. */
export function preparePruneRallyReaction(requirement: CombatCapabilityRequirement): CombatEffectLifecycle {
  return { kind: "all_of", alternatives: [pruneRallyPreparation, {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "any", capability: requirement },
    explanation: "其他受鼓舞角色实际具备所需反应能力，默认此前已触发且仍在5秒窗口"
  }] }
}
