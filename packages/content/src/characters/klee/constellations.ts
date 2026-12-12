import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/klee.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Klee_gen.json"

export const kleeC4ActionId = "klee.constellation.4.sparkly_explosion"

/** Owns cumulative effects and the approved single-hit scope; random extra attacks remain explicit omissions. */
export const kleeConstellations: readonly CombatConstellationDefinition[] = [
{ source: { characterId: "Klee", rank: 1 }, clauses: [{
 id: "klee.c1.review", status: "out_of_scope",
 summary: "攻击或施放技能时随机追加相当于轰轰火花攻击伤害120%的火花。",
 evidence: [source + "#c1", "用户确认本批不新增或合计随机火花。"], reason: "随机火花伤害未计入重击或C4；其已准备的攻击提升由升级条款独立应用。"
}, {
 id: "klee.c1.upgraded-review", status: "implemented", sourceSection: "upgraded",
 summary: "触发C1火花后的12秒内，可莉本人攻击力提高60%；不要求双魔导。",
 evidence: [upgradedSource + "#constellation1.upgradedDescription"],
 execution: { actionEffects: [
{
      activation: "automatic",
      id: "klee.constellation.1.chained_reactions.spark_triggered.attack_percent",
      label: "连环轰隆 · C1 默认此前火花已触发（本人攻击力提高60%，12秒）",
      source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 1 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.6 }
    }
] }
}] },
{ source: { characterId: "Klee", rank: 2 }, clauses: [{
 id: "klee.c2.review", status: "out_of_scope",
 summary: "原阶仅蹦蹦炸弹诡雷使敌人防御降低23%，持续10秒；升级后扩大为全部战技命中。",
 evidence: [source + "#c2"], reason: "按已完成课业使用升级文义，减防由下方升级条款唯一执行，不另叠一份诡雷减防。"
}, { id: "klee.c2.upgraded-review", status: "implemented", sourceSection: "upgraded",
 summary: "默认此前E已命中，敌人防御降低23%，持续10秒；全队前后台伤害均可使用。",
 evidence: [upgradedSource + "#constellation2.upgradedDescription", "用户确认默认此前E命中已准备。"],
 execution: { actionEffects: [
{
      activation: "automatic",
      id: "klee.constellation.2.sparkling_burst.enemy_defense_reduction",
      label: "破破弹片 · C2 默认此前战技已命中，目标防御降低23%（10秒）",
      source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 2 },
      target: "enemyDefenseReduction",
      value: { kind: "fixed", value: 0.23 }
    }
] }
}] },
{ source: { characterId: "Klee", rank: 3 }, clauses: [{
 id: "klee.c3.review", status: "implemented",
 summary: "蹦蹦炸弹技能等级提高3级，最高15级。",
 evidence: [source + "#c3", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
}] },
{ source: { characterId: "Klee", rank: 4 }, clauses: [{
 id: "klee.c4.review", status: "out_of_scope",
 summary: "Q持续期间退场引发555%攻击的独立火元素爆炸。",
 evidence: [source + "#c4"], reason: "本次按用户指定，仅新增升级后本人前台Q自然结束的指标；退场触发分支不额外建指标。"
}, { id: "klee.c4.upgraded-review", status: "implemented", sourceSection: "upgraded",
 summary: "默认本人前台Q自然结束：独立555%攻击火伤，另享受100%普通增伤，不属于E/Q。",
 evidence: [upgradedSource + "#constellation4.upgradedDescription", "用户批准前台自然结束的独立单次指标，不并入重击。"],
 execution: {
   references: [{ kind: "metric", metricId: kleeC4ActionId },
     { kind: "event", actionId: kleeC4ActionId, eventId: "sparkly-explosion" }],
   actionEffects: [{
     activation: "automatic", id: "klee.constellation.4.sparkly_explosion.on_field.damage_bonus",
     label: "一触即发 · C4 本人前台Q自然结束，爆炸伤害提高100%",
     requiresSourceOnField: true,
     source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 4 },
     target: "damageBonus", targetFilter: { actionIds: [kleeC4ActionId], recipientSourceRelation: "source" },
     value: { kind: "fixed", value: 1 }
   }]
 }
}] },
{ source: { characterId: "Klee", rank: 5 }, clauses: [{
 id: "klee.c5.review", status: "implemented",
 summary: "轰轰火花技能等级提高3级，最高15级。",
 evidence: [source + "#c5", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
}] },
{ source: { characterId: "Klee", rank: 6 }, clauses: [{
 id: "klee.c6.review", status: "implemented",
 summary: "施放Q后的25秒内全队火伤提高10%；升级后本人额外40%由升级条款单独拥有。",
 evidence: [source + "#c6", "保留现有Q后增益窗口与前后台受益范围"],
 execution: { actionEffects: [
{
      activation: "maximum_reachable",
      id: "klee.constellation.6.blazing_delight.after_burst.self_pyro_damage_bonus",
      label: "火力全开 · C6 施放轰轰火花后可莉火元素伤害加成10%（25秒）",
      source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.1 }
    },
{
      activation: "maximum_reachable",
      id: "klee.constellation.6.blazing_delight.after_burst.party_pyro_damage_bonus",
      label: "火力全开 · C6 施放轰轰火花后队伍其他角色火元素伤害加成10%（25秒）",
      source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro"], recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 0.1 }
    }
] }
}, {
 id: "klee.c6.periodic-energy", status: "out_of_scope",
 summary: "Q状态下每3秒为队伍其他角色恢复3点元素能量。",
 evidence: [source + "#c6"], reason: "周期回能不改变当前单次重击伤害，不折算成充能效率或额外命中次数。"
}, {
 id: "klee.c6.upgraded-self-pyro-bonus", status: "implemented", sourceSection: "upgraded",
 summary: "施放Q后的25秒内，可莉自身火伤由10%提高至50%，其他队友仍为10%；不要求双魔导。",
 evidence: [upgradedSource + "#constellation6.upgradedDescription"],
 execution: { actionEffects: [{
      activation: "maximum_reachable",
      // Preserve the existing ID for saved selections; the upgraded bonus is not a Secret Rite effect.
      id: "klee.constellation.6.blazing_delight.after_burst.hexerei_self_pyro_damage_bonus",
      label: "火力全开 · C6 升级后可莉火伤由10%提高至50%（此项另加40%，25秒）",
      source: { characterId: "Klee", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.4 }
 }] }
}, { id: "klee.c6.upgraded-review", status: "out_of_scope", sourceSection: "upgraded",
 summary: "双魔导下有概率不消耗爆裂火花，且Q状态下普攻前两段有概率追加嘭嘭轰击。",
 evidence: [upgradedSource, "用户确认本批不新增普攻触发的追加嘭嘭轰击。"], reason: "不消耗火花的概率改变持续次数，不折算单次伤害；普攻随机追加未计入，也不合入重击指标。" }] }
]

export const kleeConstellationProjection = projectCombatConstellations(kleeConstellations)
