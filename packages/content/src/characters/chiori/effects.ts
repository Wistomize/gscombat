import type { CombatActionEffect } from "../../combat/types.js"

/** A4 and C1's alternative share one exclusive effect; only their preparation proof differs. */
export function chioriBrocadedCollarEffect(constellation: 0 | 1): CombatActionEffect {
  return {
    activation: "automatic",
    id: constellation === 1 ? "chiori.constellation.1.brocaded_collar.geo_damage" : "chiori.passive.brocaded_collar.geo_damage",
    label: constellation === 1 ? "正绢六通 · C1 其他岩队友触发锦上添花（20%岩伤）" : "锦上添花 · 岩创造物已生成（20%岩伤）",
    source: { characterId: "Chiori", kind: "character", minimumSourceAscension: 4,
      ...(constellation === 1 ? { minimumSourceConstellation: 1 } : {}) },
    exclusivity: { group: "chiori-brocaded-collar", variant: constellation === 1 ? "c1" : "construct",
      automaticPriority: constellation },
    lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: constellation === 1 ? { event: "skill_cast", sourceFieldPresence: "on_field" } : {
        event: "capability", sourceFieldPresence: "any",
        capability: { kind: "geo_construct", provider: "party", recipient: "source" }
      },
      explanation: "默认合格触发已准备、处于20秒窗口，来源退场保留；C1替代触发不与创造物触发重复，未突破四不生效。" },
    ...(constellation === 1 ? { condition: { kind: "team_element_count", elements: ["geo"], minimum: 2 } } as const : {}),
    target: "damageBonus", targetFilter: { recipientSourceRelation: "source", elements: ["geo"] },
    value: { kind: "talent_parameter", parameter: { id: "brocaded-collar", source: "talent",
      groupId: "passive2", parameterIndex: 0, talentSlot: "passive" } }
  }
}
