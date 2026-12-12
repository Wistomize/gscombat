import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatActionEffect } from "../../combat/types.js"

import {
  charlotteConstellationProjection,
  charlotteConstellations,
  charlotteForegroundNormalOrChargedTrigger
} from "./constellations.js"
import { charlotteDefinition } from "./definition.js"

const diversitySurveyEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: "charlotte.passive.diversity-survey.fontaine-teammates.healing-bonus",
    label: "多样性调查 · 每名其他枫丹队友使夏洛蒂治疗加成提高5%",
    source: { characterId: "Charlotte", kind: "character", minimumSourceAscension: 4 },
    target: "healingBonus",
    targetFilter: { recipientSourceRelation: "source" },
    value: {
      excludeSource: true,
      kind: "team_region_count",
      multiplier: { kind: "fixed", value: 0.05 },
      region: "fontaine",
      relation: "matches"
    }
  },
  {
    activation: "automatic",
    id: "charlotte.passive.diversity-survey.non-fontaine-teammates.cryo-damage-bonus",
    label: "多样性调查 · 每名其他非枫丹队友使夏洛蒂冰元素伤害提高5%",
    source: { characterId: "Charlotte", kind: "character", minimumSourceAscension: 4 },
    target: "damageBonus",
    targetFilter: { elements: ["cryo"], recipientSourceRelation: "source" },
    value: {
      excludeSource: true,
      kind: "team_region_count",
      multiplier: { kind: "fixed", value: 0.05 },
      region: "fontaine",
      relation: "not_matches"
    }
  }
]

export const charlotteCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "charlotte.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "charlotte.kit.healing", label: "元素爆发初段治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "charlotte.kit.newsflash-field-healing", label: "临事场域持续治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    declareSkillCastCapability("charlotte", 8),
    ...charlotteConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(charlotteDefinition),
    declareHitCapability("charlotte.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    { ...declareHitCapability("charlotte.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["cryo"], true, "any"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Charlotte",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.498456, talentLevel: 1 },
            { expectedCoefficient: 0.897221, talentLevel: 10 }
          ]
        }
      ],
      element: charlotteDefinition.element,
      evaluator: "declared_direct",
      id: "charlotte.normal.auto.first_hit",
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
      characterId: "Charlotte",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "freezing-point-composition-press-damage",
          id: "freezing-point-composition-press",
          snapshotChecks: [
            { expectedCoefficient: 0.672, talentLevel: 1 },
            { expectedCoefficient: 1.2096, talentLevel: 10 }
          ]
        }
      ],
      element: charlotteDefinition.element,
      evaluator: "declared_direct",
      id: "charlotte.skill.framing_freezing_point_composition.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "freezing-point-composition-press-damage",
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
      characterId: "Charlotte",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "still-photo-comprehensive-confirmation-initial-hit-damage",
          id: "still-photo-comprehensive-confirmation-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.77616, talentLevel: 1 },
            { expectedCoefficient: 1.397088, talentLevel: 10 }
          ]
        }
      ],
      element: charlotteDefinition.element,
      evaluator: "declared_direct",
      id: "charlotte.burst.still_photo_comprehensive_confirmation.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-initial-hit-damage",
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
      characterId: "Charlotte",
      element: charlotteDefinition.element,
      id: "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-cast-healing-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-cast-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Charlotte",
      element: charlotteDefinition.element,
      id: "charlotte.burst.still_photo_comprehensive_confirmation.newsflash_field.heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-newsflash-field-heal-tick-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-newsflash-field-heal-tick-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Charlotte",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "still-photo-comprehensive-confirmation-initial-hit-damage",
          id: "c6-monsieur-verite-coordinated-attack",
          snapshotChecks: [
            { expectedCoefficient: 0.77616, talentLevel: 1 },
            { expectedCoefficient: 1.397088, talentLevel: 10 }
          ]
        }
      ],
      element: charlotteDefinition.element,
      evaluator: "declared_direct",
      id: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction",
      kind: "damage",
      fieldPresence: "any",
      parameterReferences: [
        {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-initial-hit-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-monsieur-verite-trigger-count",
          label: "C6 以有趣相关为要义 / 当前普通或重击已触发协同攻击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-monsieur-verite-trigger-count",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-monsieur-verite-coordinated-attack",
            hitCount: { kind: "scenario_parameter", parameterId: "c6-monsieur-verite-trigger-count" },
            id: "c6-monsieur-verite-coordinated-attack",
            minimumSourceConstellation: 6,
            snapshot: "hit",
            triggerCapability: charlotteForegroundNormalOrChargedTrigger
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [...charlotteConstellationProjection.actionEffects, ...diversitySurveyEffects],
  characterId: "Charlotte",
  constellations: charlotteConstellations,
  metrics: [
    {
      characterId: "Charlotte",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-cast-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1608.4863, talentLevel: 1 },
          { expectedValue: 3538.9382, talentLevel: 10 }
        ]
      },
      id: "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "定格·全方位确证 / 施放单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-cast-healing-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 2.565734, talentLevel: 1 },
          { expectedValue: 4.618322, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为施放时队伍中的附近角色" }
      ],
      scalingStat: "attack",
      sourceActionId: "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Charlotte",
      id: "charlotte.constellation.1.a_need_to_verify.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "以核实为约束 / C1「核验」印记单次治疗量",
      minimumSourceConstellation: 1,
      ratio: 0.8,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色持有「核验」印记" }
      ],
      scalingStat: "attack",
      sourceActionId: "charlotte.burst.still_photo_comprehensive_confirmation.cast_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Charlotte",
      id: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "以有趣相关为要义 / C6 协同攻击当前场上角色治疗量",
      minimumSourceConstellation: 6,
      ratio: 0.42,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为协同攻击触发时的当前场上角色" }
      ],
      scalingStat: "attack",
      sourceHealingCapabilityId:
        "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.on_field_healing",
      sourceActionId: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Charlotte",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-newsflash-field-heal-tick-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 57.447098, talentLevel: 1 },
          { expectedValue: 126.393196, talentLevel: 10 }
        ]
      },
      id: "charlotte.burst.still_photo_comprehensive_confirmation.newsflash_field.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "定格·全方位确证 / 「临事场域」单次当前场上角色治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "still-photo-comprehensive-confirmation-newsflash-field-heal-tick-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.09216, talentLevel: 1 },
          { expectedValue: 0.165888, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为「临事场域」中的当前场上角色" }
      ],
      scalingStat: "attack",
      sourceHealingCapabilityId: "charlotte.kit.newsflash-field-healing",
      sourceActionId: "charlotte.burst.still_photo_comprehensive_confirmation.newsflash_field.heal_tick",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction",
      characterId: "Charlotte",
      id: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "以有趣相关为要义 / C6 协同攻击单次伤害（无反应）",
      sourceActionId: "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.no_reaction",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "当前维护Q施放单名治疗、临事场域前台单跳、C1核实单跳，以及C6协同攻击的一次伤害和一次前台治疗。C2按实际敌人数累计至30%自身攻击，C3/C5累计提高Q/E等级；突破4后，每名其他枫丹队友提供5%治疗加成，每名其他非枫丹队友提供5%冰伤。C4默认目标已有本人E印记，普通Q与C6协同共用唯一10%爆发增伤，不影响治疗或其他技能。C6保留聚焦印象已准备的一次结果，必须由真实前台普攻或重击命中触发；六秒间隔不换算为循环次数。C4固定回能也不伪装成充能效率。冲击力瞬间只影响击败后的E冷却，当前不改变已维护单次指标或装备最大档位。",
  label: charlotteDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: charlotteConstellationProjection.talentLevelConstellationBonuses
}
