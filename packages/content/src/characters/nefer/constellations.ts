import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/nefer.json"
const reference = "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Nefer/index.tsx"

/** Owns cumulative ranks and their executable references in the shared current-action pipeline. */
export const neferConstellations: readonly CombatConstellationDefinition[] = [
{ source: { characterId: "Nefer", rank: 1 }, clauses: [{
 id: "nefer.c1.review", status: "implemented",
 summary: "幻戏的每段月绽放在自身基础中增加60%最终精通，并随伪秘之帷放大；包括C6替换段与终结段，不加给普通草伤。",
 evidence: [source + "#c1", reference, "packages/analyzer/test/system/c6-cross-cutting-behavior.test.ts"],
 execution: { references: [
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-shade-first-hit",
    "index": 1
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-shade-second-hit",
    "index": 1
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-shade-third-hit",
    "index": 1
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-c6-self-second-hit",
    "index": 1
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-c6-ending-hit",
    "index": 1
  }
] }
}] },
{ source: { characterId: "Nefer", rank: 2 }, clauses: [{
 id: "nefer.c2.review", status: "implemented",
 summary: "突破一的伪秘之帷上限提高为5层、最多造成原本140%的幻戏伤害；E立即获得2层，满5层时精通改为提高200点。",
 evidence: [source + "#c2", reference, "用户确认输入总层数，不暗加2层；满5层以200精通替换A1，主指标与祝赐同源。"],
 execution: { actionEffects: [
{
      activation: "automatic",
      exclusivity: { group: "nefer-full-veil-elemental-mastery", variant: "c2", automaticPriority: 2 },
      id: "nefer.constellation.2.observation_feeds_strategy.full_veil.elemental_mastery",
      label: "观局得谋 · C2 合格帷幕满5层，元素精通改为提高200点",
      source: { characterId: "Nefer", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 2 },
      target: "elementalMastery",
      targetFilter: {
        actionIds: ["nefer.skill.senet_strategy.phantom_performance.second_hit"],
        recipientSourceRelation: "source"
      },
      value: { kind: "action_parameter_lookup", parameterId: "a1-veil-stack-count",
        values: [0, 0, 0, 0, 0, 200].map((value, parameterValue) => ({ parameterValue, value })) }
    }
], references: [{ kind: "scenario_parameter", actionId: "nefer.skill.senet_strategy.phantom_performance.second_hit",
  parameterId: "a1-veil-stack-count", field: "rangeBySourceConstellation", index: 0 }] }
}] },
{ source: { characterId: "Nefer", rank: 3 }, clauses: [{
 id: "nefer.c3.review", status: "implemented",
 summary: "弈术·千夜一舞等级提高3级，最高15级。",
 evidence: [source + "#c3", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
}] },
{ source: { characterId: "Nefer", rank: 4 }, clauses: [{
 id: "nefer.c4.review", status: "implemented",
 summary: "本人真实前台时默认影舞已准备，附近敌人草抗降低20%，供全队前后台草伤使用。",
 evidence: [source + "#c4", reference, "用户确认本人前台准备、全队受益，后台不推断4.5秒残留。"],
 execution: { actionEffects: [
{
      activation: "maximum_reachable",
      id: "nefer.constellation.4.delusion_ensnares_reason.dendro_resistance_reduction",
      label: "C4 妄念迷心 · 本人前台影舞已准备，敌人草抗降低20%",
      requiresSourceOnField: true,
      source: { characterId: "Nefer", kind: "character", minimumSourceConstellation: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["dendro"] },
      value: { kind: "fixed", value: 0.2 }
    }
] }
}, {
 id: "nefer.c4.dew-and-exit-window", status: "out_of_scope",
 summary: "本人前台影舞时草露获取速度提高25%；退出影舞后减抗持续4.5秒。",
 evidence: [source + "#c4", "用户确认后台不推断残留窗口，不增加开关。"],
 reason: "当前指标不推算资源生成速度或退场历史，不将这些时序转换为额外单次伤害。"
}] },
{ source: { characterId: "Nefer", rank: 5 }, clauses: [{
 id: "nefer.c5.review", status: "implemented",
 summary: "圣约·真眸幻戏等级提高3级，最高15级。",
 evidence: [source + "#c5", "共享累计有效天赋等级"],
 execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
}] },
{ source: { characterId: "Nefer", rank: 6 }, clauses: [{
 id: "nefer.c6.review", status: "implemented",
 summary: "幻戏自身第二段替换为85%最终精通月绽放，结束追加120%最终精通月绽放；两段均继承C1与帷幕。满辉时仅本人月绽放擢升15%。",
 evidence: [source + "#c6", reference, "packages/analyzer/test/system/c6-cross-cutting-behavior.test.ts"],
 execution: { actionEffects: [
{
      activation: "maximum_reachable",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "nefer.constellation.6.turning_tides.lunar_bloom_elevation",
      label: "决胜于逆转之时 · C6 满辉月绽放反应伤害擢升15%",
      source: { characterId: "Nefer", kind: "character", minimumSourceConstellation: 6 },
      target: "specialReactionElevation",
      targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["lunar_bloom"] },
      value: { kind: "fixed", value: 0.15 }
    }
],
references: [
  {
    "kind": "event",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "eventId": "phantom-performance-self-second-hit",
    "gate": "replacement"
  },
  {
    "kind": "event",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "eventId": "phantom-performance-c6-self-second-hit"
  },
  {
    "kind": "event",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "eventId": "phantom-performance-c6-ending-hit"
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-c6-self-second-hit",
    "index": 0
  },
  {
    "kind": "scaling_term",
    "actionId": "nefer.skill.senet_strategy.phantom_performance.second_hit",
    "damagePartId": "phantom-performance-c6-ending-hit",
    "index": 0
  }
] }
}] }
]

export const neferConstellationProjection = projectCombatConstellations(neferConstellations)
