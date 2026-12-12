import type { CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/dori.json"
const c6NormalActionId = "dori.constellation.6.sprinkling_weight.electro_normal.first_hit"
const c6HealingMetricId = "dori.constellation.6.sprinkling_weight.normal_attack.nearby_party.healing"

const c4LowHpIncomingHealing: CombatActionEffect = {
  activation: "automatic",
  condition: { comparison: "less_than", kind: "on_field_hp_fraction", threshold: 0.5 },
  id: "dori.constellation.4.discretionary_supplement.low_hp.incoming_healing_bonus",
  label: "酌盈剂虚 · C4 镇灵连接的真实前台生命低于50%（受治疗加成提高50%）",
  requiresRecipientOnField: true,
  source: { characterId: "Dori", kind: "character", minimumSourceConstellation: 4 },
  target: "incomingHealingBonus",
  value: { kind: "fixed", value: 0.5 }
}

const c4LowEnergyRecharge: CombatActionEffect = {
  activation: "active",
  id: "dori.constellation.4.discretionary_supplement.low_energy.energy_recharge",
  label: "酌盈剂虚 · C4 与镇灵相连且当前元素能量低于50%（元素充能效率提高30%）",
  requiresRecipientOnField: true,
  source: { characterId: "Dori", kind: "character", minimumSourceConstellation: 4 },
  target: "energyRecharge",
  value: { kind: "fixed", value: 0.3 }
}

const c6PartyHealing: CombatCapability = {
  id: "dori.constellation.6.sprinkling-weight.nearby-party-healing",
  label: "漫掷万镒 · 施放元素战技后普通攻击命中时治疗附近全队",
  kind: "healing",
  minimumSourceConstellation: 6,
  recipient: "party",
  sourceFieldPresence: "on_field",
  sustained: false
}

/** Owns Dori's cumulative constellation clauses without inventing independent damage or rotation events. */
export const doriConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Dori", rank: 1 },
    clauses: [{
      id: "dori.c1.after-sales-round-count",
      summary: "断除烦恼炮命中后产生的售后服务弹增加1枚。",
      evidence: [`${source}#c1`, "用户确认不新增售后服务弹独立伤害指标。"],
      status: "out_of_scope",
      reason: "当前发布的战技指标只计算断除烦恼炮初始伤害；用户确认不新增售后服务弹事件，不能把独立弹体并入初始命中。"
    }]
  },
  {
    source: { characterId: "Dori", rank: 2 },
    clauses: [{
      id: "dori.c2.jinni-cannon-damage",
      summary: "镇灵治疗相连角色时，从该角色处发射镇灵炮，造成多莉攻击力50%的伤害。",
      evidence: [`${source}#c2`, "用户确认不新增镇灵炮独立伤害指标。"],
      status: "out_of_scope",
      reason: "这是治疗触发的独立伤害事件；用户确认本批不新增指标，也不将其伪装成镇灵治疗或现有初始战技命中。"
    }]
  },
  {
    source: { characterId: "Dori", rank: 3 },
    clauses: [{
      id: "dori.c3.burst-level",
      summary: "卡萨扎莱宫的无微不至技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Dori", rank: 4 },
    clauses: [
      {
        id: "dori.c4.low-hp.incoming-healing",
        summary: "与灯中幽精相连的真实前台生命值严格低于50%时，受治疗加成提高50%，适用于任何合规治疗来源。",
        evidence: [`${source}#c4`, "用户确认镇灵默认连接真实前台；复用受益角色生命比例，不新增开关，不与Q局部项重复。"],
        status: "implemented",
        execution: { actionEffects: [c4LowHpIncomingHealing] }
      },
      {
        id: "dori.c4.low-energy.energy-recharge",
        summary: "与灯中幽精相连的角色元素能量低于50%时，元素充能效率提高30%。",
        evidence: [`${source}#c4`, "用户确认默认关闭的低能量显式开关，并要求进入绝缘、薙草等派生。"],
        status: "implemented",
        execution: { actionEffects: [c4LowEnergyRecharge] }
      }
    ]
  },
  {
    source: { characterId: "Dori", rank: 5 },
    clauses: [{
      id: "dori.c5.skill-level",
      summary: "镇灵之灯·烦恼解决炮技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Dori", rank: 6 },
    clauses: [
      {
        id: "dori.c6.electro-infusion",
        summary: "施放镇灵之灯·烦恼解决炮后的3秒内，多莉获得雷元素附魔。",
        evidence: [`${source}#c6`, "既有雷附魔普通攻击动作及C6场景参数。"],
        status: "implemented",
        execution: {
          references: [
            { kind: "scenario_parameter", actionId: c6NormalActionId, parameterId: "c6-electro-infusion-ready",
              field: "rangeBySourceConstellation", index: 0 },
            { kind: "metric", metricId: c6NormalActionId }
          ]
        }
      },
      {
        id: "dori.c6.nearby-party-healing-capability",
        summary: "附魔期间普通攻击命中敌人时，为附近全队恢复生命值。",
        evidence: [`${source}#c6`, "角色自有C6前台普通攻击命中治疗能力。"],
        status: "implemented",
        execution: { capabilities: [c6PartyHealing] }
      },
      {
        id: "dori.c6.nearby-party-healing-value",
        summary: "单次恢复量为多莉生命值上限的4%。",
        evidence: [`${source}#c6`, "既有独立单次附近队伍治疗指标。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c6HealingMetricId }] }
      },
      {
        id: "dori.c6.healing-trigger-cadence",
        summary: "每0.1秒至多通过普通攻击命中恢复一次生命值。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "独立指标只计算一次已发生的治疗，不按0.1秒间隔推导命中次数或循环治疗总量。"
      }
    ]
  }
]

export const doriConstellationProjection = projectCombatConstellations(doriConstellations)
