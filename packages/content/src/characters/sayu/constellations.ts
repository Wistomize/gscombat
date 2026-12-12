import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sayu.json"

const darumaAttackActionId = "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.attack"
const darumaAttackEffectId = "sayu.constellation.6.sleep_o_clock.muji_muji_daruma.attack.attack_multiplier"
const darumaHealingMetricId = "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick"
const pressKickActionId = "sayu.skill.yoohoo_art_fuuin_dash.press_kick"
const pressKickEffectId = "sayu.constellation.2.egress_prep.press_kick.damage_bonus"

/** Owns Sayu's cumulative constellation clauses while keeping unsupported timing mechanics explicit. */
export const sayuConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Sayu", rank: 1 },
    clauses: [
      {
        id: "sayu.c1.daruma.healing-hp-gate",
        summary: "不倒貉貉的治疗行动不再受当前场上角色生命值不高于70%的限制。",
        evidence: [`${source}#c1`, "packages/content/src/characters/sayu/combat.ts"],
        status: "implemented",
        execution: {
          references: [{
            field: "recipientRequirements",
            index: 1,
            kind: "metric_term",
            metricId: darumaHealingMetricId
          }]
        }
      },
      {
        id: "sayu.c1.daruma.simultaneous-actions",
        summary: "不倒貉貉能在同一次行动中同时攻击附近敌人并为角色恢复生命值。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前分别报告一次已发生的攻击或治疗数值，不模拟不倒貉貉的行动选择、同时性或循环次数。"
      }
    ]
  },
  {
    source: { characterId: "Sayu", rank: 2 },
    clauses: [
      {
        id: "sayu.c2.press-kick.damage-bonus",
        summary: "点按呜呼流·风隐急进时，风风轮舞踢造成的伤害提高3.3%。",
        evidence: [`${source}#c2`, "packages/analyzer/test/system/c6-cumulative-character-effects.test.ts"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "automatic",
            id: pressKickEffectId,
            label: "理清逃跑路线 · C2 点按风风轮舞踢伤害提高3.3%",
            source: { characterId: "Sayu", kind: "character", minimumSourceConstellation: 2 },
            target: "damageBonus",
            targetFilter: { actionIds: [pressKickActionId], recipientSourceRelation: "source" },
            value: { kind: "fixed", value: 0.033 }
          }]
        }
      },
      {
        id: "sayu.c2.hold-kick.damage-bonus",
        summary: "长按风风轮期间每0.5秒使本次风风轮舞踢伤害提高3.3%，至多提高66%。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "当前未维护长按时长与对应舞踢指标，不把蓄力时序收益折进点按舞踢。"
      }
    ]
  },
  {
    source: { characterId: "Sayu", rank: 3 },
    clauses: [{
      id: "sayu.c3.burst-level",
      summary: "呜呼流·影貉缭乱的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Sayu", rank: 4 },
    clauses: [{
      id: "sayu.c4.on-field-swirl.energy",
      summary: "早柚在场上触发扩散或星扩散时恢复1.2点元素能量，每2秒至多触发一次。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "元素能量回复与触发冷却不改变当前单次伤害或治疗数值，当前不模拟能量循环。"
    }]
  },
  {
    source: { characterId: "Sayu", rank: 5 },
    clauses: [{
      id: "sayu.c5.skill-level",
      summary: "呜呼流·风隐急进的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Sayu", rank: 6 },
    clauses: [
      {
        id: "sayu.c6.daruma.attack",
        summary: "每点最终元素精通使不倒貉貉攻击额外增加0.2%攻击力倍率，至多增加400%攻击力倍率。",
        evidence: [`${source}#c6`, "packages/analyzer/test/system/c6-cumulative-character-effects.test.ts"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "automatic",
            id: darumaAttackEffectId,
            label: "呼呼大睡时间 · C6 不倒貉貉攻击倍率（每点精通0.2%，最高400%攻击力）",
            source: { characterId: "Sayu", kind: "character", minimumSourceConstellation: 6 },
            target: "matchedActionAdditiveDamageTerm",
            targetFilter: { actionIds: [darumaAttackActionId], recipientSourceRelation: "source" },
            value: {
              coefficient: {
                kind: "final_elemental_mastery",
                maximumValue: { kind: "fixed", value: 4 },
                multiplier: { kind: "fixed", value: 0.002 }
              },
              kind: "matched_action_additive_damage_term",
              scalingStat: "attack"
            }
          }]
        }
      },
      {
        id: "sayu.c6.daruma.healing",
        summary: "每点元素精通使不倒貉貉回复量提高3点，至多提高6000点。",
        evidence: [`${source}#c6`, "packages/content/src/characters/sayu/combat.ts"],
        status: "implemented",
        execution: {
          references: [{
            field: "additionalScalingTerms",
            index: 0,
            kind: "metric_term",
            metricId: darumaHealingMetricId
          }]
        }
      }
    ]
  }
]
