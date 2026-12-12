import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { yanfeiConstellations, yanfeiShieldCapabilityId, yanfeiShieldMetricId } from "./constellations.js"
import { yanfeiDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(yanfeiConstellations)

export const yanfeiCombatCoverage: CharacterCombatCoverage = {
  constellations: yanfeiConstellations,
  capabilities: [
    { id: "yanfei.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("yanfei", 1),
    ...declareWeaponHitCapabilities(yanfeiDefinition),
    declareHitCapability("yanfei.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
    ...constellationExecution.capabilities
  ],
  actions: [
    {
      characterId: "Yanfei", element: "pyro", id: yanfeiShieldMetricId,
      kind: "support", status: "verified", talentSlot: "burst"
    },
    {
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "signed-edict-damage",
          id: "signed-edict",
          snapshotChecks: [
            { expectedCoefficient: 1.696, talentLevel: 1 },
            { expectedCoefficient: 3.0528, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.skill.signed_edict",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "signed-edict-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      attackKind: "charged",
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-three-scarlet-seals-damage",
          id: "charged-attack-three-scarlet-seals",
          snapshotChecks: [
            { expectedCoefficient: 1.502332, talentLevel: 1 },
            { expectedCoefficient: 2.446912, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-three-scarlet-seals-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      attackKind: "charged",
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-three-scarlet-seals-damage",
          id: "charged-attack-three-scarlet-seals",
          snapshotChecks: [
            { expectedCoefficient: 1.502332, talentLevel: 1 },
            { expectedCoefficient: 2.446912, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-three-scarlet-seals-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      attackKind: "charged",
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-four-scarlet-seals-damage",
          id: "charged-attack-four-scarlet-seals",
          snapshotChecks: [
            { expectedCoefficient: 1.675678, talentLevel: 1 },
            { expectedCoefficient: 2.729248, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-four-scarlet-seals-damage",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-four-scarlet-seals-current",
          label: "C6 是额外条款 / 当前重击消耗四枚丹火印",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-four-scarlet-seals-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "charged-attack-four-scarlet-seals",
            id: "charged-attack-four-scarlet-seals",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      attackKind: "charged",
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-four-scarlet-seals-damage",
          id: "charged-attack-four-scarlet-seals",
          snapshotChecks: [
            { expectedCoefficient: 1.675678, talentLevel: 1 },
            { expectedCoefficient: 2.729248, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-four-scarlet-seals-damage",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-four-scarlet-seals-current",
          label: "C6 是额外条款 / 当前重击消耗四枚丹火印",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-four-scarlet-seals-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "charged-attack-four-scarlet-seals",
            id: "charged-attack-four-scarlet-seals",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Yanfei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "done-deal-skill-damage",
          id: "done-deal-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 1.824, talentLevel: 1 },
            { expectedCoefficient: 3.2832, talentLevel: 10 }
          ]
        }
      ],
      element: yanfeiDefinition.element,
      evaluator: "declared_direct",
      id: "yanfei.burst.done_deal.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "done-deal-skill-damage",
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
    {
      activation: "automatic",
      id: "yanfei.passive.proviso.three_scarlet_seals.pyro_damage_bonus",
      label: "固有天赋 · 关联条款（消耗三枚丹火印，火元素伤害加成15%）",
      source: { characterId: "Yanfei", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
          "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt"
        ],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.15 }
    },
    {
      activation: "automatic",
      id: "yanfei.passive.proviso.four_scarlet_seals.pyro_damage_bonus",
      label: "固有天赋 · 关联条款（消耗四枚丹火印，火元素伤害加成20%）",
      source: { characterId: "Yanfei", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
          "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt"
        ],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter",
        multiplier: 4,
        parameter: {
          groupId: "passive1",
          id: "proviso-pyro-damage-bonus-per-scarlet-seal",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "automatic",
      id: "yanfei.passive.blazing_eye.three_scarlet_seals.crit_triggered_charged_attack",
      label: "固有天赋 · 法兽灼眼（三枚丹火印重击暴击触发，80%攻击力火元素重击伤害）",
      source: { characterId: "Yanfei", kind: "character", minimumSourceAscension: 4 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
          "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt"
        ],
        attackKinds: ["charged"],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        attackKind: "charged",
        canCrit: true,
        coefficient: { kind: "fixed", value: 0.8 },
        element: "pyro",
        expectedTriggerProbability: {
          kind: "action_final_crit_rate",
          triggeringEventId: "charged-attack-three-scarlet-seals"
        },
        inheritedActionEffectIds: ["yanfei.passive.proviso.three_scarlet_seals.pyro_damage_bonus"],
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "normal"
      }
    },
    {
      activation: "automatic",
      id: "yanfei.passive.blazing_eye.four_scarlet_seals.crit_triggered_charged_attack",
      label: "固有天赋 · 法兽灼眼（四枚丹火印重击暴击触发，80%攻击力火元素重击伤害）",
      source: { characterId: "Yanfei", kind: "character", minimumSourceAscension: 4 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
          "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt"
        ],
        attackKinds: ["charged"],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        attackKind: "charged",
        canCrit: true,
        coefficient: { kind: "fixed", value: 0.8 },
        element: "pyro",
        expectedTriggerProbability: {
          kind: "action_final_crit_rate",
          triggeringEventId: "charged-attack-four-scarlet-seals"
        },
        inheritedActionEffectIds: ["yanfei.passive.proviso.four_scarlet_seals.pyro_damage_bonus"],
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "normal"
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Yanfei",
  metrics: [
    {
      characterId: "Yanfei", id: yanfeiShieldMetricId, kind: "scalar",
      label: "丹书金铁 / C4 初始护盾吸收量（对火伤吸收量为此值的250%）",
      minimumSourceConstellation: 4, ratio: 0.45, scalingStat: "hp", semantic: "shield",
      recipientRequirements: [{ kind: "recipient_on_field", label: "丹书金铁护盾保护本次真实前台角色" }],
      sourceActionId: yanfeiShieldMetricId, sourceShieldCapabilityId: yanfeiShieldCapabilityId,
      status: "verified", target: "friendly_recipient", unit: "hp"
    },
    {
      actionId: "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
      characterId: "Yanfei",
      id: "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
      kind: "damage",
      label: "火漆制印 / 三枚丹火印重击·水底蒸发",
      sourceActionId: "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt",
      characterId: "Yanfei",
      id: "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt",
      kind: "damage",
      label: "火漆制印 / 三枚丹火印重击·冰底融化",
      sourceActionId: "yanfei.normal.charged_attack.three_scarlet_seals.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
      characterId: "Yanfei",
      id: "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "是额外条款 / 四枚丹火印重击·水底蒸发",
      sourceActionId: "yanfei.constellation.6.charged_attack.four_scarlet_seals.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt",
      characterId: "Yanfei",
      id: "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "是额外条款 / 四枚丹火印重击·冰底融化",
      sourceActionId: "yanfei.constellation.6.charged_attack.four_scarlet_seals.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "伤害保留三枚丹火印重击及C6四枚丹火印重击，分别读取auto[6]/auto[7]；E和Q初始伤害仍为底层动作。突破一消耗三/四枚丹火印分别提供15%/20%火伤，突破四重击暴击触发独立80%攻击火元素重击伤害，概率使用封顶100%的有效暴击率，追加段不继承蒸发/融化。C2低敌血20%重击暴击率仍需选择，C3/C5累计E/Q加级。C4新增独立初始护盾：烟绯最终生命×45%×受盾者适用护盾强效，保护真实前台；显示通用盾量并注明对火伤为此值的250%，不增承伤元素输入，不合计15秒或刷新。C1体力/抗打断不折算数值，零至两枚丹火印变体和完整循环不在本批范围。",
  label: yanfeiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: [...constellationExecution.talentLevelConstellationBonuses]
}
