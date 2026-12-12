import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

/** Reviewed full-stack preparation shared by A4 and C6, without simulating prior reaction frequency. */
export const varkaAzureFangPreparation: CombatEffectLifecycle = {
  kind: "any_of",
  alternatives: (["swirl", "stellar_swirl"] as const).map(reactionFamily => ({
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
      kind: "reaction_trigger", provider: "source", recipient: "source", reactionFamily
    } },
    explanation: "按已确认口径：本人具备扩散／星扩散能力时默认苍牙之誓四层、8秒窗口仍在；不凭装备满特效或队友身份跳过资格。"
  }))
}
