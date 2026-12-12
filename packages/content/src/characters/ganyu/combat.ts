import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ganyuConstellationProjection, ganyuConstellations } from "./constellations.js"
import { ganyuDefinition } from "./definition.js"

export const ganyuCombatCoverage: CharacterCombatCoverage = {
  constellations: ganyuConstellations,
  capabilities: [
    { id: "ganyu.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "ganyu.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 2 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("ganyu", 3),
    ...ganyuConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(ganyuDefinition),
    declareHitCapability("ganyu.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Ganyu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "trail-of-the-qilin-skill-damage",
          id: "trail-of-the-qilin-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.32, talentLevel: 1 },
            { expectedCoefficient: 2.376, talentLevel: 10 }
          ]
        }
      ],
      element: ganyuDefinition.element,
      evaluator: "declared_direct",
      id: "ganyu.skill.trail_of_the_qilin.skill_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "trail-of-the-qilin-skill-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      attackKind: "charged",
      characterId: "Ganyu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "frostflake-arrow-hit-damage",
          id: "frostflake-arrow-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.28, talentLevel: 1 },
            { expectedCoefficient: 2.304, talentLevel: 10 }
          ]
        },
        {
          coefficientParameterId: "frostflake-arrow-bloom-damage",
          id: "frostflake-arrow-bloom",
          snapshotChecks: [
            { expectedCoefficient: 2.176, talentLevel: 1 },
            { expectedCoefficient: 3.9168, talentLevel: 10 }
          ]
        }
      ],
      element: ganyuDefinition.element,
      evaluator: "declared_direct",
      id: "ganyu.normal.frostflake_arrow.level_two.hit_and_bloom",
      aimedArrowDamagePartIds: ["frostflake-arrow-hit"],
      intrinsicEffects: [
        {
          coefficientParameterId: "a1-undivided-heart-crit-rate-bonus",
          kind: "flat",
          label: "固有天赋 · 唯此一心",
          minimumSourceAscension: 1,
          snapshotChecks: [{ expectedCoefficient: 0.2, talentLevel: 1 }],
          target: "critRate"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "frostflake-arrow-hit-damage",
          parameterIndex: 8,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "frostflake-arrow-bloom-damage",
          parameterIndex: 9,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "passive1",
          id: "a1-undivided-heart-crit-rate-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          { at: 0, damagePartId: "frostflake-arrow-hit", id: "frostflake-arrow-hit", snapshot: "cast" },
          { at: 0, damagePartId: "frostflake-arrow-bloom", id: "frostflake-arrow-bloom", snapshot: "cast" }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "ganyu.passive.harmony_between_heaven_and_earth.cryo_damage_bonus",
      label: "天地交泰 · 降众天华领域内前台角色冰元素伤害提高20%（可保留已核验动作的施放快照）",
      recipientSnapshotStat: "elementalDamageBonus",
      requiresRecipientOnField: true,
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        applicability: { recipientFieldPresence: "on_field" },
        explanation: "突破四后默认降众天华领域已准备；给领域内真实前台角色20%冰伤，甘雨可退场提供。后台仅保留已核验动作在前台施放时取得的元素增伤快照；未声明该属性快照的后台或身份未知受益者不获得。"
      },
      source: { characterId: "Ganyu", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus", targetFilter: { elements: ["cryo"] },
      value: { kind: "fixed", value: 0.2 }
    },
    ...ganyuConstellationProjection.actionEffects
  ],
  characterId: "Ganyu",
  metrics: [
    {
      actionId: "ganyu.normal.frostflake_arrow.level_two.hit_and_bloom",
      characterId: "Ganyu",
      id: "ganyu.normal.frostflake_arrow.level_two.hit_and_bloom",
      kind: "damage",
      label: "流天射术 / 二段蓄力霜华矢 + 霜华绽发（无反应）",
      sourceActionId: "ganyu.normal.frostflake_arrow.level_two.hit_and_bloom",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "二段霜华矢指标合计命中同一目标的箭矢与绽发，读取普通攻击auto[8]/auto[9]：一级128%/217.6%，十级230.4%/391.68%；两段共用施放快照。默认后续箭，突破一后A1提供20%命中暴击，不作可分享面板暴击。突破四后默认Q领域已准备，A4给真实前台20%冰伤；退场伤害仅在动作明确支持前台元素增伤快照时保留这份施放值，不向其他后台/未知角色普遍开放。C1默认此前箭矢已命中，敌人减冰抗15%；C4默认敌人叠满，提供25%普通增伤，两项均供前后台伤害使用且甘雨退场后保留，不是独立或特殊反应乘区。C2提供两次初始E机会，C3/C5累计有效Q/E等级；C6只免蓄力、不增加单箭倍率或段数。保持无反应单动作，不模拟蓄力/飞行/敌人数量/回能/完整循环；列出的E仍为独立底层动作。",
  label: ganyuDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: ganyuConstellationProjection.talentLevelConstellationBonuses
}
