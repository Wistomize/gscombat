import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { candaceConstellationProjection, candaceConstellations } from "./constellations.js"
import { candaceDefinition } from "./definition.js"

const prayerBonusId = "candace.burst.sacred_rite_wagtails_tide.prayer_of_the_crimson_crown.elemental_normal_damage_bonus"
const a4BonusId = "candace.passive.celestial_dome_of_sand.elemental_normal_damage_bonus"
const elementalNormalFilter = {
  attackKinds: ["normal"],
  elements: ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"]
} as const

export const candaceCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "candace.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "candace.kit.normal-infusion", label: "圣仪灰鸰衒潮近战水附魔", kind: "normal_attack_infusion", elements: ["hydro"], recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    declareSkillCastCapability("candace", 4),
    ...declareWeaponHitCapabilities(candaceDefinition),
    declareHitCapability("candace.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Candace",
      element: candaceDefinition.element,
      id: "candace.burst.sacred_rite_wagtails_tide.prayer_of_the_crimson_crown.normal_damage_bonus",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "prayer-of-the-crimson-crown-duration",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "prayer-of-the-crimson-crown-elemental-normal-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Candace",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sacred-rite-wagtails-tide-skill-damage",
          id: "sacred-rite-wagtails-tide-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.066104, talentLevel: 1 },
            { expectedCoefficient: 0.118987, talentLevel: 10 }
          ]
        }
      ],
      element: candaceDefinition.element,
      evaluator: "declared_direct",
      id: "candace.burst.sacred_rite_wagtails_tide.skill_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "sacred-rite-wagtails-tide-skill-damage",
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
      characterId: "Candace",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sacred-rite-herons-sanctum-press-damage",
          id: "sacred-rite-herons-sanctum-press",
          snapshotChecks: [
            { expectedCoefficient: 0.12, talentLevel: 1 },
            { expectedCoefficient: 0.216, talentLevel: 10 }
          ]
        }
      ],
      element: candaceDefinition.element,
      evaluator: "declared_direct",
      id: "candace.skill.sacred_rite_herons_sanctum.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "sacred-rite-herons-sanctum-press-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Candace",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sacred-rite-herons-sanctum-hold-release-damage",
          id: "sacred-rite-herons-sanctum-hold-release",
          snapshotChecks: [
            { expectedCoefficient: 0.1904, talentLevel: 1 },
            { expectedCoefficient: 0.34272, talentLevel: 10 }
          ]
        }
      ],
      element: candaceDefinition.element,
      evaluator: "declared_direct",
      id: "candace.skill.sacred_rite_herons_sanctum.hold_release",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "sacred-rite-herons-sanctum-hold-release-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Candace",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sacred-rite-wagtails-tide-skill-damage",
          id: "c6-the-overflow-hydro-wave",
          snapshotChecks: [
            { expectedCoefficient: 0.066104, talentLevel: 1 },
            { expectedCoefficient: 0.118987, talentLevel: 10 }
          ]
        }
      ],
      element: candaceDefinition.element,
      evaluator: "declared_direct",
      id: "candace.constellation.6.the_overflow.hydro_wave.no_reaction",
      fieldPresence: "off_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "sacred-rite-wagtails-tide-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-the-overflow-trigger-count",
          label: "C6 衍溢的汐潮 / 本次元素普通攻击已触发水波",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-the-overflow-trigger-count",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-the-overflow-hydro-wave",
            hitCount: { kind: "scenario_parameter", parameterId: "c6-the-overflow-trigger-count" },
            id: "c6-the-overflow-hydro-wave",
            minimumSourceConstellation: 6,
            triggerCapability: {
              kind: "elemental_normal_hit", provider: "on_field", recipient: "source", excludeSourceProvider: true
            },
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: prayerBonusId,
      label: "赤冕祝祷 · 元素普通攻击伤害加成",
      requiresRecipientOnField: true,
      source: { characterId: "Candace", kind: "character" },
      target: "damageBonus",
      targetFilter: elementalNormalFilter,
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "burst",
          id: "prayer-of-the-crimson-crown-elemental-normal-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      }
    },
    {
      activation: "automatic",
      id: a4BonusId,
      label: "漫沙陨穹 · A4 每1000点坎蒂丝生命上限增加0.5%元素普攻伤害",
      requiresRecipientOnField: true,
      source: { characterId: "Candace", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: elementalNormalFilter,
      value: {
        kind: "final_hp",
        multiplier: {
          kind: "talent_parameter", multiplier: 0.001,
          parameter: { groupId: "passive2", id: "celestial-dome-of-sand-bonus-per-1000-hp",
            parameterIndex: 0, source: "talent", talentSlot: "passive" }
        }
      }
    },
    ...candaceConstellationProjection.actionEffects
  ],
  characterId: "Candace",
  metrics: [
    {
      characterId: "Candace",
      appliesTo: ["normal"],
      id: prayerBonusId,
      kind: "scalar",
      label: "圣仪·灰鸰衒潮 / 赤冕祝祷元素普通攻击伤害加成",
      flat: 0,
      postCapActionEffectIds: [prayerBonusId, a4BonusId],
      recipientRequirements: [{ kind: "recipient_on_field", label: "赤冕祝祷只作用于真实前台角色" }],
      semantic: "elemental_normal_attack_damage_bonus",
      sourceActionId: "candace.burst.sacred_rite_wagtails_tide.prayer_of_the_crimson_crown.normal_damage_bonus",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      actionId: "candace.constellation.6.the_overflow.hydro_wave.no_reaction",
      characterId: "Candace",
      id: "candace.constellation.6.the_overflow.hydro_wave.no_reaction",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "衍溢的汐潮 / C6 水波单次伤害（后台，无反应）",
      sourceActionId: "candace.constellation.6.the_overflow.hydro_wave.no_reaction",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "赤冕祝祷默认已准备：元素普攻增伤由有效Q的burst[2]基础20%与突破四后的漫沙陨穹共同提供，A4为坎蒂丝最终生命×0.000005。辅助与实际伤害引用相同效果、来源生命及真实前台资格；后台或未知前台不生效，物理普攻、重击、下落、E/Q和独立加值不享受。C2仍由既有开关准备，其20%生命参与A4和C6水波，不重复叠加。C6保留独立后台单次水波，15%坎蒂丝最终生命，按爆发伤害结算；仅由她以外的真实前台元素普攻能力触发，低命不可选。保留E/Q原动作但不新增展示指标，不按持续时间、目标数或2.3秒冷却推算循环。",
  label: candaceDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: candaceConstellationProjection.talentLevelConstellationBonuses,
  constellations: candaceConstellations
}
