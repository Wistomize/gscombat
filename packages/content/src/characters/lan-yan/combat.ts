import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { lanYanConstellationProjection, lanYanConstellations } from "./constellations.js"
import { lanYanDefinition } from "./definition.js"

export const lanYanCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("lan-yan", 4),
    ...lanYanConstellationProjection.capabilities,
    { id: "lan-yan.kit.retained-shield", label: "凤缕护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(lanYanDefinition),
    declareHitCapability("lan-yan.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "LanYan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lustrous-moonrise-damage",
          id: "lustrous-moonrise",
          snapshotChecks: [
            { expectedCoefficient: 2.41064, talentLevel: 1 },
            { expectedCoefficient: 4.339152, talentLevel: 10 }
          ]
        }
      ],
      element: lanYanDefinition.element,
      evaluator: "declared_direct",
      id: "lan_yan.burst.lustrous_moonrise",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "lustrous-moonrise-damage",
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
      characterId: "LanYan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "swallow-wisp-pinion-feathermoon-ring-damage",
          id: "feathermoon-ring-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.96256, talentLevel: 1 },
            { expectedCoefficient: 1.732608, talentLevel: 10 }
          ]
        }
      ],
      element: lanYanDefinition.element,
      evaluator: "declared_direct",
      id: "lan_yan.skill.swallow_wisp_pinion.feathermoon_ring.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "swallow-wisp-pinion-feathermoon-ring-damage",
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
      characterId: "LanYan",
      element: lanYanDefinition.element,
      id: "lan_yan.skill.swallow_wisp_pinion.shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "swallow-wisp-pinion-shield-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "swallow-wisp-pinion-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  characterId: "LanYan",
  constellations: lanYanConstellations,
  actionEffects: lanYanConstellationProjection.actionEffects,
  metrics: [
    {
      characterId: "LanYan",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "swallow-wisp-pinion-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1155.5629, talentLevel: 1 },
          { expectedValue: 2542.4312, talentLevel: 10 }
        ]
      },
      id: "lan_yan.skill.swallow_wisp_pinion.shield.initial_absorption",
      kind: "scalar",
      label: "凤缕随翦舞 / 凤缕护盾初始吸收量（非风元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "swallow-wisp-pinion-shield-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 2.7648, talentLevel: 1 },
          { expectedValue: 4.97664, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "attack",
      sourceShieldCapabilityId: "lan-yan.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "lan_yan.skill.swallow_wisp_pinion.shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    }
  ],
  detail:
    "The selected metric is one initial Swallow-Wisp Shield's non-Anemo absorption: final ATK × skill[1] + skill[2], then recipient Shield Strength. C3/C5 cumulatively add three Skill/Burst levels. C4 defaults to the approved prepared Burst window and grants 60 EM to the entire party, including Lan Yan, both on and off field. C6 adds one Skill charge for equipment opportunity checks, not extra single-shield absorption. C1's additional ring and C2's restoration of already-lost shield strength do not inflate initial absorption; no new ring or restoration metric is added. Burst and ring first-hit actions remain lower-level declarations; absorbed-element/250% absorption branches, passive EM-based damage, hit totals and timing remain unmodeled.",
  label: lanYanDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: lanYanConstellationProjection.talentLevelConstellationBonuses
}
