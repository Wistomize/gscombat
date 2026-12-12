import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/bennett.json"
const field = "bennett.burst.field"
const attackMetric = "bennett.burst.field.attack_buff"

/** Owns cumulative effects; foreground field buffs retain only reviewed action-owned stat snapshots. */
export const bennettConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Bennett", rank: 1 },
    clauses: [
      {
        id: "bennett.c1.field-attack-and-hp-waiver",
        summary: "美妙旅程加攻取消生命值限制，额外增加班尼特基础攻击力的20%；只给真实前台或明确支持攻击快照的前台施放动作。",
        evidence: [`${source}#c1`],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "active",
            id: "bennett.constellation.1.grand_expectation.field_attack_bonus",
            requiresRecipientOnField: true,
            recipientSnapshotStat: "attack",
            label: "冒险憧憬 · C1 领域追加20%基础攻击力",
            requiredActiveEffectIds: [field],
            source: { characterId: "Bennett", kind: "character", minimumSourceConstellation: 1 },
            target: "flatAttack",
            value: { kind: "source_base_attack", multiplier: { kind: "fixed", value: 0.2 } }
          }],
          references: [
            { kind: "metric_term", metricId: attackMetric, field: "ratioConstellationBonuses", index: 0 },
            { kind: "metric_term", metricId: attackMetric, field: "recipientRequirements", index: 1 }
          ]
        }
      }
    ]
  },
  {
    source: { characterId: "Bennett", rank: 2 },
    clauses: [{
      id: "bennett.c2.low-hp-self-energy-recharge",
      summary: "班尼特生命值低于70%时，自身元素充能效率提高30%。",
      evidence: [`${source}#c2`],
      status: "implemented",
      execution: { actionEffects: [{
        activation: "active",
        id: "bennett.constellation.2.impasse_conqueror.energy_recharge",
        label: "踏破绝境 · C2 生命值低于70%时的元素充能效率",
        source: { characterId: "Bennett", kind: "character", minimumSourceConstellation: 2 },
        target: "energyRecharge",
        targetFilter: { actionIds: [
          "bennett.burst.initial_hit", "bennett.skill.passion_overload.press",
          "bennett.skill.passion_overload.hold_level_one.first_hit", "bennett.normal.auto.first_hit"
        ] },
        value: { kind: "fixed", value: 0.3 }
      }] }
    }]
  },
  {
    source: { characterId: "Bennett", rank: 3 },
    clauses: [{
      id: "bennett.c3.skill-level", summary: "热情过载技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`], status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Bennett", rank: 4 },
    clauses: [{
      id: "bennett.c4.hold-level-one-follow-up",
      summary: "一段蓄力第二段攻击中进行普攻可施放追击，伤害等同于第二段攻击的135%。",
      evidence: [`${source}#c4`, "2026-10-22用户确认不新增辅助零散伤害指标。"],
      status: "out_of_scope",
      reason: "不新增该独立追击指标，不将第二段的135%加到现有点按或一段蓄力第一击；明确未计入。"
    }]
  },
  {
    source: { characterId: "Bennett", rank: 5 },
    clauses: [{
      id: "bennett.c5.burst-level", summary: "美妙旅程技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`], status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Bennett", rank: 6 },
    clauses: [
      {
        id: "bennett.c6.field-pyro-damage-bonus",
        summary: "美妙旅程领域提供15%火伤，不限近战武器；只给真实前台或明确支持元素增伤快照的前台施放动作，不给后台实时取值。",
        evidence: [`${source}#c6`,
          "https://library.keqingmains.com/evidence/characters/pyro/bennett#c6-bennett-pyro-damage-bonus-affects-catalyst-and-bow-wielders"],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "active",
          id: "bennett.constellation.6.pyro_infusion",
          requiresRecipientOnField: true,
          recipientSnapshotStat: "elementalDamageBonus",
          label: "美妙旅程领域内 · C6 火元素伤害加成",
          requiredActiveEffectIds: [field],
          source: { characterId: "Bennett", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          targetFilter: { elements: ["pyro"] },
          value: { kind: "fixed", value: 0.15 }
        }] }
      },
      {
        id: "bennett.c6.melee-normal-infusion",
        summary: "领域为前台单手剑、双手剑、长柄武器角色提供火附魔；现已声明普通攻击附魔目标。",
        evidence: [`${source}#c6`],
        status: "implemented",
        execution: {
          capabilities: [{
            id: "bennett.kit.normal-infusion", label: "美妙旅程六命近战火附魔", kind: "normal_attack_infusion",
            elements: ["pyro"], recipient: "on_field", sourceFieldPresence: "any", sustained: true,
            minimumSourceConstellation: 6
          }],
          references: [{ kind: "element_override", effectId: "bennett.constellation.6.pyro_infusion" }]
        }
      },
      {
        id: "bennett.c6.charged-plunge-infusion",
        summary: "可被覆盖的近战重击及下落攻击同样能够获得火附魔。",
        evidence: [`${source}#c6`, "https://keqingmains.com/q/bennett-quickguide/"],
        status: "implemented",
        execution: { references: [
          { kind: "element_override", effectId: "bennett.constellation.6.pyro_infusion.charged_attack" },
          { kind: "element_override", effectId: "bennett.constellation.6.pyro_infusion.plunging_attack" }
        ] }
      }
    ]
  }
]

export const bennettConstellationProjection = projectCombatConstellations(bennettConstellations)
