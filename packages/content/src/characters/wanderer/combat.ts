import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { wandererDefinition } from "./definition.js"
import { wandererConstellations, wandererConstellationProjection } from "./constellations.js"
import { declareWandererAbsorption, wandererAbsorptionPriority, wandererWindfavoredBurst } from "./absorption.js"

export const wandererCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "wanderer.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("wanderer", 4),
    ...declareWeaponHitCapabilities(wandererDefinition),
    declareHitCapability("wanderer.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Wanderer",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.68714, talentLevel: 1 },
            { expectedCoefficient: 1.3583, talentLevel: 10 }
          ]
        }
      ],
      element: wandererDefinition.element,
      evaluator: "declared_direct",
      id: "wanderer.normal.auto.first_hit",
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
      characterId: "Wanderer",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "hanega-song-of-the-wind-skill-damage",
          id: "hanega-song-of-the-wind-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.952, talentLevel: 1 },
            { expectedCoefficient: 1.7136, talentLevel: 10 }
          ]
        }
      ],
      element: wandererDefinition.element,
      evaluator: "declared_direct",
      id: "wanderer.skill.hanega_song_of_the_wind.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "hanega-song-of-the-wind-skill-damage",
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
      characterId: "Wanderer",
      damageKind: "direct",
      damageParts: [
        {
          id: "windfavored-normal-attack-first-hit",
          scalingTerms: [
            {
              coefficientMultiplierParameterId: "windfavored-normal-attack-damage-multiplier",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 1.329825, talentLevel: 1 },
                { expectedCoefficient: 1.5372, talentLevel: 10 }
              ],
              coefficientParameterId: "normal-attack-first-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.68714, talentLevel: 1 },
                { expectedCoefficient: 1.3583, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: wandererDefinition.element,
      evaluator: "declared_direct",
      id: "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "windfavored-normal-attack-damage-multiplier",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-kuugo-fushoudan-additional-instance",
          label: "C6 空居·终期：风行状态普攻命中后的追加风弹",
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
            damagePartId: "windfavored-normal-attack-first-hit",
            id: "windfavored-normal-attack-first-hit",
            snapshot: "hit"
          },
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-kuugo-fushoudan-additional-instance",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0.4, parameterValue: 1 }
              ]
            },
            damagePartId: "windfavored-normal-attack-first-hit",
            id: "c6-kuugo-fushoudan-additional-instance",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      id: wandererWindfavoredBurst, characterId: "Wanderer", kind: "damage", status: "verified",
      damageKind: "direct", evaluator: "declared_direct", element: "anemo", scalingStat: "attack",
      talentSlot: "burst", fieldPresence: "on_field",
      parameterReferences: [{ id: "kyougen-per-hit", groupId: "burst", parameterIndex: 0,
        source: "talent", talentSlot: "burst" }],
      damageParts: [{ id: "kyougen-five-hits", coefficientParameterId: "kyougen-per-hit", snapshotChecks: [
        { talentLevel: 1, expectedCoefficient: 1.472 }, { talentLevel: 10, expectedCoefficient: 2.6496 }
      ] }],
      timeline: { duration: 1, damageEvents: [{ id: "kyougen-five-hits", damagePartId: "kyougen-five-hits",
        at: 0, hitCount: 5, snapshot: "cast" }] }
    }
  ],
  actionEffects: [
    ...wandererAbsorptionPriority.map(element => declareWandererAbsorption(element)),
    ...wandererConstellationProjection.actionEffects
  ],
  characterId: "Wanderer",
  constellations: wandererConstellations,
  metrics: [
    {
      actionId: "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit",
      characterId: "Wanderer",
      id: "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit",
      kind: "damage",
      label: "羽画·风姿华歌 / 优风倾姿普攻一段（无反应；C6自动追加风弹）",
      sourceActionId: "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: wandererWindfavoredBurst, sourceActionId: wandererWindfavoredBurst, id: wandererWindfavoredBurst,
      characterId: "Wanderer", kind: "damage", status: "verified", target: "enemy",
      label: "狂言·式乐五番 / 优风倾姿内五段合计（已消耗至少50点空居力）"
    }
  ],
  detail:
    "优风倾姿普攻以最终攻击×auto[0]×skill[1]结算，C6追加段仅自身倍率为40%，外部固定加值逐段计算。Q五次命中按有效Q等级、施放快照分别结算后合计，默认已消耗至少50点空居力，C2增加200%普通爆发增伤。A1按队伍火→水→雷→冰能力取最多两种；C4额外未吸收元素可选、默认不计。吸收效果仅本人前台优风倾姿和该状态下Q使用，水/雷续航、A4/C1冲刺风矢不计入本次指标。",
  label: wandererDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: wandererConstellationProjection.talentLevelConstellationBonuses
}
