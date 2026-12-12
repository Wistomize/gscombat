import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatCapability } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yanfei.json"
const c2EffectId = "yanfei.constellation.2.final_interpretation.low_hp_target.charged_attack.crit_rate"
export const yanfeiShieldCapabilityId = "yanfei.kit.retained-shield"
export const yanfeiShieldMetricId = "yanfei.constellation.4.done_deal.initial_shield"
const fourSealActions = [
  "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
  "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt"
] as const

const c2ChargedAttackCritRate: CombatActionEffect = {
  activation: "active",
  id: c2EffectId,
  label: "最终解释权 · C2 敌人生命值低于50%（重击暴击率提高20%）",
  source: { characterId: "Yanfei", kind: "character", minimumSourceConstellation: 2 },
  target: "critRate",
  targetFilter: { attackKinds: ["charged"], recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.2 }
}

const c4ShieldCapability: CombatCapability = {
  id: yanfeiShieldCapabilityId,
  kind: "shield",
  label: "丹书金铁护盾保护当前场上角色",
  minimumSourceConstellation: 4,
  recipient: "on_field",
  sourceFieldPresence: "any",
  sustained: true
}

/** Owns Yanfei's six constellation ranks and the independent initial C4 shield. */
export const yanfeiConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Yanfei", rank: 1 },
    clauses: [
      {
        id: "yanfei.c1.charged-attack.interruption-resistance",
        summary: "烟绯进行重击时，每持有一枚丹火印都会提高咏唱期间的抗打断能力。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前单次数值指标不模拟受击、打断等级或重击咏唱过程。"
      },
      {
        id: "yanfei.c1.charged-attack.stamina-cost",
        summary: "烟绯进行重击时，每持有一枚丹火印额外降低本次重击10%的体力消耗。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前不计算体力消耗或由体力约束形成的循环次数。"
      }
    ]
  },
  {
    source: { characterId: "Yanfei", rank: 2 },
    clauses: [{
      id: "yanfei.c2.low-hp-target.charged-attack-crit-rate",
      summary: "烟绯的重击对生命值低于50%的敌人暴击率提高20%。",
      evidence: [`${source}#c2`, "packages/content/src/characters/yanfei/combat.ts"],
      status: "implemented",
      execution: { actionEffects: [c2ChargedAttackCritRate] }
    }]
  },
  {
    source: { characterId: "Yanfei", rank: 3 },
    clauses: [{
      id: "yanfei.c3.skill-level",
      summary: "丹书立约的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Yanfei", rank: 4 },
    clauses: [
      {
        id: "yanfei.c4.burst.shield-presence",
        summary: "施放凭此结契时生成保护当前场上角色的护盾。",
        evidence: [`${source}#c4`, "packages/content/src/characters/yanfei/combat.ts"],
        status: "implemented",
        execution: { capabilities: [c4ShieldCapability] }
      },
      {
        id: "yanfei.c4.burst.shield-values",
        summary: "初始盾量为烟绯生命上限45%，再计算真实受盾者的护盾强效；对火伤为该通用盾量的250%。持续15秒不折算累积盾量。",
        evidence: [`${source}#c4`],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: yanfeiShieldMetricId }] }
      }
    ]
  },
  {
    source: { characterId: "Yanfei", rank: 5 },
    clauses: [{
      id: "yanfei.c5.burst-level",
      summary: "凭此结契的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Yanfei", rank: 6 },
    clauses: [{
      id: "yanfei.c6.maximum-scarlet-seals",
      summary: "烟绯持有的丹火印最大数量增加一枚。",
      evidence: [`${source}#c6`, "packages/content/src/characters/yanfei/combat.ts"],
      status: "implemented",
      execution: {
        references: fourSealActions.flatMap((actionId) => [
          { kind: "metric" as const, metricId: actionId },
          {
            actionId,
            field: "rangeBySourceConstellation" as const,
            index: 0,
            kind: "scenario_parameter" as const,
            parameterId: "c6-four-scarlet-seals-current"
          }
        ])
      }
    }]
  }
]
