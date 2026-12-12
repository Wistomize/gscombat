import { declareSkillCastCapability } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sucrose.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Sucrose_gen.json"
const test = "packages/analyzer/test/integration/effects/constellation-anemo-support.test.ts"
const absorbedElements = [
  { element: "pyro", label: "火" }, { element: "hydro", label: "水" },
  { element: "electro", label: "雷" }, { element: "cryo", label: "冰" }
] as const

const absorptionEffects: readonly CombatActionEffect[] = absorbedElements.map(({ element, label }) => ({
  activation: "active",
  exclusivity: { group: "sucrose-chaotic-entropy-c6-absorbed-element", variant: element },
  id: `sucrose.constellation.6.chaotic_entropy.${element}_damage_bonus`,
  label: `禁·风灵作成·柒伍同构贰型发生${label}元素转化后 · C6 混元熵增论（${label}元素伤害加成，8秒）`,
  source: { characterId: "Sucrose", kind: "character", minimumSourceConstellation: 6 },
  target: "damageBonus",
  targetFilter: { elements: [element] },
  value: { kind: "fixed", value: 0.2 }
}))

const hexereiAbsorptionEffects: readonly CombatActionEffect[] = absorbedElements.map(({ element, label }) => ({
  activation: "active",
  requiredActiveEffectIds: [`sucrose.constellation.6.chaotic_entropy.${element}_damage_bonus`],
  id: `sucrose.constellation.6.chaotic_entropy.hexerei_${element}_damage_bonus`,
  label: `混元熵增论 · C6 魔导角色额外获得8.57142%${label}元素伤害加成`,
  source: { characterId: "Sucrose", kind: "character", minimumSourceConstellation: 6 },
  target: "damageBonus",
  targetFilter: { elements: [element], recipientHexereiRequired: true },
  value: { kind: "fixed", value: 0.0857142 }
}))

/** Six-rank source inventory; absorption is one shared choice for its ordinary and Hexerei benefits. */
export const sucroseConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Sucrose", rank: 1 }, clauses: [{
    id: "sucrose.c1.additional-skill-charge",
    summary: "风灵作成·陆叁零捌可使用次数增加1次；用于技能准备能力，不使单次扩散伤害翻倍。",
    evidence: [`${source}#c1`, test], status: "implemented",
    execution: { capabilities: [{ ...declareSkillCastCapability("sucrose", 1, { initialUses: 2 }),
      id: "sucrose.kit.extra-skill-charge", minimumSourceConstellation: 1 }] }
  }] },
  { source: { characterId: "Sucrose", rank: 2 }, clauses: [{
    id: "sucrose.c2.burst-duration",
    summary: "禁·风灵作成·柒伍同构贰型持续时间延长2秒。",
    evidence: [`${source}#c2`], status: "out_of_scope",
    reason: "当前指标是一次扩散和单次精通分享，不模拟持续时间或整轮命中次数。"
  }] },
  { source: { characterId: "Sucrose", rank: 3 }, clauses: [{
    id: "sucrose.c3.skill-level", summary: "元素战技等级提高3级，至多15级。",
    evidence: [`${source}#c3`, test], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Sucrose", rank: 4 }, clauses: [{
    id: "sucrose.c4.random-skill-cooldown-reduction",
    summary: "普攻或重击累计命中7次后，战技冷却随机减少1–7秒，每0.1秒至多计数一次。",
    evidence: [`${source}#c4`], status: "out_of_scope",
    reason: "不模拟命中序列、随机冷却或整轮技能次数；不据此虚构平均倍率或固定额外技能次数。"
  }] },
  { source: { characterId: "Sucrose", rank: 5 }, clauses: [{
    id: "sucrose.c5.burst-level", summary: "元素爆发等级提高3级，至多15级。",
    evidence: [`${source}#c5`, test], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Sucrose", rank: 6 }, clauses: [
    {
      id: "sucrose.c6.absorbed-element-damage-bonus",
      summary: "元素爆发发生元素转化后，全队获得20%对应元素伤害加成，前后台均可受益；不计入普通扩散伤害。",
      evidence: [`${source}#c6`, test], status: "implemented", execution: { actionEffects: absorptionEffects }
    },
    {
      id: "sucrose.c6.hexerei-absorbed-element-damage-bonus", sourceSection: "upgraded",
      summary: "同一次元素转化使附近魔导角色额外获得8.57142%对应元素伤害；跟随普通20%的同一元素选择。",
      evidence: [upgradedSource, test], status: "implemented", execution: { actionEffects: hexereiAbsorptionEffects }
    }
  ] }
]
