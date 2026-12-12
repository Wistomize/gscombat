import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

/** 两层星赴险域共用辉映资格，保留给真实前台的印记，不把来源切为前台。 */
export const alyoshaStellarFrontierLifecycle: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "any", capability: {
    kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source"
  } },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "队伍可达辉映星超导时默认印记已激活，星赴险域只给真实前台；来源退场仍保留，未知前台不分配。"
}
