import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/shikanoinheizou.json"

/** Owns six ranks; fixed four-stack damage must never gain a fifth stack from C1. */
export const shikanoinHeizouConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "ShikanoinHeizou", rank: 1 }, clauses: [{
    id: "shikanoin-heizou.c1.entry-stack-and-speed", status: "out_of_scope",
    summary: "登场后5秒普攻攻速提高15%并获得一层变格，每10秒最多一次。", evidence: [source + "#c1"],
    reason: "当前主指标固定四层变格和正论；登场加层不突破四层上限，攻速不改变这次E倍率。原始零层点按另保留为无登场准备的基础动作。"
  }] },
  { source: { characterId: "ShikanoinHeizou", rank: 2 }, clauses: [{
    id: "shikanoin-heizou.c2.pull", status: "out_of_scope", summary: "聚风蹴牵引效果增强，持续时间延长到1秒。",
    evidence: [source + "#c2"], reason: "牵引强度和时长不改变当前单目标已命中的伤害，不推算多目标收益。"
  }] },
  { source: { characterId: "ShikanoinHeizou", rank: 3 }, clauses: [{
    id: "shikanoin-heizou.c3.skill-level", status: "implemented", summary: "勠心拳等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "ShikanoinHeizou", rank: 4 }, clauses: [{
    id: "shikanoin-heizou.c4.energy", status: "out_of_scope",
    summary: "一次Q首次聚风真眼爆发回复9点能量，后续每次1.5点、总计最多13.5点。",
    evidence: [source + "#c4"], reason: "能量回复不改变当前单次伤害，不增加命中次数或循环收益。"
  }] },
  { source: { characterId: "ShikanoinHeizou", rank: 5 }, clauses: [{
    id: "shikanoin-heizou.c5.burst-level", status: "implemented", summary: "聚风蹴等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "ShikanoinHeizou", rank: 6 }, clauses: [{
    id: "shikanoin-heizou.c6.full-stack-crit", status: "implemented",
    summary: "本次勠心拳每层变格加4%暴击，拥有正论时加32%暴伤；当前指标固定四层。",
    evidence: [source + "#c6"], execution: { actionEffects: [
      {
        activation: "automatic",
        id: "shikanoin_heizou.constellation.6.arresting_mystery.four_declension_conviction.crit_rate",
        label: "奇想天开捕物帐 · C6 四层变格·正论暴击率提高16%",
        source: { characterId: "ShikanoinHeizou", kind: "character", minimumSourceConstellation: 6 },
        target: "critRate",
        targetFilter: {
          actionIds: ["shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction"],
          recipientSourceRelation: "source"
        },
        value: { kind: "fixed", value: 0.16 }
      },
      {
        activation: "automatic",
        id: "shikanoin_heizou.constellation.6.arresting_mystery.four_declension_conviction.crit_damage",
        label: "奇想天开捕物帐 · C6 四层变格·正论暴击伤害提高32%",
        source: { characterId: "ShikanoinHeizou", kind: "character", minimumSourceConstellation: 6 },
        target: "critDamage",
        targetFilter: {
          actionIds: ["shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction"],
          recipientSourceRelation: "source"
        },
        value: { kind: "fixed", value: 0.32 }
      }
    ] }
  }] }
]

export const shikanoinHeizouConstellationProjection = projectCombatConstellations(shikanoinHeizouConstellations)
