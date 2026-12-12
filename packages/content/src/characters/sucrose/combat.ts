import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { sucroseConstellations } from "./constellations.js"
import { sucroseDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(sucroseConstellations)

export const sucroseCombatCoverage: CharacterCombatCoverage = {
  constellations: sucroseConstellations,
  capabilities: [
    { id: "sucrose.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("sucrose", 1),
    ...constellationExecution.capabilities,
    ...declareWeaponHitCapabilities(sucroseDefinition),
    declareHitCapability("sucrose.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Sucrose",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "astable-anemohypostasis-creation-6308-damage",
          id: "astable-anemohypostasis-creation-6308",
          snapshotChecks: [
            { expectedCoefficient: 2.112, talentLevel: 1 },
            { expectedCoefficient: 3.8016, talentLevel: 10 }
          ]
        }
      ],
      element: sucroseDefinition.element,
      evaluator: "declared_direct",
      id: "sucrose.skill.astable_anemohypostasis_creation_6308",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "astable-anemohypostasis-creation-6308-damage",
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
      characterId: "Sucrose",
      damageKind: "transformative",
      element: "pyro",
      evaluator: "declared_transformative",
      id: "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl",
      kind: "damage",
      status: "verified",
      talentSlot: "skill",
      transformativeReaction: { damageElement: "pyro", kind: "swirl" }
    },
    {
      characterId: "Sucrose",
      damageKind: "transformative",
      element: "cryo",
      evaluator: "declared_transformative",
      id: "sucrose.skill.astable_anemohypostasis_creation_6308.single_cryo_swirl",
      kind: "damage",
      status: "verified",
      talentSlot: "skill",
      transformativeReaction: { damageElement: "cryo", kind: "swirl" }
    },
    {
      characterId: "Sucrose",
      element: sucroseDefinition.element,
      id: "sucrose.passive.catalyst_conversion.elemental_mastery_share",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "catalyst-conversion-elemental-mastery-share",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Sucrose",
      element: sucroseDefinition.element,
      id: "sucrose.passive.mollis_favonius.elemental_mastery_share",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive2",
          id: "mollis-favonius-elemental-mastery-share",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "sucrose.locked_passive.seven_cycle_theory.small_spirit.party_damage_bonus",
      label: "魔女的前夜礼·七循之理 · 小型风灵召唤后全队伤害提升",
      source: { characterId: "Sucrose", kind: "character" },
      target: "damageBonus",
      targetFilter: { talentSlots: ["normal", "skill", "burst"] },
      value: { kind: "fixed", value: 0.057143 }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "sucrose.locked_passive.seven_cycle_theory.large_spirit.hexerei_damage_bonus",
      label: "魔女的前夜礼·七循之理 · 大型风灵召唤后魔导角色伤害提升",
      source: { characterId: "Sucrose", kind: "character" },
      target: "damageBonus",
      targetFilter: { recipientHexereiRequired: true, talentSlots: ["normal", "skill", "burst"] },
      value: { kind: "fixed", value: 0.071429 }
    },
    {
      activation: "maximum_reachable",
      id: "sucrose.passive.catalyst_conversion.elemental_mastery_share",
      label: "触媒转换 · 对应元素队友元素精通提升",
      source: { characterId: "Sucrose", kind: "character", minimumSourceAscension: 1 },
      target: "elementalMastery",
      targetFilter: {
        recipientNativeElements: ["pyro", "hydro", "electro", "cryo"],
        recipientSourceRelation: "not_source"
      },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive1",
          id: "catalyst-conversion-elemental-mastery-share",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "sucrose.passive.mollis_favonius.elemental_mastery_share",
      label: "小小的慧风 · 队友元素精通提升",
      source: { characterId: "Sucrose", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 0.2 } }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Sucrose",
  metrics: [
    {
      actionId: "sucrose.skill.astable_anemohypostasis_creation_6308.single_cryo_swirl",
      characterId: "Sucrose",
      id: "sucrose.skill.astable_anemohypostasis_creation_6308.single_cryo_swirl",
      kind: "damage",
      label: "风灵作成·陆叁零捌 / 单次冰元素扩散",
      sourceActionId: "sucrose.skill.astable_anemohypostasis_creation_6308.single_cryo_swirl",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl",
      characterId: "Sucrose",
      id: "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl",
      kind: "damage",
      label: "风灵作成·陆叁零捌 / 单次火元素扩散",
      sourceActionId: "sucrose.skill.astable_anemohypostasis_creation_6308.single_pyro_swirl",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Sucrose",
      flatParameter: {
        reference: {
          groupId: "passive1",
          id: "catalyst-conversion-elemental-mastery-share",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        snapshotChecks: [{ expectedValue: 50, talentLevel: 1 }]
      },
      id: "sucrose.passive.catalyst_conversion.elemental_mastery_share",
      kind: "scalar",
      label: "触媒转换 / 对应元素队友元素精通提升",
      minimumSourceAscension: 1,
      recipientRequirements: [{ kind: "recipient_source_relation", relation: "not_source", label: "仅限砂糖以外的队友" }],
      sourceEffectRequirement: { effectIds: ["sucrose.passive.catalyst_conversion.elemental_mastery_share"], label: "受益者为火、水、雷或冰元素角色" },
      semantic: "elemental_mastery_buff",
      sourceActionId: "sucrose.passive.catalyst_conversion.elemental_mastery_share",
      status: "verified",
      target: "friendly_recipient",
      unit: "elemental_mastery"
    },
    {
      characterId: "Sucrose",
      id: "sucrose.passive.mollis_favonius.elemental_mastery_share",
      kind: "scalar",
      label: "小小的慧风 / 队友元素精通提升",
      ratioParameter: {
        reference: {
          groupId: "passive2",
          id: "mollis-favonius-elemental-mastery-share",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        snapshotChecks: [{ expectedValue: 0.2, talentLevel: 1 }]
      },
      minimumSourceAscension: 4,
      recipientRequirements: [{ kind: "recipient_source_relation", relation: "not_source", label: "仅限砂糖以外的队友" }],
      scalingStat: "elementalMastery",
      semantic: "elemental_mastery_buff",
      sourceActionId: "sucrose.passive.mollis_favonius.elemental_mastery_share",
      status: "verified",
      target: "friendly_recipient",
      unit: "elemental_mastery"
    }
  ],
  detail:
    "保留触媒转换和小小的慧风两项精通辅助，以及风灵作成·陆叁零捌触发的单次火/冰元素扩散。双魔导时，七循之理的小型风灵提供全队5.7143%增伤，大型风灵另给魔导受益者7.1429%；两者只适用于普攻、重击、下落、E和Q，前后台均可受益，不加给独立伤害。C6仍使用显式元素转化选择，普通扩散不吃这些普通增伤；不推演持续时间、敌人附着历史或完整循环。",
  label: sucroseDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
