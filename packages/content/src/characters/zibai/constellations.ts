import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/zibai.json"
export const zibaiFourthLunarActionId = "zibai.normal.lunar_phase_shift.fourth_hit.lunar_crystallize"

/** Six cumulative ranks own the reviewed preparation and single-hit execution. */
export const zibaiConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Zibai", rank: 1 }, clauses: [{
    id: "zibai.c1.first-stride", status: "implemented",
    summary: "默认本次为月转时隙首次灵驹飞踏，第二段月结晶增伤220%。",
    evidence: [source + "#c1", "用户确认首次飞踏已准备，不推算循环次数。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "zibai.constellation.1.first_spirit_steed_stride.lunar_crystallize_damage_bonus",
      label: "出勃然而入寥然 · C1 每次月转时隙首次灵驹飞踏第二段月结晶反应伤害提升220%",
      source: { characterId: "Zibai", kind: "character", minimumSourceConstellation: 1 },
      target: "specialReactionDamageBonus",
      targetFilter: {
        actionIds: ["zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"],
        recipientSourceRelation: "source",
        specialReactionKinds: ["lunar_crystallize"]
      },
      value: { kind: "fixed", value: 2.2 }
    }] }
  }, {
    id: "zibai.c1.resources", status: "out_of_scope",
    summary: "进入月转时隙获得100浮光，飞踏施放上限增至5次。", evidence: [source + "#c1"],
    reason: "单次指标已按可施放准备；资源获取及整轮次数不转换为本次命中的倍率。"
  }] },
  { source: { characterId: "Zibai", rank: 2 }, clauses: [{
    id: "zibai.c2.moonfall-addition", status: "implemented",
    summary: "满辉且解锁A1时，太阴降为飞踏第二段额外增加550%最终防御的后置固定加值，与A1的60%相加。",
    evidence: [source + "#c2", "固定原文明确需要解锁月下素娥降仙；原有后置乘区保持不变。"],
    execution: { actionEffects: [{
      activation: "automatic",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "zibai.constellation.2.full_moonsign.spirit_steed_second_hit.base_damage",
      label: "化于生而死于尸 · C2 满辉太阴降（灵驹飞踏第二段伤害额外增加值为550%防御力）",
      source: { characterId: "Zibai", kind: "character", minimumSourceConstellation: 2, minimumSourceAscension: 1 },
      target: "specialReactionFlatDamageAddition",
      targetFilter: {
        actionIds: ["zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"],
        recipientSourceRelation: "source",
        specialReactionKinds: ["lunar_crystallize"]
      },
      value: {
        kind: "source_final_defense",
        multiplier: { kind: "fixed", value: 5.5 },
        sourceDefenseSnapshotEffectIds: [
          "zibai.passive.other_geo.defense_percent.stack_1",
          "zibai.passive.other_geo.defense_percent.stack_2",
          "zibai.passive.other_geo.defense_percent.stack_3",
          "illuga.constellation.4.active_character.defense"
        ]
      }
    }] }
  }, {
    id: "zibai.c2.party-bonus", status: "implemented",
    summary: "默认月转时隙已准备，全队前后台月结晶伤害提升30%。",
    evidence: [source + "#c2", "用户确认不额外添加来源必须前台的条件。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "zibai.constellation.2.lunar_phase_shift.lunar_crystallize_damage_bonus",
      label: "化于生而死于尸 · C2 月转时隙期间全队月结晶反应伤害提升30%",
      source: { characterId: "Zibai", kind: "character", minimumSourceConstellation: 2 },
      target: "specialReactionDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_crystallize"] },
      value: { kind: "fixed", value: 0.3 }
    }] }
  }] },
  { source: { characterId: "Zibai", rank: 3 }, clauses: [{
    id: "zibai.c3.skill-level", status: "implemented", summary: "天地忽然身等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Zibai", rank: 4 }, clauses: [{
    id: "zibai.c4.fourth-lunar-hit", status: "implemented",
    summary: "默认飞踏命中已准备月涣华，下一次普攻第四段额外月结晶自身倍率为原本250%。",
    evidence: [source + "#c4", "用户批准独立单段，外部后置固定加值不放大。"],
    execution: { references: [
      { kind: "event", actionId: zibaiFourthLunarActionId, eventId: "fourth-lunar-hit", gate: "replacement" },
      { kind: "event", actionId: zibaiFourthLunarActionId, eventId: "moon-splendor-fourth-lunar-hit" }
    ] }
  }, {
    id: "zibai.c4.combo-retention", status: "out_of_scope",
    summary: "月转时隙中的普攻连击段数不会重置。", evidence: [source + "#c4"],
    reason: "只维护指定第四段的单次伤害，不模拟普攻连段过程或攻击频率。"
  }] },
  { source: { characterId: "Zibai", rank: 5 }, clauses: [{
    id: "zibai.c5.burst-level", status: "implemented", summary: "三垣威仪法等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Zibai", rank: 6 }, clauses: [{
    id: "zibai.c6.full-floating-points", status: "implemented",
    summary: "默认消耗100浮光，超出70点的30点提供48%擢升，本次与随后3秒内的本人月结晶均适用。",
    evidence: [source + "#c6", "用户确认满额及后续窗口已准备，Q第二段同样适用。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "zibai.constellation.6.maximum_time_gap.lunar_crystallize_elevation",
      label: "天地忽如一远行 · C6 消耗100点时隙浮光（月结晶反应伤害擢升48%）",
      source: { characterId: "Zibai", kind: "character", minimumSourceConstellation: 6 },
      target: "specialReactionElevation",
      targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["lunar_crystallize"] },
      value: { kind: "fixed", value: 0.48 }
    }] }
  }, {
    id: "zibai.c6.resource-generation", status: "out_of_scope",
    summary: "浮光积攒效率提高50%，飞踏消耗全部浮光。", evidence: [source + "#c6"],
    reason: "使用已批准的100点快照，不推演资源生成、下一轮施放或循环频率。"
  }] }
]

export const zibaiConstellationProjection = projectCombatConstellations(zibaiConstellations)
