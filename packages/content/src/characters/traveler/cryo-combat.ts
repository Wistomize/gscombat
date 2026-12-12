import type { CharacterCombatCoverage, CombatDamageEventTemplate, CombatDamageMetricDefinition } from "../../combat/types.js"
import { travelerCryoConstellationProjection } from "./constellations/cryo.js"

const stellarConductApplicationsParameter = {
  defaultValue: 12,
  id: "stellar-conduct-stored-elemental-applications",
  label: "极星辉域已存储元素附着次数",
  maximumValue: 12,
  minimumValue: 0
} as const

// Full Cold Radiance adds two actual hits; lower stacks must not create zero-scaling hits that consume flat buffs.
function iceSpearEvent(hit: number): CombatDamageEventTemplate {
  return {
    id: `ice-spear-${hit}`, damagePartId: "ice-spear", at: 0, snapshot: "hit",
    ...(hit > 3 ? { hitCount: {
      kind: "scenario_parameter_lookup" as const, parameterId: "cold-radiance-stacks",
      values: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(parameterValue => ({ parameterValue, hitCount: parameterValue === 8 ? 1 : 0 }))
    } } : {}),
    specialReaction: { kind: "stellar_superconduct",
      stellarStoredElementalApplicationsParameterId: stellarConductApplicationsParameter.id }
  }
}

const iceSpearEvents = [iceSpearEvent(1), iceSpearEvent(2), iceSpearEvent(3), iceSpearEvent(4), iceSpearEvent(5)] as const

const cryoTravelerDamageActions = [
  {
    attackKind: "charged",
    characterId: "Traveler",
    damageKind: "direct",
    damageParts: [
      {
        id: "icebound-first-slash",
        coefficientParameterId: "charged-attack-first-slash",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.559 }, { talentLevel: 10, expectedCoefficient: 1.105 }]
      },
      {
        id: "icebound-second-slash",
        // The second slash differs between male and female tables; keep the build-owned talent binding.
        coefficientParameterId: "charged-attack-second-slash"
      }
    ],
    element: "cryo",
    evaluator: "declared_direct",
    id: "traveler.cryo.normal.icebound_charged_attack.stellar_superconduct",
    kind: "damage",
    parameterReferences: [
      {
        groupId: "auto",
        id: "charged-attack-first-slash",
        parameterIndex: 5,
        source: "talent",
        talentSlot: "normal"
      },
      {
        groupId: "auto",
        id: "charged-attack-second-slash",
        parameterIndex: 6,
        source: "talent",
        talentSlot: "normal"
      }
    ],
    scenarioParameters: [stellarConductApplicationsParameter],
    scalingStat: "attack",
    timeline: {
      duration: 1,
      damageEvents: [
        { id: "icebound-first-slash", damagePartId: "icebound-first-slash", at: 0, snapshot: "hit",
          specialReaction: { kind: "stellar_superconduct",
            stellarStoredElementalApplicationsParameterId: stellarConductApplicationsParameter.id } },
        { id: "icebound-second-slash", damagePartId: "icebound-second-slash", at: 0, snapshot: "hit",
          specialReaction: { kind: "stellar_superconduct",
            stellarStoredElementalApplicationsParameterId: stellarConductApplicationsParameter.id } }
      ]
    },
    status: "verified",
    talentSlot: "normal",
    travelerElement: "cryo"
  },
  {
    characterId: "Traveler",
    damageKind: "direct",
    damageParts: [
      {
        id: "ice-spear",
        scalingTerms: [
          {
            coefficientParameterId: "stellar-superconduct-spear-hit-damage",
            snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.36754 }, { talentLevel: 10, expectedCoefficient: 0.661572 }],
            stat: "attack"
          },
          {
            coefficientMultiplierScenarioParameterId: "cold-radiance-stacks",
            coefficientParameterId: "stellar-superconduct-cold-radiance-damage-increase",
            snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.018377 }, { talentLevel: 10, expectedCoefficient: 0.033079 }],
            stat: "attack"
          }
        ]
      }
    ],
    element: "cryo",
    evaluator: "declared_direct",
    id: "traveler.cryo.burst.ice_forged_edge.full_cold_radiance.stellar_superconduct",
    kind: "damage",
    // Raw 7.0 burst rows differ from UI order: hit counts 2/3, energy cost 6, stellar coefficients 7/8.
    parameterReferences: [
      {
        groupId: "burst",
        id: "stellar-superconduct-spear-hit-damage",
        parameterIndex: 7,
        source: "talent",
        talentSlot: "burst"
      },
      {
        groupId: "burst",
        id: "stellar-superconduct-cold-radiance-damage-increase",
        parameterIndex: 8,
        source: "talent",
        talentSlot: "burst"
      }
    ],
    scenarioParameters: [
      stellarConductApplicationsParameter,
      {
        defaultValue: 8,
        id: "cold-radiance-stacks",
        label: "施放聚冰成锋时消耗的寒辉层数",
        maximumValue: 8,
        minimumValue: 0
      }
    ],
    timeline: { duration: 1, damageEvents: iceSpearEvents },
    status: "verified",
    talentSlot: "burst",
    travelerElement: "cryo"
  }
] as const

const cryoTravelerDamageMetrics: readonly CombatDamageMetricDefinition[] = [
  {
    actionId: cryoTravelerDamageActions[0].id,
    characterId: "Traveler",
    id: cryoTravelerDamageActions[0].id,
    kind: "damage",
    label: "重击·冰凝 / 辉映·星超导特殊重击总伤害（两段合计）",
    sourceActionId: cryoTravelerDamageActions[0].id,
    status: "verified",
    target: "enemy"
  },
  {
    actionId: cryoTravelerDamageActions[1].id,
    characterId: "Traveler",
    id: cryoTravelerDamageActions[1].id,
    kind: "damage",
    label: "聚冰成锋 / 辉映·星超导总伤害（3段，满8层5段）",
    sourceActionId: cryoTravelerDamageActions[1].id,
    status: "verified",
    target: "enemy"
  }
]

export const travelerCryoCombatCoverage: CharacterCombatCoverage = {
  actions: cryoTravelerDamageActions,
  actionEffects: [
    {
      activation: "automatic",
      id: "traveler.cryo.special_charged_attack.icebound.fixed_attack_scaling",
      label: "异邦的层冰 · 重击·冰凝每段额外造成旅行者140%攻击力的伤害",
      source: { characterId: "Traveler", kind: "character", travelerElement: "cryo" },
      target: "specialReactionBaseDamageFlat",
      targetFilter: {
        actionIds: [cryoTravelerDamageActions[0].id],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "source_final_attack",
        multiplier: { kind: "fixed", value: 1.4 }
      }
    },
    {
      activation: "maximum_reachable",
      id: "traveler.cryo.passive.stellar_benediction.base_damage_bonus",
      label: "星耀祝礼·幻变冰镜 · 基于旅行者攻击力提升全队星超导/星扩散基础伤害（最高7%）",
      source: { characterId: "Traveler", kind: "character", travelerElement: "cryo" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: {
        kind: "source_final_attack",
        maximumValue: { kind: "fixed", value: 0.07 },
        multiplier: { kind: "fixed", value: 0.000035 }
      }
    },
    {
      activation: "maximum_reachable",
      id: "traveler.cryo.passive.clear_ice.elemental_mastery",
      label: "通明的冽冰 · 元素精通提升旅行者攻击力的8%（最高160点）",
      source: { characterId: "Traveler", kind: "character", minimumSourceAscension: 4, travelerElement: "cryo" },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "source_final_attack",
        maximumValue: { kind: "fixed", value: 160 },
        multiplier: { kind: "fixed", value: 0.08 }
      }
    },
    ...travelerCryoConstellationProjection.actionEffects
  ],
  characterId: "Traveler",
  detail:
    "The two selected outputs are Icebound Charged Attack and Ice-Forged Edge in the reviewed Stellar-Superconduct Radiance state. Icebound resolves both gender-specific charged slashes independently, adding 140% Attack to each slash and excluding Self-Sharpening Rime's 80% bonus. Ice-Forged Edge resolves three independent spear hits at 0–7 Cold Radiance stacks, or five at the default eight stacks; each hit consumes applicable external flat-addition charges separately before aggregation. The blessing enters the stellar base-damage-bonus stage, C6 enters the later reaction-damage-bonus stage, and the Attack-derived mastery plus C2 active-character mastery enter the stat stage. Ordinary Cryo and Stellar-Swirl variants remain outside these two selected metrics until one scenario-owned Radiance selector is introduced.",
  label: "旅行者·冰",
  metrics: cryoTravelerDamageMetrics,
  status: "draft",
  talentLevelConstellationBonuses: travelerCryoConstellationProjection.talentLevelConstellationBonuses
}
