import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ineffaConstellationProjection, ineffaConstellations } from "./constellations.js"
import { ineffaDefinition } from "./definition.js"

export const ineffaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    ...ineffaConstellationProjection.capabilities,
    { id: "ineffa.kit.lunar_charged-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_charged"], requiredTeamReaction: "lunar", requiredTeamSpecialReactions: ["lunar_charged"], minimumSourceAscension: 1 },
    declareSkillCastCapability("ineffa", 6),
    { id: "ineffa.kit.retained-shield", label: "光流屏障护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    { id: "ineffa.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_charged"] },
    ...declareWeaponHitCapabilities(ineffaDefinition),
    declareHitCapability("ineffa.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
    { ...declareHitCapability("ineffa.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["electro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Ineffa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.348352, talentLevel: 1 },
            { expectedCoefficient: 0.688602, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "ineffa.normal.auto.first_hit",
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
      characterId: "Ineffa",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "frequency-overlimit-circuit-additional-lunar-charged-damage",
          id: "frequency-overlimit-circuit-additional-lunar-charged",
          snapshotChecks: [{ expectedCoefficient: 0.65, talentLevel: 1 }]
        }
      ],
      element: ineffaDefinition.element,
      evaluator: "declared_special_reaction",
      fieldPresence: "any",
      id: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "frequency-overlimit-circuit-additional-lunar-charged-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      specialReaction: { kind: "lunar_charged" },
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Ineffa",
      damageKind: "direct",
      damageParts: [{
        id: "punishment-edict-lunar-charged",
        scalingTerms: [{ fixedCoefficient: 3, minimumSourceConstellation: 2, stat: "attack" }]
      }],
      element: ineffaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "ineffa.constellation.2.punishment_edict.lunar_charged",
      kind: "damage",
      parameterReferences: [{
        groupId: "constellation2",
        id: "punishment-edict-lunar-charged-damage",
        path: [0],
        source: "raw"
      }],
      status: "verified",
      talentSlot: "passive",
      timeline: {
        damageEvents: [{
          at: 0,
          damagePartId: "punishment-edict-lunar-charged",
          id: "punishment-edict-lunar-charged",
          minimumSourceConstellation: 2,
          snapshot: "hit",
          specialReaction: { kind: "lunar_charged" }
        }],
        duration: 1
      }
    },
    {
      characterId: "Ineffa",
      damageKind: "direct",
      damageParts: [
        {
          id: "a-dawning-morn-for-you-lunar-charged",
          scalingTerms: [{ fixedCoefficient: 1.35, minimumSourceConstellation: 6, stat: "attack" }]
        }
      ],
      element: ineffaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "constellation6",
          id: "a-dawning-morn-for-you-lunar-charged-damage",
          path: [0],
          source: "raw"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-carrier-flow-composite-ready",
          label: "C6 载流复合状态下的月感电落雷已触发（3.5秒冷却就绪）",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "passive",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-carrier-flow-composite-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "a-dawning-morn-for-you-lunar-charged",
            id: "a-dawning-morn-for-you-lunar-charged",
            minimumSourceConstellation: 6,
            snapshot: "hit",
            specialReaction: { kind: "lunar_charged" }
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Ineffa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "cleaning-mode-carrier-frequency-skill-damage",
          id: "cleaning-mode-carrier-frequency-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.864, talentLevel: 1 },
            { expectedCoefficient: 1.5552, talentLevel: 10 }
          ]
        }
      ],
      element: ineffaDefinition.element,
      evaluator: "declared_direct",
      id: "ineffa.skill.cleaning_mode_carrier_frequency.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "cleaning-mode-carrier-frequency-skill-damage",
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
      characterId: "Ineffa",
      element: ineffaDefinition.element,
      id: "ineffa.skill.cleaning_mode_carrier_frequency.optical_flow_shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "optical-flow-shield-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "optical-flow-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Ineffa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "supreme-instruction-cyclonic-exterminator-initial-hit-damage",
          id: "supreme-instruction-cyclonic-exterminator-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 6.768, talentLevel: 1 },
            { expectedCoefficient: 12.1824, talentLevel: 10 }
          ]
        }
      ],
      element: ineffaDefinition.element,
      evaluator: "declared_direct",
      id: "ineffa.burst.supreme_instruction_cyclonic_exterminator.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "supreme-instruction-cyclonic-exterminator-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    ...ineffaConstellationProjection.actionEffects,
    {
      activation: "maximum_reachable",
      id: "ineffa.passive.moonsign_benediction.lunar_charged_base_damage_bonus",
      label: "月兆祝赐·象拟中继 · 月感电基础伤害加成",
      source: { characterId: "Ineffa", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_charged"] },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-charged-base-damage-bonus-maximum",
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
            id: "lunar-charged-base-damage-bonus-per-100-attack",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    {
      activation: "automatic",
      id: "ineffa.passive.total_phase_reconfiguration_protocol.elemental_mastery",
      label: "全相重构协议 · 施放元素爆发后按伊涅芙攻击力的6%提升元素精通",
      lifecycle: {
        kind: "any_of",
        alternatives: [
          {
            kind: "conditional",
            preparation: "qualified",
            retention: "retain_on_exit",
            trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
            applicability: { recipientSourceRelation: "source" },
            explanation: "沿用爆发后参数重构已准备的口径；伊涅芙本人退场后仍获得自身精通"
          },
          {
            kind: "conditional",
            preparation: "qualified",
            retention: "retain_on_exit",
            trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
            applicability: { recipientFieldPresence: "on_field", recipientSourceRelation: "not_source" },
            explanation: "除伊涅芙本人外，参数重构只提高配置中的真实当前场上角色精通，不提高其他后台成员"
          }
        ]
      },
      source: { characterId: "Ineffa", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      value: {
        kind: "source_final_attack",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "attack-to-elemental-mastery-ratio",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    }
  ],
  characterId: "Ineffa",
  constellations: ineffaConstellations,
  metrics: [
    {
      actionId: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
      characterId: "Ineffa",
      id: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
      kind: "damage",
      label: "频率超限回路 / 薇尔琪塔额外月感电伤害",
      sourceActionId: "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "ineffa.constellation.2.punishment_edict.lunar_charged",
      characterId: "Ineffa",
      id: "ineffa.constellation.2.punishment_edict.lunar_charged",
      kind: "damage",
      minimumSourceConstellation: 2,
      label: "辅助清理模块 / 惩戒敕谕单次月感电伤害",
      sourceActionId: "ineffa.constellation.2.punishment_edict.lunar_charged",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
      characterId: "Ineffa",
      id: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "献予你的明晨 / C6 载流复合状态下的月感电伤害（3.5秒冷却就绪）",
      sourceActionId: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "ineffa.skill.cleaning_mode_carrier_frequency.initial_hit",
      characterId: "Ineffa",
      id: "ineffa.skill.cleaning_mode_carrier_frequency.initial_hit",
      kind: "damage",
      label: "涤净模式·稳态载频 / 释放雷元素伤害",
      sourceActionId: "ineffa.skill.cleaning_mode_carrier_frequency.initial_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "ineffa.burst.supreme_instruction_cyclonic_exterminator.initial_hit",
      characterId: "Ineffa",
      id: "ineffa.burst.supreme_instruction_cyclonic_exterminator.initial_hit",
      kind: "damage",
      label: "至高律令·全域扫灭 / 释放雷元素伤害",
      sourceActionId: "ineffa.burst.supreme_instruction_cyclonic_exterminator.initial_hit",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Ineffa",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "optical-flow-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1386.6759, talentLevel: 1 },
          { expectedValue: 3050.9182, talentLevel: 10 }
        ]
      },
      id: "ineffa.skill.cleaning_mode_carrier_frequency.optical_flow_shield.initial_absorption",
      kind: "scalar",
      label: "净化模式·载波频率 / 光流护盾基础吸收量",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "optical-flow-shield-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 2.21184, talentLevel: 1 },
          { expectedValue: 3.981312, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "attack",
      sourceShieldCapabilityId: "ineffa.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "ineffa.skill.cleaning_mode_carrier_frequency.optical_flow_shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    }
  ],
  detail:
    "The primary metric is Frequency Overlimit Circuit's separate 65% final-Attack Lunar-Charged hit after Birgitta's nearby Thundercloud trigger has been fulfilled. It uses the dedicated Lunar-Charged coefficient and excludes ordinary damage bonus and defense. C2's independently approved Punishment Edict metric uses the reviewed constellation2[0] coefficient for 300% final Attack, after the Burst-hit mark has triggered; it is neither merged into the passive nor into ordinary Burst damage. C6 separately uses the reviewed constellation6[0] coefficient for exactly 135% final Attack after a nearby Thundercloud lightning burst, with its 3.5-second cooldown declared ready. Each constellation metric and event has its own cumulative gate. These independent events permit an explicitly configured teammate foreground without treating Ineffa as foreground. Ineffa's capped final-Attack-derived 14% base-damage bonus is team-wide; after Burst, A4 adds 6% of Ineffa's Attack as Elemental Mastery to Ineffa and the actual configured foreground only, never to other background members. C1's reachable post-shield state adds up to 50% team Lunar-Charged reaction damage bonus. The Skill and Burst release hits remain selectable ordinary Electro metrics. Optical Flow Shield remains a selectable support metric calculated as final Attack times skill[1] plus skill[2], before recipient Shield Strength; C2 adds the Burst preparation route without stacking shields, C3 raises Skill levels and C5 raises Burst levels. Thundercloud creation, trigger cadence beyond the declared single events, duration, energy, and rotations are not inferred.",
  label: ineffaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: ineffaConstellationProjection.talentLevelConstellationBonuses
}
