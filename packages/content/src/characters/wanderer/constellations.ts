import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { whileSourceOnField } from "../../combat/capabilities.js"
import { declareWandererAbsorption, wandererAbsorptionPriority, wandererWindfavoredBurst } from "./absorption.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/wanderer.json"
const normal = "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit"

/** Owns all six ranks without treating random absorption as an unconditional bonus. */
export const wandererConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Wanderer", rank: 1 }, clauses: [
    { id: "wanderer.c1.attack-speed", status: "out_of_scope", summary: "优风倾姿期间普攻和重击攻速提高10%。",
      evidence: [source + "#c1"], reason: "单次命中不折算攻速、额外次数或循环收益。" },
    { id: "wanderer.c1.wind-arrows", status: "out_of_scope", summary: "解锁梦迹一风后，每枚风矢额外造成25%攻击力伤害。",
      evidence: [source + "#c1"], reason: "用户确认A4/C1冲刺风矢暂不新增指标、未计入现有普攻或Q，不将独立天赋段混入本体。" }
  ] },
  { source: { characterId: "Wanderer", rank: 2 }, clauses: [{
    id: "wanderer.c2.burst-damage", status: "implemented", summary: "优风倾姿内施放Q，每消耗1点空居力提高4%伤害，最多200%。",
    evidence: [source + "#c2", "用户确认Q默认在空中消耗至少50点空居力后施放，C2按满额200%普通爆发增伤。"],
    execution: { actionEffects: [{
      id: "wanderer.constellation.2.max_consumed_kuugoryoku.burst_damage", activation: "automatic",
      label: "箙岛廓白浪 · C2 已消耗至少50点空居力，爆发伤害提高200%",
      source: { kind: "character", characterId: "Wanderer", minimumSourceConstellation: 2 },
      lifecycle: whileSourceOnField("本人前台优风倾姿内施放Q，默认消耗至少50点空居力，不模拟飞行时长。"),
      target: "damageBonus", targetFilter: { actionIds: [wandererWindfavoredBurst], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 2 }
    }] }
  }] },
  { source: { characterId: "Wanderer", rank: 3 }, clauses: [{
    id: "wanderer.c3.burst-level", status: "implemented", summary: "狂言·式乐五番等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Wanderer", rank: 4 }, clauses: [{
    id: "wanderer.c4.random-absorption", status: "implemented",
    summary: "突破一后E已触发元素强化时，随机再获得一种本次未触发的强化，最多三种。",
    evidence: [source + "#c4", "用户确认A1按火水雷冰取最多两种，C4只能手选未吸收的一种，默认不计随机收益；没有基础吸收时无效。"],
    execution: { actionEffects: wandererAbsorptionPriority.map(element => declareWandererAbsorption(element, true)) }
  }] },
  { source: { characterId: "Wanderer", rank: 5 }, clauses: [{
    id: "wanderer.c5.skill-level", status: "implemented", summary: "羽画·风姿华歌等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Wanderer", rank: 6 }, clauses: [
    { id: "wanderer.c6.additional-normal", status: "implemented",
      summary: "优风倾姿期间普攻命中后追加原伤害40%的一次普攻伤害。", evidence: [source + "#c6"],
      execution: { references: [
        { kind: "event", actionId: normal, eventId: "c6-kuugo-fushoudan-additional-instance" },
        { kind: "scenario_parameter", actionId: normal, parameterId: "c6-kuugo-fushoudan-additional-instance",
          field: "rangeBySourceConstellation", index: 0 }
      ] } },
    { id: "wanderer.c6.kuugoryoku-refund", status: "out_of_scope",
      summary: "空居力低于40时回复4点，每0.2秒最多一次、每轮最多五次。", evidence: [source + "#c6"],
      reason: "回复资源延长动作窗口，不改变本次本体及追加命中，不模拟持续时间和完整循环。" }
  ] }
]

export const wandererConstellationProjection = projectCombatConstellations(wandererConstellations)
