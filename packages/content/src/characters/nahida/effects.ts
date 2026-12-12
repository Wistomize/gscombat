import type { CombatActionEffect } from "../../combat/types.js"

const triKarmaActions = [
  "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
  "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit.spread",
  "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
  "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread"
] as const

/** Uses the existing prepared Shrine assumption, actual Pyro count and one mutually exclusive C1 upgrade. */
export function createShrinePyroBonus(tier: 1 | 2, constellation: 0 | 1): CombatActionEffect {
  const count = tier - constellation
  return {
    activation: "automatic",
    condition: { kind: "team_element_count", elements: ["pyro"], minimum: count,
      ...(tier === 1 ? { maximum: count } : {}) },
    exclusivity: { group: "nahida-shrine-pyro-damage-bonus", variant: `c${constellation}-tier-${tier}`,
      automaticPriority: constellation },
    id: `nahida.${constellation ? "constellation.1" : "burst"}.shrine_of_maya.pyro_damage_bonus.tier_${tier}`,
    label: `心景幻成 · 摩耶之殿火元素${tier}名档增伤${constellation ? "（C1额外计入1名）" : ""}`,
    source: { characterId: "Nahida", kind: "character",
      ...(constellation ? { minimumSourceConstellation: constellation } : {}) },
    target: "damageBonus",
    targetFilter: { actionIds: triKarmaActions, recipientSourceRelation: "source" },
    value: { kind: "talent_parameter", parameter: {
      groupId: "burst", id: `shrine-of-maya-pyro-${tier}-character-damage-bonus`, parameterIndex: tier - 1,
      source: "talent", talentSlot: "burst"
    } }
  }
}
