import type { CombatActionEffect } from "../../combat/types.js"

const huntersDuskTiers = [
  { count: 1, geoRatio: 0.07, lunarRatio: 0.48, suffix: "one_character" },
  { count: 2, geoRatio: 0.14, lunarRatio: 0.96, suffix: "two_characters" },
  { count: 3, geoRatio: 0.24, lunarRatio: 1.6, suffix: "three_or_more_characters" }
] as const

export const illugaHuntersDuskGeoEffectIds = huntersDuskTiers.map((tier) =>
  `illuga.passive.hunters_dusk.geo.${tier.suffix}`)
export const illugaHuntersDuskLunarEffectIds = huntersDuskTiers.map((tier) =>
  `illuga.passive.hunters_dusk.lunar_crystallize.${tier.suffix}`)

/** The ordinary and Lunar branches are alternative damage pools, not cumulative multipliers. */
export const illugaHuntersDuskEffects: readonly CombatActionEffect[] = huntersDuskTiers.flatMap((tier) => {
  const common = {
    activation: "maximum_reachable" as const,
    condition: {
      elements: ["geo", "hydro"] as const,
      kind: "team_element_count" as const,
      minimum: tier.count,
      ...(tier.count === 3 ? {} : { maximum: tier.count })
    },
    requiresRecipientOnField: true,
    source: { characterId: "Illuga", kind: "character" as const, minimumSourceAscension: 4 }
  }
  const countLabel = tier.count === 3 ? "3名及以上" : `${tier.count}名`
  return [
    {
      ...common,
      exclusivity: { group: "illuga-passive-geo-tier", variant: tier.suffix },
      id: `illuga.passive.hunters_dusk.geo.${tier.suffix}`,
      label: `狩魔者的黄昏 · ${countLabel}水/岩元素角色（岩伤额外增加叶洛亚元素精通的${Math.round(tier.geoRatio * 100)}%）`,
      target: "baseDamageFlat" as const,
      targetFilter: { elements: ["geo"] as const, talentSlots: ["normal", "skill", "burst"] as const },
      value: { kind: "final_elemental_mastery" as const, multiplier: { kind: "fixed" as const, value: tier.geoRatio } }
    },
    {
      ...common,
      exclusivity: { group: "illuga-passive-lunar-crystallize-tier", variant: tier.suffix },
      id: `illuga.passive.hunters_dusk.lunar_crystallize.${tier.suffix}`,
      label: `狩魔者的黄昏 · ${countLabel}水/岩元素角色（月结晶额外增加叶洛亚元素精通的${tier.lunarRatio * 100}%）`,
      target: "specialReactionFlatDamageAddition" as const,
      targetFilter: {
        specialReactionKinds: ["lunar_crystallize"] as const,
        talentSlots: ["normal", "skill", "burst"] as const
      },
      value: { kind: "final_elemental_mastery" as const, multiplier: { kind: "fixed" as const, value: tier.lunarRatio } }
    }
  ]
})
