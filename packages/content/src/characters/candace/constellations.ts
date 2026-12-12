import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/candace.json"
const c6ActionId = "candace.constellation.6.the_overflow.hydro_wave.no_reaction"

const c2SelfHp: CombatActionEffect = {
  activation: "active",
  id: "candace.constellation.2.moon_piercing_brilliance.after_skill_hit.hp_percent",
  label: "贯月的耀锋 · C2 元素战技命中后的15秒内（生命值上限提高20%）",
  source: { characterId: "Candace", kind: "character", minimumSourceConstellation: 2 },
  target: "hpPercent",
  targetFilter: { recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.2 }
}

const c6HydroWaveBaseDamage: CombatActionEffect = {
  activation: "automatic",
  id: "candace.constellation.6.the_overflow.hydro_wave.base_damage",
  label: "衍溢的汐潮 · C6 水波基础伤害（坎蒂丝生命值上限的15%）",
  lifecycle: {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any", capability: {
      kind: "elemental_normal_hit", provider: "on_field", recipient: "source", excludeSourceProvider: true
    } },
    explanation: "赤冕祝祷默认已准备；仅由坎蒂丝以外的实际前台角色以元素普通攻击触发。"
  },
  source: { characterId: "Candace", kind: "character", minimumSourceConstellation: 6 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: { actionIds: [c6ActionId], recipientSourceRelation: "source" },
  value: {
    coefficient: { kind: "fixed", value: 0.15 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "hp"
  }
}

/** Owns Candace's cumulative constellation clauses while retaining the reviewed foreground trigger model. */
export const candaceConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Candace", rank: 1 },
    clauses: [{
      id: "candace.c1.prayer-duration",
      summary: "赤冕祝祷状态持续时间延长3秒。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "持续时间不改变当前单次辅助值或C6单次水波伤害；不据此推导循环中的普通攻击或水波次数。"
    }]
  },
  {
    source: { characterId: "Candace", rank: 2 },
    clauses: [{
      id: "candace.c2.after-skill-hit.self-hp",
      summary: "圣仪·苍鹭庇卫命中敌人后，坎蒂丝生命值上限提高20%，持续15秒。",
      evidence: [`${source}#c2`, "保留既有命中后显式快照；该生命值进入A4元素普攻增伤与C6的15%最终生命倍率。"],
      status: "implemented",
      execution: { actionEffects: [c2SelfHp] }
    }]
  },
  {
    source: { characterId: "Candace", rank: 3 },
    clauses: [{
      id: "candace.c3.burst-level",
      summary: "圣仪·灰鸰衒潮技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Candace", rank: 4 },
    clauses: [{
      id: "candace.c4.hold-skill-cooldown",
      summary: "圣仪·苍鹭庇卫长按冷却缩短至与点按相同。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "冷却只改变循环中的长按施放频率，不改变当前一次点按、长按释放或C6水波的数值。"
    }]
  },
  {
    source: { characterId: "Candace", rank: 5 },
    clauses: [{
      id: "candace.c5.skill-level",
      summary: "圣仪·苍鹭庇卫技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Candace", rank: 6 },
    clauses: [
      {
        id: "candace.c6.foreground-elemental-normal-trigger",
        summary: "赤冕祝祷状态下，坎蒂丝以外的当前场上角色以普通攻击造成元素伤害时释放衍潮冲击。",
        evidence: [`${source}#c6`, "后台水波动作按真实前台元素普通攻击能力自动校验，并排除坎蒂丝本人。"],
        status: "implemented",
        execution: {
          references: [
            { kind: "event", actionId: c6ActionId, eventId: "c6-the-overflow-hydro-wave" },
            { kind: "scenario_parameter", actionId: c6ActionId, parameterId: "c6-the-overflow-trigger-count",
              field: "rangeBySourceConstellation", index: 0 }
          ]
        }
      },
      {
        id: "candace.c6.hydro-wave-damage",
        summary: "衍潮冲击造成坎蒂丝生命值上限15%的水元素范围伤害，并视为元素爆发伤害。",
        evidence: [`${source}#c6`, "既有最终生命值15%基础伤害项与独立后台水波指标。"],
        status: "implemented",
        execution: {
          actionEffects: [c6HydroWaveBaseDamage],
          references: [{ kind: "metric", metricId: c6ActionId }]
        }
      },
      {
        id: "candace.c6.trigger-cooldown",
        summary: "衍潮冲击每2.3秒至多触发一次。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "独立指标只计算一次已触发的后台水波，不以2.3秒冷却推导循环次数。"
      }
    ]
  }
]

export const candaceConstellationProjection = projectCombatConstellations(candaceConstellations)
