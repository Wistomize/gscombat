import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kirara.json"

/** Separates initial shield absorption from co-op shields and independent coordinated damage. */
export const kiraraConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Kirara", rank: 1 }, clauses: [{ id: "kirara.c1.additional-cardamoms",
    summary: "施放Q时每8000生命上限额外生成1枚猫草豆蔻，最多4枚。", status: "out_of_scope",
    evidence: [`${source}#c1`], reason: "仅增加独立豆蔻数量，不提高当前初始护盾量或Q初段倍率；不计算散落豆蔻总伤。" }] },
  { source: { characterId: "Kirara", rank: 2 }, clauses: [{ id: "kirara.c2.coop-transport-shield",
    summary: "猫箱急件冲撞其他队友赋予护盾上限40%的要件盾，对草伤250%吸收，持续12秒、每人10秒冷却。",
    status: "out_of_scope", evidence: [`${source}#c2`, "用户确认不新增联机护盾指标，保持原初始护盾。"],
    reason: "需联机队友在场供冲撞；不能把另一类要件盾加到当前随切人保留的初始盾量。" }] },
  { source: { characterId: "Kirara", rank: 3 }, clauses: [{ id: "kirara.c3.skill-level",
    summary: "呜喵町飞足等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Kirara", rank: 4 }, clauses: [{ id: "kirara.c4.coordinated-cardamom",
    summary: "自身护盾保护的真实前台普攻/重击/下落命中后产生200%攻击草元素爆发协同伤害，队伍共享3.8秒冷却。",
    status: "out_of_scope", evidence: [`${source}#c4`, "用户确认本批不新增独立协同伤害指标，明确记录未计入。"],
    reason: "独立协同伤害不混入护盾量或已有Q初段。" }] },
  { source: { characterId: "Kirara", rank: 5 }, clauses: [{ id: "kirara.c5.burst-level",
    summary: "秘法·惊喜特派等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Kirara", rank: 6 }, clauses: [{ id: "kirara.c6.party-elemental-damage",
    summary: "施放E或Q后15秒内全队获得12%所有元素伤害加成，不含物理。", status: "implemented",
    evidence: [`${source}#c6`, "用户确认默认已施放对应技能、增益窗口已准备，全队前后台生效。"],
    execution: { actionEffects: [{ activation: "automatic",
      id: "kirara.constellation.6.countless_sights_to_see.party_elemental_damage_bonus",
      label: "元素战技或元素爆发施放后 · C6 沿途百景会心（全队所有元素伤害加成，15秒）",
      source: { characterId: "Kirara", kind: "character", minimumSourceConstellation: 6 }, target: "damageBonus",
      lifecycle: { kind: "conditional", applicability: {}, trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        retention: "retain_on_exit", preparation: "qualified", explanation: "默认已通过E或Q准备15秒增益；退场保留，全队前后台均可受益。" },
      targetFilter: { elements: ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"] },
      value: { kind: "fixed", value: 0.12 }
    }] } }] }
]

export const kiraraConstellationProjection = projectCombatConstellations(kiraraConstellations)
