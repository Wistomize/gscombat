import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

/** Hexerei buffs affect Fischl herself even off-field, plus the actual foreground teammate only. */
export const fischlSelfOrOnFieldRecipient: CombatEffectLifecycle = {
  kind: "any_of",
  alternatives: [
    { kind: "conditional", preparation: "qualified", retention: "while_applicable",
      trigger: { event: "none", sourceFieldPresence: "any" },
      applicability: { recipientSourceRelation: "source" },
      explanation: "宵世幻奏明确包含菲谢尔本人，不因奥兹在后台或自身属性于前台快照而移除" },
    { kind: "conditional", preparation: "qualified", retention: "while_applicable",
      trigger: { event: "none", sourceFieldPresence: "any" },
      applicability: { recipientSourceRelation: "not_source", recipientFieldPresence: "on_field" },
      explanation: "除菲谢尔本人外，只给予实际当前场上角色，不将后台角色的快照时点当作实际前台" }
  ]
}
