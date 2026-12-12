import {
  declareHitCapability,
  declareSkillCastCapability,
  declareWeaponHitCapabilities,
  type CombatEffectLifecycle
} from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { linneaConstellations, linneaConstellationProjection } from "./constellations.js"
import { linneaDefinition } from "./definition.js"
import { linneaConstellation4DefenseSnapshotEffectIds, linneaSkillActionIds } from "./effects.js"

const linneaA4RecipientLifecycle: CombatEffectLifecycle = {
  kind: "any_of",
  alternatives: [
    {
      kind: "conditional",
      preparation: "qualified",
      retention: "while_applicable",
      trigger: { event: "none", sourceFieldPresence: "any" },
      applicability: { onFieldMoonsign: true, recipientFieldPresence: "on_field" },
      explanation: "实际当前场上角色是月兆角色时，元素精通只给予该实际前台角色"
    },
    {
      kind: "conditional",
      preparation: "qualified",
      retention: "while_applicable",
      trigger: { event: "none", sourceFieldPresence: "any" },
      applicability: { onFieldMoonsign: false, recipientSourceRelation: "source" },
      explanation: "实际当前场上角色不是月兆角色时，元素精通只给予莉奈娅本人"
    }
  ]
}

export const linneaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "linnea.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 5 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "linnea.kit.weapon-healing-qualification", label: "绝境生存指南初始治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "linnea.kit.continuous-healing", label: "绝境生存指南持续治疗实际当前场上角色", kind: "healing",
      recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    { id: "linnea.kit.lunar_crystallize-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_crystallize"] },
    declareSkillCastCapability("linnea", 4),
    { id: "linnea.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_crystallize"] },
    ...declareWeaponHitCapabilities(linneaDefinition),
    declareHitCapability("linnea.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["geo"]),
    { ...declareHitCapability("linnea.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["geo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
    ...linneaConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "Linnea",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.589969, talentLevel: 1 },
            { expectedCoefficient: 1.166217, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "linnea.normal.auto.first_hit",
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
      characterId: "Linnea",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "lumi-enhanced-hammer-lunar-crystallize-damage",
          id: "lumi-enhanced-hammer-lunar-crystallize",
          snapshotChecks: [
            { expectedCoefficient: 1, talentLevel: 1 },
            { expectedCoefficient: 1.8, talentLevel: 10 }
          ]
        }
      ],
      element: linneaDefinition.element,
      evaluator: "declared_special_reaction",
      id: linneaSkillActionIds.enhancedHammer,
      kind: "damage",
      fieldPresence: "off_field",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lumi-enhanced-hammer-lunar-crystallize-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      specialReaction: { kind: "lunar_crystallize" },
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Linnea",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "lumi-million-ton-hammer-lunar-crystallize-damage",
          id: "lumi-million-ton-hammer-lunar-crystallize",
          snapshotChecks: [
            { expectedCoefficient: 4, talentLevel: 1 },
            { expectedCoefficient: 7.2, talentLevel: 10 }
          ]
        }
      ],
      element: linneaDefinition.element,
      evaluator: "declared_special_reaction",
      id: linneaSkillActionIds.millionTonHammer,
      kind: "damage",
      fieldPresence: "on_field",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lumi-million-ton-hammer-lunar-crystallize-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      specialReaction: { kind: "lunar_crystallize" },
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Linnea",
      element: linneaDefinition.element,
      id: "linnea.burst.desperate_survival_guide.healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "initial-healing-flat",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "initial-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "continuous-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "continuous-healing-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Linnea",
      element: linneaDefinition.element,
      id: "linnea.passive.field_observation_notes",
      kind: "support",
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Linnea",
      element: linneaDefinition.element,
      id: "linnea.passive.adventure_is_all_about_courage",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive2",
          id: "defense-to-elemental-mastery-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Linnea",
      element: linneaDefinition.element,
      id: "linnea.passive.moonsign_blessing.habitat_survey",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive3",
          id: "lunar-crystallize-base-damage-bonus-per-defense",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive3",
          id: "lunar-crystallize-base-damage-bonus-maximum",
          parameterIndex: 1,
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
      id: "linnea.passive.geo_resistance_reduction.base",
      label: "野外观察手记 · 岩元素抗性降低",
      source: { characterId: "Linnea", kind: "character", minimumSourceAscension: 1 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["geo"] },
      value: { kind: "fixed", value: 0.15 }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "linnea.passive.geo_resistance_reduction.full_moonsign",
      label: "野外观察手记 · 满辉额外岩元素抗性降低",
      source: { characterId: "Linnea", kind: "character", minimumSourceAscension: 1 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["geo"] },
      value: { kind: "fixed", value: 0.15 }
    },
    {
      activation: "automatic",
      id: "linnea.passive.defense_to_elemental_mastery",
      label: "万类博物图鉴 · 当前角色元素精通提升",
      lifecycle: linneaA4RecipientLifecycle,
      source: { characterId: "Linnea", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      value: {
        kind: "source_final_defense",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "defense-to-elemental-mastery-ratio",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
      }
    },
    {
      activation: "maximum_reachable",
      id: "linnea.passive.lunar_crystallize_base_damage_bonus",
      label: "月兆祝赐·栖地考察 · 月结晶基础伤害加成",
      source: { characterId: "Linnea", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_crystallize"] },
      value: {
        kind: "source_final_defense",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-crystallize-base-damage-bonus-maximum",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.01,
          parameter: {
            groupId: "passive3",
            id: "lunar-crystallize-base-damage-bonus-per-defense",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
      }
    },
    ...linneaConstellationProjection.actionEffects
  ],
  characterId: "Linnea",
  constellations: linneaConstellations,
  metrics: [
    {
      characterId: "Linnea",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "initial-healing-flat",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 770.3755, talentLevel: 1 },
          { expectedValue: 1694.9546, talentLevel: 10 }
        ]
      },
      id: "linnea.burst.initial_team_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "绝境生存指南 / 首次单人治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "initial-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1.6, talentLevel: 1 },
          { expectedValue: 2.88, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受治疗角色位于露米附近" }],
      scalingStat: "defense",
      sourceActionId: "linnea.burst.desperate_survival_guide.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Linnea",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "continuous-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 154.0751, talentLevel: 1 },
          { expectedValue: 338.9909, talentLevel: 10 }
        ]
      },
      id: "linnea.burst.continuous_healing_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "绝境生存指南 / 单次持续治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "continuous-healing-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.32, talentLevel: 1 },
          { expectedValue: 0.576, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "当前场上角色位于露米附近" }],
      scalingStat: "defense",
      sourceActionId: "linnea.burst.desperate_survival_guide.healing",
      sourceHealingCapabilityId: "linnea.kit.continuous-healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: linneaSkillActionIds.enhancedHammer,
      characterId: "Linnea",
      id: linneaSkillActionIds.enhancedHammer,
      kind: "damage",
      label: "对策·露米呀吼吼！/ 点按·露米加力重锤单次月结晶伤害（后台）",
      sourceActionId: linneaSkillActionIds.enhancedHammer,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: linneaSkillActionIds.millionTonHammer,
      characterId: "Linnea",
      id: linneaSkillActionIds.millionTonHammer,
      kind: "damage",
      label: "对策·露米呀吼吼！/ 连续点按·露米百万吨重锤月结晶爆发伤害（前台）",
      sourceActionId: linneaSkillActionIds.millionTonHammer,
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected profile keeps initial party healing and one continuous on-field healing tick, then exposes Lume's single-press Enhanced Hammer and consecutive-press Million-Ton Hammer as direct Lunar-Crystallize metrics. Both scale from final Defense through Moon's independent base coefficient, base-damage bonus, Elemental-Mastery and reaction-bonus stage, post-reaction fixed addition, CRIT, resistance, and elevation. The A4 Defense-to-Mastery allocation and capped 14% Lunar-Crystallize base-damage bonus remain automatic effects instead of standalone metrics. C1 Chronicle additions enter the post-reaction fixed-addition stage, C2 enters CRIT Damage, C4 enters final Defense, and Full-Moonsign C6 enters elevation. Ordinary damage bonus and defense multipliers do not apply; timing and rotations remain unmodeled.",
  label: linneaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: linneaConstellationProjection.talentLevelConstellationBonuses
}
