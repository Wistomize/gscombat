import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/xiangling.json"
const mechanicsSource = "https://library.keqingmains.com/evidence/characters/pyro/xiangling"

/** Owns six ranks with reviewed preparation while preserving Pyronado's C6 snapshot exclusion. */
export const xianglingConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Xiangling", rank: 1 }, clauses: [{ id: "xiangling.c1.guoba-pyro-resistance-shred",
    summary: "锅巴攻击命中敌人后，降低其15%火元素抗性，持续6秒。", status: "implemented",
    evidence: [`${source}#c1`, "用户确认锅巴命中与减抗窗口默认已准备；锅巴首击不吃该次命中后产生的减抗。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "xiangling.guoba.c1.pyro_resistance_shred",
      label: "锅巴命中 · C1 火元素抗性降低",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "any",
          capability: { kind: "damage_hit", hitKinds: ["skill"], elements: ["pyro"], provider: "source", recipient: "source" } },
        explanation: "用户确认锅巴命中已准备，取6秒敌方减抗窗口；来源退场仍保留，前后台火伤均可使用，但本次锅巴首击不回溯获得减抗。"
      },
      source: { characterId: "Xiangling", kind: "character", minimumSourceConstellation: 1 },
      target: "enemyResistanceReduction",
      targetFilter: {
        elements: ["pyro"],
        excludedActionIds: ["xiangling.skill.guoba.single_flame_breath"]
      },
      value: { kind: "fixed", value: 0.15 }
    }] } }] },
  { source: { characterId: "Xiangling", rank: 2 }, clauses: [{ id: "xiangling.c2.implode-damage",
    summary: "普攻末段施加2秒内爆，结束时独立造成75%攻击力的火元素范围伤害。", status: "out_of_scope",
    evidence: [`${source}#c2`, `${mechanicsSource}#xiangling-c2-damage`, `${mechanicsSource}#xiangling-c2-does-not-snapshot`],
    reason: "用户明确本批不新增独立内爆指标；不混入旋火轮或普攻首段，不赋予普攻、战技或爆发专属伤害身份。" }] },
  { source: { characterId: "Xiangling", rank: 3 }, clauses: [{ id: "xiangling.c3.burst-level",
    summary: "旋火轮等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Xiangling", rank: 4 }, clauses: [{ id: "xiangling.c4.pyronado-duration",
    summary: "旋火轮持续时间延长40%。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "持续时间不提高当前单次命中倍率；不模拟旋转频率或将额外命中合计为完整循环伤害。" }] },
  { source: { characterId: "Xiangling", rank: 5 }, clauses: [{ id: "xiangling.c5.skill-level",
    summary: "锅巴出击等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Xiangling", rank: 6 }, clauses: [{ id: "xiangling.c6.party-pyro-damage-bonus",
    summary: "旋火轮持续期间，全队角色获得15%火元素伤害加成；自身持续旋火轮不能快照此增益。", status: "implemented",
    evidence: [`${source}#c6`, `${mechanicsSource}#xl-pyronado-does-not-benefit-from-her-c6`,
      "用户确认Q窗口默认已准备；锅巴按Q→E的可达准备取值，持续旋火轮及其反应变体排除自身C6。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "xiangling.pyronado.c6.pyro_damage_bonus",
      label: "旋火轮持续期间 · C6 火元素伤害加成",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认旋火轮持续窗口默认已准备，全队前后台受益；锅巴按先Q后E快照，自身持续旋火轮不获得该次Q随后产生的C6增益。"
      },
      source: { characterId: "Xiangling", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: {
        elements: ["pyro"],
        excludedActionIds: [
          "xiangling.burst.pyronado.reverse_vaporize",
          "xiangling.burst.pyronado.no_reaction"
        ]
      },
      value: { kind: "fixed", value: 0.15 }
    }] } }] }
]

export const xianglingConstellationProjection = projectCombatConstellations(xianglingConstellations)
