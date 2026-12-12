import { declareSkillCastCapability, type CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "固定7.1命座原文"

const c4PreparedHeldSkillCasts: CombatCapability = {
  ...declareSkillCastCapability("chevreuse.c4.multi-rapid-fire", 8, { initialUses: 3 }),
  id: "chevreuse.constellation.4.multi_rapid_fire.held_skill_casts",
  label: "多重速射的秘诀 · C4 默认爆发准备完成，可连续施放三次长按战技",
  minimumSourceConstellation: 4
}
const c6PyroElectroDamageBonus: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "chevreuse.constellation.in_pursuit_of_ending_evil.pyro_electro_damage_bonus",
  label: "终结罪恶的追缉 · 治疗三次后的火/雷元素伤害加成",
  source: { characterId: "Chevreuse", kind: "character", minimumSourceConstellation: 6 },
  target: "damageBonus",
  targetFilter: { elements: ["pyro", "electro"] },
  value: { kind: "fixed", value: 0.6 }
}

/** Reviewed six-rank inventory; excluded event and cadence outputs follow the user's selected metric scope. */
export const chevreuseConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Chevreuse", rank: 1 },
    clauses: [{
      id: "chevreuse.c1.overloaded-energy-restoration",
      summary: "协同战法下的其他前台角色触发超载时恢复6点元素能量，每10秒至多一次。",
      status: "out_of_scope",
      evidence: [`${source} Chevreuse.constellation.1`],
      reason: "元素能量恢复与十秒触发间隔改变循环资源，不改变当前单次伤害、治疗或攻击力加成指标。"
    }]
  },
  {
    source: { characterId: "Chevreuse", rank: 2 },
    clauses: [{
      id: "chevreuse.c2.chained-detonations",
      summary: "长按元素战技命中后引发两次各为120%攻击力的火元素战技连锁殉爆，每10秒至多一次。",
      status: "out_of_scope",
      evidence: [`${source} Chevreuse.constellation.2`, "用户确认不新增连锁殉爆伤害指标。"],
      reason: "用户确认本批不新增该独立伤害事件；既有按压战技伤害不代替长按命中后的两次殉爆。"
    }]
  },
  {
    source: { characterId: "Chevreuse", rank: 3 },
    clauses: [{
      id: "chevreuse.c3.skill-level",
      summary: "近迫式急促拦射技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Chevreuse.constellation.3`, "共享天赋等级修正"],
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Chevreuse", rank: 4 },
    clauses: [{
      id: "chevreuse.c4.held-skill-cooldown-bypass",
      summary: "施放元素爆发后六秒内，至多两次长按元素战技不进入冷却，连同原本一次共可施放三次。",
      status: "implemented",
      evidence: [`${source} Chevreuse.constellation.4`,
        "2026-10-22用户确认：默认已施放爆发，自动按三次长按E准备，不新增开关。",
        "复用skill_cast.initialUses供十秒魔女等装备叠层读取，不将单次伤害乘3。"],
      execution: { capabilities: [c4PreparedHeldSkillCasts] }
    }]
  },
  {
    source: { characterId: "Chevreuse", rank: 5 },
    clauses: [{
      id: "chevreuse.c5.burst-level",
      summary: "圆阵掷弹爆轰术技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Chevreuse.constellation.5`, "共享天赋等级修正"],
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Chevreuse", rank: 6 },
    clauses: [
      {
        id: "chevreuse.c6.final-party-healing",
        summary: "元素战技治疗持续12秒后，为附近全队恢复夏沃蕾生命值上限10%的生命值。",
        status: "out_of_scope",
        evidence: [`${source} Chevreuse.constellation.6`, "用户确认不新增十二秒末次治疗指标。"],
        reason: "用户确认本批不新增该独立全队治疗事件；现有攻击力加成指标不代替治疗量。"
      },
      {
        id: "chevreuse.c6.pyro-electro-damage-bonus",
        summary: "角色受到元素战技治疗后获得20%火元素与雷元素伤害加成，满三层为60%。",
        status: "implemented",
        evidence: [`${source} Chevreuse.constellation.6`, "既有满层可达火雷伤害加成声明"],
        execution: { actionEffects: [c6PyroElectroDamageBonus] }
      },
      {
        id: "chevreuse.c6.independent-stack-duration",
        summary: "每层火雷伤害加成持续8秒，并独立计算持续时间。",
        status: "out_of_scope",
        evidence: [`${source} Chevreuse.constellation.6`],
        reason: "用户已批准当前单次动作采用可达满三层口径；不据此推导完整治疗与层数时间线。"
      }
    ]
  }
]

export const chevreuseConstellationProjection = projectCombatConstellations(chevreuseConstellations)
