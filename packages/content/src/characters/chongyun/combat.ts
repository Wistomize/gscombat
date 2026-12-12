import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { chongyunDefinition } from "./definition.js"
import { chongyunConstellations, chongyunConstellationProjection } from "./constellations.js"

export const chongyunCombatCoverage: CharacterCombatCoverage = {
  constellations: chongyunConstellations,
  scenarioEffectOptions: [{
    id: "chongyun.skill.chonghuas_frost_field", minimumSourceConstellation: 2,
    label: "灵刃·重华叠霜 / 领域已准备（C2：领域内施放E/Q冷却缩短15%；近战普攻冰附魔）"
  }],
  capabilities: [
    ...chongyunConstellationProjection.capabilities,
    { id: "chongyun.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "chongyun.kit.normal-infusion", label: "灵刃重华叠霜近战冰附魔", kind: "normal_attack_infusion", elements: ["cryo"], recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    declareSkillCastCapability("chongyun", 2),
    ...declareWeaponHitCapabilities(chongyunDefinition),
    declareHitCapability("chongyun.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Chongyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "first-hit-damage",
          id: "first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.70004, talentLevel: 1 },
            { expectedCoefficient: 1.3838, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "chongyun.normal.auto.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "first-hit-damage",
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
            damagePartId: "first-hit",
            elementalApplication: {
              activation: "while_element_overridden",
              icd: { groupId: "chongyun.normal", kind: "standard" }
            },
            elementOverrideTarget: "normal_attack",
            id: "first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Chongyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "spirit-blade-chonghuas-layered-frost-damage",
          id: "spirit-blade-chonghuas-layered-frost",
          snapshotChecks: [
            { expectedCoefficient: 1.7204, talentLevel: 1 },
            { expectedCoefficient: 3.09672, talentLevel: 10 }
          ]
        }
      ],
      element: chongyunDefinition.element,
      evaluator: "declared_direct",
      id: "chongyun.skill.spirit_blade_chonghuas_layered_frost",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "spirit-blade-chonghuas-layered-frost-damage",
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
      characterId: "Chongyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "spirit-blade-cloud-parting-star-single-blade-damage",
          id: "spirit-blade-cloud-parting-star-single-blade",
          snapshotChecks: [
            { expectedCoefficient: 1.424, talentLevel: 1 },
            { expectedCoefficient: 2.5632, talentLevel: 10 }
          ]
        }
      ],
      element: chongyunDefinition.element,
      evaluator: "declared_direct",
      id: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "spirit-blade-cloud-parting-star-single-blade-damage",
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
      characterId: "Chongyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "spirit-blade-cloud-parting-star-single-blade-damage",
          id: "spirit-blade-cloud-parting-star-full-cast",
          snapshotChecks: [
            { expectedCoefficient: 1.424, talentLevel: 1 },
            { expectedCoefficient: 2.5632, talentLevel: 10 }
          ]
        }
      ],
      element: chongyunDefinition.element,
      evaluator: "declared_direct",
      id: "chongyun.burst.spirit_blade_cloud_parting_star.full_cast",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "spirit-blade-cloud-parting-star-single-blade-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [3, 4],
          defaultValue: 3,
          id: "cloud-parting-star-blade-count",
          label: "灵刃·云开星落本次落下的灵刃数量",
          maximumValue: 3,
          minimumValue: 3,
          rangeBySourceConstellation: [
            { defaultValue: 4, maximumValue: 4, minimumSourceConstellation: 6, minimumValue: 4 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "spirit-blade-cloud-parting-star-full-cast",
            hitCount: { kind: "scenario_parameter", parameterId: "cloud-parting-star-blade-count" },
            id: "spirit-blade-cloud-parting-star-full-cast",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: chongyunConstellationProjection.actionEffects,
  characterId: "Chongyun",
  metrics: [
    {
      actionId: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
      characterId: "Chongyun",
      id: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
      kind: "damage",
      label: "灵刃·云开星落 / 单枚灵刃（无反应）",
      sourceActionId: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "chongyun.burst.spirit_blade_cloud_parting_star.full_cast",
      characterId: "Chongyun",
      id: "chongyun.burst.spirit_blade_cloud_parting_star.full_cast",
      kind: "damage",
      label: "灵刃·云开星落 / 本次完整落剑总伤害（C6 自动由3枚变为4枚）",
      sourceActionId: "chongyun.burst.spirit_blade_cloud_parting_star.full_cast",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One Cloud-Parting Star blade and the complete cast remain separate no-reaction Cryo metrics, reading cumulative C3/C5 talent levels. The complete cast has three blades through C5 and four at C6; C6's 15% bonus retains the explicit lower-target-HP choice. C1's independent normal-attack ice blades are excluded by user decision, never added to Q. The selected Frost Field supplies Cryo infusion to explicitly infusible melee normal, charged and plunging attacks by the actual foreground character and, from C2, a separate 15% E/Q cooldown reduction for bounded equipment preparation. The same field selection is exposed for non-infusion actions at C2; cooldown changes do not add damage events or create a rotation total.",
  effects: (["normal_attack", "charged_attack", "plunging_attack"] as const).map(target => ({
      ...(target === "normal_attack" ? {} : { activation: "automatic" as const }),
      ...(target === "normal_attack" ? {} : { requiredActiveEffectIds: ["chongyun.skill.chonghuas_frost_field"] }),
      durationChecks: [
        { expectedCoefficient: 15, talentLevel: 1 },
        { expectedCoefficient: 15, talentLevel: 10 }
      ],
      durationParameter: {
        groupId: "skill",
        id: "frost-field-duration",
        parameterIndex: 2,
        source: "talent",
        talentSlot: "skill"
      },
      eligibleWeaponTypes: ["sword", "claymore", "polearm"],
      element: "cryo",
      id: target === "normal_attack" ? "chongyun.skill.chonghuas_frost_field" :
        `chongyun.skill.chonghuas_frost_field.${target}`,
      label: "灵刃·重华叠霜 / 领域附魔",
      sourceCharacterId: "Chongyun",
      target
  })),
  label: chongyunDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: chongyunConstellationProjection.talentLevelConstellationBonuses
}
