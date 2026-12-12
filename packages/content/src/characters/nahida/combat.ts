import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage, CombatActionMetadata } from "../../combat/types.js"

import { nahidaConstellations } from "./constellations.js"
import { nahidaDefinition } from "./definition.js"
import { createShrinePyroBonus } from "./effects.js"

const constellationExecution = projectCombatConstellations(nahidaConstellations)

function createKarmicOblivionAction(withSpread: boolean): CombatActionMetadata {
  return {
    ...(withSpread ? { additiveReaction: { bonus: 0, kind: "spread" as const } } : {}),
    characterId: "Nahida",
    damageKind: "direct",
    damageParts: [
      {
        coefficientParameterId: "tri-karma-purification-attack-ratio",
        id: "tri-karma-purification-karmic-oblivion",
        snapshotChecks: [
          { expectedCoefficient: 1.032, talentLevel: 1 },
          { expectedCoefficient: 1.8576, talentLevel: 10 }
        ]
      }
    ],
    element: nahidaDefinition.element,
    evaluator: "declared_direct",
    id:
      withSpread
        ? "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread"
        : "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
    intrinsicEffects: [
      {
        coefficientParameterId: "a4-tri-karma-damage-bonus-per-elemental-mastery",
        kind: "source_stat",
        label: "固有天赋 · 慧明缘觉智论",
        minimumSourceAscension: 4,
        snapshotChecks: [{ expectedCoefficient: 0.001, talentLevel: 1 }],
        sourceStat: "elementalMastery",
        sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
        sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
        sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
        sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
        target: "damageBonus"
      },
      {
        coefficientParameterId: "a4-tri-karma-critical-rate-per-elemental-mastery",
        kind: "source_stat",
        label: "固有天赋 · 慧明缘觉智论",
        minimumSourceAscension: 4,
        snapshotChecks: [{ expectedCoefficient: 0.0003, talentLevel: 1 }],
        sourceStat: "elementalMastery",
        sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
        sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
        sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
        sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
        target: "critRate"
      }
    ],
    kind: "damage",
    parameterReferences: [
      {
        groupId: "skill",
        id: "tri-karma-purification-attack-ratio",
        parameterIndex: 2,
        source: "talent",
        talentSlot: "skill"
      },
      {
        groupId: "passive2",
        id: "a4-elemental-mastery-threshold",
        parameterIndex: 0,
        source: "talent",
        talentSlot: "passive"
      },
      {
        groupId: "passive2",
        id: "a4-elemental-mastery-maximum-counted",
        parameterIndex: 1,
        source: "talent",
        talentSlot: "passive"
      },
      {
        groupId: "passive2",
        id: "a4-tri-karma-damage-bonus-per-elemental-mastery",
        parameterIndex: 2,
        source: "talent",
        talentSlot: "passive"
      },
      {
        groupId: "passive2",
        id: "a4-tri-karma-critical-rate-per-elemental-mastery",
        parameterIndex: 3,
        source: "talent",
        talentSlot: "passive"
      }
    ],
    scalingStat: "attack",
    scenarioParameters: [
      {
        allowedValues: [0, 1],
        defaultValue: 0,
        id: "c6-karmic-oblivion-ready",
        label: "C6 大辨圆成之实：心景幻成后已命中蕴种印目标",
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
            parameterId: "c6-karmic-oblivion-ready",
            values: [
              { multiplier: 0, parameterValue: 0 },
              { multiplier: 0, parameterValue: 1 }
            ]
          },
          damagePartId: "tri-karma-purification-karmic-oblivion",
          hitCount: { kind: "scenario_parameter", parameterId: "c6-karmic-oblivion-ready" },
          id: "tri-karma-purification-karmic-oblivion",
          snapshot: "hit"
        }
      ],
      duration: 1
    }
  }
}

export const nahidaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "nahida.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("nahida", 6),
    ...declareWeaponHitCapabilities(nahidaDefinition),
    declareHitCapability("nahida.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["dendro"]),
    { ...declareHitCapability("nahida.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["dendro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 }, requiredReactionFamily: "any" },
  ],
  actions: [
    {
      characterId: "Nahida",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.403048, talentLevel: 1 },
            { expectedCoefficient: 0.725486, talentLevel: 10 }
          ]
        }
      ],
      element: nahidaDefinition.element,
      evaluator: "declared_direct",
      id: "nahida.normal.auto.first_hit",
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
      characterId: "Nahida",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "all-schemes-to-know-press-damage",
          id: "all-schemes-to-know-press",
          snapshotChecks: [
            { expectedCoefficient: 0.984, talentLevel: 1 },
            { expectedCoefficient: 1.7712, talentLevel: 10 }
          ]
        }
      ],
      element: nahidaDefinition.element,
      evaluator: "declared_direct",
      id: "nahida.skill.all_schemes_to_know.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "all-schemes-to-know-press-damage",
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
      characterId: "Nahida",
      damageKind: "direct",
      damageParts: [
        {
          id: "tri-karma-purification",
          scalingTerms: [
            {
              coefficientParameterId: "tri-karma-purification-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.032, talentLevel: 1 },
                { expectedCoefficient: 1.8576, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "tri-karma-purification-elemental-mastery-ratio",
              snapshotChecks: [
                { expectedCoefficient: 2.064, talentLevel: 1 },
                { expectedCoefficient: 3.7152, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: nahidaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-tri-karma-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 慧明缘觉智论",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.001, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
          sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
          sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
          sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
          target: "damageBonus"
        },
        {
          coefficientParameterId: "a4-tri-karma-critical-rate-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 慧明缘觉智论",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0003, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
          sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
          sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
          sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
          target: "critRate"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tri-karma-purification-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "tri-karma-purification-elemental-mastery-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-elemental-mastery-threshold",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-elemental-mastery-maximum-counted",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-tri-karma-damage-bonus-per-elemental-mastery",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-tri-karma-critical-rate-per-elemental-mastery",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "tri-karma-purification",
            elementalApplication: { icd: { kind: "none" } },
            id: "tri-karma-purification",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Nahida",
      damageKind: "direct",
      damageParts: [
        {
          id: "tri-karma-purification",
          scalingTerms: [
            {
              coefficientParameterId: "tri-karma-purification-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.032, talentLevel: 1 },
                { expectedCoefficient: 1.8576, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "tri-karma-purification-elemental-mastery-ratio",
              snapshotChecks: [
                { expectedCoefficient: 2.064, talentLevel: 1 },
                { expectedCoefficient: 3.7152, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: nahidaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit.spread",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-tri-karma-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 慧明缘觉智论",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.001, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
          sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
          sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
          sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
          target: "damageBonus"
        },
        {
          coefficientParameterId: "a4-tri-karma-critical-rate-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 慧明缘觉智论",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0003, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          sourceStatMaximumParameterId: "a4-elemental-mastery-maximum-counted",
          sourceStatMaximumSnapshotChecks: [{ expectedCoefficient: 800, talentLevel: 1 }],
          sourceStatOffsetParameterId: "a4-elemental-mastery-threshold",
          sourceStatOffsetSnapshotChecks: [{ expectedCoefficient: 200, talentLevel: 1 }],
          target: "critRate"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tri-karma-purification-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "tri-karma-purification-elemental-mastery-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-elemental-mastery-threshold",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-elemental-mastery-maximum-counted",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-tri-karma-damage-bonus-per-elemental-mastery",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-tri-karma-critical-rate-per-elemental-mastery",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    createKarmicOblivionAction(false),
    createKarmicOblivionAction(true)
  ],
  actionEffects: [
    createShrinePyroBonus(1, 0),
    createShrinePyroBonus(2, 0),
    {
      activation: "maximum_reachable",
      id: "nahida.passive.compassion_illuminated.shrine_of_maya.on_field_elemental_mastery",
      label: "净善摄受明论 · 摩耶之殿内当前场上角色获得队伍分享前最高元素精通的25%（至多250点）",
      requiresRecipientOnField: true,
      source: { characterId: "Nahida", kind: "character", minimumSourceAscension: 1 },
      target: "elementalMastery",
      value: {
        aggregation: "party_max",
        kind: "final_elemental_mastery",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive1",
            id: "a1-on-field-elemental-mastery-share-cap",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive1",
            id: "a1-party-highest-elemental-mastery-share-ratio",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Nahida",
  constellations: nahidaConstellations,
  metrics: [
    {
      actionId: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
      characterId: "Nahida",
      id: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
      kind: "damage",
      label: "所闻遍计 / 灭净三业单次触发 · 无反应",
      sourceActionId: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit.spread",
      characterId: "Nahida",
      id: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit.spread",
      kind: "damage",
      label: "所闻遍计 / 灭净三业单次触发 · 蔓激化",
      sourceActionId: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit.spread",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
      characterId: "Nahida",
      id: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "大辨圆成之实 / 灭净三业·业障除单次触发 · 无反应",
      sourceActionId: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread",
      characterId: "Nahida",
      id: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "大辨圆成之实 / 灭净三业·业障除单次触发 · 蔓激化",
      sourceActionId: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One first normal-attack hit and one initial All Schemes to Know press hit are verified as lower-level attack-scaling Dendro hits. The selected neutral Tri-Karma Purification metric is one dynamic Dendro hit on a target already marked by Seed of Skandha after that target triggers an Elemental Reaction or takes Dendro Core damage. Its base includes the skill's attack and elemental-mastery ratios, but it declares no fixed reaction. A separate selected metric fixes one such hit as Spread, without constructing the setup. Both Tri-Karma metrics accept the actual on- or off-field source, without changing the foreground identity. The existing prepared Shrine of Maya also supplies the Pyro-count damage bonus only to Tri-Karma and Karmic Oblivion: C1 counts one additional Pyro character, at most the two-character tier, and the parameter reads the cumulative effective Burst level including C5. At ascension 1+, Compassion Illuminated grants only the actual foreground recipient 25% of the party's highest pre-share final Elemental Mastery, capped at 250; multiple shares read the same pre-share snapshot. At ascension 4+, Awakening Elucidated's capped Elemental-Mastery-above-200 damage-bonus and Critical-Rate conversion is included. C2's selected enemy-debuff snapshot means a target already marked by Nahida and already affected by Quicken, Aggravate, or Spread has 30% Defense reduction for its following eight seconds. C4 uses the selected enemy count as the existing marked-enemy preparation and grants Nahida herself the exact 100/120/140/160 Elemental Mastery tier, regardless of her evaluated action or field presence; the same pre-share source snapshot feeds A1 without giving teammates the raw C4 bonus. At C6, two dedicated metrics expose one on-field Karmic Oblivion instance as 200% Attack + 400% Elemental Mastery, with neutral and Spread variants. C2 additionally assumes Nahida's own Seed mark is prepared: Burning/Bloom/Hyperbloom/Burgeon use independent fixed 20% CRIT Rate and 100% CRIT DMG; Lunar-Bloom alone gains 10% CRIT Rate and 20% CRIT DMG, for on- and off-field recipients. Ordinary panel CRIT does not replace the transformative critical values. Unimplemented C1 trigger-interval clauses remain explicit in constellations.ts; duration, C6 quota and timing are not inferred as additional single-hit damage.",
  label: nahidaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
