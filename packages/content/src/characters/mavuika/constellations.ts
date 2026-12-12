import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { mavuikaKiongoziPreparation, mavuikaSunfellSliceActionIds, mavuikaUnpreparedActionIds } from "./effects.js"

export const mavuikaC6NightsoulHitActionIds = {
  flamestriderCrash: {
    melt: "mavuika.constellation.6.humanitys_name_unfettered.flamestrider_crash.melt",
    none: "mavuika.constellation.6.humanitys_name_unfettered.flamestrider_crash.none",
    vaporize: "mavuika.constellation.6.humanitys_name_unfettered.flamestrider_crash.vaporize"
  },
  scorchingRing: {
    melt: "mavuika.constellation.6.humanitys_name_unfettered.scorching_ring.melt",
    none: "mavuika.constellation.6.humanitys_name_unfettered.scorching_ring.none",
    vaporize: "mavuika.constellation.6.humanitys_name_unfettered.scorching_ring.vaporize"
  }
} as const

export const mavuikaC6FlamestriderCrashActionIds = Object.values(mavuikaC6NightsoulHitActionIds.flamestriderCrash)
export const mavuikaC6ScorchingRingActionIds = Object.values(mavuikaC6NightsoulHitActionIds.scorchingRing)
export const mavuikaC6NightsoulActionIds = [...mavuikaC6FlamestriderCrashActionIds, ...mavuikaC6ScorchingRingActionIds]

const fightingSpiritAttack: CombatActionEffect = {
  activation: "active",
  id: "mavuika.constellation.1.the-nights-lord.earned_fighting_spirit.attack_percent",
  label: "夜主的授记 · C1 已获得战意（攻击力提高40%，8秒）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 1 },
  target: "attackPercent",
  targetFilter: { recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.4 }
}
const nightsoulBaseAttack: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "mavuika.constellation.2.the-ashen-price.nightsoul-blessing.base-attack",
  label: "灰烬的代价 · C2 夜魂加持（基础攻击力提升200点）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 2 },
  target: "baseAttackFlat",
  targetFilter: {
    actionIds: [
      ...mavuikaSunfellSliceActionIds,
      ...mavuikaC6NightsoulActionIds
    ],
    recipientSourceRelation: "source"
  },
  value: { kind: "fixed", value: 200 }
}
const sunfellSliceAdditiveDamage: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "mavuika.constellation.2.the-ashen-price.flamestrider.sunfell-slice.base-damage",
  label: "灰烬的代价 · C2 驰轮车形态（坠日斩增加120%攻击力伤害）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 2 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: {
    actionIds: mavuikaSunfellSliceActionIds,
    recipientSourceRelation: "source"
  },
  value: {
    coefficient: { kind: "fixed", value: 1.2 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "attack"
  }
}
const ringDefenseReduction: CombatActionEffect = {
  activation: "automatic",
  id: "mavuika.constellation.2.the-ashen-price.scorching-ring.enemy-defense-reduction",
  label: "灰烬的代价 · C2 后台焚曜之环（附近敌人防御力降低20%）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 2 },
  target: "enemyDefenseReduction",
  exclusivity: { group: "mavuika-all-fire-armaments-defense-reduction", variant: "scorching-ring", automaticPriority: 2 },
  targetFilter: { excludedActionIds: [...mavuikaSunfellSliceActionIds, ...mavuikaC6ScorchingRingActionIds,
    ...mavuikaUnpreparedActionIds] },
  lifecycle: {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
    applicability: { sourceFieldPresence: "off_field", allowUnknownSourceFieldPresence: true },
    explanation: "按已确认口径，计算队友或后台200%冲撞时玛薇卡已点按战技放环；未知前台不改变队伍身份，明确玛薇卡前台时不按此形态"
  },
  value: { kind: "fixed", value: 0.2 }
}
const kiongoziAdditionalDamageBonus: CombatActionEffect = {
  activation: "automatic",
  id: "mavuika.constellation.4.the-leaders-resolve.kiongozi.damage-bonus",
  label: "「领袖」的觉悟 · C4 基扬戈兹额外伤害加成",
  source: {
    characterId: "Mavuika",
    kind: "character",
    minimumSourceAscension: 4,
    minimumSourceConstellation: 4
  },
  lifecycle: mavuikaKiongoziPreparation,
  target: "damageBonus",
  value: { kind: "fixed", value: 0.1 }
}
const flamestriderCrashDamage: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "mavuika.constellation.6.humanitys-name-unfettered.ring.flamestrider-crash.damage",
  label: "「人之名」解放 · C6 焚曜之环命中追加驰轮车冲撞（200%攻击力）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 6 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: { actionIds: mavuikaC6FlamestriderCrashActionIds, recipientSourceRelation: "source" },
  value: {
    coefficient: { kind: "fixed", value: 2 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "attack"
  }
}
const scorchingRingDamage: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "mavuika.constellation.6.humanitys-name-unfettered.flamestrider.scorching-ring.damage",
  label: "「人之名」解放 · C6 驰轮车形态灼热焚曜之环单次命中（500%攻击力）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 6 },
  target: "matchedActionAdditiveDamageTerm",
  targetFilter: { actionIds: mavuikaC6ScorchingRingActionIds, recipientSourceRelation: "source" },
  value: {
    coefficient: { kind: "fixed", value: 5 },
    kind: "matched_action_additive_damage_term",
    scalingStat: "attack"
  }
}
const flamestriderDefenseReduction: CombatActionEffect = {
  activation: "automatic",
  id: "mavuika.constellation.6.humanitys-name-unfettered.flamestrider.ring.enemy-defense-reduction",
  label: "「人之名」解放 · C6 驰轮车形态召唤焚曜之环（附近敌人防御力降低20%）",
  source: { characterId: "Mavuika", kind: "character", minimumSourceConstellation: 6 },
  target: "enemyDefenseReduction",
  exclusivity: { group: "mavuika-all-fire-armaments-defense-reduction", variant: "flamestrider", automaticPriority: 6 },
  targetFilter: { excludedActionIds: [...mavuikaC6FlamestriderCrashActionIds, ...mavuikaUnpreparedActionIds] },
  lifecycle: {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "none", sourceFieldPresence: "any" },
    applicability: { sourceFieldPresence: "on_field" },
    explanation: "玛薇卡当前前台驾驶驰轮车，灼象使附近敌人减防；该敌方效果也作用于队友后台伤害，与后台焚曜之环不叠加"
  },
  value: { kind: "fixed", value: 0.2 }
}

function c6MetricReferences(actionIds: readonly string[]) {
  return actionIds.flatMap((actionId) => [
    { kind: "metric" as const, metricId: actionId },
    { kind: "scenario_parameter" as const, actionId, parameterId: "c6-all-fire-armaments-hit-ready",
      field: "rangeBySourceConstellation" as const, index: 0 }
  ])
}

/** Reviewed original text, execution ownership and the user-approved single-action form conventions. */
export const mavuikaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Mavuika", rank: 1 },
    clauses: [
      { id: "mavuika.c1.nightsoul-capacity", summary: "夜魂值上限提高至120点", status: "out_of_scope",
        reason: "仅延长夜魂可维持时长；当前指标不模拟夜魂消耗与持续时间。",
        evidence: ["固定7.1命座原文 c1.description"] },
      { id: "mavuika.c1.fighting-spirit-generation", summary: "战意获取效率提升25%", status: "out_of_scope",
        reason: "战意由所选动作的显式输入给定；获取速度不再次放大输入或改变同等战意的一次伤害。",
        evidence: ["固定7.1命座原文 c1.description", "既有 fighting-spirit 动作参数"] },
      { id: "mavuika.c1.earned-fighting-spirit-attack", summary: "获取战意后8秒攻击力提升40%", status: "implemented",
        evidence: ["固定7.1命座原文 c1.description", "沿用已确认的 C1 战意当前快照选项"],
        execution: { actionEffects: [fightingSpiritAttack] } }
    ]
  },
  {
    source: { characterId: "Mavuika", rank: 2 },
    clauses: [
      { id: "mavuika.c2.nightsoul-base-attack", summary: "已明确处于夜魂加持的坠日斩与C6追加段基础攻击力提高200点", status: "implemented",
        evidence: ["固定7.1命座原文 c2.description", "用户2026-10-22确认：普通物理攻击与战技初段暂不假定已夜魂；其他已明确指标保留+200",
          "packages/analyzer/test/integration/characters/mavuika-constellation-effects.test.ts"],
        execution: { actionEffects: [nightsoulBaseAttack] } },
      { id: "mavuika.c2.scorching-ring-defense-reduction", summary: "后台焚曜之环使附近敌人防御力降低20%，可作用于全队前后台伤害", status: "implemented",
        evidence: ["固定7.1命座原文 c2.description", "用户2026-10-22确认：计算队友或200%冲撞默认后台放环，两形态减防最多20%",
          "packages/analyzer/test/integration/characters/mavuika-constellation-effects.test.ts"],
        execution: { actionEffects: [ringDefenseReduction] } },
      { id: "mavuika.c2.flamestrider-normal-charged-addition", summary: "驰轮车普通攻击和重击分别增加60%/90%攻击力伤害",
        status: "out_of_scope", reason: "当前没有驰轮车普通攻击或重击指标；保留的普通首段是未附魔原始普攻，不能冒充驰轮车攻击。",
        evidence: ["固定7.1命座原文 c2.description", "当前已维护动作与指标范围"] },
      { id: "mavuika.c2.sunfell-slice-addition", summary: "驰轮车形态坠日斩增加120%攻击力的同段基础伤害",
        status: "implemented", evidence: ["固定7.1命座原文 c2.description", "既有 matchedActionAdditiveDamageTerm 声明"],
        execution: { actionEffects: [sunfellSliceAdditiveDamage] } }
    ]
  },
  {
    source: { characterId: "Mavuika", rank: 3 },
    clauses: [{ id: "mavuika.c3.burst-level", summary: "燔天之时等级提高3级，最高15级", status: "implemented",
      evidence: ["固定7.1命座原文 c3.description", "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }]
  },
  {
    source: { characterId: "Mavuika", rank: 4 },
    clauses: [
      { id: "mavuika.c4.kiongozi-decay", summary: "基扬戈兹伤害提升不再随时间衰减", status: "out_of_scope",
        reason: "当前单次指标采用已确认的初始/满额增益快照，不模拟时间衰减；无衰减不再额外乘一次。",
        evidence: ["固定7.1命座原文 c4.description", "当前核心动作快照边界"] },
      { id: "mavuika.c4.kiongozi-additional-bonus", summary: "解锁基扬戈兹后，爆发准备使当前前台角色额外获得10%伤害加成，玛薇卡退场后仍保留", status: "implemented",
        evidence: ["固定7.1命座原文 c4.description 与 talents/mavuika.json passive2.description",
          "用户2026-10-22确认：A4满战意40%与C4额外10%均只给前台，来源退场保留",
          "packages/analyzer/test/integration/characters/mavuika-constellation-effects.test.ts"],
        execution: { actionEffects: [kiongoziAdditionalDamageBonus] } }
    ]
  },
  {
    source: { characterId: "Mavuika", rank: 5 },
    clauses: [{ id: "mavuika.c5.skill-level", summary: "称名之刻等级提高3级，最高15级", status: "implemented",
      evidence: ["固定7.1命座原文 c5.description", "共享天赋等级修正"],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }]
  },
  {
    source: { characterId: "Mavuika", rank: 6 },
    clauses: [
      { id: "mavuika.c6.flamestrider-crash", summary: "焚曜之环命中后追加200%攻击力夜魂火元素范围伤害", status: "implemented",
        evidence: ["固定7.1命座原文 c6.description", "既有独立追加段指标，包含无反应/蒸发/融化三个场景"],
        execution: { actionEffects: [flamestriderCrashDamage], references: c6MetricReferences(mavuikaC6FlamestriderCrashActionIds) } },
      { id: "mavuika.c6.scorching-ring-damage", summary: "驰轮车形态灼象每3秒造成一次500%攻击力夜魂火元素范围伤害",
        status: "implemented", evidence: ["固定7.1命座原文 c6.description", "既有灼象单次命中指标，不合计循环次数"],
        execution: { actionEffects: [scorchingRingDamage], references: c6MetricReferences(mavuikaC6ScorchingRingActionIds) } },
      { id: "mavuika.c6.scorching-ring-defense-reduction", summary: "前台驰轮车灼象使附近敌人防御力降低20%，也作用于队友后台伤害，不叠加C2环形态减防", status: "implemented",
        evidence: ["固定7.1命座原文 c6.description", "用户2026-10-22确认：坠日斩与500%灼象前台骑车，200%冲撞后台放环",
          "packages/analyzer/test/integration/characters/mavuika-constellation-effects.test.ts"],
        execution: { actionEffects: [flamestriderDefenseReduction] } },
      { id: "mavuika.c6.traversal", summary: "进一步提升驰轮车通过各种地形的能力", status: "out_of_scope",
        reason: "地形通过能力不改变当前单次伤害或辅助指标。", evidence: ["固定7.1命座原文 c6.description"] },
      { id: "mavuika.c6.out-of-combat-nightsoul", summary: "非战斗驾驶低夜魂时恢复80点夜魂，冷却15秒", status: "out_of_scope",
        reason: "非战斗移动续航不参与当前战斗单次指标。", evidence: ["固定7.1命座原文 c6.description"] }
    ]
  }
]

export const mavuikaConstellationProjection = projectCombatConstellations(mavuikaConstellations)
