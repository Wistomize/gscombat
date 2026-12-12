import { projectCombatConstellations } from "../../../combat/constellations.js"
import type { CombatActionEffect } from "../../../combat/types.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

const absorbedElementEffects: readonly CombatActionEffect[] = ([
  { element: "pyro", label: "火元素" }, { element: "hydro", label: "水元素" },
  { element: "electro", label: "雷元素" }, { element: "cryo", label: "冰元素" }
] as const).flatMap(({ element, label }): CombatActionEffect[] => [
  {
    activation: "active", id: `traveler.anemo.constellation.6.absorption.${element}`,
    label: `风息激荡转化元素 · ${label}`,
    exclusivity: { group: "traveler.anemo.gust_surge.absorption", variant: element,
      autoSelection: "only_eligible_variant" },
    selectionMode: "required",
    lifecycle: {
      kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "damage_hit", provider: "party", recipient: "source", elements: [element]
      } },
      explanation: "默认Q已命中；按队伍元素攻击能力准备转化，唯一元素自动、多种单选，不从当前伤害元素反推转化。"
    },
    source: { kind: "character", characterId: "Traveler", travelerElement: "anemo", minimumSourceConstellation: 6 },
    // This party-wide choice is independent of the current action; its zero value grants no mastery.
    target: "elementalMastery", value: { kind: "fixed", value: 0 }
  },
  {
    activation: "automatic", id: `traveler.anemo.constellation.6.absorbed_${element}.resistance_shred`,
    label: `纠缠的信风 · C6 风息激荡转化${label}，敌人${label}抗性降低20%`,
    requiredActiveEffectIds: [`traveler.anemo.constellation.6.absorption.${element}`],
    source: { kind: "character", characterId: "Traveler", travelerElement: "anemo", minimumSourceConstellation: 6 },
    target: "enemyResistanceReduction", targetFilter: { elements: [element] }, value: { kind: "fixed", value: 0.2 }
  }
])

export const travelerAnemoConstellations = [
  rank("anemo", 1, [{ id: "traveler.anemo.c1.pull", status: "out_of_scope",
    summary: "风涡剑牵引周围5米内的敌人与物体。", reason: "聚怪和空间位置不折算为现有初始爆风单次伤害。" }]),
  rank("anemo", 2, [{ id: "traveler.anemo.c2.energy-recharge", status: "implemented",
    summary: "本人元素充能效率提高16%，前后台均保留，仅风元素形态。",
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.anemo.constellation.2.energy_recharge",
      label: "革新的旋风 · C2 元素充能效率提高16%",
      source: { kind: "character", characterId: "Traveler", travelerElement: "anemo", minimumSourceConstellation: 2 },
      target: "energyRecharge", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.16 }
    }] }
  }]),
  level("anemo", 3, "burst"),
  rank("anemo", 4, [{ id: "traveler.anemo.c4.damage-reduction", status: "out_of_scope",
    summary: "风涡剑持续期间受到伤害降低10%。", reason: "不新增承伤指标，不把减伤转为输出增伤。" }]),
  level("anemo", 5, "skill"),
  rank("anemo", 6, [{ id: "traveler.anemo.c6.resistance", status: "implemented",
    summary: "默认Q已命中，敌人风抗降低20%；队伍唯一可转化元素自动准备，多种元素手选其一，另降低对应抗性20%。",
    evidence: ["2026-11-01用户确认：转化保持单一，唯一元素直接自动，不需要未转化选项；敌方减抗供前后台伤害共用。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.anemo.constellation.6.anemo.resistance_shred",
      label: "纠缠的信风 · C6 风息激荡命中已准备，敌人风元素抗性降低20%",
      source: { kind: "character", characterId: "Traveler", travelerElement: "anemo", minimumSourceConstellation: 6 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "默认风息激荡及命中已准备；敌方减抗不要求来源或受益角色当前在前台。" },
      target: "enemyResistanceReduction", targetFilter: { elements: ["anemo"] }, value: { kind: "fixed", value: 0.2 }
    }, ...absorbedElementEffects] }
  }])
]

export const travelerAnemoConstellationProjection = projectCombatConstellations(travelerAnemoConstellations)
