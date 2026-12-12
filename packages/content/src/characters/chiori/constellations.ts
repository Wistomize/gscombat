import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { chioriKinuActionId } from "./actions.js"
import { chioriBrocadedCollarEffect } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/chiori.json"
const c6Normal = "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit"

/** Owns cumulative ranks, reviewed construct qualification, Kinu identity and bounded cooldown preparation. */
export const chioriConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Chiori", rank: 1 }, clauses: [
    { id: "chiori.c1.tamoto-range-and-count", status: "out_of_scope",
      summary: "袖攻击范围提高50%；有其他岩角色时E突进结束额外唤出一名袖，与岩创造物的额外袖共用一个名额。",
      evidence: [source + "#c1"], reason: "现有指标为单个袖单次命中，不将额外袖数量或范围乘进单只伤害；不能将两种额外袖重复相加。" },
    { id: "chiori.c1.trigger-brocaded-collar", status: "implemented",
      summary: "有其他岩角色时E突进结束还触发锦上添花，仍须解锁该突破天赋。",
      evidence: [source + "#c1", "用户确认C0按岩创造物能力准备，C1允许其他岩队友替代，均需突破四。"],
      execution: { actionEffects: [chioriBrocadedCollarEffect(1)] } }
  ] },
  { source: { characterId: "Chiori", rank: 2 }, clauses: [{
    id: "chiori.c2.kinu", status: "implemented",
    summary: "施放Q后10秒每3秒在当前场上角色身边生成绢；单只攻击为袖的170%岩伤、战技身份，攻击一次或3秒后退场。",
    evidence: [source + "#c2", "用户确认新增单只绢指标，默认Q已施放，不合入袖或爆发。"],
    execution: { references: [
      { kind: "metric", metricId: chioriKinuActionId },
      { kind: "event", actionId: chioriKinuActionId, eventId: "kinu" }
    ] }
  }] },
  { source: { characterId: "Chiori", rank: 3 }, clauses: [{
    id: "chiori.c3.skill-level", status: "implemented", summary: "羽袖一触等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Chiori", rank: 4 }, clauses: [{
    id: "chiori.c4.kinu-trigger", status: "out_of_scope",
    summary: "量体裁衣后8秒内真实前台普/重/下落命中生成绢，每秒最多一只、一次后续效果最多三只、每15秒一次；须解锁量体裁衣。",
    evidence: [source + "#c4", "用户确认C4只增加触发机会，不将三只合成一击。"],
    reason: "C2已提供同倍率的单只绢指标；C4独立触发次数和时序不改变该单次伤害，不把三只或15秒循环合入。"
  }] },
  { source: { characterId: "Chiori", rank: 5 }, clauses: [{
    id: "chiori.c5.burst-level", status: "implemented", summary: "二刀之形·比翼等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Chiori", rank: 6 }, clauses: [
    { id: "chiori.c6.skill-cooldown", status: "implemented",
      summary: "触发量体裁衣后续效果后E冷却减少12秒，须解锁量体裁衣。", evidence: [source + "#c6"],
      execution: { capabilities: [{ ...declareSkillCastCapability("chiori", 6, { cooldownMultiplier: 0.25 }),
        id: "chiori.constellation.6.tailor-made.skill-cast", label: "万理一空 · 量体裁衣后E冷却16秒减少12秒",
        minimumSourceAscension: 1, minimumSourceConstellation: 6 }] } },
    { id: "chiori.c6.normal-defense-addition", status: "implemented",
      summary: "本人普通攻击基础伤害增加235%防御力。", evidence: [source + "#c6"],
      execution: {
        references: [
          { kind: "metric", metricId: c6Normal },
          { kind: "event", actionId: c6Normal, eventId: "c6-tailor-made-normal-attack-first-hit" },
          { kind: "scenario_parameter", actionId: c6Normal, parameterId: "c6-tailor-made-normal-attack-current",
            field: "rangeBySourceConstellation", index: 0 }
        ],
        actionEffects: [{
          activation: "automatic",
          id: "chiori.constellation.6.sole_principle_pursuit.normal_attack.defense_additive_damage",
          label: "万理一空 · C6 普通攻击基础伤害追加235%防御力",
          source: { characterId: "Chiori", kind: "character", minimumSourceConstellation: 6 },
          target: "matchedActionAdditiveDamageTerm",
          requiresSourceOnField: true,
          targetFilter: { attackKinds: ["normal"], recipientSourceRelation: "source" },
          value: { coefficient: { kind: "fixed", value: 2.35 }, kind: "matched_action_additive_damage_term", scalingStat: "defense" }
        }]
      } }
  ] }
]

export const chioriConstellationProjection = projectCombatConstellations(chioriConstellations)
