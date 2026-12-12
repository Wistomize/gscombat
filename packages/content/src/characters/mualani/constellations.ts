import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/mualani.json"
export const mualaniBiteActionId = "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum"
export const mualaniLegacyC6ActionId = "mualani.constellation.6.spirit_of_the_springs.c1_sharkys_surging_bite.maximum_reachable"

/** C6 removes the first-bite limit; it replaces, rather than stacks with, the same C1 addend. */
export const mualaniConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Mualani", rank: 1 }, clauses: [{
    id: "mualani.c1.first-bite", status: "implemented",
    summary: "进入夜魂加持后的首次巨浪鲨鲨撕咬同段增加66%生命上限；本次默认是本轮首次。",
    evidence: [source + "#c1", "用户确认满层撕咬按本轮首次计算，不新增开关。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "mualani.constellation.1.relaxed_meztli.first_surfshark_bite.hp_additive_damage",
      label: "悠闲的「梅兹特利」… · C1 本轮首次巨浪鲨鲨撕咬（66%生命同段加算）",
      source: { characterId: "Mualani", kind: "character", minimumSourceConstellation: 1 },
      exclusivity: { group: "mualani-first-bite-hp-addition", variant: "c1", automaticPriority: 1 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: { actionIds: [mualaniBiteActionId], recipientSourceRelation: "source" },
      value: { kind: "matched_action_additive_damage_term", scalingStat: "hp", coefficient: { kind: "fixed", value: 0.66 } }
    }] }
  }, {
    id: "mualani.c1.missiles-and-travel", status: "out_of_scope",
    summary: "首次撕咬触发的鲨鲨飞弹同获66%生命加值并遵循多目标衰减；非战斗夜魂/燃素消耗降低30%。",
    evidence: [source + "#c1"], reason: "本批只有对单撕咬与Q，不合计飞弹、多目标衰减或移动资源。"
  }] },
  { source: { characterId: "Mualani", rank: 2 }, clauses: [{
    id: "mualani.c2.resource-preparation", status: "out_of_scope",
    summary: "入场获得2层浪势，豚豚球再给1层；突破一后两球额外恢复12夜魂值。",
    evidence: [source + "#c2"], reason: "当前指标固定合法满3层；获取速度与夜魂恢复不能增加层数上限或本次攻击次数。"
  }] },
  { source: { characterId: "Mualani", rank: 3 }, clauses: [{
    id: "mualani.c3.skill-level", status: "implemented", summary: "踏鲨破浪等级提高3级，最高15级；提高撕咬的有效E倍率。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Mualani", rank: 4 }, clauses: [{
    id: "mualani.c4.burst-damage", status: "implemented", summary: "爆瀑飞弹伤害提升75%。",
    evidence: [source + "#c4"],
    execution: { actionEffects: [{
      activation: "automatic", id: "mualani.constellation.4.sharky_eats_puffies.burst_damage_bonus",
      label: "鲨鲨主食是豚豚。· C4 爆瀑飞弹伤害提高75%",
      source: { characterId: "Mualani", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "fixed", value: 0.75 }
    }] }
  }, {
    id: "mualani.c4.energy", status: "out_of_scope", summary: "突破一后，获得豚豚球时恢复8点能量。",
    evidence: [source + "#c4"], reason: "不模拟回能和循环，不换算成充能效率或额外Q次数。"
  }] },
  { source: { characterId: "Mualani", rank: 5 }, clauses: [{
    id: "mualani.c5.burst-level", status: "implemented", summary: "爆瀑飞弹等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Mualani", rank: 6 }, clauses: [{
    id: "mualani.c6.unlimited-c1", status: "implemented",
    summary: "移除C1每次夜魂加持只能触发一次的限制；单次仍只加一份66%生命。",
    evidence: [source + "#c6", "用户确认统一单次撕咬，旧C6指标ID映射到同一动作，绝不合计三次。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "mualani.constellation.6.spirit_of_the_springs.c1_sharkys_surging_bite.hp_additive_damage",
      label: "「流泉之众」的精神 · C6 解除首次限制（沿用C1的66%生命同段加算，仅计一次）",
      source: { characterId: "Mualani", kind: "character", minimumSourceConstellation: 6 },
      exclusivity: { group: "mualani-first-bite-hp-addition", variant: "c6", automaticPriority: 6 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: { actionIds: [mualaniBiteActionId], recipientSourceRelation: "source" },
      value: { kind: "matched_action_additive_damage_term", scalingStat: "hp", coefficient: { kind: "fixed", value: 0.66 } }
    }] }
  }] }
]

export const mualaniConstellationProjection = projectCombatConstellations(mualaniConstellations)
