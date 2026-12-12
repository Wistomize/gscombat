import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yelan.json"
const c6Action = "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs"
const waveAction = "yelan.burst.exquisite_throw.single_wave"

/** Owns cumulative charges, the ready C2 arrow, party HP and the existing C6 finite hit total. */
export const yelanConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Yelan", rank: 1 }, clauses: [{ id: "yelan.c1.skill-charge",
    summary: "萦络纵命索可用次数增加1次。", status: "implemented", evidence: [`${source}#c1`],
    execution: { capabilities: [{ ...declareSkillCastCapability("yelan", 3, { initialUses: 2 }),
      id: "yelan.kit.extra-skill-charge", minimumSourceConstellation: 1 }] } }] },
  { source: { characterId: "Yelan", rank: 2 }, clauses: [{ id: "yelan.c2.additional-water-arrow",
    summary: "玄掷玲珑协同攻击额外发射一枚14%生命上限的爆发水箭，最多每1.8秒一次；当前单轮按触发就绪合计。",
    status: "implemented", evidence: [`${source}#c2`, "用户明确并入现有三箭指标，不新增独立指标；仅合计一次C2水箭。"],
    execution: { references: [
      { kind: "event", actionId: waveAction, eventId: "c2-additional-water-arrow" },
      { kind: "scaling_term", actionId: waveAction, damagePartId: "c2-additional-water-arrow", index: 0 }
    ] } }] },
  { source: { characterId: "Yelan", rank: 3 }, clauses: [{ id: "yelan.c3.burst-level",
    summary: "渊图玲珑骰等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Yelan", rank: 4 }, clauses: [{ id: "yelan.c4.party-maximum-hp",
    summary: "每个络命丝标记敌人使全队生命上限提高10%，25秒内最多40%；默认四层已准备，前后台均受益。",
    status: "implemented", evidence: [`${source}#c4`, "用户确认默认满四层、全队40%生命。"],
    execution: { actionEffects: [{ activation: "automatic",
      id: "yelan.constellation.4.bait_and_switch.full_stacks.hp_percent",
      label: "诓惑者，接树移花 · C4 满4层已准备，全队生命上限提高40%",
      source: { characterId: "Yelan", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认以25秒增益窗口内满四层作为单次指标准备，退场保留；不模拟敌人数和叠层过程。" },
      target: "hpPercent", value: { kind: "fixed", value: 0.4 }
    }] } }] },
  { source: { characterId: "Yelan", rank: 5 }, clauses: [{ id: "yelan.c5.skill-level",
    summary: "萦络纵命索等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Yelan", rank: 6 }, clauses: [{ id: "yelan.c6.strategic-reserve",
    summary: "Q后20秒内五枚特殊破局矢，各为普通破局矢156%并视为重击伤害；保持五枚有限合计，不合入协同水箭。",
    status: "implemented", evidence: [`${source}#c6`, "https://library.keqingmains.com/characters/hydro/yelan"],
    execution: { references: [
      { kind: "metric", metricId: c6Action },
      { kind: "event", actionId: c6Action, eventId: "c6-strategic-reserve-breakthrough-barbs" },
      { kind: "scaling_term", actionId: c6Action, damagePartId: "c6-strategic-reserve-breakthrough-barb", index: 0 },
      { kind: "scenario_parameter", actionId: c6Action, parameterId: "c6-strategic-reserve-arrow-count",
        field: "rangeBySourceConstellation", index: 0 },
      { kind: "scenario_parameter", actionId: c6Action, parameterId: "c6-strategic-reserve-damage-percent",
        field: "rangeBySourceConstellation", index: 0 }
    ] } }] }
]

export const yelanConstellationProjection = projectCombatConstellations(yelanConstellations)
