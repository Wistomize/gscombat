import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { sandroneC6ClusterBeamActionIds, sandroneConstellationProjection, sandroneConstellations } from "./constellations.js"
import { sandroneDefinition } from "./definition.js"
import { sandroneClusterBeamActions } from "./cluster-beam-actions.js"
import { sandroneHighPowerParameter, sandronePreparedHitCount } from "./preparation.js"

export const sandroneCombatCoverage: CharacterCombatCoverage = {
  constellations: sandroneConstellations,
  capabilities: [
    declareSkillCastCapability("sandrone", 2),
    { id: "sandrone.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct","stellar_swirl"] },
    { id: "sandrone.kit.stellar-damage", label: "辉映状态下自身造成星烁反应伤害", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "on_field", sustained: true, specialReactions: ["stellar_superconduct","stellar_swirl"], requiredTeamReaction: "stellar" },
    ...declareWeaponHitCapabilities(sandroneDefinition),
    declareHitCapability("sandrone.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Sandrone",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.762863, talentLevel: 1 },
            { expectedCoefficient: 1.507985, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "sandrone.normal.auto.first_hit",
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
      characterId: "Sandrone",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "prism-bullet-damage",
          id: "prism-bullet",
          snapshotChecks: [
            { expectedCoefficient: 0.324, talentLevel: 1 },
            { expectedCoefficient: 0.5832, talentLevel: 10 }
          ]
        }
      ],
      element: sandroneDefinition.element,
      evaluator: "declared_direct",
      id: "sandrone.skill.phenomenon_calculus.prism_bullet",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "prism-bullet-damage",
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
      characterId: "Sandrone",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "prism-bullet-stellar-superconduct-damage",
          id: "prism-bullet-stellar-superconduct",
          snapshotChecks: [
            { expectedCoefficient: 0.216, talentLevel: 1 },
            { expectedCoefficient: 0.3888, talentLevel: 10 }
          ]
        }
      ],
      element: sandroneDefinition.element,
      evaluator: "declared_direct",
      id: "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
      fieldPresence: "on_field",
      preparedParameters: [sandronePreparedHitCount("stellar_superconduct", 1), sandroneHighPowerParameter],
      timeline: { duration: 1, damageEvents: [{
        at: 0, id: "prism-bullet-stellar-superconduct", damagePartId: "prism-bullet-stellar-superconduct", snapshot: "hit",
        specialReaction: { kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: "stored-elemental-applications" },
        hitCount: { kind: "scenario_parameter", parameterId: "prepared-branch-hit-count" },
        coefficientMultiplier: { kind: "scenario_parameter_lookup", parameterId: sandroneHighPowerParameter.id,
          values: [{ parameterValue: 1, multiplier: 1 }, { parameterValue: 4, multiplier: 4 }] }
      }] },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "prism-bullet-stellar-superconduct-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          defaultValue: 0,
          id: "stored-elemental-applications",
          label: "手填：当前窗口已储存元素附着次数（0–12次，非完整循环推导）",
          maximumValue: 12,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      attackKind: "charged",
      characterId: "Sandrone",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "condensation-ray-stellar-superconduct-damage",
          id: "condensation-ray-stellar-superconduct",
          snapshotChecks: [
            { expectedCoefficient: 0.817, talentLevel: 1 },
            { expectedCoefficient: 1.615, talentLevel: 10 }
          ]
        }
      ],
      element: sandroneDefinition.element,
      evaluator: "declared_direct",
      id: "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
      fieldPresence: "on_field",
      preparedParameters: [sandronePreparedHitCount("stellar_superconduct", 1)],
      timeline: { duration: 1, damageEvents: [{
        at: 0, id: "condensation-ray-stellar-superconduct", damagePartId: "condensation-ray-stellar-superconduct", snapshot: "hit",
        specialReaction: { kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: "stored-elemental-applications" },
        hitCount: { kind: "scenario_parameter", parameterId: "prepared-branch-hit-count" }
      }] },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "condensation-ray-stellar-superconduct-damage",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          defaultValue: 0,
          id: "stored-elemental-applications",
          label: "手填：当前极星辉域已储存元素附着次数（0–12次）",
          maximumValue: 12,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Sandrone",
      damageKind: "direct",
      damageParts: [
        {
          id: "negative-temperature-beam-stellar-superconduct",
          scalingTerms: [
            {
              coefficientParameterId: "negative-temperature-beam-stellar-superconduct-damage",
              snapshotChecks: [
                { expectedCoefficient: 2.205333, talentLevel: 1 },
                { expectedCoefficient: 3.9696, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              minimumSourceAscension: 1,
              coefficientMultiplierParameterId:
                "negative-temperature-beam-damage-increase-per-improved-tactics-stack",
              coefficientMultiplierScenarioParameterId: "improved-tactics-stacks",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.1, talentLevel: 1 }
              ],
              coefficientParameterId: "negative-temperature-beam-stellar-superconduct-damage",
              snapshotChecks: [
                { expectedCoefficient: 2.205333, talentLevel: 1 },
                { expectedCoefficient: 3.9696, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: sandroneDefinition.element,
      evaluator: "declared_direct",
      id: "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct",
      fieldPresence: "on_field",
      preparedParameters: [sandronePreparedHitCount("stellar_superconduct", 1)],
      timeline: { duration: 1, damageEvents: [{
        at: 0, id: "negative-temperature-beam-stellar-superconduct", damagePartId: "negative-temperature-beam-stellar-superconduct", snapshot: "hit",
        specialReaction: { kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: "stored-elemental-applications" },
        hitCount: { kind: "scenario_parameter", parameterId: "prepared-branch-hit-count" }
      }] },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "negative-temperature-beam-stellar-superconduct-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive1",
          id: "negative-temperature-beam-damage-increase-per-improved-tactics-stack",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 0,
          id: "stored-elemental-applications",
          label: "手填：当前极星辉域已储存元素附着次数（0–12次）",
          maximumValue: 12,
          minimumValue: 0
        },
        {
          defaultValue: 10,
          id: "improved-tactics-stacks",
          label: "悠久的演算机关 · 改进战术层数",
          maximumValue: 10,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    ...sandroneClusterBeamActions
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "sandrone.passive.a_ladys_guide_to_conduct.elemental_mastery",
      label: "淑女的行事准则 · 攻击力的8%转为自身元素精通（至多160点）",
      source: { characterId: "Sandrone", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "attack-to-elemental-mastery-maximum",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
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
    },
    ...sandroneConstellationProjection.actionEffects.slice(0, -1),
    {
      activation: "maximum_reachable",
      id: "sandrone.passive.stellar_superconduct_base_damage_bonus",
      label: "星耀祝礼·唯理为光 · 星超导／星扩散基础伤害加成",
      source: { characterId: "Sandrone", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "stellar-superconduct-base-damage-bonus-maximum",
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
            id: "stellar-superconduct-base-damage-bonus-per-100-attack",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    // Keep base-damage bonus before the independent C6 elevation in the source ledger.
    ...sandroneConstellationProjection.actionEffects.slice(-1)
  ],
  characterId: "Sandrone",
  metrics: [
    {
      actionId: sandroneC6ClusterBeamActionIds.ordinary,
      characterId: "Sandrone",
      id: sandroneC6ClusterBeamActionIds.ordinary,
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "水仙梦醒，且望晨光 / C6 凝聚集束炮普通分支四段总伤害",
      sourceActionId: sandroneC6ClusterBeamActionIds.ordinary,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: sandroneC6ClusterBeamActionIds.stellarSuperconduct,
      characterId: "Sandrone",
      id: sandroneC6ClusterBeamActionIds.stellarSuperconduct,
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "水仙梦醒，且望晨光 / C6 凝聚集束炮星超导分支四段总伤害",
      sourceActionId: sandroneC6ClusterBeamActionIds.stellarSuperconduct,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: sandroneC6ClusterBeamActionIds.stellarSwirl,
      characterId: "Sandrone",
      id: sandroneC6ClusterBeamActionIds.stellarSwirl,
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "水仙梦醒，且望晨光 / C6 凝聚集束炮星扩散分支四段总伤害",
      sourceActionId: sandroneC6ClusterBeamActionIds.stellarSwirl,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
      characterId: "Sandrone",
      id: "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
      kind: "damage",
      label: "自明演绎 / 重击冷凝射线星超导单次命中",
      sourceActionId: "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct",
      characterId: "Sandrone",
      id: "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct",
      kind: "damage",
      label: "事象数式·万理证毕 / 负温聚能光束星超导单次命中",
      sourceActionId: "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The maintained metrics are one charged Condensation Ray Stellar-Superconduct hit, one Burst Negative-Temperature Beam Stellar-Superconduct hit, and all three C6 Condensed Cluster Beam branches. Stellar-Superconduct metrics read the manual 0–12 stored-application snapshot. The Burst defaults to ten Improved Tactics stacks and, after ascension one, applies the pinned 10% own-coefficient multiplier per stack. The lower-level second Stellar prism bullet defaults to high power after ascension one and multiplies its own coefficient by four, never external flat additions. A4 converts 8% of Sandrone's resolved Attack into self-owned Elemental Mastery, capped at 160. C1 adds 30% party Stellar reaction damage only while Sandrone is the actual foreground and her own E/Q is not being evaluated; this is the approved static decoding preparation, not measured exit timing. C2 adds 40% plus three 20% Crit DMG stacks only to the Condensation Ray, not to Burst or the separate C6 additional hits. Sandrone's final-Attack-derived, capped 14% Stellar-Superconduct base-damage bonus applies to eligible party actions. Actual party application capabilities qualify each Radiance branch, with Superconduct taking priority over Swirl. At C6, the third Condensation Ray is prepared and the independent constellation metrics deal four 100%-Attack ordinary Cryo hits, four 80%-Attack Stellar-Superconduct hits, or four 120%-Attack Stellar-Swirl hits according to the qualified branch, without skill/charged damage identity or talent-level scaling; the category is a user-approved reference interpretation, not an in-game measurement; the Stellar branches also receive Sandrone's automatic 20% elevation. Per the single-hit metric scope, C4's independently timed coordinated attack is not merged into the ray. Prism bullets and one normal hit remain registered as lower-level actions; bombardment, timing, and rotations remain unmodeled.",
  label: sandroneDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: sandroneConstellationProjection.talentLevelConstellationBonuses
}
