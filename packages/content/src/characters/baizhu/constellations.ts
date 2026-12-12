import {
  declareHitCapability,
  declareSkillCastCapability,
  type CombatCapability
} from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/baizhu.json"
const c2HealingMetricId =
  "baizhu.constellation.2.incisive_discernment.gossamer_sprite_splice.returning_heal"
const c6SpiritveinActionId =
  "baizhu.constellation.6.radical_vitality.gossamer_sprite.seamless_shield.spiritvein"

const foregroundAttackTrigger = {
  kind: "damage_hit",
  provider: "on_field",
  recipient: "source"
} as const

const extraSkillCharge: CombatCapability = {
  ...declareSkillCastCapability("baizhu", 3, { initialUses: 2 }),
  id: "baizhu.kit.extra-skill-charge",
  minimumSourceConstellation: 1
}

const c2SkillHit: CombatCapability = {
  ...declareHitCapability(
    "baizhu.constellation.2.incisive-discernment.gossamer-sprite-splice.skill-hit",
    "动静精明 · 前台攻击命中后游丝徵灵·切造成元素战技命中",
    ["skill"],
    ["dendro"],
    true
  ),
  minimumSourceConstellation: 2,
  skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 5 },
  triggerCapability: foregroundAttackTrigger
}

const c2Healing: CombatCapability = {
  id: "baizhu.constellation.2.incisive-discernment.gossamer-sprite-splice.party-healing",
  kind: "healing",
  label: "动静精明 · 前台攻击命中后游丝徵灵·切返回治疗附近队伍",
  minimumSourceConstellation: 2,
  recipient: "party",
  sourceFieldPresence: "any",
  sustained: false,
  triggerCapability: foregroundAttackTrigger
}

const c4PartyElementalMastery: CombatActionEffect = {
  activation: "active",
  id: "baizhu.constellation.4.ancient_art_of_perception.holistic_revivification.party_elemental_mastery",
  label: "法古观冥 · C4 施放愈气全形论后（附近队伍角色元素精通提高80点，15秒）",
  source: { characterId: "Baizhu", kind: "character", minimumSourceConstellation: 4 },
  target: "elementalMastery",
  value: { kind: "fixed", value: 80 }
}

const c6SpiritveinHpDamage: CombatActionEffect = {
  activation: "automatic",
  id: "baizhu.constellation.6.radical_vitality.spiritvein.max_hp_additive_damage",
  label: "真邪合离 · C6 灵气脉伤害追加白术生命值上限的8%",
  source: { characterId: "Baizhu", kind: "character", minimumSourceConstellation: 6 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: { actionIds: [c6SpiritveinActionId], recipientSourceRelation: "source" },
  value: {
    coefficient: { kind: "fixed", value: 0.08 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "hp"
  }
}

/** Owns Baizhu's six cumulative constellation ranks and the user-approved C2 healing scope. */
export const baizhuConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Baizhu", rank: 1 },
    clauses: [{
      id: "baizhu.c1.extra-skill-charge",
      summary: "太素诊要的可使用次数增加1次。",
      evidence: [`${source}#c1`, "既有战技施放机会声明会被装备准备消费者读取。"],
      status: "implemented",
      execution: { capabilities: [extraSkillCharge] }
    }]
  },
  {
    source: { characterId: "Baizhu", rank: 2 },
    clauses: [
      {
        id: "baizhu.c2.foreground-attack-triggered-skill-hit-and-healing",
        summary: "自己的真实前台角色攻击命中后释放游丝徵灵·切；其战技命中与返回治疗每5秒至多触发一次。",
        evidence: [`${source}#c2`, "共享真实前台伤害命中 capability 依赖；七秒窗口内至多证明两次相隔五秒的战技命中。"],
        status: "implemented",
        execution: { capabilities: [c2SkillHit, c2Healing] }
      },
      {
        id: "baizhu.c2.gossamer-sprite-splice-damage",
        summary: "游丝徵灵·切至多攻击一次，造成白术攻击力250%的草元素战技伤害。",
        evidence: [`${source}#c2`, "用户确认不新增该独立伤害指标。"],
        status: "out_of_scope",
        reason: "用户确认本批只新增20%返回治疗；250%攻击力的独立伤害不混入普通E初段、治疗或C6灵气脉。"
      },
      {
        id: "baizhu.c2.gossamer-sprite-splice-returning-heal",
        summary: "游丝徵灵·切返回时，按太素诊要游丝徵灵回复量的20%治疗附近队伍。",
        evidence: [`${source}#c2`, "用户确认独立单名受益者治疗指标；百分比项与固定项均乘20%。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c2HealingMetricId }] }
      },
      {
        id: "baizhu.c2.healing-trigger-cadence",
        summary: "游丝徵灵·切每5秒至多触发一次。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "五秒间隔已约束装备所需的战技命中机会；独立治疗指标只计算一次返回治疗，不推导循环总治疗量。"
      }
    ]
  },
  {
    source: { characterId: "Baizhu", rank: 3 },
    clauses: [{
      id: "baizhu.c3.burst-level",
      summary: "愈气全形论技能等级提高3级，最高15级。",
      evidence: [`${source}#c3`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Baizhu", rank: 4 },
    clauses: [{
      id: "baizhu.c4.party-elemental-mastery",
      summary: "施放愈气全形论后15秒，附近队伍角色元素精通提高80点。",
      evidence: [`${source}#c4`, "既有显式施放后快照效果。"],
      status: "implemented",
      execution: { actionEffects: [c4PartyElementalMastery] }
    }]
  },
  {
    source: { characterId: "Baizhu", rank: 5 },
    clauses: [{
      id: "baizhu.c5.skill-level",
      summary: "太素诊要技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`, "共享天赋等级修正；C2的20%回复同步读取升级后的E参数。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Baizhu", rank: 6 },
    clauses: [
      {
        id: "baizhu.c6.spiritvein-max-hp-additive-damage",
        summary: "灵气脉伤害在基础伤害区追加白术生命值上限的8%。",
        evidence: [`${source}#c6`, "既有同段生命倍率效果。"],
        status: "implemented",
        execution: { actionEffects: [c6SpiritveinHpDamage] }
      },
      {
        id: "baizhu.c6.sprite-hit-shield-and-spiritvein",
        summary: "游丝徵灵或游丝徵灵·切命中时必定产生无郤气护盾，并可按既有单次护盾与灵气脉公式求值。",
        evidence: [`${source}#c6`, "现有最大可达单次无郤气护盾与灵气脉指标；普通游丝与C2切共用相同单次结果。"],
        status: "implemented",
        execution: { references: [
          {
            actionId: c6SpiritveinActionId,
            field: "rangeBySourceConstellation",
            index: 0,
            kind: "scenario_parameter",
            parameterId: "c6-gossamer-sprite-seamless-shield-spiritvein-current"
          },
          { kind: "metric", metricId: c6SpiritveinActionId }
        ] }
      },
      {
        id: "baizhu.c6.per-sprite-trigger-limit",
        summary: "每个游丝徵灵或游丝徵灵·切至多触发一次护盾。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "当前只求值一次已触发的护盾或灵气脉，不模拟多只游丝的生成顺序与循环次数。"
      }
    ]
  }
]

export const baizhuConstellationProjection = projectCombatConstellations(baizhuConstellations)
