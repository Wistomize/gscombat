import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yoimiya.json"
const extraArrowActionId = "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction"

/** Owns cumulative ranks with reviewed critical-hit preparation and an independent expected-arrow metric. */
export const yoimiyaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Yoimiya", rank: 1 }, clauses: [
    { id: "yoimiya.c1.aurous-blaze-duration",
      summary: "琉金云间草的琉金火光持续时间延长4秒。",
      status: "out_of_scope", evidence: [`${source}#c1`],
      reason: "当前指标不模拟琉金火光持续期、转移或循环爆炸次数；延长持续时间不折算成单次伤害倍率。"
    },
    { id: "yoimiya.c1.marked-enemy-defeated-attack",
      summary: "自身琉金火光影响的敌人在持续期间被击败后，宵宫攻击力提高20%，持续20秒。",
      status: "implemented", evidence: [`${source}#c1`, "保留既有默认关闭的击杀后手选状态，仅本人获得攻击力。"],
      execution: { actionEffects: [{
        activation: "active",
        id: "yoimiya.constellation.1.agate_ryukin.aurous_blaze_enemy_defeated.attack_percent",
        label: "赤玉琉金 · C1 宵宫自己的琉金火光影响敌人被击败后（攻击力提高20%，20秒）",
        source: { characterId: "Yoimiya", kind: "character", minimumSourceConstellation: 1 },
        target: "attackPercent",
        targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.2 }
      }] }
    }
  ] },
  { source: { characterId: "Yoimiya", rank: 2 }, clauses: [{ id: "yoimiya.c2.pyro-critical-damage-bonus",
    summary: "自身火元素伤害暴击后的6秒内，宵宫获得25%火元素伤害加成；后台同样能够触发。",
    status: "implemented", evidence: [`${source}#c2`,
      "用户确认此前自身火伤已暴击、6秒增益窗口自动准备；原文允许后台触发，仍只提高宵宫本人火伤。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "yoimiya.constellation.2.a_procession_of_jewels.pyro_critical_hit.pyro_damage_bonus",
      label: "万灯送火 · C2 火元素伤害暴击后火元素伤害加成（25%，6秒）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "any",
          capability: { kind: "damage_hit", provider: "source", recipient: "source", elements: ["pyro"] } },
        explanation: "默认此前宵宫自己的火元素伤害已暴击，当前处于6秒增益窗口；前后台均可触发及保留，不把当前命中强制判为暴击，不给队友火伤。"
      },
      source: { characterId: "Yoimiya", kind: "character", minimumSourceConstellation: 2 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.25 }
    }] }
  }] },
  { source: { characterId: "Yoimiya", rank: 3 }, clauses: [{ id: "yoimiya.c3.skill-level",
    summary: "焰硝庭火舞等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Yoimiya", rank: 4 }, clauses: [{ id: "yoimiya.c4.aurous-blaze-skill-cooldown",
    summary: "自身琉金火光每次发生爆炸时，焰硝庭火舞的冷却时间减少1.2秒。",
    status: "unimplemented", evidence: [`${source}#c4`, "用户确认本批暂不计入按爆炸次数减少冷却的收益，明确保留缺项。"],
    reason: "按用户决定暂不计入：尚未建模由其他角色攻击触发的标记爆炸次数及其减冷却时点，装备施放机会未计入此收益；不能用固定冷却倍率或无条件额外一次战技近似。"
  }] },
  { source: { characterId: "Yoimiya", rank: 5 }, clauses: [{ id: "yoimiya.c5.burst-level",
    summary: "琉金云间草等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Yoimiya", rank: 6 }, clauses: [{ id: "yoimiya.c6.expected-blazing-arrow",
    summary: "焰硝庭火舞期间主动普攻有50%概率追加一枚造成原本60%伤害的炽焰箭，视为普通攻击伤害。",
    status: "implemented", evidence: [`${source}#c6`,
      "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Yoimiya/index.tsx",
      "保留现有第五段独立无反应期望指标及0.5概率、0.6倍率；不合入主箭，不继承主箭蒸发或融化假设，不扩充循环命中数。"
    ],
    execution: { references: [
      { kind: "scenario_parameter", actionId: extraArrowActionId, parameterId: "c6-naganohara-meteor-swarm-ready",
        field: "rangeBySourceConstellation", index: 0 },
      { kind: "event", actionId: extraArrowActionId, eventId: "c6-niwabi-fire-dance-fifth-hit-blazing-arrow" },
      { kind: "metric", metricId: extraArrowActionId }
    ] }
  }] }
]

export const yoimiyaConstellationProjection = projectCombatConstellations(yoimiyaConstellations)
