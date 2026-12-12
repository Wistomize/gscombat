import { whileSourceOnField } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lyney.json"
const reprisedActionId = "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised"

/** Owns six cumulative ranks with reviewed preparation and single-hit boundaries. */
export const lyneyConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Lyney", rank: 1 }, clauses: [
    { id: "lyney.c1.additional-hat-and-prop-surplus",
      summary: "怪笑猫猫帽最多同时存在2顶；隐具魔术箭命中时召唤2顶并额外积累1层隐具余数，每15秒最多一次。",
      status: "out_of_scope", evidence: [`${source}#c1`, "用户确认本批不新增猫帽、余数或A1帽弹指标，也不合入现有主箭。"],
      reason: "当前指标保持主箭单次命中；不计算额外猫帽、隐具余数及猫帽的A1强化，不把帽子数量或余数层数乘入主箭。"
    }
  ] },
  { source: { characterId: "Lyney", rank: 2 }, clauses: [
    { id: "lyney.c2.on-field-crit-damage",
      summary: "林尼在场时每2秒获得1层集意专注，每层提高20%暴击伤害，最多3层；退场时解除。",
      status: "implemented", evidence: [`${source}#c2`, "自有SQLite Lyney/constellation2[0..2]；用户确认本人真实前台默认满3层，退场清除。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "lyney.constellation.2.conclusive_ovation.full_stacks.crit_damage",
        label: "巧言贴耳的诱引 · C2 在场满3层集意专注（林尼暴击伤害提高60%）",
        source: { characterId: "Lyney", kind: "character", minimumSourceConstellation: 2 },
        lifecycle: whileSourceOnField("用户确认本人真实前台默认满3层集意专注；退场立即清除，未知前台不准备，后台来源属性不获得60%暴伤。"),
        target: "critDamage",
        targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.6 }
      }] }
    }
  ] },
  { source: { characterId: "Lyney", rank: 3 }, clauses: [
    { id: "lyney.c3.normal-level", summary: "普通攻击·迫牌易位式等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c3`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
    }
  ] },
  { source: { characterId: "Lyney", rank: 4 }, clauses: [
    { id: "lyney.c4.pyro-charged-hit-resistance-reduction",
      summary: "本人火元素重击命中后，该敌人火元素抗性降低20%，持续6秒。",
      status: "implemented", evidence: [`${source}#c4`, "用户确认此前本人火重击已命中、6秒减抗窗口已准备；敌方减益退场保留。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "lyney.constellation.4.well_versed_well_rehearsed.pyro_charged_attack.pyro_resistance_reduction",
        label: "熟稔习练的筹谋 · C4 火元素重击已命中目标（火元素抗性降低 20%，6秒）",
        source: { characterId: "Lyney", kind: "character", minimumSourceConstellation: 4 },
        lifecycle: {
          kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "capability", sourceFieldPresence: "on_field",
            capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["charged"], elements: ["pyro"] } },
          explanation: "按此前林尼本人火元素重击命中准备，不回溯本次首击；敌方6秒减抗窗口内来源可退场，全队前后台火伤均适用。"
        },
        target: "enemyResistanceReduction",
        targetFilter: { elements: ["pyro"] },
        value: { kind: "fixed", value: 0.2 }
      }] }
    }
  ] },
  { source: { characterId: "Lyney", rank: 5 }, clauses: [
    { id: "lyney.c5.burst-level", summary: "大魔术·灵迹巡游等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }
  ] },
  { source: { characterId: "Lyney", rank: 6 }, clauses: [
    { id: "lyney.c6.pyrotechnic-strike-reprised",
      summary: "发射隐具魔术箭时额外发射礼花术弹·重奏，造成礼花术弹80%的伤害，视为重击伤害。",
      status: "implemented", evidence: [`${source}#c6`, "保持既有独立无反应重击指标：auto[14]乘80%，累计C3普攻等级；不合入主箭或猫帽，不叠加A1。"],
      execution: { references: [
        { kind: "scenario_parameter", actionId: reprisedActionId,
          parameterId: "c6-pyrotechnic-strike-reprised-ready", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: reprisedActionId }
      ] }
    }
  ] }
]

export const lyneyConstellationProjection = projectCombatConstellations(lyneyConstellations)
