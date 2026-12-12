import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { polarStarField } from "../../combat/polar-star-field.js"
import { detonation, discharge } from "./actions.js"
import { overloadEffects, steadyEffects } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/8e5badd60b5d894284ccc927a56c9683529d2592/src/data/ChineseSimplified/constellations/mitya.json"
const character = { characterId: "Mitya", kind: "character" } as const

export const mityaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Mitya", rank: 1 }, clauses: [{
    id: "mitya.c1.capacity", summary: "信标携带上限五枚；炉心存在时前台暴伤提高40%。",
    status: "implemented", evidence: [source + "#c1"], execution: {
      references: [{ kind: "prepared_parameter", actionId: detonation, parameterId: "beacons", index: 0 }],
      actionEffects: [
        ...steadyEffects({ id: "mitya.constellation.1.beacon", label: "米提亚 · C1 稳态第五枚信标精通",
          activation: "automatic", source: { ...character, minimumSourceConstellation: 1, minimumSourceAscension: 1 },
          target: "elementalMastery", value: { kind: "fixed", value: 30 } }),
        { id: "mitya.constellation.1.critical", label: "米提亚 · C1 炉心存在期间前台暴伤", requiresRecipientOnField: true,
          activation: "automatic", source: { ...character, minimumSourceConstellation: 1 },
          target: "critDamage", value: { kind: "fixed", value: 0.4 } }
      ]
    }
  }, { id: "mitya.c1.energy", summary: "战技额外创造信标、创造时恢复能量。", status: "out_of_scope",
    evidence: [source + "#c1"], reason: "不模拟创造时间及能量循环，按持有上限准备。" }] },
  { source: { characterId: "Mitya", rank: 2 }, clauses: [{
    id: "mitya.c2.core", summary: "炉心存在时辉域内减冰雷抗20%；稳态全队精通+123，过载仅前台+234。",
    status: "implemented", evidence: [source + "#c2"], execution: { actionEffects: [
      { id: "mitya.constellation.2.resistance", label: "米提亚 · C2 极星辉域减冰雷抗",
        activation: "automatic", source: { ...character, minimumSourceConstellation: 2 }, lifecycle: polarStarField(),
        target: "enemyResistanceReduction", targetFilter: { elements: ["cryo", "electro"] }, value: { kind: "fixed", value: 0.2 } },
      ...steadyEffects({ id: "mitya.constellation.2.steady", label: "米提亚 · C2 稳态全队精通",
        activation: "automatic", source: { ...character, minimumSourceConstellation: 2 },
        target: "elementalMastery", value: { kind: "fixed", value: 123 } }),
      ...overloadEffects({ id: "mitya.constellation.2.overload", label: "米提亚 · C2 过载前台精通",
        activation: "automatic", source: { ...character, minimumSourceConstellation: 2 }, requiresRecipientOnField: true,
        target: "elementalMastery", value: { kind: "fixed", value: 234 } })
    ] }
  }] },
  { source: { characterId: "Mitya", rank: 3 }, clauses: [{
    id: "mitya.c3.skill", summary: "元素战技等级提高3级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Mitya", rank: 4 }, clauses: [{
    id: "mitya.c4.discharge", summary: "每消耗五枚信标，炉心造成一次300%精通的雷元素星超导。",
    status: "implemented", evidence: [source + "#c4"], execution: { references: [
      { kind: "metric", metricId: discharge }, { kind: "event", actionId: discharge, eventId: "beacon" },
      { kind: "scaling_term", actionId: discharge, damagePartId: "beacon", index: 0 }
    ] }
  }] },
  { source: { characterId: "Mitya", rank: 5 }, clauses: [{
    id: "mitya.c5.normal", summary: "普通攻击等级提高3级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Mitya", rank: 6 }, clauses: [{
    id: "mitya.c6.elevation", summary: "稳态炉心自身倍率为原本115%（含稳态C4），全队星超导擢升20%。",
    status: "implemented", evidence: [source + "#c6"], execution: { actionEffects: [
      ...steadyEffects({ id: "mitya.constellation.6.steady", label: "米提亚 · C6 稳态炉心原本伤害提高15%",
        activation: "automatic", source: { ...character, minimumSourceConstellation: 6 },
        target: "specialReactionBaseDamageMultiplier", targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 0.15 } }),
      { id: "mitya.constellation.6.elevation", label: "米提亚 · C6 全队星超导擢升",
        activation: "automatic", source: { ...character, minimumSourceConstellation: 6 },
        target: "specialReactionElevation", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 0.2 } }
    ] }
  }, { id: "mitya.c6.refund", summary: "过载消耗信标时有34%概率补充。", evidence: [source + "#c6"],
    status: "out_of_scope", reason: "后续资源变化不折算成当次伤害或命中次数。" }] }
]

export const mityaProjection = projectCombatConstellations(mityaConstellations)
