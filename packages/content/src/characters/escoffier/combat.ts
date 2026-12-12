import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { escoffierConstellations, escoffierConstellationProjection } from "./constellations.js"
import { escoffierDefinition } from "./definition.js"

export const escoffierCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "escoffier.kit.healing", label: "元素爆发治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    {
      id: "escoffier.passive.rehabilitation-diet.healing",
      kind: "healing",
      label: "康复食疗持续治疗当前场上角色",
      minimumSourceAscension: 1,
      recipient: "on_field",
      sourceFieldPresence: "any",
      sustained: true
    },
    declareSkillCastCapability("escoffier", 5),
    ...declareWeaponHitCapabilities(escoffierDefinition),
    declareHitCapability("escoffier.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    { ...declareHitCapability("escoffier.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["cryo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
    ...escoffierConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "Escoffier",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "scoring-cut-initial-hit-damage",
          id: "scoring-cut-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 5.928, talentLevel: 1 },
            { expectedCoefficient: 10.6704, talentLevel: 10 }
          ]
        }
      ],
      element: escoffierDefinition.element,
      evaluator: "declared_direct",
      id: "escoffier.burst.scoring_cut.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "scoring-cut-initial-hit-damage",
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
      characterId: "Escoffier",
      element: escoffierDefinition.element,
      id: "escoffier.burst.scoring_cut.party_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "scoring-cut-party-healing-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "scoring-cut-party-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Escoffier",
      element: escoffierDefinition.element,
      id: "escoffier.passive.rehabilitation_diet.heal_tick",
      kind: "support",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Escoffier",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "low-temperature-cooking-skill-damage",
          id: "low-temperature-cooking-tap-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.504, talentLevel: 1 },
            { expectedCoefficient: 0.9072, talentLevel: 10 }
          ]
        }
      ],
      element: escoffierDefinition.element,
      evaluator: "declared_direct",
      id: "escoffier.skill.low_temperature_cooking.tap_initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "low-temperature-cooking-skill-damage",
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
      characterId: "Escoffier",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "low-temperature-cooking-frosty-parfait-damage",
          id: "cold-storage-frosty-parfait",
          snapshotChecks: [
            { expectedCoefficient: 1.2, talentLevel: 1 },
            { expectedCoefficient: 2.16, talentLevel: 10 },
            { expectedCoefficient: 2.55, talentLevel: 13 }
          ]
        }
      ],
      element: escoffierDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "off_field",
      id: "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "low-temperature-cooking-frosty-parfait-damage",
          // Pinned skillParams[1] is 冻霜芭菲伤害, separate from the cast hit at [0] and Ousia hit at [3].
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
      characterId: "Escoffier",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "low-temperature-cooking-skill-damage",
          id: "c6-special-grade-frosty-parfait-proxy",
          snapshotChecks: [{ expectedCoefficient: 0.504, talentLevel: 1 }]
        }
      ],
      element: escoffierDefinition.element,
      evaluator: "declared_direct",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "low-temperature-cooking-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-special-grade-frosty-parfait-ready",
          label: "C6 缤纷茶会：特级冻冻芭菲已触发",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-special-grade-frosty-parfait-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-special-grade-frosty-parfait-proxy",
            id: "c6-special-grade-frosty-parfait-proxy",
            hitCount: 0,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Escoffier",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "low-temperature-cooking-skill-damage",
          id: "c6-special-grade-frosty-parfait-proxy",
          snapshotChecks: [{ expectedCoefficient: 0.504, talentLevel: 1 }]
        }
      ],
      element: escoffierDefinition.element,
      evaluator: "declared_direct",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "low-temperature-cooking-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-special-grade-frosty-parfait-ready",
          label: "C6 缤纷茶会：同一料理机关冷藏模式的6次特级冻冻芭菲",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-special-grade-frosty-parfait-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-special-grade-frosty-parfait-proxy",
            id: "c6-special-grade-frosty-parfait-proxy",
            hitCount: 0,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { elements: ["cryo", "hydro"], kind: "team_element_count", minimum: 4 },
      id: "escoffier.constellation.1.pre_dinner_dance_for_your_tastebuds.freshly_prepared_delicacy.cryo_crit_damage",
      label: "味蕾绽放的餐前旋舞 · C1 四名水/冰角色时施放战技或爆发（冰元素伤害暴击伤害提高60%）",
      source: {
        characterId: "Escoffier",
        kind: "character",
        minimumSourceAscension: 4,
        minimumSourceConstellation: 1
      },
      target: "critDamage",
      targetFilter: { elements: ["cryo"] },
      value: { kind: "fixed", value: 0.6 }
    },
    {
      activation: "automatic",
      condition: { elements: ["cryo", "hydro"], kind: "team_element_count", minimum: 1 },
      id: "escoffier.passive.better_than_medicine.cryo_hydro_resistance_reduction.first_member",
      label: "灵感浸入调味 · 战技或爆发命中后的12秒内（第1名水/冰角色）冰/水元素抗性降低",
      source: { characterId: "Escoffier", kind: "character", minimumSourceAscension: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["cryo", "hydro"] },
      value: { kind: "fixed", value: 0.05 }
    },
    {
      activation: "automatic",
      condition: { elements: ["cryo", "hydro"], kind: "team_element_count", minimum: 2 },
      id: "escoffier.passive.better_than_medicine.cryo_hydro_resistance_reduction.second_member",
      label: "灵感浸入调味 · 战技或爆发命中后的12秒内（第2名水/冰角色）冰/水元素抗性降低",
      source: { characterId: "Escoffier", kind: "character", minimumSourceAscension: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["cryo", "hydro"] },
      value: { kind: "fixed", value: 0.05 }
    },
    {
      activation: "automatic",
      condition: { elements: ["cryo", "hydro"], kind: "team_element_count", minimum: 3 },
      id: "escoffier.passive.better_than_medicine.cryo_hydro_resistance_reduction.third_member",
      label: "灵感浸入调味 · 战技或爆发命中后的12秒内（第3名水/冰角色）冰/水元素抗性降低",
      source: { characterId: "Escoffier", kind: "character", minimumSourceAscension: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["cryo", "hydro"] },
      value: { kind: "fixed", value: 0.05 }
    },
    {
      activation: "automatic",
      condition: { elements: ["cryo", "hydro"], kind: "team_element_count", minimum: 4 },
      id: "escoffier.passive.better_than_medicine.cryo_hydro_resistance_reduction.fourth_member",
      label: "灵感浸入调味 · 战技或爆发命中后的12秒内（第4名水/冰角色）冰/水元素抗性降低",
      source: { characterId: "Escoffier", kind: "character", minimumSourceAscension: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["cryo", "hydro"] },
      value: { kind: "fixed", value: 0.4 }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit",
      label: "缤纷茶会 · C6 特级冻冻芭菲（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.first",
      label: "缤纷茶会 · C6 特级冻冻芭菲第1次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.second",
      label: "缤纷茶会 · C6 特级冻冻芭菲第2次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.third",
      label: "缤纷茶会 · C6 特级冻冻芭菲第3次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.fourth",
      label: "缤纷茶会 · C6 特级冻冻芭菲第4次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.fifth",
      label: "缤纷茶会 · C6 特级冻冻芭菲第5次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    {
      activation: "maximum_reachable",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits.sixth",
      label: "缤纷茶会 · C6 特级冻冻芭菲第6次（500%爱可菲攻击力冰元素战技伤害）",
      source: { characterId: "Escoffier", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [
          "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits"
        ],
        recipientSourceRelation: "source"
      },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 5 },
        element: "cryo",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack",
        talentSlot: "skill"
      }
    },
    ...escoffierConstellationProjection.actionEffects
  ],
  characterId: "Escoffier",
  constellations: escoffierConstellations,
  metrics: [
    {
      actionId: "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      characterId: "Escoffier",
      id: "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      kind: "damage",
      label: "低温烹饪 / 低温冷藏·冻霜芭菲单次伤害",
      sourceActionId: "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Escoffier",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "scoring-cut-party-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1078.5255, talentLevel: 1 },
          { expectedValue: 2372.936, talentLevel: 10 }
        ]
      },
      id: "escoffier.burst.scoring_cut.party_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "花刀技法 / 施放全队单名成员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "scoring-cut-party-healing-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1.72032, talentLevel: 1 },
          { expectedValue: 3.096576, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "attack",
      sourceActionId: "escoffier.burst.scoring_cut.party_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Escoffier",
      expectedHealingMultipliers: [{
        extraRatio: 1,
        label: "迷迭生香的配比秘方 · C4 有效最终暴击率加权治疗翻倍",
        minimumSourceConstellation: 4,
        probability: "source_final_crit_rate"
      }],
      id: "escoffier.passive.rehabilitation_diet.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "康复食疗 / 当前场上角色单跳期望治疗量",
      ratio: 1.3824,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "当前场上受治疗角色处于康复食疗范围内" }
      ],
      scalingStat: "attack",
      sourceActionId: "escoffier.passive.rehabilitation_diet.heal_tick",
      sourceHealingCapabilityId: "escoffier.passive.rehabilitation-diet.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit",
      characterId: "Escoffier",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "C6 缤纷茶会 / 特级冻冻芭菲单次",
      sourceActionId: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits",
      characterId: "Escoffier",
      id: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "C6 缤纷茶会 / 特级冻冻芭菲6次合计",
      sourceActionId: "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Scoring Cut's initial hit and one Low-Temperature Cooking tap initial hit remain verified attack-scaling Cryo actions. The regular Cold Storage Frosty Parfait metric is one periodic Cryo Skill hit using Attack × skill[1]: 120% at Talent Level 1, 216% at Level 10, or 255% at Level 13 after C3. Scoring Cut's cast heal remains Attack × burst[1] + burst[2], with C5's Burst level increase. Rehabilitation Diet is one Ascension-one tick for the real foreground recipient at 138.24% final Attack; at C4 its expected tick is multiplied by 1 + effective final Crit Rate capped at 100%, assuming one of the seven doubling opportunities remains. C2 adds 240% of Escoffier's final Attack in the base-damage stage to the first five eligible foreground teammate Cryo hits within the selected single-target metric. Each evaluation starts with all five charges; prior consumption, cross-action refreshes, and multi-enemy consumption are not simulated. C6's owner-scoped metrics retain one or all six separate 500% Attack, Crit-eligible Cryo Skill events, while its hit capability requires a real foreground Normal, Charged, or Plunging hit. In an all-Hydro/Cryo party, C1 requires Ascension four and contributes 60% Cryo Crit DMG. Inspirational Immersion in Seasoning resolves the current post-Skill-or-Burst resistance-reduction window from the configured Hydro/Cryo count. Duration totals, energy recovery, enemy-count quota consumption, and rotations remain unmodeled.",
  label: escoffierDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: escoffierConstellationProjection.talentLevelConstellationBonuses
}
