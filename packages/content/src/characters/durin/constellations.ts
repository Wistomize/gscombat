import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { durinElementLabels, durinFormEffectIds, durinReactionElements, prepareDurinPyroReaction } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/durin.json"
const test = "packages/analyzer/test/integration/effects/constellation-durin.test.ts"

/** Six cumulative ranks share one explicit form and the ordinary damage pipeline. */
export const durinConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Durin", rank: 1 }, clauses: [{
    id: "durin.c1.white-foreground-flat-damage", status: "implemented",
    summary: "白形态轮变启迪为其他真实前台角色的普攻、重击、下落、E、Q提供60%杜林最终攻击力的基础伤害加值。",
    evidence: [source + "#c1", test, "用户已确认形态全部手选，本次额度充足，不推演跨动作消耗。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "durin.constellation.1.white_flame.foreground_flat_damage",
      label: "红土之逆 · C1 白形态轮变启迪（其他前台角色，60%杜林攻击力）",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 1 },
      requiredActiveEffectIds: [durinFormEffectIds.white], requiresRecipientOnField: true,
      target: "baseDamageFlat", targetFilter: { recipientSourceRelation: "not_source", talentSlots: ["normal", "skill", "burst"] },
      value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share", multiplier: { kind: "fixed", value: 0.6 } }
    }] }
  }, {
    id: "durin.c1.dark-burst-flat-damage", status: "implemented",
    summary: "黑形态轮变启迪为杜林本人的爆发伤害增加150%最终攻击力基础加值；每次消耗2层。",
    evidence: [source + "#c1", test], execution: { actionEffects: [{
      activation: "automatic", id: "durin.constellation.1.dark_decay.burst_flat_damage",
      label: "红土之逆 · C1 黑形态轮变启迪（150%杜林攻击力，本次额度充足）",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 1 },
      requiredActiveEffectIds: [durinFormEffectIds.dark], target: "baseDamageFlat",
      targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share", multiplier: { kind: "fixed", value: 1.5 } }
    }] }
  }, {
    id: "durin.c1.quota-and-duration", status: "out_of_scope",
    summary: "白形态其他角色分别获得20层，黑形态本人获得20层；持续20秒，再次施放Q刷新。",
    evidence: [source + "#c1"], reason: "用户批准当前单次快照额度充足，不推演跨动作消耗、刷新或循环。"
  }] },
  { source: { characterId: "Durin", rank: 2 }, clauses: [{
    id: "durin.c2.party-pyro-reaction-bonus", status: "implemented",
    summary: "Q后可达的蒸发、融化、燃烧、超载、火扩散或火结晶，自动准备全队火及对应反应元素50%普通增伤。",
    evidence: [source + "#c2", test, "用户批准按可达火反应准备，前后台均受益，火元素增伤只计一次。"],
    execution: { actionEffects: (["pyro", ...durinReactionElements] as const).map(element => ({
      activation: "automatic", id: `durin.constellation.2.pyro_reaction.${element}_damage_bonus`,
      label: `无底之想 · C2 火反应准备后的全队${durinElementLabels[element]}元素伤害提高50%`,
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 2 },
      lifecycle: prepareDurinPyroReaction(element === "pyro" ? durinReactionElements : [element]),
      target: "damageBonus", targetFilter: { elements: [element] }, value: { kind: "fixed", value: 0.5 }
    })) }
  }] },
  { source: { characterId: "Durin", rank: 3 }, clauses: [{
    id: "durin.c3.burst-level", status: "implemented", summary: "焰镜之显：元素爆发等级提高3级，最高15级。",
    evidence: [source + "#c3", test],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Durin", rank: 4 }, clauses: [{
    id: "durin.c4.burst-damage-bonus", status: "implemented", summary: "流溢之原使本人爆发伤害提高40%。",
    evidence: [source + "#c4", test], execution: { actionEffects: [{
      activation: "automatic", id: "durin.constellation.4.burst_damage_bonus", label: "流溢之原 · C4 本人爆发伤害提高40%",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "fixed", value: 0.4 }
    }] }
  }, {
    id: "durin.c4.quota-preservation", status: "out_of_scope", summary: "轮变启迪有30%概率不消耗层数。",
    evidence: [source + "#c4"], reason: "批准快照按本次额度充足，概率免耗不再次提高单次基础加值，也不推导额外命中。"
  }] },
  { source: { characterId: "Durin", rank: 5 }, clauses: [{
    id: "durin.c5.skill-level", status: "implemented", summary: "苦火之裂：元素战技等级提高3级，最高15级。",
    evidence: [source + "#c5", test],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Durin", rank: 6 }, clauses: [{
    id: "durin.c6.white-enemy-defense-reduction", status: "implemented",
    summary: "白形态Q或白焰之龙此前命中后降低目标30%防御，6秒窗口内全队前后台伤害均可受益。",
    evidence: [source + "#c6", test, "用户批准此前命中已准备；必须选择白形态，与黑形态互斥。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "durin.constellation.6.dual_birth.white_flame.enemy_defense_reduction",
      label: "双重诞生 · C6 白化法或白焰之龙命中后目标防御力降低30%（6秒）",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 6 },
      requiredActiveEffectIds: [durinFormEffectIds.white],
      target: "enemyDefenseReduction",
      value: { kind: "fixed", value: 0.3 }
    }] }
  }, {
    id: "durin.c6.burst-defense-ignore", status: "implemented",
    summary: "本人爆发无视敌人30%防御；黑形态Q和黑蚀之龙再无视40%防御，白黑不得同时享受。",
    evidence: [source + "#c6", test], execution: { actionEffects: [{
      activation: "automatic", id: "durin.constellation.6.burst_defense_ignore",
      label: "双重诞生 · C6 本人爆发无视30%防御",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 6 },
      target: "enemyDefenseIgnore", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "fixed", value: 0.3 }
    }, {
      activation: "automatic", id: "durin.constellation.6.dark_decay.extra_burst_defense_ignore",
      label: "双重诞生 · C6 黑形态爆发额外无视40%防御",
      source: { characterId: "Durin", kind: "character", minimumSourceConstellation: 6 },
      requiredActiveEffectIds: [durinFormEffectIds.dark], target: "enemyDefenseIgnore",
      targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] }, value: { kind: "fixed", value: 0.4 }
    }] }
  }] }
]

export const durinConstellationProjection = projectCombatConstellations(durinConstellations)
