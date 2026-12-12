import { neferConstellations, neferConstellationProjection } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { neferDefinition } from "./definition.js"

const phantomPerformanceVeilMultiplier = {
  kind: "scenario_parameter_lookup" as const,
  parameterId: "a1-veil-stack-count",
  values: [
    { multiplier: 1, parameterValue: 0 },
    { multiplier: 1.08, parameterValue: 1 },
    { multiplier: 1.16, parameterValue: 2 },
    { multiplier: 1.24, parameterValue: 3 },
    { multiplier: 1.32, parameterValue: 4 },
    { multiplier: 1.4, parameterValue: 5 }
  ]
} as const

export const neferCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "nefer.kit.lunar_bloom-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "on_field", sustained: true, specialReactions: ["lunar_bloom"] },
    declareSkillCastCapability("nefer", 11),
    { id: "nefer.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_bloom"] },
    ...declareWeaponHitCapabilities(neferDefinition),
    declareHitCapability("nefer.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill"], ["dendro"]),
  ],
  actions: [
    {
      characterId: "Nefer",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.380712, talentLevel: 1 },
            { expectedCoefficient: 0.685282, talentLevel: 10 }
          ]
        }
      ],
      element: neferDefinition.element,
      evaluator: "declared_direct",
      id: "nefer.normal.auto.first_hit",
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
      characterId: "Nefer",
      damageKind: "direct",
      damageParts: [
        {
          id: "dance-of-a-thousand-nights-initial-hit",
          scalingTerms: [
            {
              coefficientParameterId: "dance-of-a-thousand-nights-attack",
              snapshotChecks: [
                { expectedCoefficient: 0.76384, talentLevel: 1 },
                { expectedCoefficient: 1.374912, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "dance-of-a-thousand-nights-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 1.52768, talentLevel: 1 },
                { expectedCoefficient: 2.749824, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: neferDefinition.element,
      evaluator: "declared_direct",
      id: "nefer.skill.senet_strategy.dance_of_a_thousand_nights.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "dance-of-a-thousand-nights-attack",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "dance-of-a-thousand-nights-elemental-mastery",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      attackKind: "charged",
      characterId: "Nefer",
      damageKind: "direct",
      damageParts: [
        {
          id: "phantom-performance-second-hit",
          scalingTerms: [
            {
              coefficientParameterId: "phantom-performance-second-hit-attack",
              snapshotChecks: [
                { expectedCoefficient: 0.2464, talentLevel: 1 },
                { expectedCoefficient: 0.44352, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "phantom-performance-second-hit-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 0.4928, talentLevel: 1 },
                { expectedCoefficient: 0.88704, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        },
        {
          id: "phantom-performance-self-second-hit",
          scalingTerms: [
            {
              coefficientParameterId: "phantom-performance-self-second-hit-attack",
              snapshotChecks: [
                { expectedCoefficient: 0.32032, talentLevel: 1 },
                { expectedCoefficient: 0.576576, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "phantom-performance-self-second-hit-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 0.64064, talentLevel: 1 },
                { expectedCoefficient: 1.153152, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        },
        {
          id: "phantom-performance-shade-first-hit",
          scalingTerms: [
            {
              coefficientParameterId: "phantom-performance-shade-first-hit-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 0.96, talentLevel: 1 },
                { expectedCoefficient: 1.728, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            },
            { fixedCoefficient: 0.6, minimumSourceConstellation: 1, stat: "elementalMastery" }
          ]
        },
        {
          id: "phantom-performance-shade-second-hit",
          scalingTerms: [
            {
              coefficientParameterId: "phantom-performance-shade-second-hit-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 0.96, talentLevel: 1 },
                { expectedCoefficient: 1.728, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            },
            { fixedCoefficient: 0.6, minimumSourceConstellation: 1, stat: "elementalMastery" }
          ]
        },
        {
          id: "phantom-performance-shade-third-hit",
          scalingTerms: [
            {
              coefficientParameterId: "phantom-performance-shade-third-hit-elemental-mastery",
              snapshotChecks: [
                { expectedCoefficient: 1.28, talentLevel: 1 },
                { expectedCoefficient: 2.304, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            },
            { fixedCoefficient: 0.6, minimumSourceConstellation: 1, stat: "elementalMastery" }
          ]
        },
        {
          id: "phantom-performance-c6-self-second-hit",
          scalingTerms: [
            { fixedCoefficient: 0.85, minimumSourceConstellation: 6, stat: "elementalMastery" },
            { fixedCoefficient: 0.6, minimumSourceConstellation: 1, stat: "elementalMastery" }
          ]
        },
        {
          id: "phantom-performance-c6-ending-hit",
          scalingTerms: [
            { fixedCoefficient: 1.2, minimumSourceConstellation: 6, stat: "elementalMastery" },
            { fixedCoefficient: 0.6, minimumSourceConstellation: 1, stat: "elementalMastery" }
          ]
        }
      ],
      element: neferDefinition.element,
      evaluator: "declared_direct",
      id: "nefer.skill.senet_strategy.phantom_performance.second_hit",
      legacyAutomaticEffectIds: ["nefer.constellation.2.observation_feeds_strategy.veil_stack_count"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "phantom-performance-second-hit-attack",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-second-hit-elemental-mastery",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-self-second-hit-attack",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-self-second-hit-elemental-mastery",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-shade-first-hit-elemental-mastery",
          parameterIndex: 8,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-shade-second-hit-elemental-mastery",
          parameterIndex: 9,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "phantom-performance-shade-third-hit-elemental-mastery",
          parameterIndex: 10,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1, 2, 3, 4, 5],
          defaultValue: 3,
          effectiveWhen: {
            minimumSourceAscension: 1,
            minimumMoonsignLevel: "ascendant_gleam",
            triggerCapability: { kind: "reaction_trigger", recipient: "source", provider: "party", reactionFamily: "bloom" }
          },
          id: "a1-veil-stack-count",
          label: "幻戏帷幕总层数（突破一、满辉且队伍可产核时生效）",
          maximumValue: 3,
          minimumValue: 0,
          rangeBySourceConstellation: [{ minimumSourceConstellation: 2, defaultValue: 5, maximumValue: 5 }]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      tracePresentation: {
        focusEventId: "phantom-performance-shade-third-hit",
        focusLabel: "幻影第三次月绽放伤害",
        totalLabel: "自身与幻影月绽放完整合计（C6替换第二段并追加终结段）"
      },
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-second-hit",
            id: "phantom-performance-self-first-hit",
            snapshot: "hit"
          },
          {
            at: 0.08,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-self-second-hit",
            id: "phantom-performance-self-second-hit",
            maximumSourceConstellation: 5,
            snapshot: "hit"
          },
          {
            at: 0.08,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-c6-self-second-hit",
            id: "phantom-performance-c6-self-second-hit",
            minimumSourceConstellation: 6,
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          },
          {
            at: 0.16,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-shade-first-hit",
            id: "phantom-performance-shade-first-hit",
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          },
          {
            at: 0.24,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-shade-second-hit",
            id: "phantom-performance-shade-second-hit",
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          },
          {
            at: 0.32,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-shade-third-hit",
            id: "phantom-performance-shade-third-hit",
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          },
          {
            at: 0.4,
            coefficientMultiplier: phantomPerformanceVeilMultiplier,
            damagePartId: "phantom-performance-c6-ending-hit",
            id: "phantom-performance-c6-ending-hit",
            minimumSourceConstellation: 6,
            snapshot: "hit",
            specialReaction: { kind: "lunar_bloom" }
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      exclusivity: { group: "nefer-full-veil-elemental-mastery", variant: "a1", automaticPriority: 0 },
      id: "nefer.passive.wager_of_moonlight.full_veil.elemental_mastery",
      label: "月下的豪赌 · 合格帷幕满3层，元素精通提高100点",
      source: { characterId: "Nefer", kind: "character", minimumSourceAscension: 1 },
      target: "elementalMastery",
      targetFilter: { actionIds: ["nefer.skill.senet_strategy.phantom_performance.second_hit"], recipientSourceRelation: "source" },
      value: { kind: "action_parameter_lookup", parameterId: "a1-veil-stack-count",
        values: [0, 0, 0, 100, 100, 100].map((value, parameterValue) => ({ parameterValue, value })) }
    },
    {
      activation: "maximum_reachable",
      id: "nefer.passive.moonsign_benediction.dusklit_eaves.lunar_bloom_base_damage_bonus",
      label: "月兆祝赐·暮檐 · 月绽放基础伤害加成",
      source: { characterId: "Nefer", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_bloom"] },
      value: {
        kind: "final_elemental_mastery",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-bloom-base-damage-bonus-maximum",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-bloom-base-damage-bonus-per-elemental-mastery",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    ...neferConstellationProjection.actionEffects
  ],
  constellations: neferConstellations,
  characterId: "Nefer",
  metrics: [
    {
      actionId: "nefer.skill.senet_strategy.phantom_performance.second_hit",
      characterId: "Nefer",
      id: "nefer.skill.senet_strategy.phantom_performance.second_hit",
      kind: "damage",
      label: "弈术·千夜一舞 / 自身两段 + 幻影三次命中期望伤害",
      sourceActionId: "nefer.skill.senet_strategy.phantom_performance.second_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected Phantom Performance metric resolves the complete sequence against one enemy. Below C6 it contains two ordinary Dendro charged hits followed by three direct Lunar-Bloom shade hits. All talent coefficients still read the effective skill level, including C3, independently of the charged damage category. C6 replaces the second ordinary self-hit with (85% + cumulative C1 60%) × Elemental Mastery Lunar-Bloom damage and adds an ending (120% + cumulative C1 60%) × Elemental Mastery Lunar-Bloom hit. Every C1 coefficient is inside the Veil multiplier. C6 adds 15% elevation only at Ascendant Gleam. C4 prepares Shadow Dance only while Nefer is the real foreground character, reducing enemy Dendro resistance for all recipients; no off-field exit window is assumed. Veil input is the total stack count, defaulting to 3 below C2 and 5 from C2. Ascension 1, Ascendant Gleam and party core-generation capability are required; otherwise the validated input resolves as zero without modifying saved data. Full stacks grant 100 EM, replaced by 200 at C2, through the same source-stat path used by Moonsign Benediction. Shadow Dance timing, Verdant Dew generation, target aura, and full rotations remain outside this single-action metric.",
  label: neferDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: neferConstellationProjection.talentLevelConstellationBonuses
}
