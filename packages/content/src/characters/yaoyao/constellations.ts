import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yaoyao.json"
const c6HealingMetricId = "yaoyao.constellation.6.bountiful.mega_radish.active_character.healing"
const skillExplosionActionId = "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion"

/** Owns Yaoyao's cumulative constellation clauses while preserving each radish as an explicit selected event. */
export const yaoyaoConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Yaoyao", rank: 1 },
    clauses: [
      {
        id: "yaoyao.c1.white-jade-radish.dendro-damage-bonus",
        summary: "白玉萝卜炸裂时，范围内当前场上角色获得15%草元素伤害加成，持续8秒。",
        evidence: [
          `${source}#c1`,
          "2026-11-01用户确认：本次真实前台默认已取得八秒增益，后台及未知前台不推断取得历史，取消手选。"
        ],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "automatic",
            id: "yaoyao.constellation.1.adeptus_tutelage.white_jade_radish.active_character.dendro_damage_bonus",
            label: "妙受琼阁 · C1 真实前台已获得白玉萝卜的15%草元素伤害加成（8秒窗口）",
            requiresRecipientOnField: true,
            source: { characterId: "Yaoyao", kind: "character", minimumSourceConstellation: 1 },
            target: "damageBonus",
            targetFilter: { elements: ["dendro"] },
            value: { kind: "fixed", value: 0.15 }
          }]
        }
      },
      {
        id: "yaoyao.c1.white-jade-radish.stamina",
        summary: "白玉萝卜炸裂时，为范围内当前场上角色恢复15点体力；每5秒至多触发一次。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "体力恢复与五秒触发间隔不改变当前单次伤害或治疗指标。"
      }
    ]
  },
  {
    source: { characterId: "Yaoyao", rank: 2 },
    clauses: [{
      id: "yaoyao.c2.adeptal-legacy.radish-hit-energy",
      summary: "处于桂子仙机状态时，白玉萝卜爆炸命中敌人恢复3点元素能量；每0.8秒至多触发一次。",
      evidence: [`${source}#c2`],
      status: "out_of_scope",
      reason: "命中回能与触发间隔不改变当前单次伤害或治疗指标，产品不模拟能量循环。"
    }]
  },
  {
    source: { characterId: "Yaoyao", rank: 3 },
    clauses: [{
      id: "yaoyao.c3.skill-level",
      summary: "云台团团降芦菔的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Yaoyao", rank: 4 },
    clauses: [{
      id: "yaoyao.c4.after-skill-or-burst.self-elemental-mastery",
      summary: "施放云台团团降芦菔或玉颗珊珊月中落后，瑶瑶获得生命值上限0.3%的元素精通，至多120点，持续8秒。",
      evidence: [`${source}#c4`, "Yaoyao/constellation4 = [0.003, 120, 8]"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "automatic",
          id: "yaoyao.constellation.4.lovely.after_skill_or_burst.final_hp_to_elemental_mastery",
          label: "爱怜之心 · C4 施放元素战技或元素爆发后（生命值上限0.3%，至多120点元素精通）",
          lifecycle: {
            kind: "any_of",
            alternatives: [
              {
                kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
                explanation: "默认按已施放元素战技的常规准备状态，八秒内离场仍保留自身精通。"
              },
              {
                kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
                explanation: "默认按已施放元素爆发的常规准备状态，八秒内离场仍保留自身精通。"
              }
            ]
          },
          source: { characterId: "Yaoyao", kind: "character", minimumSourceConstellation: 4 },
          target: "finalHpToElementalMastery",
          targetFilter: { recipientSourceRelation: "source" },
          value: {
            kind: "final_hp",
            maximumValue: { kind: "fixed", value: 120 },
            multiplier: { kind: "fixed", value: 0.003 }
          }
        }]
      }
    }]
  },
  {
    source: { characterId: "Yaoyao", rank: 5 },
    clauses: [{
      id: "yaoyao.c5.burst-level",
      summary: "玉颗珊珊月中落的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Yaoyao", rank: 6 },
    clauses: [
      {
        id: "yaoyao.c6.mega-radish.damage",
        summary: "月桂·抛掷型在抛出两枚白玉萝卜后，下一次抛出超厉害萝卜，造成攻击力75%的草元素范围伤害。",
        evidence: [`${source}#c6`, "既有显式当前抛掷附加伤害事件。"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "active",
            id: "yaoyao.constellation.6.bountiful.white_jade_radish.mega_radish.additional_damage",
            label: "慈惠仁心 · C6 本次白玉萝卜为超厉害萝卜（75%攻击力草元素爆炸伤害）",
            source: { characterId: "Yaoyao", kind: "character", minimumSourceConstellation: 6 },
            target: "additionalDamageEvent",
            targetFilter: { actionIds: [skillExplosionActionId], recipientSourceRelation: "source" },
            value: {
              canCrit: true,
              coefficient: { kind: "fixed", value: 0.75 },
              element: "dendro",
              expectedTriggerProbability: 1,
              kind: "additional_damage_event",
              reactionPolicy: "none",
              scalingStat: "attack",
              talentSlot: "skill"
            }
          }]
        }
      },
      {
        id: "yaoyao.c6.mega-radish.healing",
        summary: "超厉害萝卜为范围内当前场上角色恢复瑶瑶生命值上限7.5%的生命值。",
        evidence: [`${source}#c6`, "既有独立超厉害萝卜治疗指标。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c6HealingMetricId }] }
      },
      {
        id: "yaoyao.c6.mega-radish.cadence",
        summary: "每只月桂·抛掷型至多抛出两枚超厉害萝卜。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "用户选择当前一次超厉害萝卜事件；产品不从两枚普通萝卜的先后顺序推导轮次或总投掷次数。"
      }
    ]
  }
]

export const yaoyaoConstellationProjection = projectCombatConstellations(yaoyaoConstellations)
