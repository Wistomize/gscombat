import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { yaeMikoConstellationProjection, yaeMikoConstellations } from "./constellations.js"
import { yaeMikoDefinition } from "./definition.js"

const stellarConductApplicationsParameter = {
  defaultValue: 12,
  id: "stored-elemental-applications",
  label: "当前极星辉域已储存元素附着次数",
  maximumValue: 12,
  minimumValue: 0
} as const

const c2SesshouSakuraRankFourParameter = {
  allowedValues: [0, 1],
  defaultValue: 0,
  id: "c2-sesshou-sakura-rank-four",
  label: "C2 望月吼哕声 / 三座杀生樱提升至肆阶",
  maximumValue: 0,
  minimumValue: 0,
  rangeBySourceConstellation: [
    { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 2, minimumValue: 1 }
  ]
} as const

export const yaeMikoCombatCoverage: CharacterCombatCoverage = {
  constellations: yaeMikoConstellations,
  capabilities: [
    { id: "yae-miko.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("yae-miko", 5, {"initialUses":3}),
    { id: "yae-miko.kit.stellar-damage", label: "辉映状态下自身造成星烁反应伤害", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"], requiredTeamReaction: "stellar_superconduct" },
    ...declareWeaponHitCapabilities(yaeMikoDefinition),
    declareHitCapability("yae-miko.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
    { ...declareHitCapability("yae-miko.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["electro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "YaeMiko",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.396584, talentLevel: 1 },
            { expectedCoefficient: 0.713851, talentLevel: 10 }
          ]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_direct",
      id: "yae_miko.normal.auto.first_hit",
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
      characterId: "YaeMiko",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yakan-evocation-sesshou-sakura-level-one-damage",
          id: "sesshou-sakura-level-one-bolt",
          snapshotChecks: [
            { expectedCoefficient: 0.60672, talentLevel: 1 },
            { expectedCoefficient: 1.092096, talentLevel: 10 }
          ]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_direct",
      id: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_one_bolt",
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "yakan-evocation-sesshou-sakura-level-one-damage",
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
      additiveReaction: { bonus: 0, kind: "aggravate" },
      characterId: "YaeMiko",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yakan-evocation-sesshou-sakura-level-three-damage",
          id: "sesshou-sakura-level-three-bolt-aggravate",
          snapshotChecks: [
            { expectedCoefficient: 0.948, talentLevel: 1 },
            { expectedCoefficient: 1.7064, talentLevel: 10 }
          ]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_direct",
      id: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt.aggravate",
      fieldPresence: "any",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sesshou-sakura-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 启蜇之祝词",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0015, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "yakan-evocation-sesshou-sakura-level-three-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-sesshou-sakura-damage-bonus-per-elemental-mastery",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [c2SesshouSakuraRankFourParameter],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: c2SesshouSakuraRankFourParameter.id,
              values: [
                { multiplier: 1, parameterValue: 0 },
                { multiplier: 1.25, parameterValue: 1 }
              ]
            },
            damagePartId: "sesshou-sakura-level-three-bolt-aggravate",
            id: "sesshou-sakura-current-rank-bolt-aggravate",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "YaeMiko",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "purification-proclamation-radiance-stellar-superconduct-damage",
          id: "purification-proclamation-radiance-stellar-superconduct-damage",
          snapshotChecks: [{ expectedCoefficient: 2, talentLevel: 1 }]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_special_reaction",
      id: "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct",
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "lockedPassive",
          id: "purification-proclamation-radiance-stellar-superconduct-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [stellarConductApplicationsParameter],
      specialReaction: {
        kind: "stellar_superconduct",
        stellarStoredElementalApplicationsParameterId: stellarConductApplicationsParameter.id
      },
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "YaeMiko",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yakan-evocation-sesshou-sakura-level-three-damage",
          id: "sesshou-sakura-level-three-bolt",
          snapshotChecks: [
            { expectedCoefficient: 0.948, talentLevel: 1 },
            { expectedCoefficient: 1.7064, talentLevel: 10 }
          ]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_direct",
      id: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt",
      fieldPresence: "any",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sesshou-sakura-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 启蜇之祝词",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0015, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "yakan-evocation-sesshou-sakura-level-three-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-sesshou-sakura-damage-bonus-per-elemental-mastery",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [c2SesshouSakuraRankFourParameter],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: c2SesshouSakuraRankFourParameter.id,
              values: [
                { multiplier: 1, parameterValue: 0 },
                { multiplier: 1.25, parameterValue: 1 }
              ]
            },
            damagePartId: "sesshou-sakura-level-three-bolt",
            id: "sesshou-sakura-current-rank-bolt",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "YaeMiko",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "great-secret-art-tenko-kenshin-initial-lightning-damage",
          id: "great-secret-art-tenko-kenshin-initial-lightning",
          snapshotChecks: [
            { expectedCoefficient: 2.6, talentLevel: 1 },
            { expectedCoefficient: 4.68, talentLevel: 10 }
          ]
        }
      ],
      element: yaeMikoDefinition.element,
      evaluator: "declared_direct",
      id: "yae_miko.burst.great_secret_art_tenko_kenshin.initial_lightning",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "great-secret-art-tenko-kenshin-initial-lightning-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: yaeMikoConstellationProjection.actionEffects,
  characterId: "YaeMiko",
  metrics: [
    {
      actionId: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt",
      characterId: "YaeMiko",
      id: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt",
      kind: "damage",
      label: "野干役咒·杀生樱 / 三座杀生樱单次落雷（C2起肆阶、无反应）",
      sourceActionId: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt.aggravate",
      characterId: "YaeMiko",
      id: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt.aggravate",
      kind: "damage",
      label: "野干役咒·杀生樱 / 三座杀生樱单次落雷（C2起肆阶、超激化）",
      sourceActionId: "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt.aggravate",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct",
      characterId: "YaeMiko",
      id: "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct",
      kind: "damage",
      label: "祓所之讬宣 / 辉映·星超导额外伤害（200%攻击力）",
      sourceActionId: "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "保留三座杀生樱单次落雷、超激化及祓所之讬宣200%攻击星超导三个指标；不合入此前80%普通雷伤或A1另一段50%星伤。三座杀生樱默认已布置、相互连接并命中过，C2起肆阶倍率为叁阶的1.25倍，C3/C5累计读取有效E/Q等级。C1仅本人能触发超导／星超导或造成合法星超导伤害时，自动准备全队50%雷伤与星超导增伤；C2本人和真实前台各200精通，本人前台不重复，不给其他后台。C4命中后全队20%雷伤自动准备，升级C4本人Q另加100%普通增伤。C6杀生樱无视60%防御、本人星超导暴伤200%分别作用于对应类别。全部命座沿统一归属投影和真实前后台链路求值；范围、能量、持续时间和循环次数不折算单次伤害。",
  label: yaeMikoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: yaeMikoConstellationProjection.talentLevelConstellationBonuses
}
