import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { dahliaDefinition } from "./definition.js"
import { dahliaConstellations, dahliaConstellationProjection, dahliaFavorPrepared, dahliaC6AttackSpeedEffectId } from "./constellations.js"

const a4AttackSpeedEffectId = "dahlia.passive.spirited_prayer.attack_speed"

export const dahliaCombatCoverage: CharacterCombatCoverage = {
  constellations: dahliaConstellations,
  capabilities: [
    declareSkillCastCapability("dahlia", 1),
    { id: "dahlia.kit.retained-shield", label: "圣眷护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(dahliaDefinition),
    declareHitCapability("dahlia.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Dahlia",
      element: dahliaDefinition.element,
      id: "dahlia.burst.radiant_psalter.favonian_favor.shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "radiant-psalter-shield-flat-absorption",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "radiant-psalter-shield-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Dahlia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "mist-ritual-purification-damage",
          id: "mist-ritual-purification",
          snapshotChecks: [
            { expectedCoefficient: 2.328, talentLevel: 1 },
            { expectedCoefficient: 4.1904, talentLevel: 10 }
          ]
        }
      ],
      element: dahliaDefinition.element,
      evaluator: "declared_direct",
      id: "dahlia.skill.mist_ritual_purification",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "mist-ritual-purification-damage",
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
      characterId: "Dahlia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "radiant-psalter-initial-aoe-damage",
          id: "radiant-psalter-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 4.064, talentLevel: 1 },
            { expectedCoefficient: 7.3152, talentLevel: 10 }
          ]
        }
      ],
      element: dahliaDefinition.element,
      evaluator: "declared_direct",
      id: "dahlia.burst.radiant_psalter.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "radiant-psalter-initial-aoe-damage",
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
  characterId: "Dahlia",
  actionEffects: [
    ...dahliaConstellationProjection.actionEffects,
    { activation: "automatic", id: a4AttackSpeedEffectId, label: "黠巧欢愉的祈颂 · A4 生命转攻速（上限20%）",
      lifecycle: dahliaFavorPrepared, requiresRecipientOnField: true,
      source: { characterId: "Dahlia", kind: "character", minimumSourceAscension: 4 },
      target: "attackSpeedBonus", value: { kind: "final_hp", maximumValue: { kind: "fixed", value: 0.2 },
        multiplier: { kind: "talent_parameter", parameter: { source: "talent", talentSlot: "passive", groupId: "passive2",
          parameterIndex: 0, id: "spirited-prayer-hp-to-attack-speed" } } }
    }
  ],
  detail:
    "单面圣眷护盾为最终生命×有效Q等级burst[2]+burst[1]，再乘受盾者强效；C2默认祝颂重新唤盾后，前台获得25%强效。完整攻速为A4最终生命×0.000005（最多20%）再加C6的10%，分别校验突破/命座；仅真实前台受益。保留原指标ID兼容旧选择，低命也可查询攻速。不合计盾刷新次数，不把攻速换算成单次伤害，复活不另作治疗指标。",
  label: dahliaDefinition.name,
  metrics: [
    {
      characterId: "Dahlia",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "radiant-psalter-shield-flat-absorption",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 323.5577, talentLevel: 1 },
          { expectedValue: 711.8809, talentLevel: 10 }
        ]
      },
      id: "dahlia.burst.radiant_psalter.favonian_favor.base_absorption",
      kind: "scalar",
      label: "纯耀的祷咏 / 圣眷护盾吸收量（非水元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "burst",
          id: "radiant-psalter-shield-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.0336, talentLevel: 1 },
          { expectedValue: 0.06048, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_on_field", label: "受益角色必须为真实前台" }],
      scalingStat: "hp",
      semantic: "shield",
      sourceShieldCapabilityId: "dahlia.kit.retained-shield",
      sourceActionId: "dahlia.burst.radiant_psalter.favonian_favor.shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      characterId: "Dahlia",
      id: "dahlia.burst.radiant_psalter.favonian_favor.attack_speed_bonus",
      legacyIds: ["dahlia.constellation.6.may_all_rejoice.favonian_favor.attack_speed_bonus"],
      kind: "scalar",
      label: "纯耀的祷咏 / 西风之眷·攻击速度提升",
      ratio: 0,
      postCapActionEffectIds: [a4AttackSpeedEffectId, dahliaC6AttackSpeedEffectId],
      recipientRequirements: [{ kind: "recipient_on_field", label: "受益角色必须为真实前台" }],
      semantic: "attack_speed_bonus",
      sourceActionId: "dahlia.burst.radiant_psalter.favonian_favor.shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  status: "draft",
  talentLevelConstellationBonuses: dahliaConstellationProjection.talentLevelConstellationBonuses
}
