import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/ganyu.json"

/** Owns six cumulative ranks and the reviewed preparation for one arrow-and-bloom action. */
export const ganyuConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Ganyu", rank: 1 }, clauses: [
    { id: "ganyu.c1.frostflake-hit-cryo-resistance",
      summary: "二段蓄力霜华矢或霜华绽发命中后，敌人冰元素抗性降低15%，持续6秒。",
      status: "implemented", evidence: [`${source}#c1`, "自有SQLite Ganyu/constellation1[0..1]=[-0.15,6]；用户确认此前霜华矢命中及6秒减抗窗口默认已准备。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "ganyu.frostflake_arrow.c1.cryo_resistance_shred",
        label: "霜华矢及霜华绽发命中后 · C1 冰元素抗性降低（6秒）",
        lifecycle: {
          kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "capability", sourceFieldPresence: "on_field",
            capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["charged"], elements: ["cryo"] } },
          explanation: "默认甘雨此前在前台以霜华矢命中，当前处于6秒减抗窗口；效果作用于敌人，甘雨退场后其他前后台角色的冰伤仍可受益，不重复计算箭与绽发的两次减抗。"
        },
        source: { characterId: "Ganyu", kind: "character", minimumSourceConstellation: 1 },
        target: "enemyResistanceReduction",
        targetFilter: { elements: ["cryo"] },
        value: { kind: "fixed", value: 0.15 }
      }] }
    },
    { id: "ganyu.c1.frostflake-energy-restoration",
      summary: "霜华矢或绽发命中时为本人恢复2点元素能量，每次二段蓄力重击最多一次，不因两段均命中而重复。",
      status: "out_of_scope", evidence: [`${source}#c1`, "自有SQLite Ganyu/constellation1[2]=2。"],
      reason: "当前指标计算一次箭与绽发的伤害，不模拟回能或能量循环，不将固定回能换算为伤害倍率。"
    }
  ] },
  { source: { characterId: "Ganyu", rank: 2 }, clauses: [{ id: "ganyu.c2.additional-skill-charge",
    summary: "山泽麟迹的可使用次数增加1次。",
    status: "implemented", evidence: [`${source}#c2`, "保留已有初始两次E的能力声明，冷却读取自有SQLite Ganyu/skill[3]；仍由统一施放机会模型消费。"],
    execution: { capabilities: [
      { ...declareSkillCastCapability("ganyu", 3, {"initialUses":2}), id: "ganyu.kit.extra-skill-charge", minimumSourceConstellation: 2 }
    ] }
  }] },
  { source: { characterId: "Ganyu", rank: 3 }, clauses: [{ id: "ganyu.c3.burst-level",
    summary: "降众天华等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Ganyu", rank: 4 }, clauses: [{ id: "ganyu.c4.burst-field-enemy-damage-bonus",
    summary: "降众天华领域内敌人受伤加成初始5%，每3秒增加5%，最高25%；离开领域后至多持续3秒。",
    status: "implemented", evidence: [`${source}#c4`,
      "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Ganyu/index.tsx#L95",
      "固定GO以all_dmg_提供全队普通增伤，并非独立乘区；自有SQLite的constellation4空组不代表无此机制。用户确认Q领域和敌人满层25%受伤加成默认已准备。"
    ],
    execution: { actionEffects: [{
      activation: "automatic", id: "ganyu.celestial_shower.c4.enemy_damage_bonus",
      label: "西狩获麟 · C4 降众天华领域内敌人受到伤害提高25%（满层）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "默认降众天华已施放且敌人受伤加成达到25%；这是敌人侧的普通增伤，前后台伤害均可使用，不要求甘雨或受益角色站场，不转成特殊反应增伤或独立乘区。"
      },
      source: { characterId: "Ganyu", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus", value: { kind: "fixed", value: 0.25 }
    }] }
  }] },
  { source: { characterId: "Ganyu", rank: 5 }, clauses: [{ id: "ganyu.c5.skill-level",
    summary: "山泽麟迹等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Ganyu", rank: 6 }, clauses: [{ id: "ganyu.c6.instant-frostflake-arrow",
    summary: "施放山泽麟迹后30秒内的第一次霜华矢无需蓄力。",
    status: "out_of_scope", evidence: [`${source}#c6`],
    reason: "只改变下一发霜华矢的蓄力时间，不改变既有箭与绽发单次倍率；不新造独立伤害段，也不按缩短时间推算多箭或循环总伤。"
  }] }
]

export const ganyuConstellationProjection = projectCombatConstellations(ganyuConstellations)
