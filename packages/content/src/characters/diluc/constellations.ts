import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/diluc.json"
const c6ActionId = "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit"

/** Owns cumulative ranks with reviewed preparation and single-hit boundaries. */
export const dilucConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Diluc", rank: 1 }, clauses: [{ id: "diluc.c1.enemy-above-half-health-damage",
    summary: "对生命值高于50%的敌人，自身造成的伤害提高15%。",
    status: "implemented", evidence: [`${source}#c1`, "自有SQLite Diluc/constellation1[0]；保留敌人生命条件的原有手选。"],
    execution: { actionEffects: [{
      activation: "active",
      id: "diluc.constellation.1.conviction.enemy_above_half_health.damage_bonus",
      label: "罪罚裁断 · C1 敌人生命值高于50%（迪卢克造成的伤害提高15%）",
      source: { characterId: "Diluc", kind: "character", minimumSourceConstellation: 1 },
      target: "damageBonus",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.15 }
    }] }
  }] },
  { source: { characterId: "Diluc", rank: 2 }, clauses: [
    { id: "diluc.c2.received-damage-attack",
      summary: "受伤后攻击力提高10%，持续10秒，最多3层，每1.5秒最多触发一次。",
      status: "implemented", evidence: [`${source}#c2`, "自有SQLite Diluc/constellation2[0,2,3,4]；保留原有手选满3层快照，不推算受伤历史。"],
      execution: { actionEffects: [{
        activation: "active",
        id: "diluc.constellation.2.scorching_ember.full_stacks.attack_percent",
        label: "炙热余烬 · C2 受伤增益满3层（攻击力提高30%，10秒）",
        source: { characterId: "Diluc", kind: "character", minimumSourceConstellation: 2 },
        target: "attackPercent",
        targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.3 }
      }] }
    },
    { id: "diluc.c2.attack-speed", summary: "相同受伤层数每层提高5%攻击速度，最多15%。",
      status: "out_of_scope", evidence: [`${source}#c2`],
      reason: "攻击速度影响普攻时序，不改变当前单次命中的倍率，不折算循环伤害。"
    }
  ] },
  { source: { characterId: "Diluc", rank: 3 }, clauses: [{ id: "diluc.c3.skill-level",
    summary: "逆焰之刃等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Diluc", rank: 4 }, clauses: [{ id: "diluc.c4.prepared-skill-damage",
    summary: "施放逆焰之刃2秒后，下一段逆焰之刃伤害提高40%，窗口持续2秒。",
    status: "implemented", evidence: [`${source}#c4`, "自有SQLite Diluc/constellation4[0]；用户确认第三段默认节奏正确，40%普通增伤自动准备，不回溯到第一段。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "diluc.constellation.4.flowing_flame.searing_onslaught.next_hit.damage_bonus",
      label: "流火焦灼 · C4 满足节奏后的下一段逆焰之刃（第三段伤害提高40%）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认第三段默认在前一段施放2秒后、强化窗口内命中；只准备当前第三段，不回溯增强第一段，也不合计多次E。"
      },
      source: { characterId: "Diluc", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
          "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt"
        ],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.4 }
    }] }
  }] },
  { source: { characterId: "Diluc", rank: 5 }, clauses: [{ id: "diluc.c5.burst-level",
    summary: "黎明等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Diluc", rank: 6 }, clauses: [
    { id: "diluc.c6.prepared-normal-damage",
      summary: "施放逆焰之刃后，接下来6秒内的2次普通攻击伤害提高30%。",
      status: "implemented", evidence: [`${source}#c6`, "自有SQLite Diluc/constellation6[0,2]；保留已有无附魔普攻首段指标，不把单次伤害乘两次。"],
      execution: {
        actionEffects: [{
          activation: "automatic",
          id: "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.damage_bonus",
          label: "清算黑暗的炎之剑 · C6 施放逆焰之刃后接下来2次普通攻击伤害提高30%",
          source: { characterId: "Diluc", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          targetFilter: {
            actionIds: [c6ActionId],
            attackKinds: ["normal"],
            recipientSourceRelation: "source"
          },
          value: { kind: "fixed", value: 0.3 }
        }],
        references: [
          { kind: "scenario_parameter", actionId: c6ActionId,
            parameterId: "c6-post-searing-onslaught-normal-attack-current", field: "rangeBySourceConstellation", index: 0 },
          { kind: "metric", metricId: c6ActionId }
        ]
      }
    },
    { id: "diluc.c6.attack-speed", summary: "施放逆焰之刃后，接下来6秒内的2次普通攻击速度提高30%。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "攻击速度只影响动作时序，不改变当前普通攻击首段单次伤害。"
    },
    { id: "diluc.c6.normal-sequence-retention", summary: "逆焰之刃不再重置普通攻击连击段数。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "当前指标显式固定为普攻首段，不推算E穿插后的连击历史或累计段数。"
    }
  ] }
]

export const dilucConstellationProjection = projectCombatConstellations(dilucConstellations)
