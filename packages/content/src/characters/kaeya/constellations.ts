import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kaeya.json"
const icicleActionId = "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle"

/** Owns six cumulative ranks without multiplying a single icicle by burst duration. */
export const kaeyaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Kaeya", rank: 1 }, clauses: [{ id: "kaeya.c1.cryo-target-crit-rate",
    summary: "普通攻击与重击命中受冰元素影响的敌人时，暴击率提高15%。",
    status: "implemented", evidence: [`${source}#c1`, "保留现有冰附着手选与普攻/重击限制；命中限定暴击不进入可分享面板。"],
    execution: { actionEffects: [{
      activation: "active",
      id: "kaeya.constellation.1.excellent_blood.affected_by_cryo.normal_charged.crit_rate",
      label: "卓越的血脉 · C1 敌人受到冰元素影响（普通攻击与重击暴击率提高15%）",
      source: { characterId: "Kaeya", kind: "character", minimumSourceConstellation: 1 },
      target: "critRate",
      critRateScope: "hit",
      targetFilter: { attackKinds: ["normal", "charged"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.15 }
    }] }
  }] },
  { source: { characterId: "Kaeya", rank: 2 }, clauses: [{ id: "kaeya.c2.burst-duration",
    summary: "凛冽轮舞期间击败敌人时延长持续时间2.5秒，最多延长至15秒。",
    status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "持续时间与击杀次数不改变单次冰棱倍率；不推算循环命中总数。"
  }] },
  { source: { characterId: "Kaeya", rank: 3 }, clauses: [{ id: "kaeya.c3.skill-level",
    summary: "霜袭等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Kaeya", rank: 4 }, clauses: [{ id: "kaeya.c4.low-health-shield",
    summary: "生命低于20%时生成30%生命上限的护盾，持续20秒，对冰伤250%吸收，每60秒最多触发一次。",
    status: "unimplemented", evidence: [`${source}#c4`],
    reason: "用户确认不新增低血救急盾指标，明确未计入；不增加盾量或据此假定全队持续受盾保护。"
  }] },
  { source: { characterId: "Kaeya", rank: 5 }, clauses: [{ id: "kaeya.c5.burst-level",
    summary: "凛冽轮舞等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Kaeya", rank: 6 }, clauses: [
    { id: "kaeya.c6.additional-icicle", summary: "凛冽轮舞产生一枚额外冰棱。",
      status: "implemented", evidence: [`${source}#c6`, "保留已有C6独立冰棱单次指标，不增加重复碰撞次数。"],
      execution: { references: [
        { kind: "scenario_parameter", actionId: icicleActionId, parameterId: "c6-additional-icicle-count",
          field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: icicleActionId }
      ] }
    },
    { id: "kaeya.c6.energy-refund", summary: "施放凛冽轮舞时返还15点元素能量。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "返还能量不直接增加单次伤害；当前不模拟循环能量收支。"
    }
  ] }
]

export const kaeyaConstellationProjection = projectCombatConstellations(kaeyaConstellations)
