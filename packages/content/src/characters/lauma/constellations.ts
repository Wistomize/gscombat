import type { CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lauma.json"

export const laumaConstellationMetricIds = {
  c1ThreadOfLifeHealing: "lauma.constellation.1.thread_of_life.single_healing",
  c6FrostgroveSanctuaryLunarBloom:
    "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.frostgrove_sanctuary.lunar_bloom",
  c6NormalAttackConversionLunarBloom:
    "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.normal_attack_conversion.lunar_bloom"
} as const

const c1ThreadOfLifeHealingCapability: CombatCapability = {
  id: "lauma.constellation.1.thread_of_life.on_field_healing",
  kind: "healing",
  label: "唇啊，为我纺出歌与吟哦 · 生之纺线触发月绽放时治疗当前场上角色",
  minimumSourceConstellation: 1,
  recipient: "on_field",
  requiredTeamReaction: "lunar",
  requiredTeamSpecialReactions: ["lunar_bloom"],
  sourceFieldPresence: "any",
  sustained: true
}

const c2BloomRelatedFlatDamageAddition: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "lauma.constellation.2.twine_warnings_and_tales_from_the_north.bloom_related_reaction_flat_damage_addition",
  label: "纺出那终北的告诫与述说 · C2 苍色祷歌绽放相关反应额外基础伤害增加",
  source: { characterId: "Lauma", kind: "character", minimumSourceConstellation: 2 },
  target: "transformativeReactionFlatDamageAddition",
  targetFilter: { reactionKinds: ["bloom", "hyperbloom", "burgeon"] },
  value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 5 } }
}

const c2LunarBloomFlatDamageAddition: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "lauma.constellation.2.twine_warnings_and_tales_from_the_north.lunar_bloom_flat_damage_addition",
  label: "纺出那终北的告诫与述说 · C2 苍色祷歌月绽放额外固定伤害增加",
  source: { characterId: "Lauma", kind: "character", minimumSourceConstellation: 2 },
  target: "specialReactionFlatDamageAddition",
  targetFilter: { specialReactionKinds: ["lunar_bloom"] },
  value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 4 } }
}

const c2FullMoonsignLunarBloomDamageBonus: CombatActionEffect = {
  activation: "maximum_reachable",
  condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
  id: "lauma.constellation.2.twine_warnings_and_tales_from_the_north.lunar_bloom_damage_bonus",
  label: "纺出那终北的告诫与述说 · C2 满辉月绽放伤害加成",
  source: { characterId: "Lauma", kind: "character", minimumSourceConstellation: 2 },
  target: "specialReactionDamageBonus",
  targetFilter: { specialReactionKinds: ["lunar_bloom"] },
  value: { kind: "fixed", value: 0.4 }
}

const c6FullMoonsignLunarBloomElevation: CombatActionEffect = {
  activation: "maximum_reachable",
  condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
  id: "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.lunar_bloom_elevation",
  label: "我愿将这血与泪奉予月明 · C6 满辉月绽放伤害擢升",
  source: { characterId: "Lauma", kind: "character", minimumSourceConstellation: 6 },
  target: "specialReactionElevation",
  targetFilter: { specialReactionKinds: ["lunar_bloom"] },
  value: { kind: "fixed", value: 0.25 }
}

/** Owns Lauma's cumulative constellation clauses without turning stack cadence into rotation damage. */
export const laumaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Lauma", rank: 1 },
    clauses: [
      {
        id: "lauma.c1.thread-of-life.healing-capability",
        summary: "施放元素战技或元素爆发后的20秒内，队伍触发月绽放时可治疗当前场上角色。",
        evidence: [`${source}#c1`, "用户确认按真实前台与可触发月绽放的队伍资格计算单次治疗。"],
        status: "implemented",
        execution: { capabilities: [c1ThreadOfLifeHealingCapability] }
      },
      {
        id: "lauma.c1.thread-of-life.single-healing-value",
        summary: "生之纺线单次回复量为菈乌玛最终元素精通的500%。",
        evidence: [`${source}#c1`, "用户确认新增一次治疗指标，不按持续时间推导总跳数。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: laumaConstellationMetricIds.c1ThreadOfLifeHealing }] }
      },
      {
        id: "lauma.c1.thread-of-life.duration-and-cadence",
        summary: "生之纺线持续20秒，治疗每1.9秒至多触发一次。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前只计算一次已触发的治疗，不从持续时间与冷却推导总治疗量。"
      },
      {
        id: "lauma.c1.spirit-envoy-stamina-and-duration",
        summary: "灵使形态体力消耗降低40%，最大持续时间延长5秒。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "体力消耗与形态持续时间不改变当前单次伤害或治疗指标。"
      }
    ]
  },
  {
    source: { characterId: "Lauma", rank: 2 },
    clauses: [
      {
        id: "lauma.c2.pale-hymn.flat-damage-additions",
        summary: "苍色祷歌使绽放系固定伤害再增加500%精通，使月绽放固定伤害再增加400%精通。",
        evidence: [`${source}#c2`, "分别进入普通绽放系与月绽放的后置固定伤害乘区。"],
        status: "implemented",
        execution: { actionEffects: [c2BloomRelatedFlatDamageAddition, c2LunarBloomFlatDamageAddition] }
      },
      {
        id: "lauma.c2.full-moonsign.lunar-bloom-damage-bonus",
        summary: "月兆·满辉时，附近全队造成的月绽放伤害提升40%。",
        evidence: [`${source}#c2`, "沿用真实队伍派生的满辉条件。"],
        status: "implemented",
        execution: { actionEffects: [c2FullMoonsignLunarBloomDamageBonus] }
      }
    ]
  },
  {
    source: { characterId: "Lauma", rank: 3 },
    clauses: [{
      id: "lauma.c3.burst-level",
      summary: "圣言述咏·众心为月的技能等级提高3级，最高15级。",
      evidence: [`${source}#c3`, "共享元素爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Lauma", rank: 4 },
    clauses: [{
      id: "lauma.c4.frostgrove-sanctuary.hit-energy",
      summary: "霜林圣域攻击命中敌人时为菈乌玛恢复4点元素能量，每5秒至多触发一次。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "命中回能与触发间隔改变循环资源，不改变当前单次伤害或治疗结果。"
    }]
  },
  {
    source: { characterId: "Lauma", rank: 5 },
    clauses: [{
      id: "lauma.c5.skill-level",
      summary: "圣言述咏·终宵永眠的技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`, "共享元素战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Lauma", rank: 6 },
    clauses: [
      {
        id: "lauma.c6.frostgrove-sanctuary.single-lunar-bloom-damage",
        summary: "霜林圣域攻击额外造成一次185%菈乌玛最终精通的月绽放伤害。",
        evidence: [`${source}#c6`, "用户确认后台单次指标，动作自身基础伤害为1.85倍最终精通。"],
        status: "implemented",
        execution: {
          references: [
            { kind: "metric", metricId: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom },
            {
              actionId: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom,
              damagePartId: "frostgrove-sanctuary-c6-lunar-bloom",
              index: 0,
              kind: "scaling_term"
            }
          ]
        }
      },
      {
        id: "lauma.c6.frostgrove-sanctuary.hymn-stacks-and-cadence",
        summary: "该额外伤害不消耗祷歌并获得2层祷歌，一次圣域最多触发8次，重新施放战技会清除这些层数。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "已批准指标只计算一次且按苍色祷歌层数充足；不推导八次总伤、层数刷新或完整消耗时间线。"
      },
      {
        id: "lauma.c6.pale-hymn.normal-attack-conversion.single-lunar-bloom-damage",
        summary: "拥有苍色祷歌时，普通攻击消耗一层并转为150%菈乌玛最终精通的月绽放伤害。",
        evidence: [`${source}#c6`, "用户确认前台单次指标，动作自身基础伤害为1.50倍最终精通。"],
        status: "implemented",
        execution: {
          references: [
            { kind: "metric", metricId: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom },
            {
              actionId: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom,
              damagePartId: "pale-hymn-c6-normal-conversion-lunar-bloom",
              index: 0,
              kind: "scaling_term"
            }
          ]
        }
      },
      {
        id: "lauma.c6.full-moonsign.lunar-bloom-elevation",
        summary: "月兆·满辉时，附近全队造成的月绽放伤害擢升25%。",
        evidence: [`${source}#c6`, "沿用真实队伍派生的满辉条件；初辉不得应用。"],
        status: "implemented",
        execution: { actionEffects: [c6FullMoonsignLunarBloomElevation] }
      }
    ]
  }
]

export const laumaConstellationProjection = projectCombatConstellations(laumaConstellations)
