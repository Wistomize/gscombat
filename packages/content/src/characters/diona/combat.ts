import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { dionaConstellations } from "./constellations.js"
import { dionaDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(dionaConstellations)

export const dionaCombatCoverage: CharacterCombatCoverage = {
  constellations: dionaConstellations,
  capabilities: [
    { id: "diona.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "diona.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 4 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "diona.kit.self-aura", label: "猫爪护盾生成及切换时给当前角色短暂冰附着", kind: "self_aura", elements: ["cryo"], recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    { id: "diona.kit.healing", label: "元素爆发领域治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("diona", 3),
    { id: "diona.kit.retained-shield", label: "猫爪护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(dionaDefinition),
    declareHitCapability("diona.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Diona",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "icy-paws-paw-damage",
          id: "icy-paws-paw-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.4192, talentLevel: 1 },
            { expectedCoefficient: 0.75456, talentLevel: 10 }
          ]
        }
      ],
      element: dionaDefinition.element,
      evaluator: "declared_direct",
      id: "diona.skill.icy_paws.paw_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "icy-paws-paw-damage",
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
      characterId: "Diona",
      element: dionaDefinition.element,
      id: "diona.skill.icy_paws.press_shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "icy-paws-point-press-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "icy-paws-point-press-shield-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Diona",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "signature-mix-skill-damage",
          id: "signature-mix-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.8, talentLevel: 1 },
            { expectedCoefficient: 1.44, talentLevel: 10 }
          ]
        }
      ],
      element: dionaDefinition.element,
      evaluator: "declared_direct",
      id: "diona.burst.signature_mix.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "signature-mix-skill-damage",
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
      characterId: "Diona",
      element: dionaDefinition.element,
      id: "diona.burst.signature_mix.heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "signature-mix-healing-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "signature-mix-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: constellationExecution.actionEffects,
  characterId: "Diona",
  metrics: [
    {
      characterId: "Diona",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "icy-paws-point-press-shield-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 692.8066, talentLevel: 1 },
          { expectedValue: 1524.29, talentLevel: 10 }
        ]
      },
      id: "diona.skill.icy_paws.press.base_absorption",
      kind: "scalar",
      shieldAbsorptionMultipliers: [
        { label: "猫爪冰摇 · C2 猫爪冻冻整体伤害吸收量提高15%", minimumSourceConstellation: 2, value: 1.15 }
      ],
      label: "猫爪冻冻 / 点按基础护盾吸收量（非冰元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "icy-paws-point-press-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.072, talentLevel: 1 },
          { expectedValue: 0.1296, talentLevel: 10 }
        ]
      },
      scalingStat: "hp",
      sourceShieldCapabilityId: "diona.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "diona.skill.icy_paws.press_shield",
      status: "verified",
      recipientRequirements: [],
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      characterId: "Diona",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "signature-mix-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 513.19006, talentLevel: 1 },
          { expectedValue: 1129.1038, talentLevel: 10 }
        ]
      },
      id: "diona.burst.signature_mix.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "最烈特调 / 领域单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "signature-mix-healing-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.05336, talentLevel: 1 },
          { expectedValue: 0.096048, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceActionId: "diona.burst.signature_mix.heal_tick",
      sourceHealingCapabilityId: "diona.kit.healing",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "The selected support metrics calculate one point-press Icy Paws shield and one Signature Mix field healing tick. The non-Cryo shield starts from max HP × skill[1] plus skill[2]; C2 multiplies that entire base absorption by 1.15 before recipient Shield Strength, and C5 adds three Skill levels. Healing uses max HP × burst[2] plus burst[3], followed by source Healing Bonus and recipient Incoming Healing Bonus; C3 adds three Burst levels. The field is treated as prepared for the selected healing tick, while the healing capability still requires its recipient to be the real foreground character. At C6, that foreground character gains 30% Incoming Healing Bonus at or below 50% HP, or 200 Elemental Mastery above 50% HP; the shared foreground HP state defaults to full HP. C6's automatic 25% Max-HP increase participates in both support source panels. Its Radiance states expose 40% Superconduct/Stellar-Superconduct or Cryo-Swirl/Stellar-Swirl reaction bonuses. The selected shield excludes hold-only 75% absorption, the separate co-op shield, and the 250% Cryo-absorption branch. Lower-level attack-scaling Icy Paws and Burst damage remain separate from these support metrics. Tick counts, duration, movement, enemy attack reduction, and full rotations are not inferred.",
  label: dionaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
