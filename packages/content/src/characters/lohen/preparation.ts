import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"

/** Tests the same actual teammate's Cryo-related reaction, never combining two actors' qualifications. */
export function lohenCryoTeammatePreparation(provider: "party" | "recipient"): CombatEffectLifecycle {
  const capability: CombatCapabilityRequirement = {
    kind: "reaction_trigger", reactionFamily: "any", reactionElements: ["cryo"],
    provider, recipient: provider === "party" ? "source" : "recipient", excludeSourceProvider: true
  }
  return { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "on_field", capability },
    explanation: "默认奇谋期间合格队友此前已触发冰相关反应，8秒增益仍在；仅实际触发者与洛恩受益，退场保留。" }
}
