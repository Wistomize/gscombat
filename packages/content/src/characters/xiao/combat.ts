import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { xiaoDefinition } from "./definition.js"
import { xiaoConstellations, xiaoConstellationProjection } from "./constellations.js"

export const xiaoCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "xiao.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("xiao", 1, {"initialUses":2}),
    ...xiaoConstellationProjection.capabilities,
    { id: "xiao.kit.plunge-access", label: "靖妖傩舞提高自身跳跃能力", kind: "plunge_access", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    ...declareWeaponHitCapabilities(xiaoDefinition),
    declareHitCapability("xiao.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["anemo"]),
  {
    id: "xiao.burst.bane_of_all_evil.self_hp_loss", label: "靖妖傩舞 · 持续消耗自身生命值",
    kind: "hp_loss", recipient: "self", sourceFieldPresence: "on_field", sustained: true
  }],
  actions: [
    {
      characterId: "Xiao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lemniscatic-wind-cycling-damage",
          id: "lemniscatic-wind-cycling",
          snapshotChecks: [
            { expectedCoefficient: 2.528, talentLevel: 1 },
            { expectedCoefficient: 4.5504, talentLevel: 10 }
          ]
        }
      ],
      element: xiaoDefinition.element,
      evaluator: "declared_direct",
      id: "xiao.skill.lemniscatic_wind_cycling",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lemniscatic-wind-cycling-damage",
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
      characterId: "Xiao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.27544, talentLevel: 1 },
            { expectedCoefficient: 0.49141, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xiao.normal.auto.first_hit",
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
      attackKind: "plunge",
      plungeImpactDamagePartIds: ["bane-of-all-evil-high-plunge"],
      characterId: "Xiao",
      damageKind: "direct",
      deterministicSnapshotCapabilities: ["after_primary_burst"],
      damageParts: [
        {
          coefficientParameterId: "high-plunge-damage",
          id: "bane-of-all-evil-high-plunge",
          snapshotChecks: [
            { expectedCoefficient: 2.043855, talentLevel: 1 },
            { expectedCoefficient: 4.040179, talentLevel: 10 }
          ]
        }
      ],
      element: xiaoDefinition.element,
      evaluator: "declared_direct",
      id: "xiao.burst.bane_of_all_evil.high_plunge",
      fieldPresence: "on_field",
      intrinsicEffects: [
        {
          coefficientParameterId: "bane-of-all-evil-damage-bonus",
          kind: "flat",
          label: "元素爆发 · 靖妖傩舞",
          snapshotChecks: [
            { expectedCoefficient: 0.5845, talentLevel: 1 },
            { expectedCoefficient: 0.952, talentLevel: 10 }
          ],
          target: "damageBonus"
        },
        {
          coefficientParameterId: "a1-bane-damage-bonus-per-stage",
          kind: "flat",
          label: "固有天赋 · 降魔·平妖大圣",
          minimumSourceAscension: 1,
          scenarioParameterMultiplier: {
            parameterId: "a1-bane-extra-stage-count",
            values: [
              { multiplier: 1, parameterValue: 0 },
              { multiplier: 2, parameterValue: 1 },
              { multiplier: 3, parameterValue: 2 },
              { multiplier: 4, parameterValue: 3 },
              { multiplier: 5, parameterValue: 4 }
            ]
          },
          snapshotChecks: [{ expectedCoefficient: 0.05, talentLevel: 1 }],
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "high-plunge-damage",
          // GO 98aafa1f: Characters/Xiao/index.tsx dm.plunging.high = auto[12]; auto[8] is charged.
          parameterIndex: 12,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "burst",
          id: "bane-of-all-evil-damage-bonus",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive1",
          id: "a1-bane-damage-bonus-per-stage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1, 2, 3, 4],
          defaultValue: 4,
          id: "a1-bane-extra-stage-count",
          label: "A1 靖妖傩舞额外层数（每3秒+5%）",
          maximumValue: 4,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Xiao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lemniscatic-wind-cycling-damage",
          id: "c6-free-lemniscatic-wind-cycling",
          snapshotChecks: [
            { expectedCoefficient: 2.528, talentLevel: 1 },
            { expectedCoefficient: 4.5504, talentLevel: 10 }
          ]
        }
      ],
      element: xiaoDefinition.element,
      evaluator: "declared_direct",
      id: "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lemniscatic-wind-cycling-damage",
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
          id: "c6-free-lemniscatic-wind-cycling-current",
          label: "C6 降魔·护法夜叉 / 下落攻击命中至少两名敌人后的免费风轮两立",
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
              parameterId: "c6-free-lemniscatic-wind-cycling-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-free-lemniscatic-wind-cycling",
            elementalApplication: { icd: { kind: "none" } },
            id: "c6-free-lemniscatic-wind-cycling",
            minimumSourceConstellation: 6,
            triggerCapability: {
              kind: "damage_hit", provider: "source", recipient: "source",
              hitKinds: ["plunge"], elements: ["anemo"]
            },
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    ...xiaoConstellationProjection.actionEffects,
    {
      activation: "maximum_reachable",
      id: "xiao.passive.conqueror_of_evil.tamer_of_demons.c6_skill.maximum_damage_bonus",
      label: "降魔·平妖大圣 · C6 免费风轮两立处于靖妖傩舞满5层（伤害提高25%）",
      source: { characterId: "Xiao", kind: "character", minimumSourceAscension: 1 },
      requiresSourceOnField: true,
      target: "damageBonus",
      targetFilter: {
        actionIds: ["xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter", multiplier: 5,
        parameter: { groupId: "passive1", id: "a1-damage-bonus-per-stage", parameterIndex: 0, source: "talent", talentSlot: "passive" }
      }
    },
    {
      activation: "maximum_reachable",
      id: "xiao.passive.dissolution.eon_fall.c6_skill.maximum_damage_bonus",
      label: "坏劫·国土碾尘 · C6 免费风轮两立已有3层（元素战技伤害提高45%）",
      source: { characterId: "Xiao", kind: "character", minimumSourceAscension: 4 },
      requiresSourceOnField: true,
      target: "damageBonus",
      targetFilter: {
        actionIds: ["xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter", multiplier: 3,
        parameter: { groupId: "passive2", id: "a4-skill-damage-bonus-per-stack", parameterIndex: 1, source: "talent", talentSlot: "passive" }
      }
    }
  ],
  characterId: "Xiao",
  constellations: xiaoConstellations,
  metrics: [
    {
      actionId: "xiao.burst.bane_of_all_evil.high_plunge",
      characterId: "Xiao",
      id: "xiao.burst.bane_of_all_evil.high_plunge",
      kind: "damage",
      label: "靖妖傩舞 / 高空下落攻击（无反应）",
      sourceActionId: "xiao.burst.bane_of_all_evil.high_plunge",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling",
      characterId: "Xiao",
      id: "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "降魔·护法夜叉 / 下落命中至少两名敌人后的免费风轮两立单次伤害",
      sourceActionId: "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "靖妖傩舞高空下落以最终攻击×auto[12]结算，Q增伤及A1的5%至25%进入普通增伤区；A1默认满25%，可调。C2仅本人真实后台25%充能；C4仅本人真实前台生命严格低于50%时100%防御，后台生命未知不推断。C6免费风轮两立需真实前台且至少两名敌人，只算一次E，准备A1满25%与A4满45%战技增伤，不吃Q的普攻/重击/下落专属增伤，不推算一秒连放次数或循环。",
  label: xiaoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: xiaoConstellationProjection.talentLevelConstellationBonuses
}
