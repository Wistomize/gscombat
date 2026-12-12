import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { zhongliConstellationProjection, zhongliConstellations } from "./constellations.js"
import { zhongliDefinition } from "./definition.js"

export const zhongliCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "zhongli.kit.geo-construct", label: "地心岩脊可生成岩创造物", kind: "geo_construct",
      recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "zhongli.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("zhongli", 2),
    { id: "zhongli.kit.retained-shield", label: "玉璋护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(zhongliDefinition),
    declareHitCapability("zhongli.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
    { ...declareHitCapability("zhongli.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["geo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
    ...zhongliConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "Zhongli",
      damageKind: "direct",
      damageParts: [
        {
          id: "planet-befall-meteor",
          scalingTerms: [
            {
              coefficientParameterId: "planet-befall-meteor-damage",
              snapshotChecks: [
                { expectedCoefficient: 4.0108, talentLevel: 1 },
                { expectedCoefficient: 8.9972, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "dominance-of-earth-meteor-hp-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 0.33, talentLevel: 1 }],
              stat: "hp"
            }
          ]
        }
      ],
      element: zhongliDefinition.element,
      evaluator: "declared_direct",
      id: "zhongli.burst.planet_befall.meteor",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "planet-befall-meteor-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive2",
          id: "dominance-of-earth-meteor-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Zhongli",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dominus-lapidis-stone-stele-damage",
          id: "dominus-lapidis-stone-stele-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.16, talentLevel: 1 },
            { expectedCoefficient: 0.288, talentLevel: 10 }
          ]
        }
      ],
      element: zhongliDefinition.element,
      evaluator: "declared_direct",
      id: "zhongli.skill.dominus_lapidis.stone_stele.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "dominus-lapidis-stone-stele-damage",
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
      characterId: "Zhongli",
      element: zhongliDefinition.element,
      id: "zhongli.skill.dominus_lapidis.jade_shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "jade-shield-flat-absorption",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "jade-shield-hp-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "zhongli.skill.jade_shield.universal_resistance_reduction",
      label: "玉璋护盾 · 全元素与物理抗性降低",
      source: { characterId: "Zhongli", kind: "character" },
      target: "enemyResistanceReduction",
      value: { kind: "fixed", value: 0.2 }
    },
    ...zhongliConstellationProjection.actionEffects
  ],
  characterId: "Zhongli",
  constellations: zhongliConstellations,
  metrics: [
    {
      characterId: "Zhongli",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "jade-shield-flat-absorption",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1232.4108, talentLevel: 1 },
          { expectedValue: 2711.5093, talentLevel: 10 }
        ]
      },
      id: "zhongli.skill.jade_shield.initial_absorption",
      kind: "scalar",
      label: "玉璋护盾 / 初始吸收量",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "jade-shield-hp-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.128, talentLevel: 1 },
          { expectedValue: 0.2304, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceShieldCapabilityId: "zhongli.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "zhongli.skill.dominus_lapidis.jade_shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      characterId: "Zhongli",
      flat: 0.2,
      id: "zhongli.skill.jade_shield.universal_resistance_reduction",
      kind: "scalar",
      label: "玉璋护盾 / 全元素与物理抗性降低",
      semantic: "resistance_reduction",
      sourceActionId: "zhongli.skill.dominus_lapidis.jade_shield",
      status: "verified",
      target: "enemy",
      unit: "ratio"
    },
    {
      actionId: "zhongli.burst.planet_befall.meteor",
      characterId: "Zhongli",
      id: "zhongli.burst.planet_befall.meteor",
      kind: "damage",
      label: "天星 / 陨石伤害",
      sourceActionId: "zhongli.burst.planet_befall.meteor",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected profile verifies Jade Shield's initial HP-scaled absorption, its universal resistance reduction, and Planet Befall damage as separate metrics. At ascension 4+, Dominance of Earth adds max HP × passive2[2] (33%) to this Meteor before shared multipliers. C3 and C5 cumulatively raise the existing Skill and Burst values. C6 healing is explicitly not included by the current user-approved scope: its exact value is min(the damage absorbed by Jade Shield for this hit × 40%, the beneficiary's maximum HP × 8%), and neither shield absorption nor Zhongli's own HP may replace those missing inputs. Stone Stele resonance, petrification, reactions, and timing remain outside the selected single-value metrics.",
  label: zhongliDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: zhongliConstellationProjection.talentLevelConstellationBonuses
}
