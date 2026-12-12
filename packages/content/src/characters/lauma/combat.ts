import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import {
  laumaConstellationMetricIds,
  laumaConstellationProjection,
  laumaConstellations
} from "./constellations.js"
import { laumaDefinition } from "./definition.js"

export const laumaCombatCoverage: CharacterCombatCoverage = {
  constellations: laumaConstellations,
  capabilities: [
    declareSkillCastCapability("lauma", 9),
    { id: "lauma.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_bloom"] },
    ...laumaConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(laumaDefinition),
    declareHitCapability("lauma.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill"], ["dendro"]),
  ],
  actions: [
    {
      characterId: "Lauma",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.337024, talentLevel: 1 },
            { expectedCoefficient: 0.606643, talentLevel: 10 }
          ]
        }
      ],
      element: laumaDefinition.element,
      evaluator: "declared_direct",
      id: "lauma.normal.auto.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Lauma",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "runo-dawnless-rest-press-damage",
          id: "runo-dawnless-rest-press",
          snapshotChecks: [
            { expectedCoefficient: 1.216, talentLevel: 1 },
            { expectedCoefficient: 2.1888, talentLevel: 10 }
          ]
        }
      ],
      element: laumaDefinition.element,
      evaluator: "declared_direct",
      id: "lauma.skill.runo_dawnless_rest_of_karsikko.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "runo-dawnless-rest-press-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Lauma",
      element: laumaDefinition.element,
      id: "lauma.burst.pale_hymn",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "bloom-related-reaction-damage-increase",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "lunar-bloom-reaction-damage-increase",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Lauma",
      element: laumaDefinition.element,
      id: laumaConstellationMetricIds.c1ThreadOfLifeHealing,
      kind: "support",
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Lauma",
      damageKind: "special_reaction",
      damageParts: [
        {
          id: "frostgrove-sanctuary-c6-lunar-bloom",
          scalingTerms: [
            {
              fixedCoefficient: 1.85,
              minimumSourceConstellation: 6,
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: laumaDefinition.element,
      evaluator: "declared_special_reaction",
      fieldPresence: "off_field",
      id: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom,
      kind: "damage",
      specialReaction: { kind: "lunar_bloom" },
      status: "verified",
      talentSlot: "skill"
    },
    {
      attackKind: "normal",
      characterId: "Lauma",
      damageKind: "special_reaction",
      damageParts: [
        {
          id: "pale-hymn-c6-normal-conversion-lunar-bloom",
          scalingTerms: [
            {
              fixedCoefficient: 1.5,
              minimumSourceConstellation: 6,
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: laumaDefinition.element,
      evaluator: "declared_special_reaction",
      fieldPresence: "on_field",
      id: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom,
      kind: "damage",
      specialReaction: { kind: "lunar_bloom" },
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "lauma.burst.pale_hymn.bloom_related_reaction_flat_damage_addition",
      label: "苍色祷歌 · 绽放相关反应基础伤害增加",
      source: { characterId: "Lauma", kind: "character" },
      target: "transformativeReactionFlatDamageAddition",
      targetFilter: { reactionKinds: ["bloom", "hyperbloom", "burgeon"] },
      value: {
        kind: "final_elemental_mastery",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "burst",
            id: "bloom-related-reaction-damage-increase",
            parameterIndex: 2,
            source: "talent",
            talentSlot: "burst"
          }
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition",
      label: "苍色祷歌 · 月绽放基础伤害增加",
      source: { characterId: "Lauma", kind: "character" },
      target: "specialReactionFlatDamageAddition",
      targetFilter: { specialReactionKinds: ["lunar_bloom"] },
      value: {
        kind: "final_elemental_mastery",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "burst",
            id: "lunar-bloom-reaction-damage-increase",
            parameterIndex: 3,
            source: "talent",
            talentSlot: "burst"
          }
        }
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "lauma.passive.light_for_the_frosty_night.lunar_bloom_crit_damage",
      label: "固有天赋·奉向霜夜的明光 · 满辉月绽放暴击伤害",
      source: { characterId: "Lauma", kind: "character", minimumSourceAscension: 1 },
      target: "critDamage",
      targetFilter: { specialReactionKinds: ["lunar_bloom"] },
      value: { kind: "fixed", value: 0.2 }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "lauma.passive.light_for_the_frosty_night.lunar_bloom_crit_rate",
      label: "固有天赋·奉向霜夜的明光 · 满辉月绽放暴击率",
      source: { characterId: "Lauma", kind: "character", minimumSourceAscension: 1 },
      target: "critRate",
      targetFilter: { specialReactionKinds: ["lunar_bloom"] },
      value: { kind: "fixed", value: 0.1 }
    },
    {
      activation: "maximum_reachable",
      id: "lauma.passive.moonsign_benediction.natures_chorus.lunar_bloom_base_damage_bonus",
      label: "月兆祝赐·千籁恩宠 · 月绽放基础伤害加成",
      source: { characterId: "Lauma", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_bloom"] },
      value: {
        kind: "final_elemental_mastery",
        maximumValue: { kind: "fixed", value: 0.14 },
        multiplier: { kind: "fixed", value: 0.000175 }
      }
    },
    {
      activation: "maximum_reachable",
      id: "lauma.skill.runo_dawnless_rest_of_karsikko.dendro_hydro_resistance_reduction",
      label: "圣言述咏·终宵永眠 · 命中后草/水元素抗性降低",
      source: { characterId: "Lauma", kind: "character" },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["dendro", "hydro"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "skill",
          id: "frostgrove-sanctuary-resistance-reduction",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "skill"
        }
      }
    },
    ...laumaConstellationProjection.actionEffects
  ],
  characterId: "Lauma",
  metrics: [
    {
      characterId: "Lauma",
      id: "lauma.burst.pale_hymn.bloom_related_reaction_flat_damage_addition",
      kind: "scalar",
      label: "苍色祷歌 / 绽放、超绽放、烈绽放基础伤害增加值",
      ratioParameter: {
        reference: {
          groupId: "burst",
          id: "bloom-related-reaction-damage-increase",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 2.7776, talentLevel: 1 },
          { expectedValue: 4.99968, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "elementalMastery",
      semantic: "bloom_related_reaction_flat_damage_addition",
      postCapActionEffectIds: ["lauma.constellation.2.twine_warnings_and_tales_from_the_north.bloom_related_reaction_flat_damage_addition"],
      sourceActionId: "lauma.burst.pale_hymn",
      status: "verified",
      target: "friendly_recipient",
      unit: "damage"
    },
    {
      characterId: "Lauma",
      id: "lauma.burst.pale_hymn.lunar_bloom_flat_damage_addition",
      kind: "scalar",
      label: "苍色祷歌 / 月绽放固定伤害增加值",
      ratioParameter: {
        reference: {
          groupId: "burst",
          id: "lunar-bloom-reaction-damage-increase",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 2.2224, talentLevel: 1 },
          { expectedValue: 4.00032, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "elementalMastery",
      semantic: "lunar_bloom_flat_damage_bonus",
      postCapActionEffectIds: ["lauma.constellation.2.twine_warnings_and_tales_from_the_north.lunar_bloom_flat_damage_addition"],
      sourceActionId: "lauma.burst.pale_hymn",
      status: "verified",
      target: "friendly_recipient",
      unit: "damage"
    },
    {
      characterId: "Lauma",
      id: laumaConstellationMetricIds.c1ThreadOfLifeHealing,
      includeHealingBonus: true,
      kind: "healing",
      label: "唇啊，为我纺出歌与吟哦 / 生之纺线单次治疗量（当前前台角色）",
      minimumSourceConstellation: 1,
      ratio: 5,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "当前前台角色处于生之纺线治疗的生效范围内" }
      ],
      scalingStat: "elementalMastery",
      sourceActionId: laumaConstellationMetricIds.c1ThreadOfLifeHealing,
      sourceHealingCapabilityId: "lauma.constellation.1.thread_of_life.on_field_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom,
      characterId: "Lauma",
      id: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom,
      kind: "damage",
      label: "我愿将这血与泪奉予月明 / 霜林圣域额外月绽放单次伤害",
      minimumSourceConstellation: 6,
      sourceActionId: laumaConstellationMetricIds.c6FrostgroveSanctuaryLunarBloom,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom,
      characterId: "Lauma",
      id: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom,
      kind: "damage",
      label: "我愿将这血与泪奉予月明 / 普通攻击转化月绽放单次伤害",
      minimumSourceConstellation: 6,
      sourceActionId: laumaConstellationMetricIds.c6NormalAttackConversionLunarBloom,
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "普通攻击首段与元素战技点按保留为已核验的低阶草伤动作。元素爆发苍色祷歌将来源最终元素精通乘爆发参数加入绽放系或月绽放的后置固定伤害区，C3会令该月绽放参数按13级读取；C2再为月绽放追加400%最终精通。C6两个新指标都只计算一次月绽放：霜林圣域额外攻击按185%最终精通且菈乌玛可在后台，普通攻击转化按150%最终精通且菈乌玛必须前台；均不混入原草伤，也不推导最多8次的总伤。月兆由真实队伍决定，只有满辉才应用C2的40%月绽放增伤、C6的25%擢升及固有天赋「奉向霜夜的明光」双暴；初辉不应用。「奉向甘泉的沐濯」只增强元素战技直接伤害，不进入这两个直接月绽放指标；月兆祝赐「千籁恩宠」仍进入月绽放基础伤害区。C1只计算队伍可触发月绽放时对真实前台角色的一次500%最终精通治疗，不模拟20秒持续、1.9秒间隔或完整循环。",
  label: laumaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: laumaConstellationProjection.talentLevelConstellationBonuses
}
