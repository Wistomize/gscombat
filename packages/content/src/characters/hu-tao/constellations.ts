import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/hutao.json"

/** Owns the six cumulative ranks while preserving the existing current-action snapshots. */
export const huTaoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "HuTao", rank: 1 }, clauses: [{ id: "hu_tao.c1.charged-attack-stamina",
    summary: "彼岸蝶舞状态下，重击不消耗体力。",
    status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "体力消耗改变可连续重击次数与操作，不改变当前一次重击伤害，不折算循环收益。"
  }] },
  { source: { characterId: "HuTao", rank: 2 }, clauses: [
    { id: "hu_tao.c2.blood-blossom-hp-damage",
      summary: "血梅香伤害增加效果施加时胡桃生命值上限的10%。",
      status: "out_of_scope", evidence: [`${source}#c2`, "自有SQLite HuTao/constellation2[0]=0.1；用户确认本批不新增血梅香指标。"],
      reason: "按用户确认不新增血梅香单跳指标；这份基础伤害未计入，也不并入现有重击或爆发直接伤害。"
    },
    { id: "hu_tao.c2.burst-applies-blood-blossom",
      summary: "安神秘法为命中的敌人施加血梅香。",
      status: "out_of_scope", evidence: [`${source}#c2`, "用户确认本批不新增血梅香指标。"],
      reason: "按用户确认不新增爆发施加血梅香后的延迟伤害指标，不将后续血梅香合入当前爆发命中。"
    }
  ] },
  { source: { characterId: "HuTao", rank: 3 }, clauses: [{ id: "hu_tao.c3.skill-level",
    summary: "蝶引来生等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "HuTao", rank: 4 }, clauses: [{ id: "hu_tao.c4.marked-enemy-defeat-party-crit-rate",
    summary: "自己施加血梅香的敌人被击败后，附近其他队友暴击率提高12%，持续15秒。",
    status: "implemented", evidence: [`${source}#c4`, "自有SQLite HuTao/constellation4=[0.12,15]；保留原有手选击败后快照，不推断击杀历史。"],
    execution: { actionEffects: [{
      activation: "active",
      id: "hu_tao.constellation.4.garden_of_eternal_rest.blood_blossom_defeated.party_crit_rate",
      label: "伴君眠花房 · C4 血梅香敌人被击败后队友暴击率提高（12%，15秒）",
      source: { characterId: "HuTao", kind: "character", minimumSourceConstellation: 4 },
      target: "critRate",
      targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 0.12 }
    }] }
  }] },
  { source: { characterId: "HuTao", rank: 5 }, clauses: [{ id: "hu_tao.c5.burst-level",
    summary: "安神秘法等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "HuTao", rank: 6 }, clauses: [
    { id: "hu_tao.c6.post-trigger-crit-rate",
      summary: "生命值降至25%以下或承受致命伤害触发，生命值为1时自动触发；随后10秒暴击率提高100%，每60秒至多触发一次。",
      status: "implemented", evidence: [`${source}#c6`, "自有SQLite HuTao/constellation6=[0.25,10,2,1]；保留原有手选已触发快照，不以当前生命值代替触发和冷却历史。"],
      execution: { actionEffects: [{
        activation: "active",
        id: "hu_tao.constellation.6.butterflys_rest.post_trigger.crit_rate",
        label: "幽蝶能留一缕芳 · C6 已触发后的10秒内（胡桃暴击率提高100%）",
        source: { characterId: "HuTao", kind: "character", minimumSourceConstellation: 6 },
        target: "critRate",
        targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 1 }
      }] }
    },
    { id: "hu_tao.c6.survival-and-resistance",
      summary: "本次触发伤害不会使胡桃倒下；随后10秒所有元素与物理抗性提高200%，并极大提高抗打断能力。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "免死、自身承伤抗性与抗打断不改变当前单次输出指标，不改成敌方抗性或额外伤害倍率。"
    }
  ] }
]

export const huTaoConstellationProjection = projectCombatConstellations(huTaoConstellations)
