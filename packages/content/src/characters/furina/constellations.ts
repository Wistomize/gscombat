import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/furina.json"
export const furinaC6NormalActionIds = {
  ousia: "furina.constellation.6.center_of_attention.ousia.normal.first_hit",
  pneuma: "furina.constellation.6.center_of_attention.pneuma.normal.first_hit"
} as const

/** Cumulative ranks own their execution; Fanfare's two outputs share the same C1 cap and effective Q level. */
export const furinaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Furina", rank: 1 }, clauses: [
    { id: "furina.c1.fanfare-cap", summary: "施放Q获得150气氛值，上限增加100；伤害与受疗加成使用相同上限。",
      evidence: [`${source}#c1`], status: "implemented", execution: { references: [
        { kind: "scenario_parameter", actionId: "furina.burst.let_the_people_rejoice.fanfare.damage_bonus",
          parameterId: "fanfare-points", field: "rangeBySourceConstellation", index: 0 },
        { kind: "effect_value_bonus", effectId: "furina.burst.let-the-people-rejoice.maximum-fanfare.damage-bonus", index: 0 },
        { kind: "effect_value_bonus", effectId: "furina.burst.let-the-people-rejoice.maximum-fanfare.incoming-healing", index: 0 }
      ] } }
  ] },
  { source: { characterId: "Furina", rank: 2 }, clauses: [
    { id: "furina.c2.overflow-hp", summary: "超过上限的每点气氛值使芙宁娜生命上限提高0.35%，最多140%；沿用满额可达准备。",
      evidence: [`${source}#c2`], status: "implemented", execution: { actionEffects: [{
        activation: "maximum_reachable", id: "furina.constellation.2.overflow_fanfare.maximum_hp_percent",
        label: "女人皆善变，仿若水中萍 · C2 超出上限400点气氛值（生命值上限提高140%）",
        source: { characterId: "Furina", kind: "character", minimumSourceConstellation: 2 },
        target: "hpPercent", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 1.4 }
      }] } },
    { id: "furina.c2.fanfare-speed", summary: "生命变化获得气氛值的速度提高250%。", evidence: [`${source}#c2`],
      status: "out_of_scope", reason: "只改变到达已选气氛值的速度；不把积累速度乘进单次快照。" }
  ] },
  { source: { characterId: "Furina", rank: 3 }, clauses: [
    { id: "furina.c3.burst-level", summary: "万众狂欢等级提高3级，至多15级。", evidence: [`${source}#c3`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }
      ] } }
  ] },
  { source: { characterId: "Furina", rank: 4 }, clauses: [
    { id: "furina.c4.energy", summary: "沙龙成员命中或歌者回复生命时恢复4能量，每5秒一次。", evidence: [`${source}#c4`],
      status: "out_of_scope", reason: "不模拟资源循环；能量恢复不是充能效率或爆发扣能。" }
  ] },
  { source: { characterId: "Furina", rank: 5 }, clauses: [
    { id: "furina.c5.skill-level", summary: "孤心沙龙等级提高3级，至多15级。", evidence: [`${source}#c5`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
      ] } }
  ] },
  { source: { characterId: "Furina", rank: 6 }, clauses: [
    { id: "furina.c6.infused-normal", summary: "E后万众瞩目使六次普/重/下落变为水伤，同段增加18%生命；当前维护第一段普攻。",
      evidence: [`${source}#c6`], status: "implemented", execution: {
        capabilities: [{ id: "furina.kit.normal-infusion", label: "六命万众瞩目水附魔", kind: "normal_attack_infusion",
          elements: ["hydro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true, minimumSourceConstellation: 6 }],
        actionEffects: [{ activation: "maximum_reachable",
          id: "furina.constellation.6.center_of_attention.common.max_hp_additive_damage",
          label: "万众瞩目 · C6 前6次普攻/重击/下落攻击追加18%生命值上限基础伤害",
          source: { characterId: "Furina", kind: "character", minimumSourceConstellation: 6 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: { actionIds: Object.values(furinaC6NormalActionIds), recipientSourceRelation: "source" },
          value: { coefficient: { kind: "fixed", value: 0.18 }, kind: "matched_action_additive_damage_term", scalingStat: "hp" }
        }], references: [
          ...Object.values(furinaC6NormalActionIds).flatMap((actionId) => [
            { kind: "metric" as const, metricId: actionId },
            { kind: "scenario_parameter" as const, actionId, parameterId: "c6-center-of-attention-ready",
              field: "rangeBySourceConstellation" as const, index: 0 }
          ])
        ] } },
    { id: "furina.c6.pneuma-extra", summary: "芒性命中同段再增加25%生命基础伤害，合计43%。", evidence: [`${source}#c6`],
      status: "implemented", execution: { actionEffects: [{ activation: "maximum_reachable",
        id: "furina.constellation.6.center_of_attention.pneuma.max_hp_additive_damage",
        label: "万众瞩目 · C6 芒性命中额外追加25%生命值上限基础伤害",
        source: { characterId: "Furina", kind: "character", minimumSourceConstellation: 6 },
        target: "matchedActionAdditiveDamageTerm",
        targetFilter: { actionIds: [furinaC6NormalActionIds.pneuma], recipientSourceRelation: "source" },
        value: { coefficient: { kind: "fixed", value: 0.25 }, kind: "matched_action_additive_damage_term", scalingStat: "hp" }
      }] } },
    { id: "furina.c6.ousia-healing", summary: "荒性命中后每秒治疗附近全队，单跳为芙宁娜生命上限4%。",
      evidence: [`${source}#c6`], status: "implemented", execution: { references: [
        { kind: "metric", metricId: "furina.constellation.6.center_of_attention.ousia.nearby_party.heal_tick" }
      ] } },
    { id: "furina.c6.duration-and-party-loss", summary: "万众瞩目10秒/六次，0.1秒触发间隔；荒性治疗2.9秒可延长，芒性消耗全队1%当前生命。",
      evidence: [`${source}#c6`], status: "out_of_scope",
      reason: "单次指标不模拟六次额度、持续刷新与全队扣血时间线；不新增重击/下落或总治疗指标。" }
  ] }
]
