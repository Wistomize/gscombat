import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sethos.json"
const burstPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  explanation: "默认本人已施放Q，10秒雷伤窗口内至少一层，退场不清除。"
}
const skillReactionPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
    kind: "reaction_trigger", reactionFamily: "any", provider: "source", recipient: "source",
    elements: ["electro"], counterpartElements: ["hydro", "pyro", "cryo", "dendro"]
  } }, explanation: "本人E能触发感电、超导、超载、原激化、超激化或超绽放时，连同已准备Q默认两层。"
}
const stackSource = { kind: "character", characterId: "Sethos", minimumSourceConstellation: 2 } as const
const stackTarget = { elements: ["electro"], recipientSourceRelation: "source" } as const
const c2Effects: readonly CombatActionEffect[] = [
  { activation: "automatic", lifecycle: burstPreparation,
    id: "sethos.constellation.2.secret_rite_papyrus.one_stack.electro_damage_bonus",
    label: "寂秘纸草经 · C2 已施放Q，准备1层雷伤15%",
    exclusivity: { group: "sethos-c2-electro-damage-bonus-stacks", variant: "one-stack", automaticPriority: 1 },
    source: stackSource, target: "damageBonus", targetFilter: stackTarget, value: { kind: "fixed", value: 0.15 } },
  { activation: "automatic", lifecycle: burstPreparation,
    id: "sethos.constellation.2.secret_rite_papyrus.two_stacks.electro_damage_bonus",
    label: "寂秘纸草经 · C2 黑鸢的密喻可连续扣能，准备2层雷伤30%",
    exclusivity: { group: "sethos-c2-electro-damage-bonus-stacks", variant: "two-stacks", automaticPriority: 2 },
    source: { ...stackSource, minimumSourceAscension: 1 },
    target: "damageBonus", targetFilter: stackTarget, value: { kind: "fixed", value: 0.3 } },
  { activation: "automatic", lifecycle: skillReactionPreparation,
    id: "sethos.constellation.2.secret_rite_papyrus.skill_reaction.electro_damage_bonus",
    label: "寂秘纸草经 · C2 本人E反应回能与Q已准备，2层雷伤30%",
    exclusivity: { group: "sethos-c2-electro-damage-bonus-stacks", variant: "two-stacks-skill-reaction", automaticPriority: 3 },
    source: stackSource, target: "damageBonus", targetFilter: stackTarget, value: { kind: "fixed", value: 0.3 } }
]

/** Owns all six ranks; independent trigger alternatives select one bonus, never stack two full C2 values. */
export const sethosConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Sethos", rank: 1 }, clauses: [{ id: "sethos.c1.shadowpiercing-critical-rate",
    summary: "贯影箭命中暴击率提高15%，不提高其他动作或可分享面板暴击。",
    status: "implemented", evidence: [source + "#c1"], execution: { actionEffects: [{
      activation: "automatic", id: "sethos.constellation.1.seal_of_the_forbidden_rite.shadowpiercing_shot.crit_rate",
      label: "C1 · 封龛谒灵歌：贯影箭暴击率 +15%",
      source: { characterId: "Sethos", kind: "character", minimumSourceConstellation: 1 },
      target: "critRate", critRateScope: "hit",
      targetFilter: { actionIds: ["sethos.normal.royal_reed_archery.shadowpiercing_shot"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.15 }
    }] }
  }] },
  { source: { characterId: "Sethos", rank: 2 }, clauses: [{ id: "sethos.c2.electro-stacks",
    summary: "瞄准扣能、E反应回能或Q后获得15%雷伤，最多两层，每层独立10秒。",
    status: "implemented", evidence: [source + "#c2", "用户确认A1连续扣能或本人E反应可达则两层，否则Q一层；不用旧手选覆盖。"],
    execution: { actionEffects: c2Effects }
  }] },
  { source: { characterId: "Sethos", rank: 3 }, clauses: [{ id: "sethos.c3.normal-level",
    summary: "王家苇箭术等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Sethos", rank: 4 }, clauses: [{ id: "sethos.c4.party-elemental-mastery",
    summary: "贯影箭或瞑弦矢命中至少两名敌人后，全队精通提高80，持续10秒。",
    status: "implemented", evidence: [source + "#c4", "用户确认复用共享敌人数，至少两名时此前穿透命中已准备，全队前后台受益。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "sethos.constellation.4.beneficent_plumage.elemental_mastery",
      label: "真知的鸵羽 · C4 此前穿透至少两名敌人（全队元素精通提高80点）",
      source: { characterId: "Sethos", kind: "character", minimumSourceConstellation: 4 },
      condition: { kind: "enemy_count", minimum: 2 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
          kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["charged"], elements: ["electro"]
        } }, explanation: "此前本人贯影箭穿透至少两敌的10秒窗口默认已准备，全队前后台保留，不增加当前命中数。" },
      target: "elementalMastery", value: { kind: "fixed", value: 80 }
    }] }
  }] },
  { source: { characterId: "Sethos", rank: 5 }, clauses: [{ id: "sethos.c5.burst-level",
    summary: "秘仪·瞑光贯影等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Sethos", rank: 6 }, clauses: [{ id: "sethos.c6.energy-refund",
    summary: "贯影箭命中返还A1消耗能量，每15秒最多一次，须解锁黑鸢的密喻。",
    status: "out_of_scope", evidence: [source + "#c6"],
    reason: "改变后续蓄力资源，不改变当前单支贯影箭倍率，不把能量折算额外命中。"
  }] }
]

export const sethosConstellationProjection = projectCombatConstellations(sethosConstellations)
