import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "固定7.1命座原文"

const c6ExtraDetectorStack: CombatActionEffect = {
  activation: "automatic",
  id: "mika.constellation.6.companions_counsel.extra_detector_stack.physical_damage_bonus",
  requiresRecipientOnField: true,
  label: "依随的策援 · C6 侦明上限额外1层（物理伤害提高10%）",
  source: {
    characterId: "Mika",
    kind: "character",
    minimumSourceAscension: 1,
    minimumSourceConstellation: 6
  },
  target: "damageBonus",
  targetFilter: { elements: ["physical"] },
  value: { kind: "fixed", value: 0.1 }
}

const c6PhysicalCritDamage: CombatActionEffect = {
  activation: "automatic",
  id: "mika.constellation.6.companions_counsel.spiritwind.physical_crit_damage",
  requiresRecipientOnField: true,
  label: "依随的策援 · C6 灵风状态下当前场上角色物理伤害暴击伤害提高60%",
  source: { characterId: "Mika", kind: "character", minimumSourceConstellation: 6 },
  target: "critDamage",
  targetFilter: { elements: ["physical"] },
  value: { kind: "fixed", value: 0.6 }
}

/** Reviewed six-rank inventory; timing-only clauses do not invent rotation output. */
export const mikaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Mika", rank: 1 },
    clauses: [{
      id: "mika.c1.eagleplume-healing-interval",
      summary: "灵风状态按其攻击速度提升比例缩短鹰翎状态的治疗间隔。",
      status: "out_of_scope",
      evidence: [`${source} Mika.constellation.1`],
      reason: "治疗间隔改变持续治疗频率，不改变当前元素爆发施放时的单名队员治疗量。"
    }]
  },
  {
    source: { characterId: "Mika", rank: 2 },
    clauses: [{
      id: "mika.c2.first-hit-detector-stack",
      summary: "霜流矢首次命中或冰星信标命中时产生一层侦明效果。",
      status: "out_of_scope",
      evidence: [`${source} Mika.constellation.2`],
      reason: "该命座增加侦明层的获取路径，不改变按用户口径自动准备满层时的单次物理伤害数值。"
    }]
  },
  {
    source: { characterId: "Mika", rank: 3 },
    clauses: [{
      id: "mika.c3.burst-level",
      summary: "苍翎的颂愿技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Mika.constellation.3`, "共享天赋等级修正"],
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Mika", rank: 4 },
    clauses: [{
      id: "mika.c4.healing-energy-restoration",
      summary: "鹰翎状态治疗队伍角色时为米卡恢复3点元素能量，每次元素爆发至多五次。",
      status: "out_of_scope",
      evidence: [`${source} Mika.constellation.4`],
      reason: "元素能量恢复改变循环资源，不改变当前单次治疗量、攻速或单次物理伤害。"
    }]
  },
  {
    source: { characterId: "Mika", rank: 5 },
    clauses: [{
      id: "mika.c5.skill-level",
      summary: "星霜的流旋技能等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source} Mika.constellation.5`, "共享天赋等级修正"],
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Mika", rank: 6 },
    clauses: [
      {
        id: "mika.c6.extra-detector-stack",
        summary: "灵风状态下侦明上限提高一层，突破一后自动准备额外10%物伤，仅真实前台受益。",
        status: "implemented",
        evidence: [`${source} Mika.constellation.6`, "2026-10-30用户批准：灵风与侦明统一自动满层，保留突破门槛及旧ID"],
        execution: { actionEffects: [c6ExtraDetectorStack] }
      },
      {
        id: "mika.c6.physical-crit-damage",
        summary: "灵风状态下当前场上角色的物理伤害暴击伤害提高60%。",
        status: "implemented",
        evidence: [`${source} Mika.constellation.6`, "2026-10-30用户批准：与侦明共用自动灵风准备，仅真实前台物理伤害受益"],
        execution: { actionEffects: [c6PhysicalCritDamage] }
      }
    ]
  }
]

export const mikaConstellationProjection = projectCombatConstellations(mikaConstellations)
