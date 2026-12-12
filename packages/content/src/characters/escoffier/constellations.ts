import {
  declareHitCapability,
  type CombatCapability
} from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/escoffier.json"
const c1CritDamageEffectId =
  "escoffier.constellation.1.pre_dinner_dance_for_your_tastebuds.freshly_prepared_delicacy.cryo_crit_damage"
const c2ColdCookEffectId =
  "escoffier.constellation.2.rich_and_fresh_stewed_cuisine.cold_cook.cryo_base_damage_flat"
const rehabilitationDietMetricId = "escoffier.passive.rehabilitation_diet.heal_tick"
const c6SingleActionId =
  "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit"
const c6MaximumActionId =
  "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
const c6EffectIds = [
  c6SingleActionId,
  `${c6MaximumActionId}.first`,
  `${c6MaximumActionId}.second`,
  `${c6MaximumActionId}.third`,
  `${c6MaximumActionId}.fourth`,
  `${c6MaximumActionId}.fifth`,
  `${c6MaximumActionId}.sixth`
] as const

const c2ColdCook: CombatActionEffect = {
  activation: "maximum_reachable",
  hitQuota: { count: 5 },
  id: c2ColdCookEffectId,
  label: "鲜香味腴的炖煮艺术 · C2 冷煮单次冰元素基础伤害增加值",
  requiresRecipientOnField: true,
  source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 2 },
  target: "baseDamageFlat",
  targetFilter: {
    elements: ["cryo"],
    recipientSourceRelation: "not_source",
    talentSlots: ["normal", "skill", "burst"]
  },
  value: { kind: "source_final_attack", multiplier: { kind: "fixed", value: 2.4 } }
}

const c6SustainedSkillHits: CombatCapability = {
  ...declareHitCapability(
    "escoffier.constellation.6.tea-parties-bursting-with-color.sustained-skill-hits",
    "虹彩缤纷的甜点茶话 · 真实前台普攻、重击或下落命中触发特级冻霜芭菲",
    ["skill"],
    ["cryo"],
    true,
    "any"
  ),
  minimumSourceConstellation: 6,
  skillHitOpportunities: { withinSeconds: 3, count: 6, minimumSeparationSeconds: 0.5 },
  triggerCapability: {
    hitKinds: ["normal", "charged", "plunge"],
    kind: "damage_hit",
    provider: "on_field",
    recipient: "source"
  }
}

/** Owns Escoffier's cumulative constellation clauses without converting duration or quota into single-hit damage. */
export const escoffierConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Escoffier", rank: 1 },
    clauses: [{
      id: "escoffier.c1.freshly-prepared-delicacy.cryo-crit-damage",
      summary: "四名队员均为水或冰元素时，施放元素战技或元素爆发后的15秒内，全队冰元素伤害暴击伤害提高60%。",
      evidence: [`${source}#c1`, "既有四名水冰队员最大可达效果；现要求爱可菲达到突破4。"],
      status: "implemented",
      execution: { references: [{ effectId: c1CritDamageEffectId, kind: "action_effect" }] }
    }]
  },
  {
    source: { characterId: "Escoffier", rank: 2 },
    clauses: [
      {
        id: "escoffier.c2.cold-cook.single-cryo-base-damage",
        summary: "除爱可菲外的实际前台以普攻、重击、下落、战技或爆发造成冰伤时，每次基础伤害增加爱可菲最终攻击力的240%，当前单目标指标共5次。",
        evidence: [`${source}#c2`, "2026-10-29按用户批准的初始完整额度与当前指标内扣除口径，以5次冷煮依次增加合格冰伤基础值。"],
        status: "implemented",
        execution: { actionEffects: [c2ColdCook] }
      },
      {
        id: "escoffier.c2.cold-cook.quota-and-multi-target-consumption",
        summary: "冷煮持续期间跨动作保留余层，多目标命中按敌人数消耗。",
        evidence: [`${source}#c2`, "当前产品只求值一个所选动作，不维护跨动作或多敌逐层消费账本。"],
        status: "out_of_scope",
        reason: "按用户批准当前单目标指标初始5次、逐次消耗，已由冷煮加值声明实现；不模拟跨动作余层或多敌命中。"
      }
    ]
  },
  {
    source: { characterId: "Escoffier", rank: 3 },
    clauses: [{
      id: "escoffier.c3.skill-level",
      summary: "低温烹饪的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Escoffier", rank: 4 },
    clauses: [
      {
        id: "escoffier.c4.rehabilitation-diet.expected-healing",
        summary: "康复食疗单次治疗按爱可菲有效最终暴击率等概率提高100%。",
        evidence: [`${source}#c4`, "用户批准以最终暴击率封顶100%后的期望单跳展示。"],
        status: "implemented",
        execution: { references: [{
          field: "expectedHealingMultipliers",
          index: 0,
          kind: "metric_term",
          metricId: rehabilitationDietMetricId
        }] }
      },
      {
        id: "escoffier.c4.rehabilitation-diet.duration-and-seven-trigger-quota",
        summary: "康复食疗持续时间延长6秒，治疗翻倍在一次康复食疗期间至多触发7次。",
        evidence: [`${source}#c4`, "用户明确本指标只计算仍有额度的一次治疗，不乘总持续次数。"],
        status: "out_of_scope",
        reason: "持续时间与七次配额不改变仍有额度时的单跳期望治疗；当前不计算十五秒治疗总量。"
      },
      {
        id: "escoffier.c4.rehabilitation-diet.energy-recovery",
        summary: "康复食疗治疗翻倍触发时，为爱可菲恢复2点元素能量。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "触发回能不改变单跳治疗量或所选单次伤害，当前不模拟能量循环。"
      }
    ]
  },
  {
    source: { characterId: "Escoffier", rank: 5 },
    clauses: [{
      id: "escoffier.c5.burst-level",
      summary: "花刀技法的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正；康复食疗的固定倍率不读取爆发等级。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Escoffier", rank: 6 },
    clauses: [{
      id: "escoffier.c6.special-grade-frosty-parfait",
      summary: "真实前台普攻、重击或下落命中时，额外造成500%爱可菲攻击力的冰元素战技伤害，0.5秒一次、一次冷藏最多6次。",
      evidence: [`${source}#c6`, "既有单次与六次合计指标；新增真实前台触发的六次战技命中机会证明。"],
      status: "implemented",
      execution: {
        capabilities: [c6SustainedSkillHits],
        references: [
          ...c6EffectIds.map((effectId) => ({ effectId, kind: "action_effect" as const })),
          { kind: "metric", metricId: c6SingleActionId },
          { kind: "metric", metricId: c6MaximumActionId },
          {
            actionId: c6SingleActionId,
            field: "rangeBySourceConstellation",
            index: 0,
            kind: "scenario_parameter",
            parameterId: "c6-special-grade-frosty-parfait-ready"
          },
          {
            actionId: c6MaximumActionId,
            field: "rangeBySourceConstellation",
            index: 0,
            kind: "scenario_parameter",
            parameterId: "c6-special-grade-frosty-parfait-ready"
          }
        ]
      }
    }]
  }
]

export const escoffierConstellationProjection = projectCombatConstellations(escoffierConstellations)
