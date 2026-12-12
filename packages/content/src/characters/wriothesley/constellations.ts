import { afterSkillUntilExit, whileSourceOnField } from "../../combat/capabilities.js"
import {
  projectCombatConstellations, type CombatConstellationDefinition, type CombatConstellationExecutionReference
} from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

import {
  wriothesleyActionIds as actions, wriothesleyOrdinaryRebukeActionIds,
  wriothesleyStellarActionIds, wriothesleyStellarAlternatingActionIds
} from "./actions.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/wriothesley.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Wriothesley_gen.json"

/** Maps authored event gates to their canonical constellation owner without duplicating formulas. */
function eventReferences(actionIds: readonly string[], eventIds: readonly string[]): CombatConstellationExecutionReference[] {
  return actionIds.flatMap((actionId) => eventIds.map((eventId) => ({ kind: "event" as const, actionId, eventId })))
}

/** Keeps ordinary and stellar hit critical bonuses distinct from transferable character-panel stats. */
function criticalEffects(stellar: boolean): CombatActionEffect[] {
  const prefix = stellar ? "wriothesley.constellation.6.radiance"
    : "wriothesley.constellation.6.esteem_for_the_innocent.rebuke_vaulting_fist"
  return ([{ target: "critRate", suffix: "crit_rate", value: 0.1, name: "暴击率提高10%" },
    { target: "critDamage", suffix: "crit_damage", value: 0.8, name: "暴击伤害提高80%" }] as const).map((entry) => ({
    activation: "automatic", id: `${prefix}.${entry.suffix}`,
    label: `予无罪者以念抚 · C6 ${stellar ? "辉映强化拳／天辉拳及对应冰锥" : "惩戒·凌跃拳及普通冰锥"}${entry.name}`,
    source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
    lifecycle: whileSourceOnField("只在莱欧斯利真实前台生效；逐段事件另校验生命、辉映或普通恩典准备，不作为可分享面板双暴。"),
    target: entry.target, ...(entry.target === "critRate" ? { critRateScope: "hit" as const } : {}),
    targetFilter: { actionIds: stellar ? wriothesleyStellarActionIds : wriothesleyOrdinaryRebukeActionIds,
      recipientSourceRelation: "source", ...(stellar ? {
        specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true
      } as const : {}) },
    value: { kind: "fixed", value: entry.value }
  }))
}

/** Six cumulative ranks own ordinary and upgraded execution, including intentional scope exclusions. */
export const wriothesleyConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Wriothesley", rank: 1 }, clauses: [
    { id: "wriothesley.c1.gracious-rebuke-preparation",
      summary: "低于60%生命或寒烈的惩裁强化第五段命中时获得恩典之诫，每2.5秒最多一次，需要突破一。",
      status: "implemented", evidence: [`${source}#c1`, "用户确认C1起默认此前强化第五段已准备，C0仍严格校验生命低于60%；仅计算一次重击，不模拟2.5秒循环。"],
      execution: { references: [
        { kind: "event", actionId: actions.rebuke, eventId: "rebuke-vaulting-fist", gate: "replacement" },
        { kind: "event", actionId: actions.rebuke, eventId: "rebuke-vaulting-fist-c1-prepared" }
      ] }
    },
    { id: "wriothesley.c1.rebuke-damage-bonus",
      summary: "普通惩戒·凌跃拳的伤害提升由50%替换为200%，需要突破一。",
      status: "implemented", evidence: [`${source}#c1`, "与A1共用互斥组；C1替换A1，不叠成250%，不进入辉映星反应增伤。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "wriothesley.constellation.1.terror_for_the_evildoers.rebuke_vaulting_fist.damage_bonus",
        label: "予行恶者以惩惧 · C1 惩戒·凌跃拳伤害加成提高至200%（普通冰锥同样适用）",
        source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 1 },
        lifecycle: whileSourceOnField("普通恩典拳按此前第五段命中已准备；只作用于本人真实前台，不与A1的50%或辉映C1的50%叠加。"),
        exclusivity: { group: "wriothesley-rebuke-damage-bonus", variant: "constellation1", automaticPriority: 1 },
        target: "damageBonus", targetFilter: { actionIds: wriothesleyOrdinaryRebukeActionIds, recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 2 }
      }] }
    },
    { id: "wriothesley.c1.chilling-penalty-extension",
      summary: "普通强化重击或辉映天辉重击命中时延长寒烈的惩裁4秒，每次状态合计至多一次。",
      status: "out_of_scope", evidence: [`${source}#c1`, `${upgradedSource}#constellation1.upgradedDescription`],
      reason: "本轮获批单次拳指标，不模拟状态持续时长或延长额度，不将4秒折算为单次伤害。"
    },
    { id: "wriothesley.c1.upgraded-alternating-stellar-hits", sourceSection: "upgraded",
      summary: "辉映天辉重击与强化第五拳互相准备下一次50%伤害提升，持续5秒。",
      status: "implemented", evidence: [`${upgradedSource}#constellation1.upgradedDescription`,
        "用户确认交替准备默认完成：50%进入星反应增伤区，只给第五拳、天辉拳及各自C6冰锥，第三拳不享受。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "wriothesley.constellation.1.radiance.alternating_hits.damage_bonus",
        label: "予行恶者以惩惧 · C1 天辉拳／强化第五拳交替准备（星超导伤害提高50%）",
        source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 1 },
        lifecycle: afterSkillUntilExit("本人真实前台默认前一次对应拳已命中，处于5秒交替增益窗口；天辉拳仍必须生命低于60%，普通C1的准备不能绕过。"),
        target: "specialReactionDamageBonus",
        targetFilter: { actionIds: wriothesleyStellarAlternatingActionIds, recipientSourceRelation: "source",
          specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true },
        value: { kind: "fixed", value: 0.5 }
      }] }
    }
  ] },
  { source: { characterId: "Wriothesley", rank: 2 }, clauses: [
    { id: "wriothesley.c2.edict-burst-damage",
      summary: "每层检偿之敕提供40%爆发伤害提升，满五层为200%，需要突破四。",
      status: "implemented", evidence: [`${source}#c2`, "用户确认E及A4五层默认已准备；仅Q普通增伤，不移入星反应区。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "wriothesley.constellation.2.shackles_for_the_arrogant.burst.damage_bonus",
        label: "予骄者以拘勒 · C2 满5层检偿之敕（黑金狼噬伤害提高200%）",
        source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 4, minimumSourceConstellation: 2 },
        lifecycle: afterSkillUntilExit("Q单段按本人真实前台、E与A4五层准备，退场清除检偿之敕。"),
        target: "damageBonus", targetFilter: { actionIds: [actions.burst], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 2 }
      }] }
    },
    { id: "wriothesley.c2.upgraded-ordinary-charged-multiplier", sourceSection: "upgraded",
      summary: "升级后五层检偿之敕下的普通重击造成原本130%的伤害，需要突破四。",
      status: "implemented", evidence: [`${upgradedSource}#constellation2.upgradedDescription`,
        "用户批准自身普通惩戒拳基础倍率乘1.3；累计C6普通冰锥也使用此倍率，不缩放外部基础加值。"],
      execution: { references: [
        { kind: "event", actionId: actions.rebuke, eventId: "rebuke-vaulting-fist-c1-prepared", gate: "replacement" },
        ...eventReferences([actions.rebuke], ["rebuke-vaulting-fist-c2-before-a4", "rebuke-vaulting-fist-c2-full-edicts"])
      ] }
    },
    { id: "wriothesley.c2.upgraded-ordinary-normal-multiplier", sourceSection: "upgraded",
      summary: "升级后五层检偿之敕、不处于辉映的普通攻击造成原本125%的伤害。",
      status: "out_of_scope", evidence: [`${upgradedSource}#constellation2.upgradedDescription`,
        "2026-12-12 用户确认按固定原文：辉映中的普通冰伤拳不乘1.25；资料分歧见第十七批记录。"],
      reason: "辉映期间普通第一、二、四拳不享受此倍率。非辉映满五层普通拳没有公开指标，底层未强化第一拳也未准备五层，不将倍率套到重击或星伤。"
    },
    { id: "wriothesley.c2.upgraded-stellar-conversion", sourceSection: "upgraded",
      summary: "升级后五层检偿之敕且处于辉映，强化第三/第五拳及天辉拳改为90%/120%/150%的星超导伤害。",
      status: "implemented", evidence: [`${upgradedSource}#constellation2.upgradedDescription`,
        "用户批准替换60%/80%/100%基础转换，仅突破四后适用；N3/N5先乘E，天辉不乘E。"],
      execution: { references: [
        ...wriothesleyStellarActionIds.map((actionId): CombatConstellationExecutionReference => ({
          kind: "event", actionId, eventId: "stellar-hit", gate: "replacement"
        })),
        ...eventReferences(wriothesleyStellarActionIds, ["stellar-hit-c2-before-a4", "stellar-hit-c2-full-edicts"])
      ] }
    }
  ] },
  { source: { characterId: "Wriothesley", rank: 3 }, clauses: [{ id: "wriothesley.c3.normal-level",
    summary: "普通攻击·迅烈倾霜拳等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Wriothesley", rank: 4 }, clauses: [
    { id: "wriothesley.c4.rebuke-self-healing",
      summary: "普通惩戒·凌跃拳自疗提高至50%生命上限，需要突破一。",
      status: "out_of_scope", evidence: [`${source}#c4`, "用户明确本轮不新增自疗指标。"],
      reason: "保留自疗能力供装备资格读取，但不计算自疗量；辉映天辉自疗不套用普通C4的50%。"
    },
    { id: "wriothesley.c4.overflow-healing-attack-speed",
      summary: "溢出治疗时，前台本人获得20%攻速4秒；本人后台时使全队获得10%攻速6秒，两者不叠加。",
      status: "out_of_scope", evidence: [`${source}#c4`],
      reason: "当前获批指标均为单次伤害，不模拟溢出治疗或攻速时序，不将攻速换算为单次倍率。"
    },
    { id: "wriothesley.c4.upgraded-stellar-protection-and-speed", sourceSection: "upgraded",
      summary: "辉映下上述效果改为本人受到伤害降低25%、攻速提高20%，附近其他队友攻速提高10%。",
      status: "out_of_scope", evidence: [`${upgradedSource}#constellation4.upgradedDescription`],
      reason: "本轮不新增减伤、攻速或自疗指标，不把这些属性加进星超导单次伤害；辉映天辉自疗保留30%而非普通C4的50%。"
    }
  ] },
  { source: { characterId: "Wriothesley", rank: 5 }, clauses: [{ id: "wriothesley.c5.burst-level",
    summary: "黑金狼噬等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Wriothesley", rank: 6 }, clauses: [
    { id: "wriothesley.c6.rebuke-critical-bonuses",
      summary: "普通惩戒·凌跃拳暴击率提高10%、暴击伤害提高80%，需要突破一。",
      status: "implemented", evidence: [`${source}#c6`, "普通本体与独立普通冰锥同享双暴；仅命中属性，实际前台且突破一才生效。"],
      execution: { actionEffects: criticalEffects(false), references: [
        { kind: "scenario_parameter", actionId: actions.legacyC6Rebuke, parameterId: "c6-rebuke-vaulting-fist-ready",
          field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: actions.legacyC6Rebuke },
        ...eventReferences([actions.legacyC6Rebuke], ["rebuke-vaulting-fist", "rebuke-vaulting-fist-c2-full-edicts"])
      ] }
    },
    { id: "wriothesley.c6.rebuke-icicle",
      summary: "普通惩戒拳额外生成原本100%冰伤的冰锥，视为重击伤害，需要突破一。",
      status: "implemented", evidence: [`${source}#c6`, "保留独立普通冰锥稳定ID，读取auto[6]及累计C3等级；继承普通C1、C2与C6双暴，不混入星冰锥。"],
      execution: { references: [
        { kind: "scenario_parameter", actionId: actions.ordinaryIcicle, parameterId: "c6-rebuke-vaulting-fist-icicle-ready",
          field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: actions.ordinaryIcicle },
        ...eventReferences([actions.ordinaryIcicle], ["c6-rebuke-vaulting-fist-icicle", "c6-rebuke-vaulting-fist-icicle-c2-full-edicts"])
      ] }
    },
    { id: "wriothesley.c6.upgraded-stellar-critical-and-icicle", sourceSection: "upgraded",
      summary: "辉映强化拳与天辉拳获得10%暴击率及80%暴伤；第五拳与天辉拳另生成原本20%星超导冰锥。",
      status: "implemented", evidence: [`${upgradedSource}#constellation6.upgradedDescription`,
        "用户批准双暴覆盖N3/N5/天辉及冰锥；N5和天辉指标各合计本体与独立20%基础冰锥，Fpost按每段完整结算，不乘20%。"],
      execution: { actionEffects: criticalEffects(true), references: [
        ...eventReferences(wriothesleyStellarAlternatingActionIds, ["c6-stellar-icicle-before-a4", "c6-stellar-icicle"])
      ] }
    }
  ] }
]

export const wriothesleyConstellationProjection = projectCombatConstellations(wriothesleyConstellations)
