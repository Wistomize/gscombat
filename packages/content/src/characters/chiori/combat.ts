import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { chioriDefinition } from "./definition.js"
import { chioriConstellations, chioriConstellationProjection } from "./constellations.js"
import { chioriCoordinatedActionId, chioriKinuActionId, chioriTriggeredActions } from "./actions.js"
import { chioriBrocadedCollarEffect } from "./effects.js"

export const chioriCombatCoverage: CharacterCombatCoverage = {
  constellations: chioriConstellations,
  capabilities: [
    { id: "chiori.kit.normal-infusion", label: "量体裁衣 · 岩附魔", kind: "normal_attack_infusion", elements: ["geo"], recipient: "self", sourceFieldPresence: "on_field", sustained: true, minimumSourceAscension: 1 },
    declareSkillCastCapability("chiori", 6),
    ...chioriConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(chioriDefinition),
    declareHitCapability("chiori.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
    { ...declareHitCapability("chiori.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["geo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Chiori",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.494104, talentLevel: 1 },
            { expectedCoefficient: 0.976718, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "chiori.normal.auto.first_hit",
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
      characterId: "Chiori",
      damageKind: "direct",
      damageParts: [
        {
          id: "tamoto-attack",
          scalingTerms: [
            {
              coefficientParameterId: "tamoto-attack-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.8208, talentLevel: 1 },
                { expectedCoefficient: 1.47744, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "tamoto-attack-defense-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.026, talentLevel: 1 },
                { expectedCoefficient: 1.8468, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        }
      ],
      element: chioriDefinition.element,
      evaluator: "declared_direct",
      id: "chiori.skill.fluttering_hasode.tamoto_attack",
      fieldPresence: "off_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tamoto-attack-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "tamoto-attack-defense-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Chiori",
      damageKind: "direct",
      damageParts: [
        {
          id: "hiyoku-twin-blades",
          scalingTerms: [
            {
              coefficientParameterId: "hiyoku-twin-blades-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 2.5632, talentLevel: 1 },
                { expectedCoefficient: 4.61376, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "hiyoku-twin-blades-defense-ratio",
              snapshotChecks: [
                { expectedCoefficient: 3.204, talentLevel: 1 },
                { expectedCoefficient: 5.7672, talentLevel: 10 }
              ],
              stat: "defense"
            }
          ]
        }
      ],
      element: chioriDefinition.element,
      evaluator: "declared_direct",
      id: "chiori.burst.hiyoku_twin_blades",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "hiyoku-twin-blades-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "hiyoku-twin-blades-defense-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      attackKind: "normal",
      characterId: "Chiori",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "c6-tailor-made-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.494104, talentLevel: 1 },
            { expectedCoefficient: 0.976718, talentLevel: 10 }
          ]
        }
      ],
      element: chioriDefinition.element,
      evaluator: "declared_direct",
      id: "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit",
      fieldPresence: "on_field",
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
          id: "c6-tailor-made-normal-attack-current",
          label: "C6 万理一空：已触发量体裁衣后续效果并进行普通攻击",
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
            minimumSourceConstellation: 6,
            minimumSourceAscension: 1,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-tailor-made-normal-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-tailor-made-normal-attack-first-hit",
            id: "c6-tailor-made-normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    ...chioriTriggeredActions
  ],
  actionEffects: [chioriBrocadedCollarEffect(0), ...chioriConstellationProjection.actionEffects],
  characterId: "Chiori",
  metrics: [
    {
      actionId: "chiori.skill.fluttering_hasode.tamoto_attack",
      characterId: "Chiori",
      id: "chiori.skill.fluttering_hasode.single_tamoto_attack",
      kind: "damage",
      label: "羽袖一触 / 单个「袖」单次攻击",
      sourceActionId: "chiori.skill.fluttering_hasode.tamoto_attack",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: chioriCoordinatedActionId,
      characterId: "Chiori",
      id: "chiori.skill.fluttering_hasode.coordinated_tamoto_attack",
      kind: "damage",
      label: "量体裁衣 / 单次协同攻击（后台，上挑倍率）",
      sourceActionId: chioriCoordinatedActionId,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: chioriKinuActionId, characterId: "Chiori", id: chioriKinuActionId,
      kind: "damage", minimumSourceConstellation: 2,
      label: "绢 / 单次攻击（后台，袖倍率的170%）", sourceActionId: chioriKinuActionId,
      status: "verified", target: "enemy"
    },
    {
      actionId: "chiori.burst.hiyoku_twin_blades",
      characterId: "Chiori",
      id: "chiori.burst.hiyoku_twin_blades",
      kind: "damage",
      label: "二刀之形·比翼 / 技能伤害",
      sourceActionId: "chiori.burst.hiyoku_twin_blades",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit",
      characterId: "Chiori",
      id: "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "万理一空 / C6 裁锦岩附魔普通攻击首段（235%防御力加算，无反应）",
      sourceActionId: "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Separate single-hit metrics use Tamoto's own ATK/DEF coefficients, A1's upward-sweep coefficients, one C2 Kinu at 170% of Tamoto's own coefficients, and the burst. The coordinated hit requires ascension one and an actual foreground teammate's normal/charged/plunging hit capability. C4 adds Kinu opportunities, not a three-doll damage multiplier. C6's 235% DEF addition belongs to the same base stage of own Normal Attacks; the dedicated Geo-infused action also requires A1. The reviewed C6 follow-up prepares a four-second E cooldown for equipment opportunities, not extra damage events. Doll lifetime and counts are not a rotation metric.",
  label: chioriDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: chioriConstellationProjection.talentLevelConstellationBonuses
}
