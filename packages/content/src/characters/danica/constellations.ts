import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { sweep } from "./actions.js"
import { guardBuff, hymn, upgrades } from "./effects.js"

const source = "https://github.com/DimbreathBot/AnimeGameData/blob/663f2f3ea151be236d223b7fc3860df101edfac4/ExcelBinOutput/AvatarTalentExcelConfigData.json"
export const constellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Danica", rank: 1 }, clauses: [{
    id: "danica.c1.rite", summary: "护卫与清扫者强化效果分别提高100%和120%。", status: "implemented",
    evidence: [source + "#1471"], execution: { actionEffects: [guardBuff(true)],
      references: [{ kind: "effect_value_bonus", effectId: "danica.burst.sweep", index: 0 }] }
  }, { id: "danica.c1.energy", summary: "特殊战技回能。", status: "out_of_scope",
    evidence: [source + "#1471"], reason: "不模拟能量循环。" }] },
  { source: { characterId: "Danica", rank: 2 }, clauses: [{
    id: "danica.c2.song", summary: "十层祝歌；清扫者消耗两层替代普通加值，清扫御令特殊开场倍率150%。",
    status: "implemented", evidence: [source + "#1472"], execution: { actionEffects: hymn,
      references: [{ kind: "scenario_parameter", actionId: sweep, parameterId: "opening", field: "rangeBySourceConstellation", index: 0 }] }
  }] },
  { source: { characterId: "Danica", rank: 3 }, clauses: [{
    id: "danica.c3.burst", summary: "元素爆发等级提高3级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Danica", rank: 4 }, clauses: [{
    id: "danica.c4.shield", summary: "清扫者形态也展开御卫护盾。", status: "implemented", evidence: [source + "#1474"],
    execution: { capabilities: [{ id: "danica.cleaning.shield", label: "清扫者 · 御卫护盾", kind: "shield", shieldAction: { only: sweep },
      recipient: "on_field", minimumSourceConstellation: 4, sourceFieldPresence: "on_field", sustained: true }] }
  }, { id: "danica.c4.energy", summary: "受盾前台造成星超导伤害时队友回能。", status: "out_of_scope",
    evidence: [source + "#1474"], reason: "不模拟能量循环。" }] },
  { source: { characterId: "Danica", rank: 5 }, clauses: [{
    id: "danica.c5.skill", summary: "元素战技等级提高3级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Danica", rank: 6 }, clauses: [{
    id: "danica.c6.blessing", summary: "星超导擢升15%，护卫仅当前前台增伤，清扫者仅本人荡除双暴。",
    status: "implemented", evidence: [source + "#1476"], execution: { actionEffects: upgrades }
  }] }
]

export const projection = projectCombatConstellations(constellations)
