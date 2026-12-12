import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kaedeharaKazuhaDefinition } from "./definition.js"
import { kaedeharaKazuhaConstellations, kaedeharaKazuhaConstellationProjection } from "./constellations.js"

export const kaedeharaKazuhaCombatCoverage: CharacterCombatCoverage = {
  constellations: kaedeharaKazuhaConstellations,
  capabilities: [
    ...kaedeharaKazuhaConstellationProjection.capabilities,
    { id: "kaedehara-kazuha.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("kaedehara-kazuha", 1),
    { id: "kaedehara-kazuha.kit.plunge-access", label: "千早振振腾空后进行乱岚拨止", kind: "plunge_access", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    ...declareWeaponHitCapabilities(kaedeharaKazuhaDefinition),
    declareHitCapability("kaedehara-kazuha.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "KaedeharaKazuha",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "chihayaburu-press-skill-damage",
          id: "chihayaburu-press-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.92, talentLevel: 1 },
            { expectedCoefficient: 3.456, talentLevel: 10 }
          ]
        }
      ],
      element: kaedeharaKazuhaDefinition.element,
      evaluator: "declared_direct",
      id: "kaedehara_kazuha.skill.chihayaburu.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "chihayaburu-press-skill-damage",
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
      characterId: "KaedeharaKazuha",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "kazuha-slash-initial-slash-damage",
          id: "kazuha-slash-initial-slash",
          snapshotChecks: [
            { expectedCoefficient: 2.624, talentLevel: 1 },
            { expectedCoefficient: 4.7232, talentLevel: 10 }
          ]
        }
      ],
      element: kaedeharaKazuhaDefinition.element,
      evaluator: "declared_direct",
      id: "kaedehara_kazuha.burst.kazuha_slash.initial_slash",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "kazuha-slash-initial-slash-damage",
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
      attackKind: "normal",
      characterId: "KaedeharaKazuha",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "c6-crimson-momiji-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.44978, talentLevel: 1 },
            { expectedCoefficient: 0.8891, talentLevel: 10 }
          ]
        }
      ],
      element: kaedeharaKazuhaDefinition.element,
      evaluator: "declared_direct",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit",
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
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-crimson-momiji-normal-attack-current",
          label: "C6 血赤叶红：施放千早振或万叶之一刀后的风附魔普通攻击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-crimson-momiji-normal-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-crimson-momiji-normal-attack-first-hit",
            id: "c6-crimson-momiji-normal-attack-first-hit",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      attackKind: "charged",
      characterId: "KaedeharaKazuha",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-first-hit-damage",
          id: "c6-crimson-momiji-charged-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.43, talentLevel: 1 },
            { expectedCoefficient: 0.85, talentLevel: 10 }
          ]
        },
        {
          coefficientParameterId: "charged-attack-second-hit-damage",
          id: "c6-crimson-momiji-charged-attack-second-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.74648, talentLevel: 1 },
            { expectedCoefficient: 1.4756, talentLevel: 10 }
          ]
        }
      ],
      element: kaedeharaKazuhaDefinition.element,
      evaluator: "declared_direct",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_charged_attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-first-hit-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "charged-attack-second-hit-damage",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-crimson-momiji-charged-attack-current",
          label: "C6 血赤叶红：施放千早振或万叶之一刀后的风附魔重击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-crimson-momiji-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-crimson-momiji-charged-attack-first-hit",
            id: "c6-crimson-momiji-charged-attack-first-hit",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          },
          {
            at: 0.1,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-crimson-momiji-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-crimson-momiji-charged-attack-second-hit",
            id: "c6-crimson-momiji-charged-attack-second-hit",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      attackKind: "plunge",
      plungeImpactDamagePartIds: ["c6-crimson-momiji-high-plunge"],
      characterId: "KaedeharaKazuha",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "high-plunge-damage",
          id: "c6-crimson-momiji-high-plunge",
          snapshotChecks: [
            { expectedCoefficient: 2.043855, talentLevel: 1 },
            { expectedCoefficient: 4.040179, talentLevel: 10 }
          ]
        }
      ],
      element: kaedeharaKazuhaDefinition.element,
      evaluator: "declared_direct",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "high-plunge-damage",
          parameterIndex: 11,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-crimson-momiji-high-plunge-current",
          label: "C6 血赤叶红：施放千早振或万叶之一刀后的风附魔高空下落攻击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-crimson-momiji-high-plunge-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-crimson-momiji-high-plunge",
            id: "c6-crimson-momiji-high-plunge",
            minimumSourceConstellation: 6,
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
      id: "kaedehara_kazuha.passive.poetics_of_fuubutsu.elemental_damage_bonus",
      label: "风物之诗咏 · 对应元素伤害加成",
      source: { characterId: "KaedeharaKazuha", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro", "hydro", "electro", "cryo"] },
      value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 0.0004 } }
    },
    ...kaedeharaKazuhaConstellationProjection.actionEffects
  ],
  characterId: "KaedeharaKazuha",
  metrics: [
    {
      characterId: "KaedeharaKazuha",
      id: "kaedehara_kazuha.passive.poetics_of_fuubutsu.elemental_damage_bonus",
      kind: "scalar",
      label: "风物之诗咏 / 对应元素伤害加成",
      recipientRequirements: [],
      minimumSourceAscension: 4,
      ratio: 0.0004,
      scalingStat: "elementalMastery",
      semantic: "damage_bonus",
      sourceActionId: "kaedehara_kazuha.skill.chihayaburu.press",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit",
      characterId: "KaedeharaKazuha",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "血赤叶红 / C6 风附魔普通攻击首段（精通转增伤、无反应）",
      sourceActionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_charged_attack",
      characterId: "KaedeharaKazuha",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_charged_attack",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "血赤叶红 / C6 风附魔重击两段合计（精通转增伤、无反应）",
      sourceActionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_charged_attack",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge",
      characterId: "KaedeharaKazuha",
      id: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "血赤叶红 / C6 风附魔高空下落攻击（精通转增伤、无反应）",
      sourceActionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Chihayaburu's press hit and Kazuha Slash's initial slash use cumulative C3/C5 talent levels. C1 prepares reduced skill cooldown and one E-to-Q-to-E reset only for equipment opportunities. Poetics of Fuubutsu exposes 0.04% corresponding-element damage bonus per final Elemental Mastery. The explicitly selected C2 field grants 200 mastery once to Kazuha himself or the actual foreground teammate, including support-source evaluation. The three C6 metrics retain their prepared Anemo infusion and 0.2% mastery-scaled Normal/Charged/Plunging damage bonus; both metric and event gates require C6. Competing external infusions are explicitly recorded as an unresolved boundary. Hold damage, Midare Ranzan, absorption, subsequent burst ticks and rotation totals are not added to these metrics.",
  label: kaedeharaKazuhaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kaedeharaKazuhaConstellationProjection.talentLevelConstellationBonuses
}
