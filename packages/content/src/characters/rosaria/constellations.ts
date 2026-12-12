import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/rosaria.json"

/** Cumulative ownership without converting duration, attack speed or energy into hit damage. */
export const rosariaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Rosaria", rank: 1 }, clauses: [
    { id: "rosaria.c1.normal-damage", summary: "攻击暴击后4秒内普攻伤害提高10%。", status: "implemented",
      evidence: [`${source}#c1`, "用户确认默认已暴击、增益准备好。"], execution: { actionEffects: [{
        activation: "automatic", id: "rosaria.constellation.1.unholy_revelation.normal_damage_bonus",
        label: "罪之导引 · C1 已暴击（普通攻击伤害提高10%）",
        source: { characterId: "Rosaria", kind: "character", minimumSourceConstellation: 1 }, target: "damageBonus",
        targetFilter: { recipientSourceRelation: "source", attackKinds: ["normal"] }, value: { kind: "fixed", value: 0.1 }
      }] } },
    { id: "rosaria.c1.attack-speed", summary: "同一窗口内攻击速度提高10%。", status: "out_of_scope",
      evidence: [`${source}#c1`], reason: "不改变单次普攻伤害，不模拟攻击频率。" }
  ] },
  { source: { characterId: "Rosaria", rank: 2 }, clauses: [{ id: "rosaria.c2.burst-duration",
    summary: "终命的圣礼冰枪持续时间延长4秒。", status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "不增加当前E单次伤害或Q初段伤害，不推导持续伤害总跳数。" }] },
  { source: { characterId: "Rosaria", rank: 3 }, clauses: [{ id: "rosaria.c3.skill-level",
    summary: "噬罪的告解等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Rosaria", rank: 4 }, clauses: [{ id: "rosaria.c4.skill-crit-energy",
    summary: "E暴击回复5点元素能量，每次施放至多一次。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "固定回能不是充能效率，不改变单次命中伤害。" }] },
  { source: { characterId: "Rosaria", rank: 5 }, clauses: [{ id: "rosaria.c5.burst-level",
    summary: "终命的圣礼等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Rosaria", rank: 6 }, clauses: [{ id: "rosaria.c6.physical-resistance",
    summary: "Q命中后目标物理抗性降低20%，持续10秒。", status: "implemented",
    evidence: [`${source}#c6`, "保留旧效果ID和显式准备选择；敌方减抗不因罗莎莉亚退场失效。"],
    execution: { actionEffects: [{ activation: "active", id: "rosaria.ravaging_confession.c6.physical_resistance_shred",
      label: "终命的圣礼命中后 · C6 物理抗性降低（10秒）",
      source: { characterId: "Rosaria", kind: "character", minimumSourceConstellation: 6 },
      target: "enemyResistanceReduction", targetFilter: { elements: ["physical"] }, value: { kind: "fixed", value: 0.2 }
    }] } }] }
]

export const rosariaConstellationProjection = projectCombatConstellations(rosariaConstellations)
