import { declareSkillCastCapability, type CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "固定7.1命座原文"
const thirdSkyladderActionId = "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave"

const extraSkillCharge: CombatCapability = {
  ...declareSkillCastCapability("xianyun", 4, { initialUses: 2 }),
  id: "xianyun.kit.extra-skill-charge",
  minimumSourceConstellation: 1
}

const c2PlungeBaseDamage: CombatActionEffect = {
  activation: "maximum_reachable",
  exclusivity: { group: "xianyun-consider-the-adeptus-plunge-base-damage", variant: "c2" },
  id: "xianyun.constellation.2.consider_the_adeptus_in_her_realm.plunge_base_damage",
  label: "鹤唳远人间 · C2 下落攻击坠地冲击基础伤害提升",
  requiresRecipientOnField: true,
  source: {
    characterId: "Xianyun",
    kind: "character",
    minimumSourceAscension: 4,
    minimumSourceConstellation: 2
  },
  target: "baseDamageFlat",
  targetFilter: { attackKinds: ["plunge"], plungeImpactOnly: true },
  value: {
    kind: "source_final_attack",
    maximumValue: { kind: "fixed", value: 18000 },
    multiplier: { kind: "fixed", value: 4 },
    sourceAttackSnapshotEffectIds: ["xianyun.constellation.2.white_clouds_at_dawn.self_attack_percent"]
  }
}

const c2SelfAttack: CombatActionEffect = {
  activation: "active",
  id: "xianyun.constellation.2.white_clouds_at_dawn.self_attack_percent",
  label: "鹤唳远人间 · C2 施放步天梯后闲云攻击力提高20%",
  requiredActiveEffectIds: [c2PlungeBaseDamage.id],
  source: { characterId: "Xianyun", kind: "character", minimumSourceConstellation: 2 },
  target: "attackPercent",
  targetFilter: { excludedActionIds: [thirdSkyladderActionId], recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.2 }
}

const c2ThirdSkyladderSelfAttack: CombatActionEffect = {
  activation: "automatic",
  id: "xianyun.constellation.2.white_clouds_at_dawn.third_skyladder.self_attack_percent",
  label: "鹤唳远人间 · C2 三次步天梯冲击波固定处于施放步天梯后的20%攻击力快照",
  source: { characterId: "Xianyun", kind: "character", minimumSourceConstellation: 2 },
  target: "attackPercent",
  targetFilter: { actionIds: [thirdSkyladderActionId], recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.2 }
}

const c4PartyHealing: CombatCapability = {
  id: "xianyun.constellation.4.mystery-millet-gourmet.party-healing",
  label: "奥妙烹黍珠 · 三次步天梯后的闲云冲击波命中时治疗附近全队",
  kind: "healing",
  minimumSourceConstellation: 4,
  recipient: "party",
  sourceFieldPresence: "on_field",
  sustained: false
}

const c6ThirdSkyladderCritDamage: CombatActionEffect = {
  activation: "automatic",
  id: "xianyun.constellation.6.they_call_her_cloud_retainer.third_skyladder.crit_damage",
  label: "知是留云僊 · C6 三次步天梯后的闲云冲击波暴击伤害提高70%",
  source: { characterId: "Xianyun", kind: "character", minimumSourceConstellation: 6 },
  target: "critDamage",
  targetFilter: {
    actionIds: [thirdSkyladderActionId],
    attackKinds: ["plunge"],
    recipientSourceRelation: "source"
  },
  value: { kind: "fixed", value: 0.7 }
}

/** Reviewed six-rank inventory; execution preserves the selected single-action and single-heal conventions. */
export const xianyunConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Xianyun", rank: 1 },
    clauses: [{
      id: "xianyun.c1.extra-skill-charge",
      summary: "朝起鹤云的可用次数增加1次。",
      status: "implemented",
      evidence: [`${source} Xianyun.constellation.1`, "既有战技施放能力声明"],
      execution: { capabilities: [extraSkillCharge] }
    }]
  },
  {
    source: { characterId: "Xianyun", rank: 2 },
    clauses: [
      {
        id: "xianyun.c2.self-attack",
        summary: "施放步天梯后，闲云自身攻击力提高20%，持续15秒。",
        status: "implemented",
        evidence: [`${source} Xianyun.constellation.2`,
          "三次步天梯冲击波按动作必经状态自动应用；其余下落动作沿用既有来源攻击快照，两个动作范围互斥。"],
        execution: { actionEffects: [c2SelfAttack, c2ThirdSkyladderSelfAttack] }
      },
      {
        id: "xianyun.c2.enhanced-plunge-base-damage",
        summary: "细想应是洞中仙给当前场上角色的下落攻击坠地冲击基础伤害提升改为闲云最终攻击力的400%，上限18000；不提高空中碰撞。",
        status: "implemented",
        evidence: [`${source} Xianyun.constellation.2`, "C2替代档与来源攻击快照复用；真实前台和显式坠地冲击筛选，不把下落类别等同于坠地命中。"],
        execution: { actionEffects: [c2PlungeBaseDamage] }
      },
      {
        id: "xianyun.c2.plunge-trigger-frequency",
        summary: "同一次下落攻击只提高一名敌人的一次坠地冲击伤害，每名角色每0.4秒至多触发一次。",
        status: "out_of_scope",
        evidence: [`${source} Xianyun.constellation.2`],
        reason: "当前只计算一次选定目标的单次坠地冲击，不模拟多目标分配或连续触发间隔。"
      }
    ]
  },
  {
    source: { characterId: "Xianyun", rank: 3 },
    clauses: [{
      id: "xianyun.c3.burst-level",
      summary: "暮集竹星技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Xianyun.constellation.3`, "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Xianyun", rank: 4 },
    clauses: [
      {
        id: "xianyun.c4.third-skyladder-party-healing-capability",
        summary: "三次步天梯后的闲云冲击波命中敌人时，为附近全队恢复闲云最终攻击力150%的生命值。",
        status: "implemented",
        evidence: [`${source} Xianyun.constellation.4`, "用户确认独立三次步天梯冲击波治疗，不与元素爆发治疗合并。"],
        execution: { capabilities: [c4PartyHealing] }
      },
      {
        id: "xianyun.c4.third-skyladder-party-healing-value",
        summary: "所选单次治疗按三次步天梯档位的150%闲云最终攻击力计算，并选择一名附近队友作为受益者。",
        status: "implemented",
        evidence: [`${source} Xianyun.constellation.4`, "用户确认独立三次步天梯冲击波单名队友治疗指标。"],
        execution: { references: [{ kind: "metric", metricId: "xianyun.constellation.4.white-clouds-at-dawn.third-skyladder.party-healing" }] }
      },
      {
        id: "xianyun.c4.first-second-skyladder-party-healing",
        summary: "一或两次步天梯后的闲云冲击波命中时，分别恢复闲云攻击力50%或80%的生命值。",
        status: "out_of_scope",
        evidence: [`${source} Xianyun.constellation.4`],
        reason: "用户确认本批只新增三次步天梯的150%治疗指标，不新增一、二次档位。"
      },
      {
        id: "xianyun.c4.healing-cooldown",
        summary: "冲击波治疗每5秒至多触发一次。",
        status: "out_of_scope",
        evidence: [`${source} Xianyun.constellation.4`],
        reason: "独立指标只计算一次已触发的治疗，不按冷却推导循环次数。"
      }
    ]
  },
  {
    source: { characterId: "Xianyun", rank: 5 },
    clauses: [{
      id: "xianyun.c5.skill-level",
      summary: "朝起鹤云技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Xianyun.constellation.5`, "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Xianyun", rank: 6 },
    clauses: [
      {
        id: "xianyun.c6.third-skyladder-wave-crit-damage",
        summary: "三次步天梯后的闲云冲击波暴击伤害提高70%。",
        status: "implemented",
        evidence: [`${source} Xianyun.constellation.6`, "既有三次步天梯冲击波动作与自动暴击伤害声明"],
        execution: { actionEffects: [c6ThirdSkyladderCritDamage] }
      },
      {
        id: "xianyun.c6.first-second-skyladder-wave-crit-damage",
        summary: "一或两次步天梯后的闲云冲击波暴击伤害分别提高15%或35%。",
        status: "out_of_scope",
        evidence: [`${source} Xianyun.constellation.6`],
        reason: "当前只维护三次步天梯冲击波动作与指标，不以70%档位代替缺失的一、二次动作。"
      },
      {
        id: "xianyun.c6.skill-cooldown-bypass",
        summary: "施放暮集竹星后16秒内，朝起鹤云不进入冷却，施放8次后移除。",
        status: "out_of_scope",
        evidence: [`${source} Xianyun.constellation.6`],
        reason: "冷却绕过和八次额度改变循环中的施放次数，不改变当前单次冲击波或治疗数值。"
      }
    ]
  }
]

export const xianyunConstellationProjection = projectCombatConstellations(xianyunConstellations)
