import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { colleiConstellationProjection, colleiConstellations } from "./constellations.js"
import { colleiDefinition } from "./definition.js"

export const colleiCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "collei.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "collei.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("collei", 1),
    ...declareWeaponHitCapabilities(colleiDefinition),
    declareHitCapability("collei.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
  ],
  actions: [
    {
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Collei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "floral-sidewinder-outbound-damage",
          id: "floral-sidewinder-outbound",
          snapshotChecks: [
            { expectedCoefficient: 1.512, talentLevel: 1 },
            { expectedCoefficient: 2.7216, talentLevel: 10 }
          ]
        }
      ],
      element: colleiDefinition.element,
      evaluator: "declared_direct",
      id: "collei.skill.floral_sidewinder.outbound.spread",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "floral-sidewinder-outbound-damage",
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
      characterId: "Collei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "trump-card-kitty-initial-explosion-damage",
          id: "trump-card-kitty-initial-explosion",
          snapshotChecks: [
            { expectedCoefficient: 2.01824, talentLevel: 1 },
            { expectedCoefficient: 3.632832, talentLevel: 10 }
          ]
        }
      ],
      element: colleiDefinition.element,
      evaluator: "declared_direct",
      id: "collei.burst.trump_card_kitty.initial_explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "trump-card-kitty-initial-explosion-damage",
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
      characterId: "Collei",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "trump-card-kitty-leap-damage",
          id: "trump-card-kitty-leap",
          snapshotChecks: [
            { expectedCoefficient: 0.43248, talentLevel: 1 },
            { expectedCoefficient: 0.778464, talentLevel: 10 }
          ]
        }
      ],
      element: colleiDefinition.element,
      evaluator: "declared_direct",
      id: "collei.burst.trump_card_kitty.leap_tick",
      kind: "damage",
      fieldPresence: "off_field",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      parameterReferences: [
        {
          groupId: "burst",
          id: "trump-card-kitty-leap-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Collei",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-mini-cuilein-anbar",
          scalingTerms: [{ fixedCoefficient: 2, minimumSourceConstellation: 6, stat: "attack" }]
        }
      ],
      element: colleiDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
      kind: "damage",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-mini-cuilein-anbar-ready",
          label: "C6 坠镞为林：飞叶轮命中并产生迷你柯里安巴",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "passive",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "c6-mini-cuilein-anbar",
            hitCount: { kind: "scenario_parameter", parameterId: "c6-mini-cuilein-anbar-ready" },
            id: "c6-mini-cuilein-anbar",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: colleiConstellationProjection.actionEffects,
  characterId: "Collei",
  constellations: colleiConstellations,
  metrics: [
    {
      actionId: "collei.skill.floral_sidewinder.outbound.spread",
      characterId: "Collei",
      id: "collei.skill.floral_sidewinder.outbound.spread",
      kind: "damage",
      label: "拂花偈叶 / 去程单次命中 · 蔓激化",
      sourceActionId: "collei.skill.floral_sidewinder.outbound.spread",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "collei.burst.trump_card_kitty.leap_tick",
      characterId: "Collei",
      id: "collei.burst.trump_card_kitty.leap_tick",
      kind: "damage",
      label: "猫猫秘宝 / 柯里安巴单次跃动伤害（无反应）",
      sourceActionId: "collei.burst.trump_card_kitty.leap_tick",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
      characterId: "Collei",
      id: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "坠镞为林 / 迷你柯里安巴单次伤害 · 蔓激化",
      sourceActionId: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
      status: "verified",
      target: "enemy"
    }
  ],
  detail: [
    "The first selected metric is one outbound Floral Sidewinder hit against a Quickened target, using skill[0] and",
    "one fixed Spread reaction. The second selected metric is one Trump-Card Kitty leap tick against one enemy:",
    "Attack × burst[1], or 43.248% Attack at Burst Level 1 and 77.8464% at Level 10, with no preset aura or reaction.",
    "The burst's initial explosion remains a separately verified raw action but is not its selected periodic output. C4",
    "defaults to a prepared post-Burst window: all other teammates gain 60 Elemental Mastery on or off field,",
    "while Collei herself is excluded. Duration, range and rotation history are not simulated. At C6, a dedicated metric calculates the independently applying",
    "200% Attack Mini Cuilein-Anbar hit and its own Spread against the same Quickened target; it is absent through C5.",
    "That independent C6 hit is neither Skill nor Burst damage and does not scale with talent levels. C1 grants",
    "20% Energy Recharge only while Collei is actually off-field, including eligible Emblem conversion without a party share.",
    "A1/C2 Sprout is a separate damage source omitted by user decision, not merged into these metrics.",
    "The return hit, leap count and duration, other elemental auras",
    "and reactions, and other character states remain outside the selected metrics."
  ].join(" "),
  label: colleiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: colleiConstellationProjection.talentLevelConstellationBonuses
}
