import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { noelleDefinition } from "./definition.js"
import { noelleConstellations, noelleConstellationProjection } from "./constellations.js"

export const noelleCombatCoverage: CharacterCombatCoverage = {
  constellations: noelleConstellations,
  actionEffects: noelleConstellationProjection.actionEffects,
  capabilities: [
    { id: "noelle.kit.healing", label: "护心铠期间本人前台普攻/重击治疗全队", kind: "healing", recipient: "party",
      sourceFieldPresence: "on_field", sustained: false,
      triggerCapability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["normal", "charged"] } },
    declareSkillCastCapability("noelle", 4),
    { id: "noelle.kit.retained-shield", label: "护心铠护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(noelleDefinition),
    declareHitCapability("noelle.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "Noelle",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "breastplate-damage",
          id: "breastplate",
          snapshotChecks: [
            { expectedCoefficient: 1.2, talentLevel: 1 },
            { expectedCoefficient: 2.16, talentLevel: 10 }
          ]
        }
      ],
      element: noelleDefinition.element,
      evaluator: "declared_direct",
      id: "noelle.skill.breastplate",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "breastplate-damage",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Noelle",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sweeping-time-initial-swing-damage",
          id: "sweeping-time-initial-swing",
          snapshotChecks: [
            { expectedCoefficient: 0.672, talentLevel: 1 },
            { expectedCoefficient: 1.2096, talentLevel: 10 }
          ]
        }
      ],
      element: noelleDefinition.element,
      evaluator: "declared_direct",
      id: "noelle.burst.sweeping_time.initial_swing",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "sweeping-time-initial-swing-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Noelle",
      damageKind: "direct",
      damageParts: [
        {
          id: "sweeping-time-normal-hit-one",
          scalingTerms: [
            {
              coefficientParameterId: "sweeping-time-normal-hit-one-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.7912, talentLevel: 1 },
                { expectedCoefficient: 1.564, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierParameterId: "sweeping-time-defense-to-attack-ratio",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.4, talentLevel: 1 },
                { expectedCoefficient: 0.72, talentLevel: 10 }
              ],
              coefficientParameterId: "sweeping-time-normal-hit-one-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.7912, talentLevel: 1 },
                { expectedCoefficient: 1.564, talentLevel: 10 }
              ],
              stat: "defense"
            },
            {
              coefficientMultiplierScenarioParameterId: "c6-additional-defense-to-attack-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              coefficientParameterId: "sweeping-time-normal-hit-one-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.7912, talentLevel: 1 },
                { expectedCoefficient: 1.564, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        },
        {
          id: "sweeping-time-normal-hit-two",
          scalingTerms: [
            {
              coefficientParameterId: "sweeping-time-normal-hit-two-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.73358, talentLevel: 1 },
                { expectedCoefficient: 1.4501, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierParameterId: "sweeping-time-defense-to-attack-ratio",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.4, talentLevel: 1 },
                { expectedCoefficient: 0.72, talentLevel: 10 }
              ],
              coefficientParameterId: "sweeping-time-normal-hit-two-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.73358, talentLevel: 1 },
                { expectedCoefficient: 1.4501, talentLevel: 10 }
              ],
              stat: "defense"
            },
            {
              coefficientMultiplierScenarioParameterId: "c6-additional-defense-to-attack-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              coefficientParameterId: "sweeping-time-normal-hit-two-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.73358, talentLevel: 1 },
                { expectedCoefficient: 1.4501, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        },
        {
          id: "sweeping-time-normal-hit-three",
          scalingTerms: [
            {
              coefficientParameterId: "sweeping-time-normal-hit-three-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.86258, talentLevel: 1 },
                { expectedCoefficient: 1.7051, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierParameterId: "sweeping-time-defense-to-attack-ratio",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.4, talentLevel: 1 },
                { expectedCoefficient: 0.72, talentLevel: 10 }
              ],
              coefficientParameterId: "sweeping-time-normal-hit-three-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.86258, talentLevel: 1 },
                { expectedCoefficient: 1.7051, talentLevel: 10 }
              ],
              stat: "defense"
            },
            {
              coefficientMultiplierScenarioParameterId: "c6-additional-defense-to-attack-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              coefficientParameterId: "sweeping-time-normal-hit-three-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.86258, talentLevel: 1 },
                { expectedCoefficient: 1.7051, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        },
        {
          id: "sweeping-time-normal-hit-four",
          scalingTerms: [
            {
              coefficientParameterId: "sweeping-time-normal-hit-four-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.13434, talentLevel: 1 },
                { expectedCoefficient: 2.2423, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierParameterId: "sweeping-time-defense-to-attack-ratio",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.4, talentLevel: 1 },
                { expectedCoefficient: 0.72, talentLevel: 10 }
              ],
              coefficientParameterId: "sweeping-time-normal-hit-four-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.13434, talentLevel: 1 },
                { expectedCoefficient: 2.2423, talentLevel: 10 }
              ],
              stat: "defense"
            },
            {
              coefficientMultiplierScenarioParameterId: "c6-additional-defense-to-attack-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              coefficientParameterId: "sweeping-time-normal-hit-four-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.13434, talentLevel: 1 },
                { expectedCoefficient: 2.2423, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        }
      ],
      element: noelleDefinition.element,
      evaluator: "declared_direct",
      id: "noelle.burst.sweeping_time.normal_attack_combo",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "sweeping-time-normal-hit-one-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "sweeping-time-normal-hit-two-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "sweeping-time-normal-hit-three-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "sweeping-time-normal-hit-four-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "burst",
          id: "sweeping-time-defense-to-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 0,
          id: "c6-additional-defense-to-attack-percent",
          label: "C6 大扫除额外防御力转攻击力百分比",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 50, maximumValue: 50, minimumSourceConstellation: 6, minimumValue: 50 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          { at: 0, damagePartId: "sweeping-time-normal-hit-one", id: "sweeping-time-normal-hit-one", snapshot: "cast" },
          { at: 0, damagePartId: "sweeping-time-normal-hit-two", id: "sweeping-time-normal-hit-two", snapshot: "cast" },
          { at: 0, damagePartId: "sweeping-time-normal-hit-three", id: "sweeping-time-normal-hit-three", snapshot: "cast" },
          { at: 0, damagePartId: "sweeping-time-normal-hit-four", id: "sweeping-time-normal-hit-four", snapshot: "cast" }
        ],
        duration: 1
      }
    },
    {
      characterId: "Noelle",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.7912, talentLevel: 1 },
            { expectedCoefficient: 1.564, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "noelle.normal.auto.first_hit",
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
      characterId: "Noelle",
      element: noelleDefinition.element,
      id: "noelle.skill.breastplate.support",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "breastplate-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "breastplate-healing-trigger-probability",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "breastplate-shield-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "breastplate-shield-flat",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "breastplate-healing-flat",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  characterId: "Noelle",
  metrics: [
    {
      actionId: "noelle.burst.sweeping_time.normal_attack_combo",
      characterId: "Noelle",
      id: "noelle.burst.sweeping_time.normal_attack_combo",
      kind: "damage",
      label: "大扫除 / 四段普通攻击（C6额外防御力转攻击自动生效）",
      sourceActionId: "noelle.burst.sweeping_time.normal_attack_combo",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Noelle",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "breastplate-shield-flat",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 769.7851, talentLevel: 1 },
          { expectedValue: 1693.6555, talentLevel: 10 }
        ]
      },
      id: "noelle.skill.breastplate.initial_absorption",
      kind: "scalar",
      label: "护心铠 / 初始基础吸收量（未乘岩盾150%吸收效率）",
      sourceShieldCapabilityId: "noelle.kit.retained-shield",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "breastplate-shield-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1.6, talentLevel: 1 },
          { expectedValue: 2.88, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "defense",
      semantic: "shield",
      sourceActionId: "noelle.skill.breastplate.support",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      characterId: "Noelle",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "breastplate-healing-flat",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 102.71802, talentLevel: 1 },
          { expectedValue: 225.99677, talentLevel: 10 }
        ]
      },
      id: "noelle.skill.breastplate.heal",
      sourceHealingCapabilityId: "noelle.kit.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "护心铠 / 成功触发时单次治疗量（前台，E/Q已准备）",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "breastplate-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.2128, talentLevel: 1 },
          { expectedValue: 0.38304, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "defense",
      sourceActionId: "noelle.skill.breastplate.support",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Noelle",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "breastplate-healing-trigger-probability",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.5, talentLevel: 1 },
          { expectedValue: 0.59, talentLevel: 10 }
        ]
      },
      id: "noelle.skill.breastplate.healing_trigger_probability",
      sourceHealingCapabilityId: "noelle.kit.healing",
      flatConstellationOverrides: [{ label: "支援就交给我吧 · C1 E/Q同时开启，治疗概率替换为100%",
        minimumSourceConstellation: 1, value: 1 }],
      kind: "scalar",
      label: "护心铠 / 治疗触发概率（前台，E/Q已准备）",
      recipientRequirements: [],
      semantic: "trigger_probability",
      sourceActionId: "noelle.skill.breastplate.support",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "Breastplate hit is DEF × skill[5]; its initial base shield is DEF × skill[0] + skill[6], before Geo shield's 150% absorption efficiency. Healing and its probability assume E/Q prepared and Noelle actually on-field attacking; one successful heal is DEF × skill[1] + skill[7] with healing bonuses, never multiplied by probability. C0 probability reads skill[2]; C1+ replaces it with 100%. C3/C5 talent upgrades accumulate. C2 adds 15% Damage Bonus to charged attacks only, not the selected four normals. Sweeping Time's four normals preserve the existing burst DEF conversion and C6 additional 50% DEF term. By user decision C4 independent shield-expiry damage, A1 emergency shield and A4 hit-dependent cooldown reduction remain unmodeled; no attack-frequency or rotation assumptions are added.",
  label: noelleDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: noelleConstellationProjection.talentLevelConstellationBonuses
}
