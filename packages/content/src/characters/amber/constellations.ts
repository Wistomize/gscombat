import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/amber.json"

/** Owns cumulative ranks without merging a second arrow into the selected main-arrow hit. */
export const amberConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Amber", rank: 1 }, clauses: [{ id: "amber.c1.additional-arrow",
    summary: "瞄准射击额外射出一箭，造成原本20%的伤害。", status: "unimplemented", evidence: [`${source}#c1`],
    reason: "用户确认保留主箭单次指标，追加箭明确未计入；不假定与主箭触发相同反应。" }] },
  { source: { characterId: "Amber", rank: 2 }, clauses: [{ id: "amber.c2.manual-bunny-detonation",
    summary: "满蓄力瞄准命中兔兔伯爵脚部主动引爆，爆炸伤害提高200%。", status: "implemented",
    evidence: [`${source}#c2`, "保留已有主动引爆选择；普通增伤区，不提高天赋倍率。"],
    execution: { actionEffects: [{ activation: "active",
      id: "amber.constellation.2.bunny_triggered.manual_baron_bunny_detonation.damage_bonus",
      label: "一触即发 · C2 满蓄力瞄准射击命中兔兔伯爵脚部并主动引爆（本次爆炸伤害加成200%）",
      source: { characterId: "Amber", kind: "character", minimumSourceConstellation: 2 }, target: "damageBonus",
      targetFilter: { actionIds: ["amber.skill.explosive_puppet.baron_bunny.explosion"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 2 }
    }] } }] },
  { source: { characterId: "Amber", rank: 3 }, clauses: [{ id: "amber.c3.burst-level",
    summary: "箭雨等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Amber", rank: 4 }, clauses: [{ id: "amber.c4.skill-charges-cooldown",
    summary: "爆弹玩偶冷却减少20%，增加一次可使用次数。", status: "implemented", evidence: [`${source}#c4`],
    execution: { capabilities: [{ ...declareSkillCastCapability("amber", 3, { initialUses: 2, cooldownMultiplier: 0.8 }),
      id: "amber.kit.extra-skill-charge", minimumSourceConstellation: 4 }] } }] },
  { source: { characterId: "Amber", rank: 5 }, clauses: [{ id: "amber.c5.skill-level",
    summary: "爆弹玩偶等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Amber", rank: 6 }, clauses: [
    { id: "amber.c6.party-attack", summary: "施放箭雨后10秒内，全队攻击力提高15%。", status: "implemented",
      evidence: [`${source}#c6`, "用户确认默认Q已施放，全队前后台受益。"],
      execution: { actionEffects: [{ activation: "automatic", id: "amber.constellation.6.wildfire.party_attack_percent",
        label: "箭雨施放后 · C6 疾如野火（全队攻击力提升，10秒）",
        source: { characterId: "Amber", kind: "character", minimumSourceConstellation: 6 },
        target: "attackPercent", value: { kind: "fixed", value: 0.15 }
      }] } },
    { id: "amber.c6.movement-speed", summary: "施放箭雨后10秒内，全队移动速度提高15%。", status: "out_of_scope",
      evidence: [`${source}#c6`], reason: "移动速度不折算成单次伤害。" }
  ] }
]

export const amberConstellationProjection = projectCombatConstellations(amberConstellations)
