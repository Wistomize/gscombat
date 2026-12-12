import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { columbinaDefinition } from "./definition.js"
import { columbinaConstellationProjection, columbinaConstellations, columbinaShieldCapabilityId, columbinaShieldMetricId, gravityInterferenceActionIds, lunarReactionKinds } from "./constellations.js"

const gravityInterferenceActions = Object.values(gravityInterferenceActionIds)

export const columbinaCombatCoverage: CharacterCombatCoverage = {
  constellations: columbinaConstellations,
  capabilities: [
    ...columbinaConstellationProjection.capabilities,
    { id: "columbina.kit.lunar_bloom-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_bloom"], requiredTeamReaction: "lunar", requiredTeamSpecialReactions: ["lunar_bloom"] },
    { id: "columbina.kit.lunar_charged-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_charged"], requiredTeamReaction: "lunar", requiredTeamSpecialReactions: ["lunar_charged"] },
    { id: "columbina.kit.lunar_crystallize-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_crystallize"], requiredTeamReaction: "lunar", requiredTeamSpecialReactions: ["lunar_crystallize"] },
    declareSkillCastCapability("columbina", 9),
    { id: "columbina.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_charged","lunar_bloom","lunar_crystallize"] },
    ...declareWeaponHitCapabilities(columbinaDefinition),
    declareHitCapability("columbina.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill"], ["hydro"]),
    { ...declareHitCapability("columbina.kit.sustained_skill_hits", "引力涟漪持续战技命中", ["skill"], ["hydro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Columbina", element: "hydro", id: columbinaShieldMetricId,
      kind: "support", status: "verified", talentSlot: "skill"
    },
    {
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.46792, talentLevel: 1 },
            { expectedCoefficient: 0.842256, talentLevel: 10 }
          ]
        }
      ],
      element: columbinaDefinition.element,
      evaluator: "declared_direct",
      id: "columbina.normal.auto.first_hit",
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
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "eternal-tides-skill-damage",
          id: "eternal-tides-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.1672, talentLevel: 1 },
            { expectedCoefficient: 0.30096, talentLevel: 10 }
          ]
        }
      ],
      element: columbinaDefinition.element,
      evaluator: "declared_direct",
      id: "columbina.skill.eternal_tides.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "eternal-tides-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "eternal-tides-gravity-ripple-continuous-damage",
          id: "eternal-tides-gravity-ripple-tick",
          snapshotChecks: [
            { expectedCoefficient: 0.0936, talentLevel: 1 },
            { expectedCoefficient: 0.16848, talentLevel: 10 }
          ]
        }
      ],
      element: columbinaDefinition.element,
      evaluator: "declared_direct",
      id: "columbina.skill.eternal_tides.gravity_ripple.tick",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "eternal-tides-gravity-ripple-continuous-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "gravity-interference-lunar-charged-damage",
          id: "gravity-interference-lunar-charged",
          snapshotChecks: [
            { expectedCoefficient: 0.04704, talentLevel: 1 },
            { expectedCoefficient: 0.084672, talentLevel: 10 }
          ]
        }
      ],
      element: "electro",
      evaluator: "declared_direct",
      id: gravityInterferenceActionIds.lunarCharged,
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "gravity-interference-lunar-charged-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "gravity-interference-lunar-charged",
            id: "gravity-interference-lunar-charged",
            snapshot: "hit",
            specialReaction: { kind: "lunar_charged" }
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "gravity-interference-lunar-bloom-damage",
          id: "gravity-interference-lunar-bloom",
          snapshotChecks: [
            { expectedCoefficient: 0.01408, talentLevel: 1 },
            { expectedCoefficient: 0.025344, talentLevel: 10 }
          ]
        }
      ],
      element: "dendro",
      evaluator: "declared_direct",
      id: gravityInterferenceActionIds.lunarBloom,
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "gravity-interference-lunar-bloom-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "gravity-interference-lunar-bloom",
            hitCount: 5,
            id: "gravity-interference-lunar-bloom-five-hits",
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          }
        ],
        duration: 1
      },
      tracePresentation: {
        focusEventId: "gravity-interference-lunar-bloom-five-hits",
        focusLabel: "引力干涉·月绽放单次伤害",
        totalLabel: "引力干涉·月绽放五次伤害合计"
      }
    },
    {
      characterId: "Columbina",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "gravity-interference-lunar-crystallize-damage",
          id: "gravity-interference-lunar-crystallize",
          snapshotChecks: [
            { expectedCoefficient: 0.08824, talentLevel: 1 },
            { expectedCoefficient: 0.158832, talentLevel: 10 }
          ]
        }
      ],
      element: "geo",
      evaluator: "declared_direct",
      id: gravityInterferenceActionIds.lunarCrystallize,
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "gravity-interference-lunar-crystallize-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "gravity-interference-lunar-crystallize",
            id: "gravity-interference-lunar-crystallize",
            snapshot: "hit",
            specialReaction: { kind: "lunar_crystallize" }
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "columbina.burst.lunar_domain.lunar_reaction_damage_bonus",
      label: "她的乡愁 · 月之领域内月曜反应伤害提升",
      source: { characterId: "Columbina", kind: "character" },
      target: "specialReactionDamageBonus",
      targetFilter: { specialReactionKinds: lunarReactionKinds },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "burst",
          id: "lunar-domain-lunar-reaction-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "columbina.passive.lunar_reaction_base_damage_bonus",
      label: "月兆祝赐·借汝月光 · 月曜反应基础伤害加成",
      source: { characterId: "Columbina", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: lunarReactionKinds },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 0.07 },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.001,
          parameter: {
            groupId: "passive3",
            id: "lunar-reaction-base-damage-bonus-per-1000-hp",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "columbina.passive.gravity_interference.full_stacks.crit_rate",
      label: "固有天赋 · 引力干涉满3层（暴击率提高15%）",
      source: { characterId: "Columbina", kind: "character", minimumSourceAscension: 1 },
      target: "critRate",
      targetFilter: {
        actionIds: gravityInterferenceActions,
        recipientSourceRelation: "source",
        specialReactionKinds: lunarReactionKinds
      },
      value: {
        kind: "talent_parameter",
        multiplier: 3,
        parameter: {
          groupId: "passive1",
          id: "gravity-interference-crit-rate-per-stack",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    ...columbinaConstellationProjection.actionEffects
  ],
  characterId: "Columbina",
  metrics: [
    {
      characterId: "Columbina", id: columbinaShieldMetricId, kind: "scalar",
      label: "遍照花海，隐入群山 / C1 雨海护盾吸收量（满辉月结晶；水元素伤害吸收量为250%）",
      minimumSourceConstellation: 1, ratio: 0.12, scalingStat: "hp", semantic: "shield",
      recipientRequirements: [{ kind: "recipient_on_field", label: "雨海护盾保护本次真实前台角色" }],
      sourceActionId: columbinaShieldMetricId, sourceShieldCapabilityId: columbinaShieldCapabilityId,
      status: "verified", target: "friendly_recipient", unit: "hp"
    },
    {
      actionId: gravityInterferenceActionIds.lunarCharged,
      characterId: "Columbina",
      id: gravityInterferenceActionIds.lunarCharged,
      kind: "damage",
      label: "万古潮汐 / 引力干涉·月感电伤害",
      sourceActionId: gravityInterferenceActionIds.lunarCharged,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: gravityInterferenceActionIds.lunarBloom,
      characterId: "Columbina",
      id: gravityInterferenceActionIds.lunarBloom,
      kind: "damage",
      label: "万古潮汐 / 引力干涉·月绽放五次伤害合计",
      sourceActionId: gravityInterferenceActionIds.lunarBloom,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: gravityInterferenceActionIds.lunarCrystallize,
      characterId: "Columbina",
      id: gravityInterferenceActionIds.lunarCrystallize,
      kind: "damage",
      label: "万古潮汐 / 引力干涉·月结晶伤害",
      sourceActionId: gravityInterferenceActionIds.lunarCrystallize,
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The three damage metrics remain Gravity Interference Lunar-Charged, the five-hit Lunar-Bloom sequence, and Lunar-Crystallize, regardless of party composition. They use the independent Moon formula and allow either source field position while retaining one actual foreground. From C1 at Full Moonsign, one composition-qualified main Gravity reaction branch is automatic; multiple possible branches require an explicit mutually exclusive choice shared by all party damage and support evaluations. The C1 Rain Sea Shield uses that same state for both its independent metric and applicable foreground shield capabilities. The prepared C2 snapshot adds 40% own maximum HP, including teammate conversions. Only C2 and above grant the actual foreground the selected branch's HP-scaled Attack, Mastery, or Defense. C4 adds 12.5%/2.5%/12.5% final HP after mastery/reaction bonuses, with the Bloom addition applied to each of five hits. Cumulative elevation reaches 20% at C6. C6 independently prepares every party-capable Lunar reaction and grants the participating elements 80% damage CRIT DMG to foreground and background members regardless of the main branch selection; Hydro is added once. The C1 shield requires Full Moonsign and the Lunar-Crystallize branch, and protects the actual foreground with 12% final source HP before recipient Shield Strength; Hydro absorption is 250% of that result. Extra triggers, cooldowns, energy and rotations are not folded into one interference.",
  label: columbinaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: columbinaConstellationProjection.talentLevelConstellationBonuses
}
