import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/neuvillette.json"

// Historical ID is retained; the reviewed metric now means one trigger of two torrents, not six.
export const neuvilletteC6WaterfallActionId =
  "neuvillette.constellation.6.wrathful_recompense.three_droplets.six_waterfalls"
export const neuvilletteChargedActionId = "neuvillette.normal.charged_attack.equitable_judgment.single_tick"
export const neuvilletteGloryParameterId = "past-draconic-glories-stack-count"
export const neuvilletteC6EventIds = ["wrathful-recompense-first", "wrathful-recompense-second"] as const

/** Owns cumulative ranks; C1 is added once to the selected reaction-only stack count. */
export const neuvilletteConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Neuvillette", rank: 1 }, clauses: [
    { id: "neuvillette.c1.past-draconic-glory-on-entry", status: "implemented",
      summary: "突破一后登场获得一层遗龙之荣，与反应层数相加、总层数最多三层。",
      evidence: [source + "#c1", "用户确认C1自动加一层，输入表示反应获得的层数，不含C1。"],
      execution: { references: [
        { kind: "event", actionId: neuvilletteChargedActionId, eventId: "equitable-judgment-c1-tick" },
        { kind: "event", actionId: neuvilletteChargedActionId, eventId: "equitable-judgment-c0-tick", gate: "replacement" }
      ] } },
    { id: "neuvillette.c1.interruption-resistance", status: "out_of_scope",
      summary: "蓄力和衡平推裁期间提高抗打断能力。", evidence: [source + "#c1"],
      reason: "不改变当前一次已命中伤害，不将抗打断折算额外命中或循环收益。" }
  ] },
  { source: { characterId: "Neuvillette", rank: 2 }, clauses: [{
    id: "neuvillette.c2.judicial-exhortation", status: "implemented",
    summary: "突破一后每层遗龙之荣提供14%衡平推裁暴伤，最多42%，适用于C6洪流。",
    evidence: [source + "#c2", "C2包含C1，按反应层数加一、封顶三层自动计算，不另设开关。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "neuvillette.constellation.2.judicial_exhortation.full_past_draconic_glories.crit_damage",
      label: "律法的命诫 · C2 遗龙之荣总层数（反应层数＋C1，最多3层）×14%暴伤",
      source: { characterId: "Neuvillette", kind: "character", minimumSourceConstellation: 2, minimumSourceAscension: 1 },
      target: "critDamage", requiresSourceOnField: true,
      targetFilter: { actionIds: [neuvilletteChargedActionId, neuvilletteC6WaterfallActionId], recipientSourceRelation: "source" },
      value: { kind: "action_parameter_lookup", parameterId: neuvilletteGloryParameterId,
        values: [0.14, 0.28, 0.42, 0.42].map((value, parameterValue) => ({ parameterValue, value })) }
    }] }
  }] },
  { source: { characterId: "Neuvillette", rank: 3 }, clauses: [{
    id: "neuvillette.c3.normal-level", summary: "普通攻击·如水从平等级提高3级，最高15级。",
    status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Neuvillette", rank: 4 }, clauses: [{
    id: "neuvillette.c4.sourcewater-droplet-on-healing", status: "out_of_scope",
    summary: "本人前台受治疗时产生一枚源水之滴，每4秒最多一次。", evidence: [source + "#c4"],
    reason: "水滴影响持续时间与后续资源，不提高当前单跳或一次两道洪流；不从产滴频率推算额外次数。"
  }] },
  { source: { characterId: "Neuvillette", rank: 5 }, clauses: [{
    id: "neuvillette.c5.burst-level", summary: "潮水啊，我已归来等级提高3级，最高15级。",
    status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Neuvillette", rank: 6 }, clauses: [
    { id: "neuvillette.c6.wrathful-recompense", status: "implemented",
      summary: "衡平推裁命中每2秒额外两道各10%生命洪流，视为衡平推裁伤害。",
      evidence: [source + "#c6", "用户确认只计算一次触发两道洪流，各自继承实际遗龙之荣与C2。"],
      execution: { references: [
        { kind: "metric", metricId: neuvilletteC6WaterfallActionId },
        ...neuvilletteC6EventIds.flatMap(id => [
          { kind: "event" as const, actionId: neuvilletteC6WaterfallActionId, eventId: id },
          { kind: "event" as const, actionId: neuvilletteC6WaterfallActionId, eventId: id + "-without-a1" }
        ])
      ] } },
    { id: "neuvillette.c6.droplet-duration", status: "out_of_scope",
      summary: "衡平推裁期间吸收源水之滴，每滴延长持续时间一秒。", evidence: [source + "#c6"],
      reason: "当前指标固定为一次两道洪流，不用水滴数代替触发次数，不计算延长后的完整循环。" }
  ] }
]

export const neuvilletteConstellationProjection = projectCombatConstellations(neuvilletteConstellations)
