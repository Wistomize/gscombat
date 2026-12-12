import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/chasca.json"
const deferredShells = "用户已明确暂缓恰斯卡随机装填与子弹指标；当前仅保留共鸣初始风伤，不把子弹专属效果加给该初段。"

/** Talent levels remain executable; deferred shell mechanics stay visible as incomplete coverage. */
export const chascaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Chasca", rank: 1 }, clauses: [{
    id: "chasca.c1.shell-conversion", status: "unimplemented",
    summary: "突破一后，附灵转化还会转化第二枚追影弹，符合元素转化条件时提高转化概率、最高100%。",
    evidence: [source + "#c1"], reason: deferredShells
  }, {
    id: "chasca.c1.travel-consumption", status: "out_of_scope",
    summary: "非战斗时夜魂加持消耗的夜魂值与燃素降低30%。",
    evidence: [source + "#c1"], reason: "移动资源消耗不改变当前单次命中，不折算成伤害或额外攻击次数。"
  }] },
  { source: { characterId: "Chasca", rank: 2 }, clauses: [{
    id: "chasca.c2.radiant-spirit", status: "unimplemented",
    summary: "突破一后，登场获得一层焕影之灵。",
    evidence: [source + "#c2"], reason: deferredShells
  }, {
    id: "chasca.c2.shell-additional-damage", status: "unimplemented",
    summary: "多重瞄准的焕光追影弹命中时，至多额外造成一次400%攻击力的对应元素范围重击伤害。",
    evidence: [source + "#c2"], reason: deferredShells
  }] },
  { source: { characterId: "Chasca", rank: 3 }, clauses: [{
    id: "chasca.c3.skill-level", status: "implemented",
    summary: "灵缰追影等级提高3级，最高15级；现有共鸣初段读取累计有效E等级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Chasca", rank: 4 }, clauses: [{
    id: "chasca.c4.soulseeker-additional-damage", status: "unimplemented",
    summary: "溢光索魂弹命中时，按其元素额外造成400%攻击力的范围重击伤害，每次Q至多一次。",
    evidence: [source + "#c4"], reason: deferredShells
  }, {
    id: "chasca.c4.energy", status: "out_of_scope",
    summary: "溢光索魂弹命中时恢复1.5点元素能量。",
    evidence: [source + "#c4"], reason: "不模拟回能与循环，不替换为充能效率或额外Q次数。"
  }] },
  { source: { characterId: "Chasca", rank: 5 }, clauses: [{
    id: "chasca.c5.burst-level", status: "implemented",
    summary: "索魂命袭等级提高3级，最高15级；加级由统一天赋求值保留，不增加现有指标伤害段。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Chasca", rank: 6 }, clauses: [{
    id: "chasca.c6.fatal-rounds-critical-damage", status: "unimplemented",
    summary: "突破一且附灵转化后，命袭使3秒内下一次多重瞄准中的两类追影弹暴伤提高120%，每3秒至多一次。",
    evidence: [source + "#c6"], reason: deferredShells
  }, {
    id: "chasca.c6.charge-time", status: "out_of_scope",
    summary: "多重瞄准蓄力时间缩短；命袭状态下下一次多重瞄准立即完成蓄力。",
    evidence: [source + "#c6"], reason: "不模拟蓄力时间、触发频率或完整循环，不能据此放大单次命中。"
  }] }
]

export const chascaConstellationProjection = projectCombatConstellations(chascaConstellations)
