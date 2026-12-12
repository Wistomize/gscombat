import type { CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/charlotte.json"
const c1HealingMetricId = "charlotte.constellation.1.a_need_to_verify.heal_tick"
const c6ActionId = "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction"
const c6HealingMetricId = "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.healing"
const c6TriggerParameterId = "c6-monsieur-verite-trigger-count"
const c6EventId = "c6-monsieur-verite-coordinated-attack"

export const charlotteForegroundNormalOrChargedTrigger = {
  hitKinds: ["normal", "charged"],
  kind: "damage_hit",
  provider: "on_field",
  recipient: "source"
} as const

const c2AttackEffects: readonly CombatActionEffect[] = [1, 2, 3].map((stack) => ({
  activation: "maximum_reachable" as const,
  condition: { kind: "enemy_count" as const, minimum: stack },
  id: `charlotte.constellation.2.a_duty_to_pursue_truth.attack_percent.stack_${stack}`,
  label: `以求真为职守 · C2 元素战技命中第${stack}名敌人（攻击力提高10%）`,
  source: { characterId: "Charlotte", kind: "character" as const, minimumSourceConstellation: 2 },
  target: "attackPercent" as const,
  targetFilter: { recipientSourceRelation: "source" as const },
  value: { kind: "fixed" as const, value: 0.1 }
}))

const c6CoordinatedHealing: CombatCapability = {
  id: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.on_field_healing",
  kind: "healing",
  label: "以有趣相关为要义 · 实际前台普攻或重击触发的协同攻击治疗",
  minimumSourceConstellation: 6,
  recipient: "on_field",
  sourceFieldPresence: "any",
  sustained: false,
  triggerCapability: charlotteForegroundNormalOrChargedTrigger
}

const c6CoordinatedAttackBaseDamage: CombatActionEffect = {
  activation: "automatic",
  id: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.base_damage",
  label: "以有趣相关为要义 · C6 协同攻击基础伤害（夏洛蒂攻击力的180%）",
  source: { characterId: "Charlotte", kind: "character", minimumSourceConstellation: 6 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: { actionIds: [c6ActionId], recipientSourceRelation: "source" },
  value: {
    coefficient: { kind: "fixed", value: 1.8 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "attack"
  }
}

const c4MarkedBurstDamageBonus: CombatActionEffect = {
  activation: "automatic",
  id: "charlotte.constellation.4.a_responsibility_to_oversee.c6_focused_impression.damage_bonus",
  label: "以督促为责任 · C4 目标已有本人E印记（元素爆发伤害提高10%）",
  source: { characterId: "Charlotte", kind: "character", minimumSourceConstellation: 4 },
  target: "damageBonus",
  targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
  value: { kind: "fixed", value: 0.1 }
}

/** Owns Charlotte's six constellation ranks with one marked-target Burst bonus and explicit cadence limits. */
export const charlotteConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Charlotte", rank: 1 },
    clauses: [
      {
        id: "charlotte.c1.verification-single-heal",
        summary: "定格·全方位确证治疗后的一次核实治疗，按夏洛蒂攻击力的80%结算。",
        evidence: [`${source}#c1`, "既有独立单次核实治疗指标，不并入施放治疗。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c1HealingMetricId }] }
      },
      {
        id: "charlotte.c1.verification-cadence",
        summary: "核实印记持续6秒并每2秒治疗一次。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前指标只计算一次核实治疗，不把持续时间换算成三跳总治疗或循环治疗量。"
      }
    ]
  },
  {
    source: { characterId: "Charlotte", rank: 2 },
    clauses: [{
      id: "charlotte.c2.enemy-count-self-attack",
      summary: "元素战技命中1/2/3名及以上敌人时，夏洛蒂攻击力分别提高10%/20%/30%，持续12秒。",
      evidence: [`${source}#c2`, "三个10%效果按实际敌人数累计，三名及以上敌人时合计30%。"],
      status: "implemented",
      execution: { actionEffects: c2AttackEffects }
    }]
  },
  {
    source: { characterId: "Charlotte", rank: 3 },
    clauses: [{
      id: "charlotte.c3.burst-level",
      summary: "定格·全方位确证技能等级提高3级，最高15级。",
      evidence: [`${source}#c3`, "共享天赋等级修正；Q施放与场域治疗读取累计等级。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Charlotte", rank: 4 },
    clauses: [
      {
        id: "charlotte.c4.marked-target-burst-damage",
        summary: "命中带瞬时剪影或聚焦印象的敌人时，夏洛蒂元素爆发伤害提高10%，包括视为爆发伤害的C6协同。",
        evidence: [
          `${source}#c4`,
          `${source}#c6`,
          "固定GO提交f8912283ab92237ea349fe5aadd5019a3d4b1f41将C6节点标为burst，并把C4印记条件写入burst_dmg_。",
          "用户确认目标默认已有本人E印记，Q与C6共用唯一执行声明，不新增开关。"
        ],
        status: "implemented",
        execution: { actionEffects: [c4MarkedBurstDamageBonus] }
      },
      {
        id: "charlotte.c4.energy-restoration",
        summary: "元素爆发命中带印记的敌人时恢复2点元素能量，每20秒至多触发5次。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "固定回能与次数限制影响循环资源，不等同于充能效率，也不改变当前单次治疗或C6单次协同结果。"
      }
    ]
  },
  {
    source: { characterId: "Charlotte", rank: 5 },
    clauses: [{
      id: "charlotte.c5.skill-level",
      summary: "取景·冰点构图法技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`, "共享天赋等级修正；当前低层E动作读取累计等级。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Charlotte", rank: 6 },
    clauses: [
      {
        id: "charlotte.c6.foreground-normal-charged-trigger",
        summary: "真实前台角色的普通攻击或重击命中已带聚焦印象的敌人后，温亨廷先生进行一次协同攻击。",
        evidence: [`${source}#c6`, "聚焦印象按本指标已准备；timeline仍校验真实前台普攻或重击命中能力。"],
        status: "implemented",
        execution: {
          references: [
            { actionId: c6ActionId, eventId: c6EventId, kind: "event" },
            {
              actionId: c6ActionId,
              field: "rangeBySourceConstellation",
              index: 0,
              kind: "scenario_parameter",
              parameterId: c6TriggerParameterId
            }
          ]
        }
      },
      {
        id: "charlotte.c6.coordinated-attack-damage",
        summary: "协同攻击造成夏洛蒂最终攻击力180%的冰元素范围伤害，并视为元素爆发伤害。",
        evidence: [`${source}#c6`, "既有独立C6伤害指标与同段180%来源攻击力项。"],
        status: "implemented",
        execution: {
          actionEffects: [c6CoordinatedAttackBaseDamage],
          references: [{ kind: "metric", metricId: c6ActionId }]
        }
      },
      {
        id: "charlotte.c6.coordinated-attack-healing",
        summary: "协同攻击按夏洛蒂最终攻击力的42%治疗攻击范围内的真实前台角色，并视为元素爆发治疗。",
        evidence: [`${source}#c6`, "同角色C6治疗 capability同时校验真实前台触发与真实前台受益者。"],
        status: "implemented",
        execution: {
          capabilities: [c6CoordinatedHealing],
          references: [{ kind: "metric", metricId: c6HealingMetricId }]
        }
      },
      {
        id: "charlotte.c6.trigger-cooldown",
        summary: "协同攻击与治疗每6秒至多触发一次。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "当前分别求值一次已准备的协同伤害或治疗，不以六秒间隔推导循环触发次数。"
      }
    ]
  }
]

export const charlotteConstellationProjection = projectCombatConstellations(charlotteConstellations)
