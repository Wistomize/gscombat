import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kukishinobu.json"

/** Owns Kuki Shinobu's cumulative constellation clauses without inventing duration totals or independent hits. */
export const kukiShinobuConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "KukiShinobu", rank: 1 },
    clauses: [{
      id: "kuki-shinobu.c1.burst-area",
      summary: "御咏鸣神刈山祭的影响范围提升50%。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "范围变化不改变当前单次爆发伤害，且产品不模拟敌人站位或多目标覆盖。"
    }]
  },
  {
    source: { characterId: "KukiShinobu", rank: 2 },
    clauses: [{
      id: "kuki-shinobu.c2.grass-ring-duration",
      summary: "越祓草轮的持续时间延长3秒。",
      evidence: [`${source}#c2`],
      status: "out_of_scope",
      reason: "当前指标只计算单次治疗或单枚超绽放，不根据持续时间推导草轮总跳数或循环总量。"
    }]
  },
  {
    source: { characterId: "KukiShinobu", rank: 3 },
    clauses: [{
      id: "kuki-shinobu.c3.skill-level",
      summary: "越祓雷草之轮的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "KukiShinobu", rank: 4 },
    clauses: [{
      id: "kuki-shinobu.c4.grass-ring-mark.independent-electro-damage",
      summary: "越祓草轮状态下角色的普攻、重击或下落攻击命中时，追加久岐忍生命值上限9.7%的雷元素范围伤害。",
      evidence: [`${source}#c4`, "用户确认本批不新增该独立伤害指标。"],
      status: "out_of_scope",
      reason: "用户明确暂不新增C4独立雷伤指标；不能把独立命中事件并入草轮初始伤害、治疗或超绽放。"
    }]
  },
  {
    source: { characterId: "KukiShinobu", rank: 5 },
    clauses: [{
      id: "kuki-shinobu.c5.burst-level",
      summary: "御咏鸣神刈山祭的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "KukiShinobu", rank: 6 },
    clauses: [
      {
        id: "kuki-shinobu.c6.lethal-damage-prevention",
        summary: "承受致命伤害时不会倒下，并保留1点生命值；该效果每60秒至多触发一次。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "生存与致命伤害保护不改变当前单次伤害或治疗指标，产品也不模拟角色倒下。"
      },
      {
        id: "kuki-shinobu.c6.low-hp.elemental-mastery",
        summary: "生命值降至25%以下时，久岐忍的元素精通提高150点，持续15秒；每60秒至多触发一次。",
        evidence: [`${source}#c6`, "用户批准以显式低生命快照应用于久岐忍自身全部输出。"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "active",
            id: "kuki_shinobu.constellation.6.to_ward_weakness.low_hp.elemental_mastery",
            label: "割舍软弱之心 · C6 生命值低于25%时的元素精通",
            source: { characterId: "KukiShinobu", kind: "character", minimumSourceConstellation: 6 },
            target: "elementalMastery",
            targetFilter: { recipientSourceRelation: "source" },
            value: { kind: "fixed", value: 150 }
          }]
        }
      }
    ]
  }
]

export const kukiShinobuConstellationProjection = projectCombatConstellations(kukiShinobuConstellations)
