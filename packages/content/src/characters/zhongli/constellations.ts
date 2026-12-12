import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "固定7.1命座原文"

/** Reviewed six-rank inventory; only existing accurately modelled numeric execution is projected. */
export const zhongliConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Zhongli", rank: 1 },
    clauses: [{
      id: "zhongli.c1.second-stone-stele",
      summary: "地心创造的岩脊至多可以同时存在2个。",
      status: "out_of_scope",
      evidence: [`${source} Zhongli.constellation.1`],
      reason: "当前只维护一次岩脊初始命中，不模拟岩脊共鸣、场上造物数量或循环伤害；不把第二根岩脊虚构成单次伤害倍率。"
    }]
  },
  {
    source: { characterId: "Zhongli", rank: 2 },
    clauses: [{
      id: "zhongli.c2.burst-grants-jade-shield",
      summary: "天星陨落时，为附近的当前场上角色赋予玉璋护盾。",
      status: "out_of_scope",
      evidence: [`${source} Zhongli.constellation.2`],
      reason: "该命座新增护盾的赋予时机但不改变护盾量；现有玉璋护盾指标继续计算一次初始吸收量，不新增天星后重复护盾指标或时序。"
    }]
  },
  {
    source: { characterId: "Zhongli", rank: 3 },
    clauses: [{
      id: "zhongli.c3.skill-level",
      summary: "地心技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Zhongli.constellation.3`, "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Zhongli", rank: 4 },
    clauses: [
      {
        id: "zhongli.c4.burst-area",
        summary: "天星的影响范围扩大20%。",
        status: "out_of_scope",
        evidence: [`${source} Zhongli.constellation.4`],
        reason: "影响范围不改变当前选定敌人的单次陨石伤害，不根据范围猜测命中目标数量。"
      },
      {
        id: "zhongli.c4.petrification-duration",
        summary: "天星的石化效果持续时间延长2秒。",
        status: "out_of_scope",
        evidence: [`${source} Zhongli.constellation.4`],
        reason: "控制持续时间不改变当前单次伤害、护盾量或减抗数值，且当前不模拟控制时序。"
      }
    ]
  },
  {
    source: { characterId: "Zhongli", rank: 5 },
    clauses: [{
      id: "zhongli.c5.burst-level",
      summary: "天星技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Zhongli.constellation.5`, "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Zhongli", rank: 6 },
    clauses: [{
      id: "zhongli.c6.jade-shield-damage-healing",
      summary: "玉璋护盾承受伤害时，治疗量为本次护盾承受伤害的40%，且不超过受益者最大生命值的8%。",
      status: "out_of_scope",
      evidence: [`${source} Zhongli.constellation.6`, "用户于2026-10-22确认：暂不新增钟离C6治疗指标，必须明确提示未计入。"],
      reason: "当前未计入该治疗。精确公式需要本次护盾承受伤害与受益者最大生命值两个显式上下文输入；不得以护盾量、钟离自身生命值或其他近似值替代。"
    }]
  }
]

export const zhongliConstellationProjection = projectCombatConstellations(zhongliConstellations)
