import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { whileSourceOnField } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/emilie.json"
const normalAction = "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit"
const chargedAction = "emilie.constellation.6.marcotte_sillage.lingering_fragrance.charged_attack"
export const emilieClearDewActionId = "emilie.passive.lingering_fragrance.cleardew_cologne.single_hit"

/** Owns cumulative ranks while keeping independent Clear Dew separate from skill damage. */
export const emilieConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Emilie", rank: 1 }, clauses: [
    { id: "emilie.c1.skill-and-clear-dew-damage", status: "implemented",
      summary: "撷萃调香与固有天赋余薰的清露香氛伤害提高20%。", evidence: [source + "#c1"],
      execution: { actionEffects: [{
        activation: "automatic", id: "emilie.constellation.1.light_fragrance_leaching.skill_and_cleardew.damage_bonus",
        label: "淡香浸析 · C1 撷萃调香与清露香氛伤害提高20%",
        source: { characterId: "Emilie", kind: "character", minimumSourceConstellation: 1 },
        target: "damageBonus", targetFilter: { recipientSourceRelation: "source", actionIds: [
          "emilie.skill.extraction_of_lacelight.initial_hit",
          "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack", emilieClearDewActionId
        ] }, value: { kind: "fixed", value: 0.2 }
      }] } },
    { id: "emilie.c1.additional-scent", status: "out_of_scope",
      summary: "附近队伍触发燃烧或对燃烧敌人造成草伤时额外产生一枚香韵，每2.9秒最多一次。",
      evidence: [source + "#c1"], reason: "当前指标分别选定一次二阶匣或清露香氛，不从香韵产生频率增加命中次数或推算循环。" }
  ] },
  { source: { characterId: "Emilie", rank: 2 }, clauses: [{
    id: "emilie.c2.fragrance-dendro-resistance", status: "implemented",
    summary: "E、Q或清露香氛命中使敌人草抗降低30%，持续10秒。", evidence: [source + "#c2"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "emilie.fragrance.c2.dendro_resistance_shred",
      label: "湖光顶调 · C2 E/Q/清露香氛此前命中后草抗降低30%（10秒）",
      source: { characterId: "Emilie", kind: "character", minimumSourceConstellation: 2 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认此前技能命中已准备、十秒减抗仍在；敌人减益不随来源退场消失，全队前后台可用。" },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["dendro"] },
      value: { kind: "fixed", value: 0.3 }
    }] }
  }] },
  { source: { characterId: "Emilie", rank: 3 }, clauses: [{
    id: "emilie.c3.skill-level", status: "implemented",
    summary: "撷萃调香等级提高3级，最高15级。", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Emilie", rank: 4 }, clauses: [{
    id: "emilie.c4.burst-duration-and-target-interval", status: "out_of_scope",
    summary: "Q持续时间延长两秒，每名敌人被香露选为目标的间隔缩短0.3秒。", evidence: [source + "#c4"],
    reason: "当前Q为单次香露伤害，不以持续时间或频率替代单次倍率，不新增完整循环。"
  }] },
  { source: { characterId: "Emilie", rank: 5 }, clauses: [{
    id: "emilie.c5.burst-level", status: "implemented",
    summary: "香氛演绎等级提高3级，最高15级。", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Emilie", rank: 6 }, clauses: [
    { id: "emilie.c6.lingering-fragrance-infused-addition", status: "implemented",
      summary: "E或Q后五秒香迹留驻期间，普攻和重击获得不可覆盖草附魔，同次伤害增加300%攻击力。",
      evidence: [source + "#c6", "用户确认本人前台、香迹留驻已准备；保留两个独立普攻/重击指标，不混入二阶匣。"],
      execution: {
        capabilities: [{ id: "emilie.constellation.6.dendro_infusion", label: "香迹留驻期间草元素普攻重击",
          kind: "normal_attack_infusion", minimumSourceConstellation: 6, recipient: "self", sourceFieldPresence: "on_field",
          sustained: true, elements: ["dendro"] }],
        actionEffects: [{
          activation: "automatic",
          id: "emilie.constellation.6.marcotte_sillage.normal_charged.attack_additive_damage",
          label: "茉洁香迹 · C6 香迹留驻期间普通攻击与重击伤害追加300%攻击力",
          source: { characterId: "Emilie", kind: "character", minimumSourceConstellation: 6 },
          requiresSourceOnField: true,
          lifecycle: whileSourceOnField("用户确认本人前台、E/Q后香迹留驻已准备且四次额度未耗尽；只取当前一次合法命中，不推断切人后的剩余持续时间。"),
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: {
            actionIds: [normalAction, chargedAction],
            attackKinds: ["normal", "charged"],
            recipientSourceRelation: "source"
          },
          value: {
            coefficient: { kind: "fixed", value: 3 },
            kind: "matched_action_additive_damage_term",
            scalingStat: "attack"
          }
        }],
        references: [
          { kind: "metric", metricId: normalAction },
          { kind: "metric", metricId: chargedAction },
          { kind: "scenario_parameter", actionId: normalAction,
            parameterId: "c6-lingering-fragrance-normal-attack-current", field: "rangeBySourceConstellation", index: 0 },
          { kind: "scenario_parameter", actionId: chargedAction,
            parameterId: "c6-lingering-fragrance-charged-attack-current", field: "rangeBySourceConstellation", index: 0 }
        ]
      } },
    { id: "emilie.c6.scent-and-window-limit", status: "out_of_scope",
      summary: "香迹留驻的普攻和重击产生香韵，四枚香韵或五秒后结束，每十二秒最多取得一次状态。",
      evidence: [source + "#c6"], reason: "既有指标只取一次合法命中，不将香韵数当作清露香氛或普攻循环总次数。" }
  ] }
]

export const emilieConstellationProjection = projectCombatConstellations(emilieConstellations)
