import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/ningguang.json"

/** Owns six ranks while keeping star-jade count in the existing typed action parameter. */
export const ningguangConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Ningguang", rank: 1 }, clauses: [{ id: "ningguang.c1.normal-aoe",
    summary: "普通攻击命中时造成范围伤害。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "范围变化不增加单目标单次倍率；不把额外敌人合计进现有指标。" }] },
  { source: { characterId: "Ningguang", rank: 2 }, clauses: [{ id: "ningguang.c2.screen-reset",
    summary: "璇玑屏碎裂后重置冷却，每6秒至多一次。", status: "implemented",
    evidence: [`${source}#c2`, "用户确认默认E→Q碎屏→E；只准备一次重置，不猜测后续敌方碎屏。"],
    execution: { capabilities: [{ id: "ningguang.c2.skill-reset", label: "星罗圭璧 · 已准备E→Q碎屏→E",
      kind: "skill_reset", minimumSourceConstellation: 2, recipient: "self", sourceFieldPresence: "any", sustained: false }] } }] },
  { source: { characterId: "Ningguang", rank: 3 }, clauses: [{ id: "ningguang.c3.burst-level",
    summary: "天权崩玉等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Ningguang", rank: 4 }, clauses: [{ id: "ningguang.c4.friendly-resistance",
    summary: "璇玑屏使附近角色的所有元素抗性提高10%。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "属于友方承伤抗性，不是敌方减抗；当前没有角色承伤指标，不计入对敌伤害。" }] },
  { source: { characterId: "Ningguang", rank: 5 }, clauses: [{ id: "ningguang.c5.skill-level",
    summary: "璇玑屏等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Ningguang", rank: 6 }, clauses: [{ id: "ningguang.c6.seven-star-jades",
    summary: "施放天权崩玉时生成七枚星璇。", status: "implemented", evidence: [`${source}#c6`],
    execution: { references: [{ kind: "scenario_parameter", actionId: "ningguang.normal.charged_attack.with_star_jades",
      parameterId: "star-jade-count", field: "rangeBySourceConstellation", index: 0 }] } }] }
]

export const ningguangConstellationProjection = projectCombatConstellations(ningguangConstellations)
