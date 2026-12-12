import { nilouConstellations, nilouConstellationProjection, nilouGoldenChaliceCondition } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { nilouDefinition } from "./definition.js"

export const nilouCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("nilou", 8, {"castsPerUse":4}),
    ...declareWeaponHitCapabilities(nilouDefinition),
    declareHitCapability("nilou.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Nilou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dance-of-abzendegi-first-hit-damage",
          id: "dance-of-abzendegi-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.18432, talentLevel: 1 },
            { expectedCoefficient: 0.331776, talentLevel: 10 }
          ]
        }
      ],
      element: nilouDefinition.element,
      evaluator: "declared_direct",
      id: "nilou.burst.dance_of_abzendegi.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dance-of-abzendegi-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Nilou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dance-of-haftkarsvar-initial-hit-damage",
          id: "dance-of-haftkarsvar-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.033389, talentLevel: 1 },
            { expectedCoefficient: 0.0601, talentLevel: 10 }
          ]
        }
      ],
      element: nilouDefinition.element,
      evaluator: "declared_direct",
      id: "nilou.skill.dance_of_haftkarsvar.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "dance-of-haftkarsvar-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Nilou",
      element: nilouDefinition.element,
      id: "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive2",
          id: "bountiful-core-damage-bonus-per-1000-max-hp",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "bountiful-core-damage-bonus-minimum-max-hp",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "bountiful-core-damage-bonus-maximum",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: [
    {
      activation: "automatic", condition: nilouGoldenChaliceCondition,
      id: "nilou.passive.court_of_dancing_petals.party_elemental_mastery",
      label: "折旋落英之庭 · 金杯状态草伤受击已准备，全队元素精通提高100点",
      source: { characterId: "Nilou", kind: "character", minimumSourceAscension: 1 },
      target: "elementalMastery", value: { kind: "fixed", value: 100 }
    },
    {
      activation: "maximum_reachable",
      condition: nilouGoldenChaliceCondition,
      id: "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus",
      label: "翩舞永世之梦 · 丰穰之核伤害提升",
      source: { characterId: "Nilou", kind: "character", minimumSourceAscension: 4 },
      target: "reactionDamageBonus",
      targetFilter: { reactionKinds: ["bloom"] },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 4 },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.001,
          parameter: {
            groupId: "passive2",
            id: "bountiful-core-damage-bonus-per-1000-max-hp",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        offset: -30000
      }
    },
    ...nilouConstellationProjection.actionEffects
  ],
  constellations: nilouConstellations,
  characterId: "Nilou",
  metrics: [
    {
      characterId: "Nilou",
      id: "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus",
      kind: "scalar",
      label: "翩舞永世之梦 / 丰穰之核伤害提升",
      maximumValue: 4,
      minimumScalingValue: 30000,
      ratioParameter: {
        reference: {
          groupId: "passive2",
          id: "bountiful-core-damage-bonus-per-1000-max-hp",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        snapshotChecks: [{ expectedValue: 0.09, talentLevel: 1 }],
        valueMultiplier: 0.001
      },
      recipientRequirements: [],
      minimumSourceAscension: 4,
      sourceEffectRequirement: { effectIds: ["nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus"], label: "全队仅水、草元素，且水、草各至少一人" },
      scalingStat: "hp",
      semantic: "bloom_related_reaction_damage_bonus",
      sourceActionId: "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "仅展示丰穰之核增伤辅助指标：max(0, 最终生命上限−30000)×9%/1000，最多400%；生命、系数和轨迹沿用现有来源链。金杯要求队伍仅有水草且各至少一名、妮露突破一，默认第三段舞步和草伤受击已准备，A1给全队前后台100精通。C2按合法水伤/水草产核能力分别准备35%水/草减抗，月绽放也满足草减抗触发；A4丰穰之核增伤不加给直接月绽放。C4默认8秒窗口已准备，只给既有底层Q50%普通增伤，不新增Q展示指标。C3/C5累计有效等级，C6使用本人最终生命转双暴并封顶30%/60%，不让普通双暴改变丰穰之核。C1水月65%增伤因无对应指标明确未计入；水环时长、15点回能、核归属/数量/时序与循环不折算单次伤害。",
  label: nilouDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: nilouConstellationProjection.talentLevelConstellationBonuses
}
