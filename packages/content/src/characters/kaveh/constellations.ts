import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { whileSourceOnField } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kaveh.json"

/** Owns cumulative ranks without inventing Dendro Core ownership or a rotation. */
export const kavehConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Kaveh", rank: 1 }, clauses: [
    { id: "kaveh.c1.skill-incoming-healing", status: "implemented",
      summary: "施放E后三秒内，本人受治疗加成提高25%。",
      evidence: [source + "#c1", "用户确认默认E后三秒窗口，接受任意来源治疗时仅卡维本人受益。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "kaveh.constellation.1.sublime_salutations.incoming_healing_bonus",
        label: "高门的谒礼 · C1 E后三秒本人受疗加成25%",
        source: { characterId: "Kaveh", kind: "character", minimumSourceConstellation: 1 },
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
          explanation: "默认E后三秒窗口已准备；加给作为受治疗者的卡维本人，不给治疗来源或其他受益者。" },
        target: "incomingHealingBonus", targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.25 }
      }] } },
    { id: "kaveh.c1.dendro-resistance", status: "out_of_scope",
      summary: "施放E后三秒内，本人草元素抗性提高50%。", evidence: [source + "#c1"],
      reason: "本人抗性降低承伤，不增加输出、治疗量或护盾初始吸收量；本批不新增承伤指标。" }
  ] },
  { source: { characterId: "Kaveh", rank: 2 }, clauses: [{
    id: "kaveh.c2.burst-normal-attack-speed", status: "out_of_scope",
    summary: "Q持续期间，普通攻击速度提高15%。", evidence: [source + "#c2"],
    reason: "现有指标固定单次命中，不将攻速折算额外次数或循环伤害。"
  }] },
  { source: { characterId: "Kaveh", rank: 3 }, clauses: [{
    id: "kaveh.c3.burst-level", status: "implemented",
    summary: "繁绘隅穹等级提高3级，最高15级。", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Kaveh", rank: 4 }, clauses: [{
    id: "kaveh.c4.own-dendro-core-burst-damage", status: "unimplemented",
    summary: "本人触发绽放或月绽放产生的草原核迸发伤害提高60%。", evidence: [source + "#c4"],
    reason: "用户确认本批不扩核爆指标，明确记录C4和Q核爆增伤未计入；没有核归属与数量，不给普攻或直接月绽放错误加成。"
  }] },
  { source: { characterId: "Kaveh", rank: 5 }, clauses: [{
    id: "kaveh.c5.skill-level", status: "implemented",
    summary: "画则巧施等级提高3级，最高15级。", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Kaveh", rank: 6 }, clauses: [
    { id: "kaveh.c6.light-of-pairidaeza", status: "implemented",
      summary: "Q期间普攻、重击或下落命中时，额外造成61.8%攻击力草伤，每三秒最多一次。",
      evidence: [source + "#c6", "用户确认本人前台Q期间一次普攻与天园之光合计，三秒冷却已就绪。"],
      execution: { actionEffects: [{
        activation: "automatic", requiresSourceOnField: true,
        lifecycle: whileSourceOnField("默认本人前台Q已开启且C6三秒冷却就绪；退场Q结束，不再追加天园之光。"),
        id: "kaveh.constellation.6.pairidaeza_dreams.light_of_pairidaeza",
        label: "天园的理想 · C6 繁绘隅穹期间普攻命中释放天园之光（61.8%攻击力草元素伤害）",
        source: { characterId: "Kaveh", kind: "character", minimumSourceConstellation: 6 },
        target: "additionalDamageEvent",
        targetFilter: {
          actionIds: ["kaveh.burst.painted_dome.normal_attack.first_hit"],
          recipientSourceRelation: "source"
        },
        value: {
          canCrit: true,
          coefficient: { kind: "fixed", value: 0.618 },
          element: "dendro",
          expectedTriggerProbability: 1,
          kind: "additional_damage_event",
          reactionPolicy: "none",
          scalingStat: "attack"
        }
      }] } },
    { id: "kaveh.c6.dendro-core-detonation", status: "unimplemented",
      summary: "天园之光还会使影响范围内的草原核立即迸发。", evidence: [source + "#c6"],
      reason: "用户确认本批不扩核爆；现有单次普攻没有草原核数量和归属，只计天园之光直伤，明确不计随之触发的核爆。" }
  ] }
]

export const kavehConstellationProjection = projectCombatConstellations(kavehConstellations)
