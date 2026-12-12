import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities, whileSourceOnField } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { cynoConstellationProjection, cynoConstellations } from "./constellations.js"
import { cynoDefinition } from "./definition.js"
import { cynoActionIds, cynoForegroundNormalCapability, cynoPreparedBoltCount } from "./preparation.js"

export const cynoCombatCoverage: CharacterCombatCoverage = {
  constellations: cynoConstellations,
  capabilities: [
    { id: "cyno.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("cyno", 3),
    ...declareWeaponHitCapabilities(cynoDefinition),
    declareHitCapability("cyno.kit.pactsworn-normal-hit", "启途誓使前台雷元素普攻命中", ["normal"], ["electro"], true, "on_field"),
    declareHitCapability("cyno.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Cyno",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "secret-rite-chasmic-soulfarer-ordinary-damage",
          id: "secret-rite-chasmic-soulfarer-ordinary",
          snapshotChecks: [
            { expectedCoefficient: 1.304, talentLevel: 1 },
            { expectedCoefficient: 2.3472, talentLevel: 10 }
          ]
        }
      ],
      element: cynoDefinition.element,
      evaluator: "declared_direct",
      id: "cyno.skill.secret_rite_chasmic_soulfarer.ordinary",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "secret-rite-chasmic-soulfarer-ordinary-damage",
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
      characterId: "Cyno",
      damageKind: "direct",
      damageParts: [
        {
          id: "pactsworn-pathclearer-normal-attack-first-hit",
          scalingTerms: [
            {
              coefficientParameterId: "pactsworn-pathclearer-normal-attack-first-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.782832, talentLevel: 1 },
                { expectedCoefficient: 1.547459, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "featherfall-judgment-normal-attack-elemental-mastery-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 1.5, talentLevel: 1 }],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      deterministicSnapshotCapabilities: ["after_primary_burst"],
      element: cynoDefinition.element,
      evaluator: "declared_direct",
      id: "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "pactsworn-pathclearer-normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive2",
          id: "featherfall-judgment-normal-attack-elemental-mastery-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Cyno",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-duststalker-bolt",
          scalingTerms: [
            {
              coefficientParameterId: "c6-duststalker-bolt-attack-ratio",
              snapshotChecks: [{ expectedCoefficient: 1, talentLevel: 1 }],
              stat: "attack"
            },
            {
              coefficientParameterId: "c6-duststalker-bolt-elemental-mastery-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 2.5, talentLevel: 1 }],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: cynoDefinition.element,
      evaluator: "declared_direct",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
      fieldPresence: "on_field",
      preparedParameters: [cynoPreparedBoltCount(false)],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "c6-duststalker-bolt-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "c6-duststalker-bolt-elemental-mastery-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-duststalker-bolt-ready",
          label: "C6 渡荒之雷已触发",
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
              parameterId: "c6-duststalker-bolt-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-duststalker-bolt",
            id: "c6-duststalker-bolt",
            minimumSourceAscension: 1,
            minimumSourceConstellation: 6,
            triggerCapability: cynoForegroundNormalCapability,
            hitCount: { kind: "scenario_parameter", parameterId: "prepared-duststalker-bolt-count" },
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      additiveReaction: { bonus: 0, kind: "aggravate" },
      characterId: "Cyno",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-duststalker-bolt",
          scalingTerms: [
            {
              coefficientParameterId: "c6-duststalker-bolt-attack-ratio",
              snapshotChecks: [{ expectedCoefficient: 1, talentLevel: 1 }],
              stat: "attack"
            },
            {
              coefficientParameterId: "c6-duststalker-bolt-elemental-mastery-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 2.5, talentLevel: 1 }],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: cynoDefinition.element,
      evaluator: "declared_direct",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
      fieldPresence: "on_field",
      preparedParameters: [cynoPreparedBoltCount(false)],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "c6-duststalker-bolt-attack-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "c6-duststalker-bolt-elemental-mastery-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-duststalker-bolt-ready",
          label: "C6 渡荒之雷已触发",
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
              parameterId: "c6-duststalker-bolt-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-duststalker-bolt",
            id: "c6-duststalker-bolt",
            minimumSourceAscension: 1,
            minimumSourceConstellation: 6,
            triggerCapability: cynoForegroundNormalCapability,
            hitCount: { kind: "scenario_parameter", parameterId: "prepared-duststalker-bolt-count" },
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Cyno",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-stellar-duststalker-bolt",
          scalingTerms: [
            {
              coefficientParameterId: "c6-stellar-duststalker-bolt-attack-ratio",
              snapshotChecks: [{ expectedCoefficient: 2, talentLevel: 1 }],
              stat: "attack"
            }
          ]
        }
      ],
      element: cynoDefinition.element,
      evaluator: "declared_direct",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct",
      fieldPresence: "on_field",
      preparedParameters: [cynoPreparedBoltCount(true)],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "c6-stellar-duststalker-bolt-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-stellar-duststalker-bolt-ready",
          label: "C6 渡荒之雷星超导已触发",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        },
        {
          defaultValue: 0,
          id: "stored-elemental-applications",
          label: "手填：当前极星辉域已储存元素附着次数（0–12次）",
          maximumValue: 12,
          minimumValue: 0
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
              parameterId: "c6-stellar-duststalker-bolt-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-stellar-duststalker-bolt",
            id: "c6-stellar-duststalker-bolt",
            minimumSourceAscension: 1,
            minimumSourceConstellation: 6,
            triggerCapability: cynoForegroundNormalCapability,
            hitCount: { kind: "scenario_parameter", parameterId: "prepared-duststalker-bolt-count" },
            snapshot: "hit",
            specialReaction: {
              kind: "stellar_superconduct",
              stellarStoredElementalApplicationsParameterId: "stored-elemental-applications"
            }
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "cyno.burst.sacred_rite_wolfs_swiftness.elemental_mastery",
      label: "圣仪·煟煌随狼行 · 启途誓使状态元素精通提高100点",
      lifecycle: whileSourceOnField("启途誓使已准备，只在赛诺本人真实前台维持；退场不把Q的100精通转交队友。"),
      source: { characterId: "Cyno", kind: "character" },
      target: "elementalMastery",
      targetFilter: {
        actionIds: [
          "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
          "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
          "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
          "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct"
        ],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 100 }
    },
    {
      activation: "automatic", id: "cyno.passive.authority_over_the_nine_bows.starsame.flat_addition",
      label: "九弓的执命 · A4 渡荒之雷·星偕（反应增伤后加算600%最终精通）",
      source: { characterId: "Cyno", kind: "character", minimumSourceAscension: 4 },
      lifecycle: whileSourceOnField("只有本人前台、辉映资格成立的星偕事件可获得此加值；整段资格由事件校验。"),
      target: "specialReactionFlatDamageAddition",
      targetFilter: { actionIds: [cynoActionIds.stellarBolt], recipientSourceRelation: "source",
        specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true },
      value: { kind: "final_elemental_mastery", multiplier: { kind: "talent_parameter", parameter: {
        id: "starsame-elemental-mastery-flat-ratio", groupId: "passive2", parameterIndex: 2,
        source: "talent", talentSlot: "passive"
      } } }
    },
    ...cynoConstellationProjection.actionEffects
  ],
  characterId: "Cyno",
  metrics: [
    {
      actionId: "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
      characterId: "Cyno",
      id: "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
      kind: "damage",
      label: "圣仪·煟煌随狼行 / 启途誓使状态普攻一段（无反应）",
      sourceActionId: "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
      characterId: "Cyno",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "渡荒之雷 / 单雷伤害（无反应）",
      sourceActionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
      characterId: "Cyno",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "渡荒之雷 / 单雷伤害·超激化",
      sourceActionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct",
      characterId: "Cyno",
      id: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "渡荒之雷·星偕 / 单雷星超导伤害",
      sourceActionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "启途誓使普攻一段读取有效Q倍率；本人真实前台Q状态100精通，A4再加150%精通同段基础值。C1辉映偕日共升200精通只给真实前台持有者，C2的80%星超导增伤同样仅给该持有者，普通50%雷伤只给赛诺。C6保留三个单雷指标：需A1且本人前台，非辉映为100%攻击＋A4的250%精通普通雷伤；辉映时替换为星偕，以200%攻击走星超导自身系数、基础提升与精通／反应增伤，再加A4的600%最终精通，最后算双暴、抗性、擢升。两分支不同时触发，低命仍拒绝C6指标，不模拟八雷总伤、攻速、能量或循环。",
  label: cynoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: cynoConstellationProjection.talentLevelConstellationBonuses
}
