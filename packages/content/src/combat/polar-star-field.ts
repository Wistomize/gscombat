import type { CombatEffectLifecycle } from "./capabilities.js"
import { prepareWeaponEffect } from "./weapon-preparation.js"

/** A prepared beacon can create the field without satisfying an elemental reaction trigger. */
export function polarStarField(present = true): CombatEffectLifecycle {
  return { kind: present ? "any_of" : "all_of", alternatives: [
    prepareWeaponEffect({ kind: "polar_star_field", provider: "party", recipient: "source", present },
      "信标可以独立准备极星辉域"),
    prepareWeaponEffect({ kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party",
      recipient: "source", present }, "队伍具备实际星超导反应条件")
  ] }
}
