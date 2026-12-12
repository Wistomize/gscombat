import { declareSkillCastCapability, type CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/barbara.json"

const c2ReducedSkillCooldown: CombatCapability = {
  ...declareSkillCastCapability("barbara.constellation.2.vitality-burst", 6, { cooldownMultiplier: 0.85 }),
  label: "元气迸发 · C2 演唱，开始♪冷却时间降低15%",
  minimumSourceConstellation: 2
}

/** Owns Barbara's cumulative constellation clauses without treating revival or energy flow as healing output. */
export const barbaraConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Barbara", rank: 1 },
    clauses: [{
      id: "barbara.c1.passive-energy-recovery",
      summary: "芭芭拉每10秒恢复1点元素能量。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "定时回能不改变当前单次伤害或治疗指标，产品不模拟能量循环。"
    }]
  },
  {
    source: { characterId: "Barbara", rank: 2 },
    clauses: [
      {
        id: "barbara.c2.skill-cooldown-reduction",
        summary: "演唱，开始♪的冷却时间降低15%。",
        evidence: [`${source}#c2`, "基础战技冷却读取skill[6]，C2能力按0.85倍冷却与基础能力共同参与可达施放次数。"],
        status: "implemented",
        execution: { capabilities: [c2ReducedSkillCooldown] }
      },
      {
        id: "barbara.c2.melody-loop.current-character.hydro-damage-bonus",
        summary: "演唱，开始♪持续期间，当前场上自己的角色获得15%水元素伤害加成。",
        evidence: [`${source}#c2`, "既有显式当前动作水伤快照。"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "active",
            id: "barbara.let_the_show_begin.c2.current_character.hydro_damage_bonus",
            requiresRecipientOnField: true,
            label: "演唱，开始♪持续期间 · C2 当前场上角色水元素伤害加成",
            source: { characterId: "Barbara", kind: "character", minimumSourceConstellation: 2 },
            target: "damageBonus",
            targetFilter: { elements: ["hydro"] },
            value: { kind: "fixed", value: 0.15 }
          }]
        }
      }
    ]
  },
  {
    source: { characterId: "Barbara", rank: 3 },
    clauses: [{
      id: "barbara.c3.burst-level",
      summary: "闪耀奇迹♪的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Barbara", rank: 4 },
    clauses: [{
      id: "barbara.c4.charged-hit-energy-recovery",
      summary: "芭芭拉使用重击时，每命中一个敌人恢复1点元素能量，一次至多恢复5点。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "按命中敌人数回能不改变当前单次伤害或治疗指标，产品不模拟敌人数和能量循环。"
    }]
  },
  {
    source: { characterId: "Barbara", rank: 5 },
    clauses: [{
      id: "barbara.c5.skill-level",
      summary: "演唱，开始♪的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Barbara", rank: 6 },
    clauses: [{
      id: "barbara.c6.off-field-revival",
      summary: "芭芭拉处于后台且队伍角色倒下时，立即复苏并将其生命值恢复至100%；每15分钟触发一次。",
      evidence: [`${source}#c6`],
      status: "out_of_scope",
      reason: "复苏与倒下状态不属于对存活角色的一次治疗指标，产品不模拟死亡或十五分钟触发冷却。"
    }]
  }
]

export const barbaraConstellationProjection = projectCombatConstellations(barbaraConstellations)
