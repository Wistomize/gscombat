import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sangonomiyakokomi.json"

const burstAttackHealingMetricId =
  "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal_charged.healing"
const burstFinalNormalActionId =
  "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit"
const skillHealingMetricId = "sangonomiya_kokomi.skill.kurages_oath.bake_kurage.heal_tick"

/** Owns Kokomi's cumulative constellations while keeping rotation-only effects outside single-hit outputs. */
export const sangonomiyaKokomiConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "SangonomiyaKokomi", rank: 1 },
    clauses: [{
      id: "sangonomiya-kokomi.c1.ceremonial-garment.final-normal.fish",
      summary: "海人化羽期间普通攻击最后一击额外释放游鱼，造成生命值上限30%的水元素伤害，且不视为普通攻击伤害。",
      evidence: [`${source}#c1`, "用户确认将末段普攻与游鱼作为同一指标内的两个独立事件。"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "automatic",
          id: "sangonomiya_kokomi.constellation.1.at_waters_edge.final_normal.fish",
          label: "决水于溪 · C1 普通攻击末段额外游鱼（30%生命值，非普通攻击伤害）",
          source: { characterId: "SangonomiyaKokomi", kind: "character", minimumSourceConstellation: 1 },
          target: "additionalDamageEvent",
          targetFilter: { actionIds: [burstFinalNormalActionId], recipientSourceRelation: "source" },
          value: {
            canCrit: true,
            coefficient: { kind: "fixed", value: 0.3 },
            element: "hydro",
            expectedTriggerProbability: 1,
            kind: "additional_damage_event",
            reactionPolicy: "none",
            scalingStat: "hp"
          }
        }]
      }
    }]
  },
  {
    source: { characterId: "SangonomiyaKokomi", rank: 2 },
    clauses: [
      {
        id: "sangonomiya-kokomi.c2.bake-kurage.low-hp-healing",
        summary: "化海月治疗生命值不高于50%的角色时，额外回复心海生命值上限的4.5%。",
        evidence: [`${source}#c2`, "化海月单跳治疗的条件生命倍率项。"],
        status: "implemented",
        execution: {
          references: [{
            field: "conditionalScalingBonuses",
            index: 0,
            kind: "metric_term",
            metricId: skillHealingMetricId
          }]
        }
      },
      {
        id: "sangonomiya-kokomi.c2.ceremonial-garment.low-hp-healing",
        summary: "海人化羽期间普攻或重击治疗生命值不高于50%的角色时，额外回复心海生命值上限的0.6%。",
        evidence: [`${source}#c2`, "海人化羽普攻/重击单次治疗的条件生命倍率项。"],
        status: "implemented",
        execution: {
          references: [{
            field: "conditionalScalingBonuses",
            index: 0,
            kind: "metric_term",
            metricId: burstAttackHealingMetricId
          }]
        }
      }
    ]
  },
  {
    source: { characterId: "SangonomiyaKokomi", rank: 3 },
    clauses: [{
      id: "sangonomiya-kokomi.c3.burst-level",
      summary: "海人化羽的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "SangonomiyaKokomi", rank: 4 },
    clauses: [
      {
        id: "sangonomiya-kokomi.c4.ceremonial-garment.normal-attack-speed",
        summary: "海人化羽期间普通攻击速度提高10%。",
        evidence: [`${source}#c4`, "现有产品只计算单次动作，不维护普通攻击次数窗口。"],
        status: "out_of_scope",
        reason: "攻击速度不改变所选末段普通攻击的单次伤害；当前也没有会消费普通攻击次数窗口的装备能力。"
      },
      {
        id: "sangonomiya-kokomi.c4.ceremonial-garment.normal-hit-energy",
        summary: "海人化羽期间普通攻击命中恢复0.8点元素能量，每0.2秒至多触发一次。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "命中回能和触发间隔不改变当前单次伤害或单次治疗数值，当前不模拟能量循环。"
      }
    ]
  },
  {
    source: { characterId: "SangonomiyaKokomi", rank: 5 },
    clauses: [{
      id: "sangonomiya-kokomi.c5.skill-level",
      summary: "海月之誓的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "SangonomiyaKokomi", rank: 6 },
    clauses: [{
      id: "sangonomiya-kokomi.c6.ceremonial-garment.hydro-damage-bonus",
      summary: "海人化羽期间普攻或重击治疗生命值不低于80%的角色后，心海获得40%水元素伤害加成，持续4秒。",
      evidence: [`${source}#c6`, "既有显式珊瑚一心水伤状态。"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "active",
          id: "sangonomiya_kokomi.constellation.6.sango_isshin.bake_kurage_heal.hydro_damage_bonus",
          label: "珊瑚一心 · C6 海人化羽期间普攻/重击治疗生命值不低于80%角色后（水元素伤害加成+40%，4秒）",
          source: { characterId: "SangonomiyaKokomi", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          targetFilter: { elements: ["hydro"], recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.4 }
        }]
      }
    }]
  }
]

export const sangonomiyaKokomiConstellationProjection =
  projectCombatConstellations(sangonomiyaKokomiConstellations)
