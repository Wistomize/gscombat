import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { lohenBladeActionId, lohenBurstActionId, lohenSkillActionId, lohenWillParameterId } from "./actions.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lohen.json"

/** Six cumulative ranks share the reviewed resource snapshot and keep C2's independent damage separate. */
export const lohenConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Lohen", rank: 1 }, clauses: [{
    id: "lohen.c1.will-cap", status: "implemented", summary: "争胜上限提高至300；默认满额，仍允许手动填写实际快照。",
    evidence: [source + "#c1", "用户批准C0默认100、C1起默认300。"],
    execution: { references: [lohenSkillActionId, lohenBurstActionId].map(actionId =>
      ({ kind: "scenario_parameter", actionId, parameterId: lohenWillParameterId, field: "rangeBySourceConstellation", index: 0 })) }
  }, {
    id: "lohen.c1.will-generation", status: "out_of_scope", summary: "其他角色伤害提供的争胜提高至原本500%。",
    evidence: [source + "#c1"], reason: "使用本次争胜快照，不推演队友伤害频率、积攒速度或循环次数。"
  }] },
  { source: { characterId: "Lohen", rank: 2 }, clauses: [{
    id: "lohen.c2.blade", status: "implemented", summary: "奇谋中E/Q后，普/重击触发独立500%攻击冰伤；只算单次，4秒冷却默认就绪。",
    evidence: [source + "#c2", "用户批准独立指标，不混入E/Q、不吃其专属增益。"],
    execution: { references: [{ kind: "event", actionId: lohenBladeActionId, eventId: "blade" },
      { kind: "metric", metricId: lohenBladeActionId }] }
  }, {
    id: "lohen.c2.party-mastery", status: "implemented", summary: "默认此前破邪之刃已触发，8秒内其他队友前后台获得200精通，本人不吃。",
    evidence: [source + "#c2", "用户确认增益窗口默认已准备。"], execution: { actionEffects: [{
      id: "lohen.constellation.2.blade.party_mastery", label: "凡飞翔者，皆为靶标 · C2 破邪之刃后其他队友200精通",
      activation: "automatic", source: { kind: "character", characterId: "Lohen", minimumSourceConstellation: 2 },
      target: "elementalMastery", targetFilter: { recipientSourceRelation: "not_source" }, value: { kind: "fixed", value: 200 }
    }] }
  }] },
  { source: { characterId: "Lohen", rank: 3 }, clauses: [{
    id: "lohen.c3.skill-level", status: "implemented", summary: "奇兵诡出等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Lohen", rank: 4 }, clauses: [{
    id: "lohen.c4.full-will-burst", status: "implemented", summary: "奇谋状态下的Q先将争胜补满，本次固定按300点计算。",
    evidence: [source + "#c4"], execution: { references: [{ kind: "scenario_parameter", actionId: lohenBurstActionId,
      parameterId: lohenWillParameterId, field: "rangeBySourceConstellation", index: 1 }] }
  }, {
    id: "lohen.c4.energy", status: "out_of_scope", summary: "进入奇谋时或其后施放Q恢复15点元素能量。",
    evidence: [source + "#c4"], reason: "当前只计算一次已准备的伤害，不将回能折算成循环次数或伤害。"
  }] },
  { source: { characterId: "Lohen", rank: 5 }, clauses: [{
    id: "lohen.c5.burst-level", status: "implemented", summary: "裁罚遂成等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Lohen", rank: 6 }, clauses: [{
    id: "lohen.c6.critical-damage", status: "implemented", summary: "特殊E及奇谋中的Q获得175%暴伤，免消耗不移除本次争胜倍率。",
    evidence: [source + "#c6", "用户确认C6仍使用本次争胜快照，独立C2不享受175%暴伤。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "lohen.constellation.6.soul_and_body_sunk_only_joy_remains.bone_chilling_heart.crit_damage",
      label: "身沦魂销，唯余欢悦 · C6 镂骨彻心／奇谋中的裁罚遂成暴击伤害提升175%",
      source: { characterId: "Lohen", kind: "character", minimumSourceConstellation: 6 },
      target: "critDamage",
      requiresSourceOnField: true,
      targetFilter: { actionIds: [lohenSkillActionId, lohenBurstActionId], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 1.75 }
    }] }
  }, {
    id: "lohen.c6.sequence", status: "unimplemented", summary: "恢复欢悦、延长奇谋1.25秒及增加两次镂骨彻心使用机会。",
    evidence: [source + "#c6", "用户2026-10-29批准本批暂不计入，明确记录缺项。"],
    reason: "本批按用户决定暂不计入欢悦回满、7秒触发间隔及额外两次E施放机会；不放大单次四段E或六段Q，装备叠层也尚未计入这部分。"
  }] }
]

export const lohenConstellationProjection = projectCombatConstellations(lohenConstellations)
