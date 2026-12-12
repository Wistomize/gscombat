import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lisa.json"

/** Owns the six ranks; the selected held hit already assumes exactly three Conductive stacks. */
export const lisaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Lisa", rank: 1 }, clauses: [{ id: "lisa.c1.held-skill-energy",
    summary: "苍雷长按每命中一名敌人回复2能量，一次最多10。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "回能不等价于充能效率，不改变单次伤害，不模拟能量循环。" }] },
  { source: { characterId: "Lisa", rank: 2 }, clauses: [
    { id: "lisa.c2.held-skill-defense", summary: "长按苍雷期间自身防御提高25%。", status: "implemented",
      evidence: [`${source}#c2`, "用户确认仅长按E期间，不扩成常驻面板。"],
      execution: { actionEffects: [{ activation: "automatic", id: "lisa.constellation.2.held_skill.defense_percent",
        label: "空间电势结界 · C2 长按苍雷期间防御力提高25%",
        source: { characterId: "Lisa", kind: "character", minimumSourceConstellation: 2 },
        requiresSourceOnField: true, target: "defensePercent",
        targetFilter: { actionIds: ["lisa.skill.violet_arc.held_three_conductive_stacks"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.25 }
      }] } },
    { id: "lisa.c2.interruption-resistance", summary: "长按苍雷期间提高抗打断能力。", status: "out_of_scope",
      evidence: [`${source}#c2`], reason: "抗打断不折算为单次伤害倍率或护盾量。" }
  ] },
  { source: { characterId: "Lisa", rank: 3 }, clauses: [{ id: "lisa.c3.burst-level",
    summary: "蔷薇的雷光等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Lisa", rank: 4 }, clauses: [{ id: "lisa.c4.additional-lightning",
    summary: "蔷薇的雷光攻击时放出1至3道闪电。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "当前指标是一次长按E；用户确认多目标次数不折算成该次伤害，不新增Q指标。" }] },
  { source: { characterId: "Lisa", rank: 5 }, clauses: [{ id: "lisa.c5.skill-level",
    summary: "苍雷等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Lisa", rank: 6 }, clauses: [{ id: "lisa.c6.entry-conductive-stacks",
    summary: "登场时对附近敌人施加三层引雷，每5秒一次。", status: "out_of_scope", evidence: [`${source}#c6`],
    reason: "现有指标已明确三层长按，C0也可准备；用户确认不再增加倍率，不模拟登场及层数积累历史。" }] }
]

export const lisaConstellationProjection = projectCombatConstellations(lisaConstellations)
