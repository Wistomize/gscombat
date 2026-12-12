import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { zibaiDefinition } from "./definition.js"
import { zibaiConstellations, zibaiConstellationProjection, zibaiFourthLunarActionId } from "./constellations.js"

export const zibaiCombatCoverage: CharacterCombatCoverage = {
  constellations: zibaiConstellations,
  capabilities: [
    { id: "zibai.kit.lunar_crystallize-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "on_field", sustained: true, specialReactions: ["lunar_crystallize"] },
    declareSkillCastCapability("zibai", 4),
    { id: "zibai.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_crystallize"] },
    ...declareWeaponHitCapabilities(zibaiDefinition),
    declareHitCapability("zibai.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "Zibai",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.505542, talentLevel: 1 },
            { expectedCoefficient: 0.999328, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "zibai.normal.auto.first_hit",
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
      characterId: "Zibai",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "tri-sphere-eminence-first-hit-damage",
          id: "tri-sphere-eminence-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.2696, talentLevel: 1 },
            { expectedCoefficient: 2.28528, talentLevel: 10 }
          ]
        }
      ],
      element: zibaiDefinition.element,
      evaluator: "declared_direct",
      id: "zibai.burst.tri_sphere_eminence.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "tri-sphere-eminence-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Zibai",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "tri-sphere-eminence-second-hit-lunar-crystallize-damage",
          id: "tri-sphere-eminence-second-hit-lunar-crystallize",
          snapshotChecks: [
            { expectedCoefficient: 1.77744, talentLevel: 1 },
            { expectedCoefficient: 3.199392, talentLevel: 10 }
          ]
        }
      ],
      element: zibaiDefinition.element,
      evaluator: "declared_special_reaction",
      id: "zibai.burst.tri_sphere_eminence.second_hit.lunar_crystallize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "tri-sphere-eminence-second-hit-lunar-crystallize-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "defense",
      specialReaction: { kind: "lunar_crystallize" },
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Zibai",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "spirit-steed-stride-second-hit-lunar-crystallize-damage",
          id: "spirit-steed-stride-second-hit-lunar-crystallize",
          snapshotChecks: [
            { expectedCoefficient: 1.40968, talentLevel: 1 },
            { expectedCoefficient: 2.537424, talentLevel: 10 }
          ]
        }
      ],
      element: zibaiDefinition.element,
      evaluator: "declared_special_reaction",
      id: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "spirit-steed-stride-second-hit-lunar-crystallize-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      specialReaction: { kind: "lunar_crystallize" },
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Zibai", id: zibaiFourthLunarActionId, kind: "damage", status: "verified",
      fieldPresence: "on_field", damageKind: "direct", evaluator: "declared_direct",
      element: "geo", scalingStat: "defense", talentSlot: "normal", attackKind: "normal",
      damageParts: [{ id: "fourth-lunar-hit", coefficientParameterId: "fourth-lunar-hit",
        snapshotChecks: [{ expectedCoefficient: 0.29456, talentLevel: 1 },
          { expectedCoefficient: 0.530208, talentLevel: 10 }] }],
      parameterReferences: [{ id: "fourth-lunar-hit", source: "talent", groupId: "skill",
        parameterIndex: 2, talentSlot: "skill" }],
      timeline: { duration: 1, damageEvents: [
        { id: "fourth-lunar-hit", damagePartId: "fourth-lunar-hit", at: 0, snapshot: "hit",
          minimumMoonsignLevel: "ascendant_gleam", maximumSourceConstellation: 3,
          specialReaction: { kind: "lunar_crystallize" } },
        { id: "moon-splendor-fourth-lunar-hit", damagePartId: "fourth-lunar-hit", at: 0, snapshot: "hit",
          minimumMoonsignLevel: "ascendant_gleam", minimumSourceConstellation: 4,
          coefficientMultiplier: { kind: "fixed", multiplier: 2.5 },
          specialReaction: { kind: "lunar_crystallize" } }
      ] }
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "primary_same_element_teammate_count", minimum: 1 },
      id: "zibai.passive.other_geo.defense_percent.stack_1",
      label: "叠嶂峦岫出云 · 第1名其他岩元素角色（防御力提高15%）",
      source: { characterId: "Zibai", kind: "character", minimumSourceAscension: 4 },
      target: "defensePercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "defense-percent-per-other-geo-character",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "primary_same_element_teammate_count", minimum: 2 },
      id: "zibai.passive.other_geo.defense_percent.stack_2",
      label: "叠嶂峦岫出云 · 第2名其他岩元素角色（防御力提高15%）",
      source: { characterId: "Zibai", kind: "character", minimumSourceAscension: 4 },
      target: "defensePercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "defense-percent-per-other-geo-character",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "primary_same_element_teammate_count", minimum: 3 },
      id: "zibai.passive.other_geo.defense_percent.stack_3",
      label: "叠嶂峦岫出云 · 第3名其他岩元素角色（防御力提高15%）",
      source: { characterId: "Zibai", kind: "character", minimumSourceAscension: 4 },
      target: "defensePercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "defense-percent-per-other-geo-character",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    ...[1, 2, 3].map((stack) => ({
      activation: "maximum_reachable" as const,
      condition: { elements: ["hydro" as const], kind: "team_element_count" as const, minimum: stack },
      id: `zibai.passive.hydro_teammate.elemental_mastery.stack_${stack}`,
      label: `叠嶂峦岫出云 · 第${stack}名水元素角色（元素精通提高60点）`,
      source: { characterId: "Zibai", kind: "character" as const, minimumSourceAscension: 4 },
      target: "elementalMastery" as const,
      targetFilter: { recipientSourceRelation: "source" as const },
      value: {
        kind: "talent_parameter" as const,
        parameter: {
          groupId: "passive2" as const,
          id: "elemental-mastery-per-hydro-character",
          parameterIndex: 1,
          source: "talent" as const,
          talentSlot: "passive" as const
        }
      }
    })),
    {
      activation: "maximum_reachable",
      id: "zibai.passive.lunar_crystallize_base_damage_bonus",
      label: "月兆祝赐·浮明若流 · 月结晶基础伤害加成",
      source: { characterId: "Zibai", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_crystallize"] },
      value: {
        kind: "source_final_defense",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-crystallize-base-damage-bonus-maximum",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.01,
          parameter: {
            groupId: "passive3",
            id: "lunar-crystallize-base-damage-bonus-per-100-defense",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceDefenseSnapshotEffectIds: [
          "zibai.passive.other_geo.defense_percent.stack_1",
          "zibai.passive.other_geo.defense_percent.stack_2",
          "zibai.passive.other_geo.defense_percent.stack_3",
          "illuga.constellation.4.active_character.defense"
        ]
      }
    },
    {
      activation: "maximum_reachable",
      id: "zibai.passive.selenic_descent.spirit_steed_second_hit.base_damage",
      label: "月下素娥降仙 · 太阴降（灵驹飞踏第二段伤害增加值为60%防御力）",
      source: { characterId: "Zibai", kind: "character", minimumSourceAscension: 1 },
      target: "specialReactionFlatDamageAddition",
      targetFilter: {
        actionIds: ["zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"],
        recipientSourceRelation: "source",
        specialReactionKinds: ["lunar_crystallize"]
      },
      value: {
        kind: "source_final_defense",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive1",
            id: "spirit-steed-second-hit-defense-addition",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceDefenseSnapshotEffectIds: [
          "zibai.passive.other_geo.defense_percent.stack_1",
          "zibai.passive.other_geo.defense_percent.stack_2",
          "zibai.passive.other_geo.defense_percent.stack_3",
          "illuga.constellation.4.active_character.defense"
        ]
      }
    },
    ...zibaiConstellationProjection.actionEffects
  ],
  characterId: "Zibai",
  metrics: [
    {
      actionId: zibaiFourthLunarActionId, sourceActionId: zibaiFourthLunarActionId, id: zibaiFourthLunarActionId,
      characterId: "Zibai", kind: "damage", status: "verified", target: "enemy",
      label: "天地忽然身 / 满辉普攻第四段额外月结晶单次伤害"
    },
    {
      actionId: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize",
      characterId: "Zibai",
      id: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize",
      kind: "damage",
      label: "天地忽然身 / 灵驹飞踏第二段月结晶单次命中",
      sourceActionId: "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "zibai.burst.tri_sphere_eminence.first_hit",
      characterId: "Zibai",
      id: "zibai.burst.tri_sphere_eminence.first_hit",
      kind: "damage",
      label: "三垣威仪法 / 第一段岩元素单次命中",
      sourceActionId: "zibai.burst.tri_sphere_eminence.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "zibai.burst.tri_sphere_eminence.second_hit.lunar_crystallize",
      characterId: "Zibai",
      id: "zibai.burst.tri_sphere_eminence.second_hit.lunar_crystallize",
      kind: "damage",
      label: "三垣威仪法 / 第二段月结晶单次命中",
      sourceActionId: "zibai.burst.tri_sphere_eminence.second_hit.lunar_crystallize",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "灵驹飞踏第二段读取有效E的skill[1]；突破一后的60%防御及满辉C2额外550%防御放在精通/反应增伤之后，仅飞踏使用。C1默认首次飞踏，C2默认月转时隙已准备、全队前后台月结晶增伤30%；C6默认消耗100浮光，本次及随后3秒本人月结晶擢升48%。满辉普攻第四段额外月结晶独立读取skill[2]，C4起默认月涣华已准备、自身倍率乘2.5，不放大外部后置加值；初辉整段不生成。Q第一段普通岩伤与第二段月结晶分别保留。不计算循环、资源生成或跨动作次数消耗。",
  label: zibaiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: zibaiConstellationProjection.talentLevelConstellationBonuses
}
