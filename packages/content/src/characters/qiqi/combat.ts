import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { qiqiConstellationProjection, qiqiConstellations } from "./constellations.js"
import { qiqiDefinition } from "./definition.js"
import { qiqiCombatEffects } from "./effects.js"

export const qiqiCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "qiqi.kit.healing", label: "寒病鬼差治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("qiqi", 6),
    { id: "qiqi.kit.stellar-damage", label: "辉映状态下自身造成星烁反应伤害", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"], requiredTeamReaction: "stellar_superconduct" },
    ...qiqiConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(qiqiDefinition),
    declareHitCapability("qiqi.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    { ...declareHitCapability("qiqi.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["cryo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Qiqi",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "adeptus-art-preserver-of-fortune-initial-hit-damage",
          id: "adeptus-art-preserver-of-fortune-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.848, talentLevel: 1 },
            { expectedCoefficient: 5.1264, talentLevel: 10 }
          ]
        }
      ],
      element: qiqiDefinition.element,
      evaluator: "declared_direct",
      id: "qiqi.burst.adeptus_art_preserver_of_fortune.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "adeptus-art-preserver-of-fortune-initial-hit-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Qiqi",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "herald-of-frost-initial-hit-damage",
          id: "herald-of-frost-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.96, talentLevel: 1 },
            { expectedCoefficient: 1.728, talentLevel: 10 }
          ]
        }
      ],
      element: qiqiDefinition.element,
      evaluator: "declared_direct",
      id: "qiqi.skill.adeptus_art_herald_of_frost.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "herald-of-frost-initial-hit-damage",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Qiqi",
      element: qiqiDefinition.element,
      id: "qiqi.constellation.4.divine_suppression.radiance.lowest_hp_party_healing",
      kind: "support",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Qiqi",
      element: qiqiDefinition.element,
      id: "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "herald-of-frost-continuous-regeneration-percentage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "herald-of-frost-continuous-regeneration-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Qiqi",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.37754, talentLevel: 1 },
            { expectedCoefficient: 0.7463, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "qiqi.normal.auto.first_hit",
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
    }
  ],
  actionEffects: [
    ...qiqiCombatEffects,
    ...qiqiConstellationProjection.actionEffects
  ],
  characterId: "Qiqi",
  constellations: qiqiConstellations,
  metrics: [
    {
      characterId: "Qiqi",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "herald-of-frost-continuous-regeneration-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 450.5507, talentLevel: 1 },
          { expectedValue: 991.2866, talentLevel: 10 }
        ]
      },
      id: "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "仙法·寒病鬼差 / 单次持续治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "herald-of-frost-continuous-regeneration-percentage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.696, talentLevel: 1 },
          { expectedValue: 1.2528, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "当前场上受治疗角色处于寒病鬼差的持续跟随范围内" }
      ],
      scalingStat: "attack",
      sourceActionId: "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration",
      sourceHealingCapabilityId: "qiqi.kit.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Qiqi",
      id: "qiqi.constellation.4.divine_suppression.radiance.lowest_hp_party_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "天威压众 / C4 触发真符后单名队员额外治疗量",
      minimumSourceConstellation: 4,
      ratio: 1.8,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为触发真符治疗时附近生命比例最低的队伍角色" }
      ],
      scalingStat: "attack",
      sourceActionId: "qiqi.constellation.4.divine_suppression.radiance.lowest_hp_party_healing",
      sourceHealingCapabilityId: "qiqi.constellation.4.divine-suppression.radiance.lowest-hp-party-healing",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "Adeptus Art: Preserver of Fortune's initial hit and one initial Herald of Frost skill hit remain verified attack-scaling Cryo actions. The selected E support metric verifies one Herald of Frost continuous-regeneration tick as Qiqi's final Attack × skill[2] + skill[3], followed by source Healing Bonus and recipient Incoming Healing Bonus. Either qualified Radiance branch lets cumulative C2 add 50% Attack to Qiqi herself; the same final-Attack increase feeds her E heal, independent C4 heal and C6 source snapshot. C4 exposes one extra heal for the selected nearby lowest-HP party member at 180% of Qiqi's final Attack, requiring a real foreground damage trigger but not Radiance. C6 uses the approved prepared-Q snapshot: a non-Qiqi actual foreground character's direct talent/skill Stellar-Superconduct or Stellar-Swirl hit receives a post-mastery/reaction-bonus addition equal to 600% of Qiqi's final Attack, followed by critical, resistance and elevation factors. The shared evaluator consumes at most four Profound Mystery charges across matching hits within the selected action; weighted reaction events do not qualify. Cross-action charge history, energy restoration, revival, enemy Attack reduction, unselected Normal/Charged damage and rotation totals remain outside these metrics.",
  label: qiqiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: qiqiConstellationProjection.talentLevelConstellationBonuses
}
