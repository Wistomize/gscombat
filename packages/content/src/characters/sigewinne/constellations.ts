import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect, CombatCharacterScenarioEffectOption } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sigewinne.json"
const c2ShieldMetricId =
  "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield"

export const c6HealingWindow = {
  id: "sigewinne.constellation.6.most_radiant_sprite.healed_within_15s",
  label: "过去 15 秒内已进行治疗",
  minimumSourceConstellation: 6,
  actionIds: ["sigewinne.burst.super_saturated_syringing.single_spout"]
} as const satisfies CombatCharacterScenarioEffectOption

const c1ProperRestIncrement: CombatActionEffect = {
  activation: "automatic",
  id: "sigewinne.constellation.1.can_the_happiest_spirit_understand_anxiety.off_field_teammate_skill_base_damage_flat",
  label: "「最快乐的精灵，可否懂得焦虑」· C1 静养增量（超过30000生命值部分的额外2%，至多700）",
  lifecycle: {
    kind: "conditional",
    preparation: "qualified",
    retention: "retain_on_exit",
    trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
    applicability: { recipientFieldPresence: "off_field", recipientSourceRelation: "not_source" },
    explanation: "希格雯施放元素战技后，增益可在她离场后保留，但只作用于实际位于后台的其他队员战技伤害。"
  },
  source: {
    characterId: "Sigewinne",
    kind: "character",
    minimumSourceAscension: 1,
    minimumSourceConstellation: 1
  },
  target: "baseDamageFlat",
  hitQuota: { count: 10, groupId: "sigewinne.convalescence" },
  targetFilter: { recipientSourceRelation: "not_source", talentSlots: ["skill"] },
  value: {
    kind: "final_hp",
    maximumValue: { kind: "fixed", value: 700 },
    multiplier: { kind: "fixed", value: 0.02 },
    offset: -30000
  }
}

const c2HydroResistanceReduction: CombatActionEffect = {
  activation: "active",
  id: "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.hydro_resistance_reduction",
  label: "最仁慈的精灵，可否化解仇敌 · C2 减抗子句：水球或心意注射已命中目标（水元素抗性降低 35%，8秒）",
  source: { characterId: "Sigewinne", kind: "character", minimumSourceConstellation: 2 },
  target: "enemyResistanceReduction",
  targetFilter: { elements: ["hydro"] },
  value: { kind: "fixed", value: 0.35 }
}

const c6HealingCritRate: CombatActionEffect = {
  activation: "automatic",
  requiredActiveEffectIds: [c6HealingWindow.id],
  id: "sigewinne.constellation.6.most_radiant_sprite.healing_crit_rate",
  label: "「最光辉的精灵，可否为我祷告」· C6 治疗后过饱和心意注射暴击率（每1000生命值上限+0.4%，最高20%，15秒）",
  source: { characterId: "Sigewinne", kind: "character", minimumSourceConstellation: 6 },
  target: "critRate",
  targetFilter: {
    actionIds: c6HealingWindow.actionIds,
    recipientSourceRelation: "source"
  },
  value: {
    kind: "final_hp",
    maximumValue: { kind: "fixed", value: 0.2 },
    multiplier: { kind: "fixed", value: 0.000004 }
  }
}

const c6HealingCritDamage: CombatActionEffect = {
  activation: "automatic",
  requiredActiveEffectIds: [c6HealingWindow.id],
  id: "sigewinne.constellation.6.most_radiant_sprite.healing_crit_damage",
  label: "「最光辉的精灵，可否为我祷告」· C6 治疗后过饱和心意注射暴击伤害（每1000生命值上限+2.2%，最高110%，15秒）",
  source: { characterId: "Sigewinne", kind: "character", minimumSourceConstellation: 6 },
  target: "critDamage",
  targetFilter: {
    actionIds: c6HealingWindow.actionIds,
    recipientSourceRelation: "source"
  },
  value: {
    kind: "final_hp",
    maximumValue: { kind: "fixed", value: 1.1 },
    multiplier: { kind: "fixed", value: 0.000022 }
  }
}

/** Owns Sigewinne's cumulative six-rank clauses without converting bounce counts or duration into totals. */
export const sigewinneConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Sigewinne", rank: 1 },
    clauses: [
      {
        id: "sigewinne.c1.proper-rest.off-field-skill-base-damage-increment",
        summary: "解锁应有适当的休憩后，生命值超过30000的每1000点对后台其他队员战技的基础伤害增加由80提高至100，上限由2800提高至3500。",
        evidence: [`${source}#c1`, "既有固有天赋基础项与本命座2%生命值、700点上限增量分别求值后相加；两项共享当前指标初始10次静养额度，每次合格命中只扣一次。"],
        status: "implemented",
        execution: { actionEffects: [c1ProperRestIncrement] }
      },
      {
        id: "sigewinne.c1.bouncing-bubble-extra-bounces-and-size",
        summary: "激愈水球额外弹跳3次，前三次弹跳时水球不会变小。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前治疗指标只计算一次基础档队员治疗，不汇总弹跳次数、蓄力档位或水球尺寸。"
      },
      {
        id: "sigewinne.c1.additional-convalescence-stacks",
        summary: "激愈水球每次弹跳为应有适当的休憩额外赋予一层静养计数。",
        evidence: [`${source}#c1`, "2026-10-29用户确认当前指标只从初始10次开始，不预支后续水球弹跳补充。"],
        status: "unimplemented",
        reason: "当前指标内已实现初始10次额度及A1/C1共享消耗；水球弹跳补充需要独立的触发时序，按用户决定不预支，尚未计入。"
      }
    ]
  },
  {
    source: { characterId: "Sigewinne", rank: 2 },
    clauses: [
      {
        id: "sigewinne.c2.casting-self-shield",
        summary: "施放弹跳水疗法或过饱和心意注射期间，为希格雯自身生成生命值上限30%的水元素护盾，对水元素伤害有250%吸收效果。",
        evidence: [`${source}#c2`, "只输出通用基础吸收量；250%水元素吸收倍率保留在指标说明中。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c2ShieldMetricId }] }
      },
      {
        id: "sigewinne.c2.hydro-resistance-reduction",
        summary: "激愈水球或过饱和心意注射命中敌人后，使其水元素抗性降低35%，持续8秒。",
        evidence: [`${source}#c2`, "保留既有显式当前动作减抗快照。"],
        status: "implemented",
        execution: { actionEffects: [c2HydroResistanceReduction] }
      }
    ]
  },
  {
    source: { characterId: "Sigewinne", rank: 3 },
    clauses: [{
      id: "sigewinne.c3.skill-level",
      summary: "弹跳水疗法的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Sigewinne", rank: 4 },
    clauses: [{
      id: "sigewinne.c4.burst-duration",
      summary: "过饱和心意注射的持续时间延长3秒。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "持续时间只改变喷流次数与轮转总伤害；当前新增指标只计算一次心意注射喷流。"
    }]
  },
  {
    source: { characterId: "Sigewinne", rank: 5 },
    clauses: [{
      id: "sigewinne.c5.burst-level",
      summary: "过饱和心意注射的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Sigewinne", rank: 6 },
    clauses: [
      {
        id: "sigewinne.c6.healing-burst-critical-stats",
        summary: "希格雯进行治疗时，按自身生命值上限提高过饱和心意注射的暴击率与暴击伤害，至多20%与110%，持续15秒。",
        evidence: [`${source}#c6`, "同一个治疗后15秒状态同时准备爆发双暴，默认关闭；两项分别按最终生命换算并封顶。"],
        status: "implemented",
        execution: { actionEffects: [c6HealingCritRate, c6HealingCritDamage],
          references: [{ kind: "scenario_effect_option", optionId: c6HealingWindow.id }] }
      }
    ]
  }
]

export const sigewinneConstellationProjection = projectCombatConstellations(sigewinneConstellations)
