import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/aratakiitto.json"

/** Owns cumulative ranks and the reviewed post-burst window without inferring extra charged hits. */
export const aratakiIttoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "AratakiItto", rank: 1 }, clauses: [{
    id: "arataki-itto.c1.superstrength-generation", status: "out_of_scope",
    summary: "施放Q获得2层乱神之怪力，1秒后每0.5秒再获得1层，持续1.5秒。",
    evidence: [source + "#c1", "用户确认保持现有连斩次数输入。"],
    reason: "当前指标由用户指定连斩次数，不将层数生成时序推算为额外命中。"
  }] },
  { source: { characterId: "AratakiItto", rank: 2 }, clauses: [{
    id: "arataki-itto.c2.burst-cooldown-and-energy", status: "out_of_scope",
    summary: "Q施放后每名岩角色减少Q冷却1.5秒、回复6点能量，最多4.5秒和18点。",
    evidence: [source + "#c2"], reason: "只改变爆发冷却和能量，不改变当前指定连斩或防御转攻击数值；不能误当作战技减冷却，也不推算循环。"
  }] },
  { source: { characterId: "AratakiItto", rank: 3 }, clauses: [{
    id: "arataki-itto.c3.skill-level", status: "implemented", summary: "魔杀绝技·赤牛发破！等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "AratakiItto", rank: 4 }, clauses: [{
    id: "arataki-itto.c4.after-burst-party-stats", status: "implemented",
    summary: "怒目鬼王状态结束后，全队防御和攻击各提高20%，持续10秒。",
    evidence: [source + "#c4", "用户确认仅本人实际后台时默认Q已结束；本人前台和未知前台不准备。"],
    execution: { actionEffects: ([
      { target: "attackPercent", suffix: "attack", label: "攻击力" },
      { target: "defensePercent", suffix: "defense", label: "防御力" }
    ] as const).map(entry => ({
      activation: "automatic",
      id: `arataki_itto.constellation.4.post_burst.${entry.suffix}_percent`,
      label: `奉行牢狱，茶饭之所 · C4 怒目鬼王结束后全队${entry.label}提高20%`,
      source: { characterId: "AratakiItto", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        applicability: { sourceFieldPresence: "off_field" },
        explanation: "仅一斗真实后台时默认Q已结束且处于10秒窗口；包括本人在内全队前后台受益，未知前台不准备。" },
      target: entry.target, value: { kind: "fixed", value: 0.2 }
    })) }
  }] },
  { source: { characterId: "AratakiItto", rank: 5 }, clauses: [{
    id: "arataki-itto.c5.burst-level", status: "implemented", summary: "最恶鬼王·一斗轰临！！等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "AratakiItto", rank: 6 }, clauses: [
    { id: "arataki-itto.c6.charged-crit-damage", status: "implemented", summary: "自身重击暴击伤害提高70%；当前维护荒泷逆袈裟连斩与最后一击。",
      evidence: [source + "#c6"], execution: { actionEffects: [{
        activation: "automatic",
        id: "arataki_itto.constellation.6.arataki_kesagiri.crit_damage",
        label: "C6 · 荒泷乱舞暴击伤害 +70%",
        source: { characterId: "AratakiItto", kind: "character", minimumSourceConstellation: 6 },
        target: "critDamage",
        targetFilter: {
          actionIds: ["arataki_itto.burst.royal_descent.arataki_kesagiri_chain_and_final"],
          attackKinds: ["charged"]
        },
        value: { kind: "fixed", value: 0.7 }
      }] } },
    { id: "arataki-itto.c6.superstrength-preservation", status: "out_of_scope",
      summary: "荒泷逆袈裟有50%概率不消耗乱神之怪力。", evidence: [source + "#c6", "用户确认不推算额外命中。"],
      reason: "当前指定的连斩次数不额外乘概率或增加命中；保留次数输入，不模拟乱神之怪力消耗。" }
  ] }
]

export const aratakiIttoConstellationProjection = projectCombatConstellations(aratakiIttoConstellations)
