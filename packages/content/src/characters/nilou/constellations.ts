import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffectTeamElementSubsetCondition } from "../../combat/types.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/nilou.json"

export const nilouGoldenChaliceCondition: CombatActionEffectTeamElementSubsetCondition = {
  kind: "team_element_subset", allowedElements: ["hydro", "dendro"], requiredElements: ["hydro", "dendro"]
}

function prepareChaliceTrigger(capability: CombatCapabilityRequirement): CombatEffectLifecycle {
  return {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "any", capability },
    explanation: "金杯资格满足时，按队伍合法命中或产核能力默认对应触发已完成、仍处于10秒减抗窗口；来源及受益者退场均不移除敌人减抗。"
  }
}

/** Owns cumulative ranks and explicitly preserves the reviewed single-support-metric scope. */
export const nilouConstellations: readonly CombatConstellationDefinition[] = [
{ source: { characterId: "Nilou", rank: 1 }, clauses: [{
 id: "nilou.c1.review", status: "out_of_scope",
 summary: "七域舞步的水月伤害提升65%。",
 evidence: [source + "#c1"], reason: "用户确认只保留丰穰之核增伤辅助指标，不新增水月伤害；此65%水月增伤未计入，不误加给战技初段、爆发或丰穰之核。"
}, {
 id: "nilou.c1.water-wheel-duration", status: "out_of_scope",
 summary: "净天水环持续时间延长6秒。", evidence: [source + "#c1"],
 reason: "不模拟水环持续时间、附着频率或循环，不折算为当前单次伤害。"
}] },
{ source: { characterId: "Nilou", rank: 2 }, clauses: [{
 id: "nilou.c2.review", status: "implemented",
 summary: "突破一且金杯资格满足时，水伤命中降低敌人35%水抗，绽放或月绽放伤害降低35%草抗；按合法触发能力准备10秒窗口，前后台均可受益。",
 evidence: [source + "#c2", "2026-10-30用户批准默认第三段舞步、对应命中已准备；真实SQLite成组验证"],
 execution: { actionEffects: [{
   activation: "automatic", condition: nilouGoldenChaliceCondition,
   id: "nilou.constellation.2.the_starry_skies_their_flowers_rain.hydro_resistance_reduction",
   label: "星天的花雨 · C2 金杯状态水伤命中后，敌人水抗降低35%",
   lifecycle: prepareChaliceTrigger({ kind: "damage_hit", elements: ["hydro"], provider: "party", recipient: "source" }),
   source: { kind: "character", characterId: "Nilou", minimumSourceAscension: 1, minimumSourceConstellation: 2 },
   target: "enemyResistanceReduction", targetFilter: { elements: ["hydro"] }, value: { kind: "fixed", value: 0.35 }
 }, {
   activation: "automatic", condition: nilouGoldenChaliceCondition,
   id: "nilou.constellation.2.the_starry_skies_their_flowers_rain.dendro_resistance_reduction",
   label: "星天的花雨 · C2 金杯状态绽放／月绽放命中后，敌人草抗降低35%",
   lifecycle: prepareChaliceTrigger({ kind: "reaction_trigger", reactionFamily: "bloom", provider: "party", recipient: "source" }),
   source: { kind: "character", characterId: "Nilou", minimumSourceAscension: 1, minimumSourceConstellation: 2 },
   target: "enemyResistanceReduction", targetFilter: { elements: ["dendro"] }, value: { kind: "fixed", value: 0.35 }
 }] }
}] },
{ source: { characterId: "Nilou", rank: 3 }, clauses: [{
 id: "nilou.c3.review", status: "implemented",
 summary: "浮莲舞步·远梦聆泉等级提高3级，最高15级。",
 evidence: [source + "#c3", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
}] },
{ source: { characterId: "Nilou", rank: 4 }, clauses: [{
 id: "nilou.c4.review", status: "implemented",
 summary: "默认第三段舞步已命中、8秒窗口已准备，本人浮莲舞步·远梦聆泉伤害提升50%；不要求纯水草队伍。",
 evidence: [source + "#c4", "2026-10-30用户批准默认准备，只作用既有底层Q，不新增展示指标"],
 execution: { actionEffects: [{
   activation: "automatic", id: "nilou.constellation.4.fricative_pulse.burst_damage_bonus",
   label: "挽漪的节音 · C4 第三段舞步命中后，本人爆发增伤50%（8秒窗口）",
   source: { kind: "character", characterId: "Nilou", minimumSourceConstellation: 4 },
   target: "damageBonus", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
   value: { kind: "fixed", value: 0.5 }
 }] }
}, {
 id: "nilou.c4.energy-restoration", status: "out_of_scope",
 summary: "第三段舞步命中后为妮露恢复15点元素能量。", evidence: [source + "#c4"],
 reason: "固定回能不是充能效率，不改变本次伤害；不模拟循环或回能时序。"
}] },
{ source: { characterId: "Nilou", rank: 5 }, clauses: [{
 id: "nilou.c5.review", status: "implemented",
 summary: "七域舞步等级提高3级，最高15级。",
 evidence: [source + "#c5", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
}] },
{ source: { characterId: "Nilou", rank: 6 }, clauses: [{
 id: "nilou.c6.review", status: "implemented",
 summary: "每1000点本人最终生命上限提供0.6%暴击率、1.2%暴伤，分别封顶30%和60%；不分享给队友。",
 evidence: [source + "#c6", "真实SQLite：低于/高于50000生命、C5/C6及共享来源限定"],
 execution: { actionEffects: [
{
      activation: "automatic",
      id: "nilou.constellation.6.frostbreakers_melody.crit_rate",
      label: "断霜的弦歌 · C6 每1000点生命值上限（暴击率提高0.6%，至多30%）",
      source: { characterId: "Nilou", kind: "character", minimumSourceConstellation: 6 },
      target: "critRate",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 0.3 },
        multiplier: { kind: "fixed", value: 0.000006 }
      }
    },
{
      activation: "automatic",
      id: "nilou.constellation.6.frostbreakers_melody.crit_damage",
      label: "断霜的弦歌 · C6 每1000点生命值上限（暴击伤害提高1.2%，至多60%）",
      source: { characterId: "Nilou", kind: "character", minimumSourceConstellation: 6 },
      target: "critDamage",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 0.6 },
        multiplier: { kind: "fixed", value: 0.000012 }
      }
    }
] }
}] }
]

export const nilouConstellationProjection = projectCombatConstellations(nilouConstellations)
