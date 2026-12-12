import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import { declareSkillCastCapability } from "../../combat/capabilities.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kujousara.json"

const c6ElectroCritDamageEffectId = "kujou_sara.constellation.6.tengu_juurai.electro_crit_damage"

/** Owns Kujou Sara's cumulative constellation clauses without inventing rotation or multi-projectile totals. */
export const kujouSaraConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "KujouSara", rank: 1 },
    clauses: [{
      id: "kujou-sara.c1.tengu-juurai.cooldown-reduction",
      summary: "天狗咒雷施加攻击力提升或命中后，战技冷却减少1秒；本次装备准备窗口计一次。",
      evidence: [`${source}#c1`, "KujouSara/constellation1 = [1, 3]", "用户确认天狗咒雷已准备，仅返还一次，不预支其他触发。"],
      status: "implemented",
      execution: { capabilities: [{
        ...declareSkillCastCapability("kujou-sara.c1", 3, { cooldownReductionSeconds: 1, cooldownReductionUses: 1 }),
        label: "C1 · 天狗咒雷已准备，一次1秒冷却返还", minimumSourceConstellation: 1
      }] }
    }, {
      id: "kujou-sara.c1.repeated-refunds", summary: "该冷却返还每3秒至多触发一次。",
      evidence: [`${source}#c1`], status: "out_of_scope",
      reason: "按用户决定不预支Q、多段或每3秒的后续返还，不推演循环施放次数或合计多次技能伤害。"
    }]
  },
  {
    source: { characterId: "KujouSara", rank: 2 },
    clauses: [{
      id: "kujou-sara.c2.weak-crowfeather.ambush",
      summary: "施放战技时在原位置留下乌羽，引发一次造成原本30%伤害的较弱天狗咒雷·伏。",
      evidence: [`${source}#c2`, "KujouSara/constellation2/0 = 0.3"],
      status: "out_of_scope",
      reason: "用户已明确不新增C2弱伏独立指标；其替代触发路线不改变现有单次天狗咒雷加攻数值，也不并入普通伏伤害。"
    }]
  },
  {
    source: { characterId: "KujouSara", rank: 3 },
    clauses: [{
      id: "kujou-sara.c3.burst-level",
      summary: "煌煌千道镇式的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "packages/content/src/characters/kujou-sara/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "KujouSara", rank: 4 },
    clauses: [{
      id: "kujou-sara.c4.burst.stormcluster-count",
      summary: "煌煌千道镇式释放的天狗咒雷·雷砾增加至6道。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "用户已明确不新增雷砾指标；当前Q指标仅为初段，不能假设同一目标承受全部6道雷砾或把初段伤害乘6。"
    }]
  },
  {
    source: { characterId: "KujouSara", rank: 5 },
    clauses: [{
      id: "kujou-sara.c5.skill-level",
      summary: "鸦羽天狗霆雷召咒的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "packages/content/src/characters/kujou-sara/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "KujouSara", rank: 6 },
    clauses: [{
      id: "kujou-sara.c6.tengu-juurai.electro-critical-damage",
      summary: "处于天狗咒雷攻击力提升状态的角色，其雷元素伤害暴击伤害提高60%。",
      evidence: [`${source}#c6`, "KujouSara/constellation6/0 = 0.6"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "active",
          id: c6ElectroCritDamageEffectId,
          label: "C6 · 当前动作受天狗咒雷攻击力加成：雷元素暴击伤害 +60%",
          source: { characterId: "KujouSara", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage",
          targetFilter: { elements: ["electro"] },
          value: { kind: "fixed", value: 0.6 }
        }]
      }
    }]
  }
]
