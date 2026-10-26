import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { qiqiDefinition } from "./definition.js"
import { qiqiCombatEffects } from "./effects.js"

export const qiqiCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "qiqi.kit.healing", label: "寒病鬼差治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("qiqi", 6),
    { id: "qiqi.kit.stellar-damage", label: "辉映状态下自身造成星烁反应伤害", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"], requiredTeamReaction: "stellar_superconduct" },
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
  actionEffects: qiqiCombatEffects,
  characterId: "Qiqi",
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
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "Adeptus Art: Preserver of Fortune's initial hit and one initial Herald of Frost skill hit are verified as baseline attack-scaling Cryo hits. Their raw parameter bindings are locked to the pinned 6.7 Genshin Optimizer localization encoding: Preserver of Fortune Skill DMG is burst[2] (2.848 at talent level one and 5.1264 at level ten), while Herald of Frost Skill DMG is skill[7] (0.96 and 1.728). The selected support metric verifies one Herald of Frost continuous-regeneration tick as Qiqi's ATK times skill[2] plus skill[3], then Qiqi's Healing Bonus and the selected active recipient's Incoming Healing Bonus; skill[2] is 0.696 and skill[3] is 450.5507 at talent level one, rising to 1.2528 and 991.2866 at level ten. Under Radiance: Stellar-Conduct, Seven Curios of the Faithful grants the party 50% Superconduct and Stellar-Superconduct reaction damage, C2 grants Qiqi 50% Attack, and the first eligible non-Qiqi Stellar-Superconduct hit after C6 Burst receives a Shenhe-style base-damage addition equal to 600% of Qiqi's final Attack. It excludes stack ordering beyond the selected first eligible hit, Normal/Charged-Attack party healing, follow-up attack timing, Energy restoration, revival, elemental infusions, and rotation behavior.",
  label: qiqiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: [
    { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 },
    { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
  ]
}
