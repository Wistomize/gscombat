import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { bennettConstellationProjection, bennettConstellations } from "./constellations.js"
import { bennettDefinition } from "./definition.js"

export const BENNETT_BURST_FIELD_EFFECT_ID = "bennett.burst.field"
const fieldAttackHp = {
  kind: "recipient_hp_fraction", comparison: "above", threshold: 0.7, waivedAtSourceConstellation: 1,
  label: "受益角色当前生命值高于 70%（1 命解除）"
} as const

export const bennettCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "bennett.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    ...bennettConstellationProjection.capabilities,
    { id: "bennett.kit.self-aura", label: "美妙旅程领域为前台施加火附着", kind: "self_aura", elements: ["pyro"], recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    { id: "bennett.kit.healing", label: "领域治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("bennett", 6),
    { ...declareSkillCastCapability("bennett", 6, {"cooldownMultiplier":0.8}), id: "bennett.kit.passive-skill-cooldown", minimumSourceAscension: 1 },
    ...declareWeaponHitCapabilities(bennettDefinition),
    declareHitCapability("bennett.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Bennett",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "initial-hit-multiplier",
          id: "initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.328, talentLevel: 1 },
            { expectedCoefficient: 4.1904, talentLevel: 10 }
          ]
        }
      ],
      element: bennettDefinition.element,
      evaluator: "declared_direct",
      id: "bennett.burst.initial_hit",
      preparationAtSnapshot: { energyNotFull: false },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "initial-hit-multiplier",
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
      characterId: "Bennett",
      element: bennettDefinition.element,
      id: BENNETT_BURST_FIELD_EFFECT_ID,
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "attack-bonus-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Bennett",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "passion-overload-press-damage",
          id: "passion-overload-press",
          snapshotChecks: [
            { expectedCoefficient: 1.376, talentLevel: 1 },
            { expectedCoefficient: 2.4768, talentLevel: 10 }
          ]
        }
      ],
      element: bennettDefinition.element,
      evaluator: "declared_direct",
      id: "bennett.skill.passion_overload.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "passion-overload-press-damage",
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
      characterId: "Bennett",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "passion-overload-hold-level-one-first-hit-damage",
          id: "passion-overload-hold-level-one-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.84, talentLevel: 1 },
            { expectedCoefficient: 1.512, talentLevel: 10 }
          ]
        }
      ],
      element: bennettDefinition.element,
      evaluator: "declared_direct",
      id: "bennett.skill.passion_overload.hold_level_one.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "passion-overload-hold-level-one-first-hit-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Bennett",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.44548, talentLevel: 1 },
            { expectedCoefficient: 0.8806, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "bennett.normal.auto.first_hit",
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
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "normal-attack-first-hit",
            elementalApplication: {
              activation: "while_element_overridden",
              icd: { groupId: "bennett.normal", kind: "standard" }
            },
            elementOverrideTarget: "normal_attack",
            id: "normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "active",
      id: "bennett.burst.field.attack_bonus",
      recipientHpRequirement: fieldAttackHp,
      requiresRecipientOnField: true,
      recipientSnapshotStat: "attack",
      label: "美妙旅程 · 领域基础加攻",
      requiredActiveEffectIds: [BENNETT_BURST_FIELD_EFFECT_ID],
      source: { characterId: "Bennett", kind: "character" },
      target: "flatAttack",
      value: {
        kind: "source_base_attack",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "burst",
            id: "attack-bonus-ratio",
            parameterIndex: 3,
            source: "talent",
            talentSlot: "burst"
          }
        }
      }
    },
    ...bennettConstellationProjection.actionEffects
  ],
  characterId: "Bennett",
  constellations: bennettConstellations,
  effects: (["normal_attack", "charged_attack", "plunging_attack"] as const).map(target => ({
      ...(target === "normal_attack" ? {} : { activation: "automatic" as const }),
      durationChecks: [
        { expectedCoefficient: 12, talentLevel: 1 },
        { expectedCoefficient: 12, talentLevel: 10 }
      ],
      durationParameter: {
        groupId: "burst",
        id: "inspiration-field-duration",
        parameterIndex: 4,
        source: "talent",
        talentSlot: "burst"
      },
      eligibleWeaponTypes: ["claymore", "polearm", "sword"],
      element: "pyro",
      id: target === "normal_attack" ? "bennett.constellation.6.pyro_infusion" :
        `bennett.constellation.6.pyro_infusion.${target}`,
      label: `美妙旅程领域内 · C6 ${target === "normal_attack" ? "普通攻击" : target === "charged_attack" ? "重击" : "下落攻击"}火元素附魔`,
      minimumSourceConstellation: 6,
      requiredActiveEffectIds: ["bennett.burst.field"],
      sourceCharacterId: "Bennett",
      target
  })),
  metrics: [
    {
      characterId: "Bennett",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 577.3388, talentLevel: 1 },
          { expectedValue: 1270.2417, talentLevel: 10 }
        ]
      },
      id: "bennett.burst.field.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "美妙旅程 / 单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.06, talentLevel: 1 },
          { expectedValue: 0.108, talentLevel: 10 }
        ]
      },
      sourceHealingCapabilityId: "bennett.kit.healing",
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色位于美妙旅程领域内" },
        {
          comparison: "at_most",
          kind: "recipient_hp_fraction",
          label: "受治疗角色当前生命值不高于 70%",
          threshold: 0.7
        }
      ],
      scalingStat: "hp",
      sourceActionId: "bennett.burst.field",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      affectedStat: "attack_flat",
      characterId: "Bennett",
      id: "bennett.burst.field.attack_buff",
      kind: "stat_buff",
      label: "美妙旅程 / 领域加攻值",
      ratioConstellationBonuses: [{ minimumConstellation: 1, value: 0.2 }],
      ratioParameter: {
        reference: {
          groupId: "burst",
          id: "attack-bonus-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.56, talentLevel: 1 },
          { expectedValue: 1.008, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受益角色位于美妙旅程领域内" },
        fieldAttackHp,
        { kind: "recipient_on_field", label: "领域加攻仅给予当前场上角色" }
      ],
      scalingStat: "base_attack",
      sourceActionId: "bennett.burst.field",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  scenarioEffectOptions: [
    {
      id: BENNETT_BURST_FIELD_EFFECT_ID,
      label: "班尼特领域"
    }
  ],
  detail:
    "The burst initial hit, one Passion Overload press hit, and a Level-one hold first hit are verified as baseline direct actions. One uninfused normal first hit is separately verified as baseline Physical damage. Long-press later hits and explosions remain unmodeled. C2's self-only 30% Energy Recharge below 70% HP is an explicit current-action snapshot; it is intentionally not inferred from a health timeline. The metric profile verifies Inspiration Field's one-tick healing and flat attack contribution, including source C1 and C5 changes plus selected-recipient eligibility. C6's selected field supplies Pyro infusion to explicitly infusible melee normal, charged and plunging events only for the actual foreground recipient; overlapping infusions are rejected without guessing priority. The separate 15% Pyro bonus uses its reviewed foreground/stat-capture eligibility. This adds no public action metrics.",
  label: bennettDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: bennettConstellationProjection.talentLevelConstellationBonuses
}
