import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type {
  CharacterCombatCoverage,
  CombatActionMetadata,
  CombatDamageMetricDefinition
} from "../../combat/types.js"

import { mavuikaDefinition } from "./definition.js"
import { MAVUIKA_FULL_FIGHTING_SPIRIT, MAVUIKA_KIONGOZI_DAMAGE_BONUS_PER_POINT, mavuikaKiongoziEffects } from "./effects.js"
import {
  mavuikaC6FlamestriderCrashActionIds,
  mavuikaC6NightsoulHitActionIds,
  mavuikaConstellationProjection,
  mavuikaConstellations
} from "./constellations.js"

function createMavuikaC6NightsoulHitAction(
  id: string,
  reaction: CombatActionMetadata["amplifyingReaction"]
): CombatActionMetadata {
  const damagePartId = id.split(".").slice(-2).join("-")
  return {
    ...(reaction ? { amplifyingReaction: reaction } : {}),
    ...(reaction ? { noReactionActionId: mavuikaC6FlamestriderCrashActionIds.some((candidate) => candidate === id)
      ? mavuikaC6NightsoulHitActionIds.flamestriderCrash.none : mavuikaC6NightsoulHitActionIds.scorchingRing.none } : {}),
    characterId: "Mavuika",
    damageKind: "direct",
    damageParts: [
      {
        coefficientParameterId: "the-named-moment-skill-damage",
        id: damagePartId,
        snapshotChecks: [
          { expectedCoefficient: 0.744, talentLevel: 1 },
          { expectedCoefficient: 1.3392, talentLevel: 10 }
        ]
      }
    ],
    element: mavuikaDefinition.element,
    evaluator: "declared_direct",
    fieldPresence: mavuikaC6FlamestriderCrashActionIds.some((candidate) => candidate === id) ? "off_field" : "on_field",
    id,
    kind: "damage",
    parameterReferences: [
      {
        groupId: "skill",
        id: "the-named-moment-skill-damage",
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
        id: "c6-all-fire-armaments-hit-ready",
        label: "C6 「人之名」解放：对应诸火武装追加攻击命中",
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
            parameterId: "c6-all-fire-armaments-hit-ready",
            values: [
              { multiplier: 0, parameterValue: 0 },
              { multiplier: 0, parameterValue: 1 }
            ]
          },
          damagePartId,
          id: damagePartId,
          snapshot: "hit"
        }
      ],
      duration: 1
    }
  }
}

function createMavuikaC6DamageMetric(actionId: string, label: string): CombatDamageMetricDefinition {
  return {
    actionId,
    characterId: "Mavuika",
    id: actionId,
    kind: "damage",
    minimumSourceConstellation: 6,
    label,
    sourceActionId: actionId,
    status: "verified",
    target: "enemy"
  }
}

export const mavuikaCombatCoverage: CharacterCombatCoverage = {
  constellations: mavuikaConstellations,
  capabilities: [
    { id: "mavuika.kit.nightsoul-state", label: "本人夜魂加持状态", kind: "nightsoul_state", recipient: "self", sourceFieldPresence: "any", sustained: true },
    declareSkillCastCapability("mavuika", 13),
    ...declareWeaponHitCapabilities(mavuikaDefinition),
    declareHitCapability("mavuika.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
    { ...declareHitCapability("mavuika.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true, "any"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Mavuika",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.80035, talentLevel: 1 },
            { expectedCoefficient: 1.582088, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "mavuika.normal.auto.first_hit",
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
      characterId: "Mavuika",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "the-named-moment-skill-damage",
          id: "the-named-moment-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.744, talentLevel: 1 },
            { expectedCoefficient: 1.3392, talentLevel: 10 }
          ]
        }
      ],
      element: mavuikaDefinition.element,
      evaluator: "declared_direct",
      id: "mavuika.skill.the_named_moment.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "the-named-moment-skill-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      characterId: "Mavuika",
      damageKind: "direct",
      damageParts: [
        {
          id: "sunfell-slice",
          scalingTerms: [
            {
              coefficientParameterId: "sunfell-slice-base-damage",
              snapshotChecks: [
                { expectedCoefficient: 4.448, talentLevel: 1 },
                { expectedCoefficient: 8.0064, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "fighting-spirit",
              coefficientParameterId: "sunfell-slice-damage-increase-per-fighting-spirit",
              snapshotChecks: [
                { expectedCoefficient: 0.016, talentLevel: 1 },
                { expectedCoefficient: 0.0288, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: mavuikaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sunfell-slice-damage-bonus-per-fighting-spirit",
          kind: "flat",
          label: "固有天赋 · 基扬戈兹",
          minimumSourceAscension: 4,
          scenarioParameterMultiplier: {
            base: 0,
            parameterId: "fighting-spirit",
            perParameterValue: 1
          },
          snapshotChecks: [{ expectedCoefficient: 0.0001, talentLevel: 1 }],
          target: "damageBonus",
          valueMultiplier: MAVUIKA_KIONGOZI_DAMAGE_BONUS_PER_POINT / 0.0001
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "sunfell-slice-base-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "sunfell-slice-damage-increase-per-fighting-spirit",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive2",
          id: "a4-sunfell-slice-damage-bonus-per-fighting-spirit",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: MAVUIKA_FULL_FIGHTING_SPIRIT,
          id: "fighting-spirit",
          label: "战意（手填整数，100 至 200；默认满战意）",
          maximumValue: MAVUIKA_FULL_FIGHTING_SPIRIT,
          minimumValue: 100
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      characterId: "Mavuika",
      damageKind: "direct",
      damageParts: [
        {
          id: "sunfell-slice",
          scalingTerms: [
            {
              coefficientParameterId: "sunfell-slice-base-damage",
              snapshotChecks: [
                { expectedCoefficient: 4.448, talentLevel: 1 },
                { expectedCoefficient: 8.0064, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "fighting-spirit",
              coefficientParameterId: "sunfell-slice-damage-increase-per-fighting-spirit",
              snapshotChecks: [
                { expectedCoefficient: 0.016, talentLevel: 1 },
                { expectedCoefficient: 0.0288, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: mavuikaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "mavuika.burst.hour_of_burning_skies.sunfell_slice.cryo_aura_melt",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sunfell-slice-damage-bonus-per-fighting-spirit",
          kind: "flat",
          label: "固有天赋 · 基扬戈兹",
          minimumSourceAscension: 4,
          scenarioParameterMultiplier: {
            base: 0,
            parameterId: "fighting-spirit",
            perParameterValue: 1
          },
          snapshotChecks: [{ expectedCoefficient: 0.0001, talentLevel: 1 }],
          target: "damageBonus",
          valueMultiplier: MAVUIKA_KIONGOZI_DAMAGE_BONUS_PER_POINT / 0.0001
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "sunfell-slice-base-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "sunfell-slice-damage-increase-per-fighting-spirit",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive2",
          id: "a4-sunfell-slice-damage-bonus-per-fighting-spirit",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: MAVUIKA_FULL_FIGHTING_SPIRIT,
          id: "fighting-spirit",
          label: "战意（手填整数，100 至 200；默认满战意）",
          maximumValue: MAVUIKA_FULL_FIGHTING_SPIRIT,
          minimumValue: 100
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.flamestriderCrash.none, undefined),
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.flamestriderCrash.vaporize, {
      bonus: 0,
      kind: "vaporize_reverse"
    }),
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.flamestriderCrash.melt, {
      bonus: 0,
      kind: "melt_forward"
    }),
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.scorchingRing.none, undefined),
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.scorchingRing.vaporize, {
      bonus: 0,
      kind: "vaporize_reverse"
    }),
    createMavuikaC6NightsoulHitAction(mavuikaC6NightsoulHitActionIds.scorchingRing.melt, {
      bonus: 0,
      kind: "melt_forward"
    })
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1 },
      id: "mavuika.passive.gift_of_flaming_flowers.after_nightsoul_burst.attack_percent",
      label: "固有天赋 · 炎花献礼（夜魂迸发后10秒，攻击力提高）",
      source: { characterId: "Mavuika", kind: "character", minimumSourceAscension: 1 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.3 }
    },
    ...mavuikaKiongoziEffects,
    ...mavuikaConstellationProjection.actionEffects
  ],
  characterId: "Mavuika",
  metrics: [
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.flamestriderCrash.none,
      "「人之名」解放 / C6 焚曜之环追加驰轮车冲撞（后台）·无反应"
    ),
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.flamestriderCrash.vaporize,
      "「人之名」解放 / C6 焚曜之环追加驰轮车冲撞（后台）·水底蒸发"
    ),
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.flamestriderCrash.melt,
      "「人之名」解放 / C6 焚曜之环追加驰轮车冲撞（后台）·冰底融化"
    ),
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.scorchingRing.none,
      "「人之名」解放 / C6 驰轮车形态灼热焚曜之环单次命中（前台）·无反应"
    ),
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.scorchingRing.vaporize,
      "「人之名」解放 / C6 驰轮车形态灼热焚曜之环单次命中（前台）·水底蒸发"
    ),
    createMavuikaC6DamageMetric(
      mavuikaC6NightsoulHitActionIds.scorchingRing.melt,
      "「人之名」解放 / C6 驰轮车形态灼热焚曜之环单次命中（前台）·冰底融化"
    ),
    {
      actionId: "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize",
      characterId: "Mavuika",
      id: "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize",
      kind: "damage",
      label: "死生之炉 / 日灼一击·水底蒸发",
      sourceActionId: "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "mavuika.burst.hour_of_burning_skies.sunfell_slice.cryo_aura_melt",
      characterId: "Mavuika",
      id: "mavuika.burst.hour_of_burning_skies.sunfell_slice.cryo_aura_melt",
      kind: "damage",
      label: "死生之炉 / 日灼一击·冰底融化",
      sourceActionId: "mavuika.burst.hour_of_burning_skies.sunfell_slice.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One uninfused first normal hit and The Named Moment's initial hit remain verified raw actions without assuming Nightsoul preparation. The selected on-field core hit is one Hour of Burning Skies Sunfell Slice: Attack × (burst[0] + Fighting Spirit × burst[2]). Fighting Spirit is an action-owned manual integer input from 100 through 200 and defaults to the full 200. At full Fighting Spirit, the pinned snapshot resolves to 764.8% Attack at Burst Level 1 and 1376.64% at Level 10. At Ascension 1+, Gift of Flaming Flowers automatically adds 30% Attack after a party-reachable Nightsoul Burst. At Ascension 4+, Sunfell Slice retains its dynamic 0.002 × Fighting Spirit Kiongozi bonus. Other on-field recipients use the approved full post-Burst 40% snapshot; these paths are disjoint. C4 adds another 10% to the current foreground recipient. Both buffs survive Mavuika's exit but do not benefit off-field damage. C1 remains an explicit current snapshot because its eight-second Attack window depends on when Fighting Spirit was last gained. C2 adds 200 Base Attack only to the explicitly maintained Nightsoul Sunfell Slice and C6 additional-hit metrics, plus another 120% final Attack to Sunfell Slice's base damage. C3 and C5 retain cumulative talent levels. The 200%-Attack C6 crash is an off-field Ring-triggered metric; the once-per-three-seconds 500%-Attack Scorching Ring is an on-field riding metric. The approved teammate default prepares Mavuika's off-field Ring, whose C2 20% enemy Defense reduction affects both foreground and background damage. An explicitly foreground Mavuika instead needs C6 for the riding Ring's 20% reduction; the two forms never stack to 40%. Each C6 hit retains its own 200%/500% identity and no-reaction, Hydro-aura Vaporize and Cryo-aura Melt variants. Nightsoul generation, traversal, trigger cadence beyond the selected hit, and full rotations remain outside these metrics.",
  label: mavuikaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: mavuikaConstellationProjection.talentLevelConstellationBonuses
}
