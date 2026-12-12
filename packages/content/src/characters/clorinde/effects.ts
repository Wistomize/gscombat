import type { CombatActionEffect } from "../../combat/types.js"

/** Uses the shared final-attack conversion and replacement priority for A1 or its upgraded C2. */
export function clorindeDarkShatteringFlameEffect(constellation: 0 | 2): CombatActionEffect {
  return {
    activation: "automatic",
    id: constellation === 2 ? "clorinde.constellation.2.dark_shattering_flame.base_damage" : "clorinde.passive.dark_shattering_flame.base_damage",
    label: constellation === 2 ? "直面长夜之危 · C2替换破夜的明焰（90%最终攻击，上限2700）" : "破夜的明焰 · 满三层（60%最终攻击，上限1800）",
    exclusivity: { group: "clorinde-dark-shattering-flame", variant: constellation === 2 ? "c2" : "a1", automaticPriority: constellation },
    lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
        kind: "reaction_trigger", reactionFamily: "any", elements: ["electro"], provider: "party", recipient: "source"
      } }, explanation: "队伍具备雷元素相关反应能力时默认此前已触发三次、15秒窗口已准备；C2替换A1而不叠加，按实际最终攻击及各自上限计算。" },
    source: { characterId: "Clorinde", kind: "character", minimumSourceAscension: 1,
      ...(constellation === 2 ? { minimumSourceConstellation: 2 } : {}) },
    target: "baseDamageFlat",
    targetFilter: { recipientSourceRelation: "source", elements: ["electro"], talentSlots: ["normal", "burst"] },
    value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
      multiplier: constellation === 2 ? { kind: "fixed", value: 0.9 } : { kind: "talent_parameter", multiplier: 3,
        parameter: { id: "dark-shattering-flame-per-stack", source: "talent", talentSlot: "passive", groupId: "passive1", parameterIndex: 2 } },
      maximumValue: constellation === 2 ? { kind: "fixed", value: 2700 } : { kind: "talent_parameter",
        parameter: { id: "dark-shattering-flame-cap", source: "talent", talentSlot: "passive", groupId: "passive1", parameterIndex: 1 } }
    }
  }
}
