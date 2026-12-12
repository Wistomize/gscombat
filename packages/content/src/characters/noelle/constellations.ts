import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/noelle.json"

/** Owns six ranks without adding shield-expiry damage to the existing normal-attack sequence. */
export const noelleConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Noelle", rank: 1 }, clauses: [{ id: "noelle.c1.guaranteed-healing",
    summary: "护心铠与大扫除同时存在时，护心铠治疗触发概率提高至100%。", status: "implemented",
    evidence: [`${source}#c1`, "用户确认治疗指标默认E/Q同时开启，来源必须真实前台攻击。"],
    execution: { references: [{ kind: "metric_term", metricId: "noelle.skill.breastplate.healing_trigger_probability",
      field: "flatConstellationOverrides", index: 0 }] } }] },
  { source: { characterId: "Noelle", rank: 2 }, clauses: [
    { id: "noelle.c2.charged-damage", summary: "重击伤害提高15%。", status: "implemented", evidence: [`${source}#c2`],
      execution: { actionEffects: [{ activation: "automatic", id: "noelle.constellation.2.combat_maid.charged_damage_bonus",
        label: "旋风女仆 · C2 重击伤害提高15%", source: { kind: "character", characterId: "Noelle", minimumSourceConstellation: 2 },
        target: "damageBonus", targetFilter: { attackKinds: ["charged"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.15 }
      }] } },
    { id: "noelle.c2.charged-stamina", summary: "重击体力消耗降低20%。", status: "out_of_scope", evidence: [`${source}#c2`],
      reason: "体力消耗不折算单次伤害。" }
  ] },
  { source: { characterId: "Noelle", rank: 3 }, clauses: [{ id: "noelle.c3.skill-level",
    summary: "护心铠等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Noelle", rank: 4 }, clauses: [{ id: "noelle.c4.shield-expiry-damage",
    summary: "护心铠结束或破碎时造成400%攻击力的独立岩伤。", status: "unimplemented", evidence: [`${source}#c4`],
    reason: "用户确认本批不新增独立爆炸指标，明确未计入，不合并普攻或盾量。" }] },
  { source: { characterId: "Noelle", rank: 5 }, clauses: [{ id: "noelle.c5.burst-level",
    summary: "大扫除等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Noelle", rank: 6 }, clauses: [
    { id: "noelle.c6.defense-conversion", summary: "大扫除额外将50%防御力转为攻击力。", status: "implemented",
      evidence: [`${source}#c6`], execution: { references: [{ kind: "scenario_parameter",
        actionId: "noelle.burst.sweeping_time.normal_attack_combo", parameterId: "c6-additional-defense-to-attack-percent",
        field: "rangeBySourceConstellation", index: 0 }] } },
    { id: "noelle.c6.kill-duration", summary: "大扫除期间每击败一个敌人延长1秒，最多延长10秒。", status: "out_of_scope",
      evidence: [`${source}#c6`], reason: "持续时间不改变已选四段普攻，不模拟击杀历史及循环。" }
  ] }
]

export const noelleConstellationProjection = projectCombatConstellations(noelleConstellations)
