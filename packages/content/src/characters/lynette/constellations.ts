import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatElementOverrideEffect } from "../../combat/types.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lynette.json"

export const lynetteC6Infusion: CombatElementOverrideEffect = {
  id: "lynette.constellation.6.watchful_eye.anemo_infusion", label: "示辨真意的眼 · C6 自身风附魔（E已准备）",
  activation: "automatic", recipientSourceRelation: "source", durationSeconds: 6,
  sourceCharacterId: "Lynette", minimumSourceConstellation: 6,
  eligibleWeaponTypes: ["sword"], element: "anemo", target: "normal_attack"
}

/** Owns cumulative talents, skill charges and the prepared self-only C6 window. */
export const lynetteConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Lynette", rank: 1 }, clauses: [{ id: "lynette.c1.enigma-thrust-vortex",
    summary: "谜影突刺命中刺影征标目标时生成牵引附近敌人的风涡。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "原文未增加伤害倍率；牵引范围和多目标位移不改变单次谜影突刺。" }] },
  { source: { characterId: "Lynette", rank: 2 }, clauses: [{ id: "lynette.c2.additional-vivid-shot",
    summary: "惊奇猫猫盒每次发射彩练术弹时，额外发射一枚。", status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "用户确认暂不新增彩练术弹指标，明确未计入；不将额外术弹混入E或Q初段。" }] },
  { source: { characterId: "Lynette", rank: 3 }, clauses: [{ id: "lynette.c3.burst-level",
    summary: "魔术·运变惊奇等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Lynette", rank: 4 }, clauses: [{ id: "lynette.c4.extra-skill-charge",
    summary: "谜影障身法可使用次数增加1次。", status: "implemented", evidence: [`${source}#c4`,
      "自有7.1 SQLite：Lynette/skill/5为12秒冷却，不直接套用上游文本的param编号。"],
    execution: { capabilities: [{ ...declareSkillCastCapability("lynette", 5, { initialUses: 2 }),
      id: "lynette.kit.extra-skill-charge", minimumSourceConstellation: 4 }] } }] },
  { source: { characterId: "Lynette", rank: 5 }, clauses: [{ id: "lynette.c5.skill-level",
    summary: "谜影障身法等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Lynette", rank: 6 }, clauses: [
    { id: "lynette.c6.anemo-infusion", summary: "施放谜影突刺时获得6秒风元素附魔。", status: "implemented",
      evidence: [`${source}#c6`, "用户确认默认E已准备；自身真实前台附魔，不猜竞争附魔优先级。"],
      execution: { references: [{ kind: "element_override", effectId: lynetteC6Infusion.id }], capabilities: [{
        id: "lynette.constellation.6.normal-infusion", label: "示辨真意的眼 · C6 自身风附魔普攻",
        kind: "normal_attack_infusion", elements: ["anemo"], recipient: "self", sourceFieldPresence: "on_field",
        minimumSourceConstellation: 6, sustained: true
      }] } },
    { id: "lynette.c6.anemo-damage-bonus", summary: "施放谜影突刺时获得20%风元素伤害加成，持续6秒。", status: "implemented",
      evidence: [`${source}#c6`, "用户确认E与六秒增益窗口默认已准备，不再手选。"],
      execution: { actionEffects: [{ activation: "automatic",
        id: "lynette.constellation.6.watchful_eye.after_enigma_thrust.anemo_damage_bonus",
        label: "示辨真意的眼 · C6 施放谜影突刺后风元素伤害加成20%（6秒）",
        source: { characterId: "Lynette", kind: "character", minimumSourceConstellation: 6 },
        target: "damageBonus", targetFilter: { elements: ["anemo"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.2 },
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
          explanation: "默认已施放E进入六秒增益窗口；仅本人风元素伤害受益" }
      }] } },
    { id: "lynette.c6.competing-infusions", summary: "风附魔与外部附魔同时存在时，需要判定竞争关系。",
      status: "unimplemented", evidence: [`${source}#c6`],
      reason: "2026-10-23用户决定暂缓竞争附魔。只批准默认E准备与自身风附魔；竞争附魔的优先级未核实，重叠时明确拒绝而不猜结果。" }
  ] }
]

export const lynetteConstellationProjection = projectCombatConstellations(lynetteConstellations)
