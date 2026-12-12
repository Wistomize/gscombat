import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/keqing.json"

/** Owns the six ranks and the reviewed self-only reaction and four-action preparations. */
export const keqingConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Keqing", rank: 1 }, clauses: [{ id: "keqing.c1.blink-area-damage",
    summary: "雷楔存在期间再次施放星斗归位，在消失与出现的位置各造成50%攻击力的雷元素范围伤害。",
    status: "out_of_scope", evidence: [
      `${source}#c1`,
      "https://library.keqingmains.com/evidence/characters/electro/keqing#keqing-c1-damage",
      "https://library.keqingmains.com/evidence/characters/electro/keqing#keqing-c1s-double-damage-inconsistent",
      "https://library.keqingmains.com/evidence/characters/electro/keqing#keqing-c1-proc-order",
      "用户确认：C1追加伤害不考虑，不新增指标，也不合入回刺斩。"
    ],
    reason: "按用户决定明确不计入C1追加伤害；现有指标仅计算回刺斩本体，不新增独立指标，不将起点或终点伤害合入E自身倍率，也不静默乘两次。"
  }] },
  { source: { characterId: "Keqing", rank: 2 }, clauses: [{ id: "keqing.c2.electro-target-particle",
    summary: "普攻或重击命中受雷元素影响的敌人时，有50%概率产生一个元素微粒，每5秒最多触发一次。",
    status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "概率产球与能量循环不改变当前单次伤害；已有基础产球能力不代表实现了C2的概率、冷却或循环能量收益。"
  }] },
  { source: { characterId: "Keqing", rank: 3 }, clauses: [{ id: "keqing.c3.burst-level",
    summary: "天街巡游等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Keqing", rank: 4 }, clauses: [{ id: "keqing.c4.reaction-attack",
    summary: "自身触发雷元素相关反应后的10秒内，攻击力提高25%。",
    status: "implemented", evidence: [`${source}#c4`, "用户确认：队伍具备由刻晴本人触发雷元素相关反应的能力时，自动准备10秒增益窗口。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "keqing.constellation.4.attunement.electro_reaction.attack_percent",
      label: "调律 · C4 雷元素相关反应触发后攻击力（10秒）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "reaction_trigger", reactionFamily: "any", provider: "source", recipient: "source",
            elements: ["electro"] } },
        explanation: "当前队伍具备由刻晴本人雷元素攻击触发反应的条件时，默认已触发且处于10秒窗口；只提高本人攻击，退场保留。"
      },
      source: { characterId: "Keqing", kind: "character", minimumSourceConstellation: 4 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.25 }
    }] }
  }] },
  { source: { characterId: "Keqing", rank: 5 }, clauses: [{ id: "keqing.c5.skill-level",
    summary: "星斗归位等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Keqing", rank: 6 }, clauses: [{ id: "keqing.c6.four-action-electro-bonus",
    summary: "普攻、重击、战技、爆发各自提供持续8秒的6%雷元素伤害加成，四类分别独立，满额24%。",
    status: "implemented", evidence: [`${source}#c6`, "用户确认默认普攻、重击、战技与爆发四类分别准备完毕，24%雷伤只属于刻晴本人。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "keqing.constellation.6.tenacious_star.full_stacks.electro_damage_bonus",
      label: "廉贞 · C6 普攻、重击、元素战技、元素爆发各触发一次后（雷元素伤害加成提高24%）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "damage_hit", provider: "source", recipient: "source",
            hitKinds: ["normal", "charged", "skill", "burst"], distinctHitKinds: { minimum: 4 } } },
        explanation: "默认刻晴已进行普攻、重击并施放战技与爆发，四类独立8秒窗口均已准备；仅本人获得24%雷伤，退场保留，不把重复战技当成四类。"
      },
      source: { characterId: "Keqing", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: { elements: ["electro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.24 }
    }] }
  }] }
]

export const keqingConstellationProjection = projectCombatConstellations(keqingConstellations)
