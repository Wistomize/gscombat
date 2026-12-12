import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/xingqiu.json"
const skillActions = ["xingqiu.skill.fatal_rainscreen", "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize"]
const burstPrepared: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  explanation: "用户确认Q与所需剑雨命中已准备；取增益窗口内的一次指标，不模拟首次命中或完整循环。"
}

/** Owns cumulative sword counts, talent levels and prepared enemy/base-scaling effects. */
export const xingqiuConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Xingqiu", rank: 1 }, clauses: [{ id: "xingqiu.c1.orbiting-rain-sword-count",
    summary: "护身雨帘剑的最大数量增加1柄，不是剑雨每轮发射数量。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "护身剑数量影响保护与消失治疗，当前伤害指标不按护身剑数量相乘；未新增该治疗指标。" }] },
  { source: { characterId: "Xingqiu", rank: 2 }, clauses: [
    { id: "xingqiu.c2.hydro-resistance", summary: "剑雨命中后敌人水抗降低15%，持续4秒。", status: "implemented",
      evidence: [`${source}#c2`, "用户确认Q及剑雨命中默认已准备。"], execution: { actionEffects: [{
        activation: "automatic", id: "xingqiu.raincutter.c2.hydro_resistance_shred",
        label: "天青现虹 · C2 剑雨命中已准备，敌人水元素抗性降低15%", lifecycle: burstPrepared,
        source: { characterId: "Xingqiu", kind: "character", minimumSourceConstellation: 2 },
        target: "enemyResistanceReduction", targetFilter: { elements: ["hydro"] }, value: { kind: "fixed", value: 0.15 }
      }] } },
    { id: "xingqiu.c2.burst-duration", summary: "裁雨留虹持续时间延长3秒。", status: "out_of_scope",
      evidence: [`${source}#c2`], reason: "不把持续时间换成当前单轮剑雨段数或循环总量。" }
  ] },
  { source: { characterId: "Xingqiu", rank: 3 }, clauses: [{ id: "xingqiu.c3.burst-level",
    summary: "裁雨留虹等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Xingqiu", rank: 4 }, clauses: [{ id: "xingqiu.c4.skill-base-multiplier",
    summary: "裁雨留虹期间画雨笼山自身基础倍率乘1.5，不属于普通增伤，不放大外部基础加值。", status: "implemented",
    evidence: [`${source}#c4`, "https://library.keqingmains.com/combat-mechanics/damage/damage-formula#base-dmg-multiplier",
      "用户确认Q默认已准备，只强化E自身基础倍率。"],
    execution: { actionEffects: [{ activation: "automatic", actionParameterId: "evilsoother-prepared",
      id: "xingqiu.raincutter.c4.fatal_rainscreen.damage_bonus", label: "孤舟斩蛟 · C4 画雨笼山自身基础倍率×1.5",
      source: { characterId: "Xingqiu", kind: "character", minimumSourceConstellation: 4 }, lifecycle: burstPrepared,
      target: "actionParameter", targetFilter: { actionIds: skillActions, recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 50 }
    }], references: skillActions.map(actionId => ({ kind: "scenario_parameter", actionId,
      parameterId: "evilsoother-prepared", field: "minimumSourceConstellationByValue", index: 0 })) }
  }] },
  { source: { characterId: "Xingqiu", rank: 5 }, clauses: [{ id: "xingqiu.c5.skill-level",
    summary: "画雨笼山等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Xingqiu", rank: 6 }, clauses: [
    { id: "xingqiu.c6.enhanced-volley", summary: "剑雨序列变为2/3/5；当前指标保留用户选择的单轮数量，五剑仅C6可选。",
      status: "implemented", evidence: [`${source}#c6`, "https://library.keqingmains.com/characters/hydro/xingqiu"],
      execution: { references: [{ kind: "scenario_parameter", actionId: "xingqiu.burst.raincutter.rain_sword.single_volley",
        parameterId: "rain-sword-hit-count", field: "minimumSourceConstellationByValue", index: 0 }] } },
    { id: "xingqiu.c6.energy-restoration", summary: "第三轮强化剑雨命中恢复3点元素能量。", status: "out_of_scope",
      evidence: [`${source}#c6`], reason: "直接回能不等于充能效率；不建完整剑雨或能量循环。" }
  ] }
]

export const xingqiuConstellationProjection = projectCombatConstellations(xingqiuConstellations)
