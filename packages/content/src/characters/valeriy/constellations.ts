import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { closeRange, shell } from "./actions.js"
import { extraPotential } from "./order.js"

const source = "https://github.com/theBowja/genshin-db/blob/8e5badd60b5d894284ccc927a56c9683529d2592/src/data/ChineseSimplified/constellations/valeriy.json"
const c6 = { characterId: "Valeriy", kind: "character", minimumSourceConstellation: 6 } as const

export const valeriyConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Valeriy", rank: 1 }, clauses: [{
    id: "valeriy.c1.recovery", summary: "首次战技额外获取冲击势能；特殊重击返还元素能量。",
    status: "out_of_scope", evidence: [source + "#c1"], reason: "按满势能准备，获取速度与回能不增加单次加值。"
  }] },
  { source: { characterId: "Valeriy", rank: 2 }, clauses: [{
    id: "valeriy.c2.mastery", summary: "施放战技后18秒内全队精通提升100点。",
    status: "implemented", evidence: [source + "#c2"], execution: { actionEffects: [{
      id: "valeriy.constellation.2.mastery", label: "瓦列里 · C2 战技后全队元素精通",
      activation: "automatic", source: { kind: "character", characterId: "Valeriy", minimumSourceConstellation: 2 },
      target: "elementalMastery", value: { kind: "fixed", value: 100 }
    }] }
  }, {
    id: "valeriy.c2.overflow", summary: "溢出势能每点增加8%攻击力的盾量，最多20点。",
    status: "unimplemented", evidence: [source + "#c2"], reason: "只算初始护盾，不把满势能视为已经溢出。"
  }] },
  { source: { characterId: "Valeriy", rank: 3 }, clauses: [{
    id: "valeriy.c3.normal", summary: "普通攻击等级提高3级。", evidence: [source + "#c3"], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Valeriy", rank: 4 }, clauses: [{
    id: "valeriy.c4.potential", summary: "冲击势能上限提高30点，按满130点计算；获取效率不再乘入伤害。",
    status: "implemented", evidence: [source + "#c4"], execution: { actionEffects: extraPotential }
  }] },
  { source: { characterId: "Valeriy", rank: 5 }, clauses: [{
    id: "valeriy.c5.skill", summary: "元素战技等级提高3级。", evidence: [source + "#c5"], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Valeriy", rank: 6 }, clauses: [{
    id: "valeriy.c6.mark", summary: "特殊重击、雷霰重弹增伤100%；此前重弹已命中，7秒内雷伤暴击率+10%，雷元素星超导暴伤+40%。",
    status: "implemented", evidence: [source + "#c6"], execution: { actionEffects: [
      { id: "valeriy.constellation.6.impact", label: "瓦列里 · C6 特殊重击与雷霰重弹增伤",
        activation: "automatic", source: c6, target: "damageBonus",
        targetFilter: { actionIds: [closeRange, shell], recipientSourceRelation: "source" }, value: { kind: "fixed", value: 1 } },
      { id: "valeriy.constellation.6.mark-rate", label: "瓦列里 · C6 已标记敌人受到雷伤暴击率",
        activation: "automatic", source: c6, target: "critRate", critRateScope: "hit",
        targetFilter: { elements: ["electro"] }, value: { kind: "fixed", value: 0.1 } },
      { id: "valeriy.constellation.6.mark-damage", label: "瓦列里 · C6 已标记敌人受到雷元素星超导暴伤",
        activation: "automatic", source: c6, target: "critDamage",
        targetFilter: { elements: ["electro"], specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 0.4 } }
    ] }
  }] }
]

export const valeriyProjection = projectCombatConstellations(valeriyConstellations)
