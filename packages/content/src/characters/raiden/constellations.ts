import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/raidenshogun.json"

/** Owns all six ranks without converting resolve generation or cooldown into single-hit damage. */
export const raidenConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "RaidenShogun", rank: 1 }, clauses: [{ id: "raiden.c1.resolve-generation",
    summary: "雷元素角色施放爆发的愿力积攒提高80%，其他元素提高20%。",
    status: "out_of_scope", evidence: [`${source}#c1`, "用户确认愿力参数是本次已有最终层数，不因C1再放大。"],
    reason: "当前指标使用玩家填写的0—60层最终愿力，不模拟队友施放顺序、愿力积攒或循环。"
  }] },
  { source: { characterId: "RaidenShogun", rank: 2 }, clauses: [{ id: "raiden.c2.burst-defense-ignore",
    summary: "梦想一刀与梦想一心攻击无视敌人60%防御力。",
    status: "implemented", evidence: [`${source}#c2`], execution: { actionEffects: [{
      activation: "automatic", id: "raiden.constellation.2.steelbreaker.burst_enemy_defense_ignore",
      label: "斩铁断金 · C2 元素爆发无视60%防御力",
      source: { characterId: "RaidenShogun", kind: "character", minimumSourceConstellation: 2 },
      target: "enemyDefenseIgnore", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "fixed", value: 0.6 }
    }] }
  }] },
  { source: { characterId: "RaidenShogun", rank: 3 }, clauses: [{ id: "raiden.c3.burst-level",
    summary: "奥义·梦想真说等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "RaidenShogun", rank: 4 }, clauses: [{ id: "raiden.c4.post-musou-party-attack",
    summary: "梦想一心结束后，附近其他队友攻击力提高30%，持续10秒。",
    status: "implemented", evidence: [`${source}#c4`, "用户确认仅真实后台时自动准备结束后窗口；本人前台或未知前台不推断。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "raiden.constellation.4.pledge_of_propriety.attack_percent",
      label: "誓奉常道 · C4 梦想一心结束后其他队友攻击力提升（30%，10秒）",
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        applicability: { sourceFieldPresence: "off_field" },
        explanation: "仅雷电将军实际后台时默认梦想一心已结束、10秒窗口已准备；其他队友前后台均受益，本人不吃，未知前台不准备。" },
      source: { characterId: "RaidenShogun", kind: "character", minimumSourceConstellation: 4 },
      target: "attackPercent", targetFilter: { recipientSourceRelation: "not_source" }, value: { kind: "fixed", value: 0.3 }
    }] }
  }] },
  { source: { characterId: "RaidenShogun", rank: 5 }, clauses: [{ id: "raiden.c5.skill-level",
    summary: "神变·恶曜开眼等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "RaidenShogun", rank: 6 }, clauses: [{ id: "raiden.c6.party-burst-cooldown",
    summary: "梦想一心的爆发伤害命中使其他队友爆发冷却减少1秒，每秒最多一次，每次梦想一心至多五次。",
    status: "out_of_scope", evidence: [`${source}#c6`, "用户确认减冷却不折算单次伤害。"],
    reason: "不模拟梦想一心命中频率或队友爆发循环，不把冷却减少变成伤害倍率或战技施放次数。"
  }] }
]

export const raidenConstellationProjection = projectCombatConstellations(raidenConstellations)
