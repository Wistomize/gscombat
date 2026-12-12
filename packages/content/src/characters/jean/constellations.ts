import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/jean.json"

const c4ResistanceEffectId = "jean.constellation.4.lands_of_dandelion.anemo_resistance_shred"

/** Owns Jean's cumulative constellation clauses without converting timing or mitigation into single-output stats. */
export const jeanConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Jean", rank: 1 },
    clauses: [{
      id: "jean.c1.gale-blade.hold-damage",
      summary: "风压剑长按超过1秒后，牵引速度提升，造成的伤害提高40%。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "当前仅维护风压剑点按伤害；用户已明确不新增长按指标，不把长按条件下的40%伤害提高套到点按动作。"
    }]
  },
  {
    source: { characterId: "Jean", rank: 2 },
    clauses: [{
      id: "jean.c2.particle-trigger.attack-and-movement-speed",
      summary: "琴获得元素晶球或微粒后，全队攻击速度与移动速度提高15%，持续15秒。",
      evidence: [`${source}#c2`],
      status: "out_of_scope",
      reason: "当前单次伤害与治疗指标不模拟攻击动作时长、攻击频率、移动速度或元素微粒触发时序。"
    }]
  },
  {
    source: { characterId: "Jean", rank: 3 },
    clauses: [{
      id: "jean.c3.burst-level",
      summary: "蒲公英之风的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "packages/content/src/characters/jean/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Jean", rank: 4 },
    clauses: [{
      id: "jean.c4.dandelion-field.anemo-resistance-reduction",
      summary: "蒲公英之风领域内的敌人风元素抗性降低40%。",
      evidence: [`${source}#c4`, "packages/content/src/characters/jean/combat.test.ts"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "active",
          id: c4ResistanceEffectId,
          label: "蒲公英之风领域内 · C4 蒲公英的国土（风元素抗性降低，40%）",
          source: { characterId: "Jean", kind: "character", minimumSourceConstellation: 4 },
          target: "enemyResistanceReduction",
          targetFilter: { elements: ["anemo"] },
          value: { kind: "fixed", value: 0.4 }
        }]
      }
    }]
  },
  {
    source: { characterId: "Jean", rank: 5 },
    clauses: [{
      id: "jean.c5.skill-level",
      summary: "风压剑的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "packages/content/src/characters/jean/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Jean", rank: 6 },
    clauses: [{
      id: "jean.c6.dandelion-field.damage-reduction",
      summary: "蒲公英之风领域内角色受到的伤害降低35%，离场后在承受3次攻击或10秒后消失。",
      evidence: [`${source}#c6`],
      status: "out_of_scope",
      reason: "用户已明确不新增承伤指标；该效果属于带次数与持续时间的减伤，不写入伤害、治疗或其他现有乘区。"
    }]
  }
]
