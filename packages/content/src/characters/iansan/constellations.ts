import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/iansan.json"

/** Owns Iansan's six constellation ranks while keeping resource and duration semantics distinct from one-action values. */
export const iansanConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Iansan", rank: 1 },
    clauses: [{
      id: "iansan.c1.nightsoul-consumption-energy",
      summary: "夜魂加持期间每消耗6点夜魂值，为伊安珊恢复15点元素能量；每18秒至多触发一次。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "元素能量恢复与十八秒触发间隔只改变循环资源，不改变当前单次伤害、治疗或攻击提升。"
    }]
  },
  {
    source: { characterId: "Iansan", rank: 2 },
    clauses: [
      {
        id: "iansan.c2.burst-standard-action-preparation",
        summary: "施放力的三原理时获得强化抗阻练习的标准动作效果，持续15秒；需要解锁该突破天赋。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "该条款新增标准动作的准备路径与持续时间；现有单次快照已按最大可达状态计算固有天赋数值，不据此推演夜魂恢复时序。"
      },
      {
        id: "iansan.c2.off-field-standard-action-active-attack",
        summary: "标准动作持续期间，伊安珊处于后台时，使队伍中自己的当前场上角色攻击力提高30%；需要解锁强化抗阻练习。",
        evidence: [`${source}#c2`, "保留既有显式状态，并补齐来源角色一阶突破门槛与真实前后台关系。"],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "active",
          id: "iansan.constellation.2.no_laziness_in_fitness.standard_action.off_field.attack_percent",
          requiresRecipientOnField: true,
          label: "偷懒是健身大忌！ · C2 标准动作期间伊安珊处于后台（场上角色攻击力提高30%）",
          source: {
            characterId: "Iansan",
            kind: "character",
            minimumSourceAscension: 1,
            minimumSourceConstellation: 2
          },
          target: "attackPercent",
          targetFilter: { recipientSourceRelation: "not_source" },
          value: { kind: "fixed", value: 0.3 }
        }] }
      }
    ]
  },
  {
    source: { characterId: "Iansan", rank: 3 },
    clauses: [{
      id: "iansan.c3.skill-level",
      summary: "电掣雷驰的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Iansan", rank: 4 },
    clauses: [
      {
        id: "iansan.c4.force-stimulation-extra-nightsoul",
        summary: "动能标示存在时，其他当前场上角色施放爆发后获得两层原力激扬；标示恢复夜魂时消耗一层并额外恢复4点夜魂值。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "原力激扬改变夜魂档位的维持与状态可达时序，不直接改变已选高低档攻击提升公式；当前不模拟轮转层数。"
      },
      {
        id: "iansan.c4.overflow-carryover-nightsoul",
        summary: "动能标示的夜魂恢复溢出后，下一次标示恢复额外获得本次溢出量50%的夜魂值。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "溢出结转改变后续夜魂恢复与C6状态可达时序；当前单次输出只使用用户选定状态，不将其伪造成固定攻击倍率。"
      }
    ]
  },
  {
    source: { characterId: "Iansan", rank: 5 },
    clauses: [{
      id: "iansan.c5.burst-level",
      summary: "力的三原理的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Iansan", rank: 6 },
    clauses: [
      {
        id: "iansan.c6.kinetic-scale-duration",
        summary: "动能标示持续时间延长3秒。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "持续时间改变增益覆盖率而非用户所选单次快照数值，当前不推演完整轮转。"
      },
      {
        id: "iansan.c6.overflow-active-character-damage",
        summary: "恢复夜魂值发生溢出时，队伍中自己的当前场上角色造成的伤害提高25%，持续3秒。",
        evidence: [`${source}#c6`, "保留既有显式溢出后状态与真实前台限制。"],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "active",
          id: "iansan.constellation.6.teachings_of_the_collective_of_plenty.extreme_force.damage_bonus",
          requiresRecipientOnField: true,
          label: "丰饶邦土的训诲 · C6 夜魂值恢复溢出后的3秒内（当前场上角色伤害提高25%）",
          source: { characterId: "Iansan", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          value: { kind: "fixed", value: 0.25 }
        }] }
      }
    ]
  }
]

export const iansanConstellationProjection = projectCombatConstellations(iansanConstellations)
