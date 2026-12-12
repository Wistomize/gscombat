import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/tartaglia.json"

/** Owns cumulative ranks; cast opportunities do not add damage to the selected hit. */
export const tartagliaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Tartaglia", rank: 1 }, clauses: [{
    id: "tartaglia.c1.skill-cooldown",
    summary: "魔王武装·狂澜的冷却时间降低20%。", status: "implemented",
    evidence: [source + "#c1"],
    execution: { capabilities: [{
      ...declareSkillCastCapability("tartaglia.c1", 13, { cooldownMultiplier: 0.8 }),
      label: "魔王武装·遏浪 · 装备准备沿用最短退场冷却，C1缩短20%",
      minimumSourceConstellation: 1
    }] }
  }] },
  { source: { characterId: "Tartaglia", rank: 2 }, clauses: [{
    id: "tartaglia.c2.riptide-kill-energy",
    summary: "处于本人断流影响下的敌人被击败时，恢复4点能量。", status: "out_of_scope",
    evidence: [source + "#c2"],
    reason: "固定回能不等于充能效率，不改变当前单次伤害；不模拟击杀与能量循环。",
  }] },
  { source: { characterId: "Tartaglia", rank: 3 }, clauses: [{
    id: "tartaglia.c3.skill-level",
    summary: "魔王武装·狂澜等级提高3级，最高15级。", status: "implemented",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Tartaglia", rank: 4 }, clauses: [{
    id: "tartaglia.c4.periodic-riptide",
    summary: "每4秒，标记目标在本人近战时触发断流·斩，否则触发断流·闪；独立于其原有触发间隔。", status: "unimplemented",
    evidence: [source + "#c4"],
    reason: "用户确认本批不新增断流指标、不合入近战首刀或Q本体；这份独立伤害明确未计入。",
  }] },
  { source: { characterId: "Tartaglia", rank: 5 }, clauses: [{
    id: "tartaglia.c5.burst-level",
    summary: "极恶技·尽灭闪等级提高3级，最高15级。", status: "implemented",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Tartaglia", rank: 6 }, clauses: [{
    id: "tartaglia.c6.melee-burst-skill-reset",
    summary: "近战施放爆发后，在退回远程时清除战技冷却。", status: "implemented",
    evidence: [source + "#c6", "用户确认默认近战Q后已退回远程，仅增加一次装备准备施放机会。"],
    execution: { capabilities: [{
      id: "tartaglia.c6.skill-reset", label: "极恶技·天使灭尽 · 近战Q后已退回远程，一次E重置",
      kind: "skill_reset", minimumSourceConstellation: 6, recipient: "self",
      sourceFieldPresence: "any", sustained: false
    }] }
  }] },
]

export const tartagliaConstellationProjection = projectCombatConstellations(tartagliaConstellations)
