import { projectCombatConstellations } from "../../../combat/constellations.js"
import { declareSkillCastCapability } from "../../../combat/capabilities.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

export const travelerElectroConstellations = [
  rank("electro", 1, [{ id: "traveler.electro.c1.amulets", status: "implemented",
    summary: "丰穰勾玉生成上限由两枚增加到三枚。",
    evidence: ["2026-11-01用户确认：突破一且其他已知真实前台拾齐三枚，装备施放机会按固定减冷却4.5秒准备；替代两枚的3秒，不相加，不合计回能或伤害。"],
    execution: { capabilities: [{
      ...declareSkillCastCapability("traveler.electro.constellation.1.spring_thunder", 5, { cooldownReductionSeconds: 4.5 }),
      label: "丰穰的春雷 · 其他真实前台拾齐三枚勾玉，雷影剑固定减冷却4.5秒",
      minimumSourceAscension: 1, minimumSourceConstellation: 1,
      sourceFieldPresence: "off_field", onFieldSourceRelation: "not_source", travelerElement: "electro"
    }] }
  }]),
  rank("electro", 2, [{ id: "traveler.electro.c2.electro-resistance", status: "implemented",
    summary: "默认此前威光落雷已命中，8秒窗口内敌人雷抗降低15%，前后台共用；不追溯当前Q初始施放伤害。",
    evidence: ["2026-11-01用户确认自动准备减抗，但排除Q初段，不增加开关。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.electro.constellation.2.electro.resistance_shred",
      label: "震怒的苍雷 · C2 威光落雷命中已准备，敌人雷元素抗性降低15%（不含Q初段）",
      source: { kind: "character", characterId: "Traveler", travelerElement: "electro", minimumSourceConstellation: 2 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "默认此前威光落雷已命中且8秒减抗窗口仍在；不要求来源或受益角色当前在前台。" },
      target: "enemyResistanceReduction", targetFilter: { elements: ["electro"],
        excludedActionIds: ["traveler.electro.burst.bellowing_thunder.cast_hit"] },
      value: { kind: "fixed", value: 0.15 }
    }] }
  }]),
  level("electro", 3, "burst"),
  rank("electro", 4, [{ id: "traveler.electro.c4.low-energy-restoration", status: "out_of_scope",
    summary: "拾取者能量低于35%时，勾玉恢复能量提高100%。", reason: "仅改变直接回能，不提高充能效率或单次伤害。" }]),
  level("electro", 5, "skill"),
  rank("electro", 6, [{ id: "traveler.electro.c6.third-thunder", status: "unimplemented",
    summary: "每两次威光落雷后的下一次造成原本200%伤害并额外回1能量。",
    reason: "2026-11-01用户确认暂不新增威光落雷指标，明确未计入；不能给现有Q初段翻倍，也不合计整轮落雷或回能。" }])
]

export const travelerElectroConstellationProjection = projectCombatConstellations(travelerElectroConstellations)
