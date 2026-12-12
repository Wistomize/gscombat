import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/chongyun.json"

/** Keeps C1 separate from Q; field preparation affects opportunities, never the hit total. */
export const chongyunConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Chongyun", rank: 1 }, clauses: [{ id: "chongyun.c1.normal-final-ice-blades",
    summary: "普攻末段释放三道冰刃，每道造成50%攻击力冰伤。", status: "out_of_scope",
    evidence: [`${source}#c1`, "用户确认不新增冰刃指标，记录未计入。"], reason: "独立于Q伤害，不混入现有两项Q指标。" }] },
  { source: { characterId: "Chongyun", rank: 2 }, clauses: [{ id: "chongyun.c2.field-cooldowns",
    summary: "领域内施放E和Q时冷却缩短15%。", status: "implemented",
    evidence: [`${source}#c2`, "用户确认复用领域选择，按在领域内施放准备，接入装备施放机会。"],
    execution: { references: [{ kind: "scenario_effect_option", optionId: "chongyun.skill.chonghuas_frost_field" }],
      capabilities: [{ id: "chongyun.c2.field-cooldown-multiplier", label: "周天运转 · 领域内施放E/Q冷却缩短15%",
      kind: "talent_cooldown_multiplier", cooldownMultiplier: { skill: 0.85, burst: 0.85 },
      minimumSourceConstellation: 2, requiredActiveEffectIds: ["chongyun.skill.chonghuas_frost_field"],
      recipient: "party", sourceFieldPresence: "any", sustained: true }] } }] },
  { source: { characterId: "Chongyun", rank: 3 }, clauses: [{ id: "chongyun.c3.burst-level",
    summary: "灵刃·云开星落等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Chongyun", rank: 4 }, clauses: [{ id: "chongyun.c4.energy-restoration",
    summary: "攻击命中冰元素影响的敌人回复1点能量，每2秒至多一次。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "直接回能不转为充能效率，不改变单次伤害。" }] },
  { source: { characterId: "Chongyun", rank: 5 }, clauses: [{ id: "chongyun.c5.skill-level",
    summary: "灵刃·重华叠霜等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Chongyun", rank: 6 }, clauses: [
    { id: "chongyun.c6.fourth-burst-blade", summary: "Q额外召唤一柄灵刃，完整落剑从3枚变为4枚。", status: "implemented",
      evidence: [`${source}#c6`], execution: { references: [{ kind: "scenario_parameter",
        actionId: "chongyun.burst.spirit_blade_cloud_parting_star.full_cast", parameterId: "cloud-parting-star-blade-count",
        field: "rangeBySourceConstellation", index: 0 }] } },
    { id: "chongyun.c6.lower-target-hp-damage", summary: "Q对生命百分比低于自身的目标伤害提高15%。", status: "implemented",
      evidence: [`${source}#c6`, "保留既有默认关闭的目标生命条件选择。"], execution: { actionEffects: [{
        activation: "active", id: "chongyun.constellation.6.gallant_journey.cloud_parting_star.damage_bonus",
        label: "四灵捧圣 · C6 目标生命值百分比低于重云时，灵刃·云开星落伤害提高15%",
        source: { characterId: "Chongyun", kind: "character", minimumSourceConstellation: 6 }, target: "damageBonus",
        targetFilter: { recipientSourceRelation: "source", actionIds: ["chongyun.burst.spirit_blade_cloud_parting_star.single_blade", "chongyun.burst.spirit_blade_cloud_parting_star.full_cast"] },
        value: { kind: "fixed", value: 0.15 }
      }] } }
  ] }
]

export const chongyunConstellationProjection = projectCombatConstellations(chongyunConstellations)
