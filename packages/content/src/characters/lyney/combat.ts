import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { lyneyConstellations, lyneyConstellationProjection } from "./constellations.js"
import { lyneyDefinition } from "./definition.js"

export const lyneyCombatCoverage: CharacterCombatCoverage = {
  constellations: lyneyConstellations,
  capabilities: [
    { id: "lyney.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "lyney.kit.healing", label: "元素战技消耗隐具余数后自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("lyney", 3),
    ...declareWeaponHitCapabilities(lyneyDefinition),
    declareHitCapability("lyney.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  {
    id: "lyney.charged.prop_arrow.hp_loss", label: "隐具魔术箭 · 命中时消耗自身生命值",
    kind: "hp_loss", recipient: "self", sourceFieldPresence: "on_field", sustained: true
  }],
  actions: [
    {
      characterId: "Lyney",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.38786, talentLevel: 1 },
            { expectedCoefficient: 0.7667, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "lyney.normal.auto.first_hit",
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
      characterId: "Lyney",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "bewildering-lights-base-hit-damage",
          id: "bewildering-lights-base-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.672, talentLevel: 1 },
            { expectedCoefficient: 3.0096, talentLevel: 10 }
          ]
        }
      ],
      element: lyneyDefinition.element,
      evaluator: "declared_direct",
      id: "lyney.skill.bewildering_lights.base_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "bewildering-lights-base-hit-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      attackKind: "charged",
      characterId: "Lyney",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "prop-arrow-damage",
          id: "prop-arrow",
          snapshotChecks: [
            { expectedCoefficient: 1.728, talentLevel: 1 },
            { expectedCoefficient: 3.1104, talentLevel: 10 }
          ]
        }
      ],
      element: lyneyDefinition.element,
      evaluator: "declared_direct",
      id: "lyney.normal.card_force_translocation.second_charge.prop_arrow.hydro_aura_vaporize",
      aimedArrowDamagePartIds: ["prop-arrow"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "prop-arrow-damage",
          parameterIndex: 10,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      attackKind: "charged",
      characterId: "Lyney",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "prop-arrow-damage",
          id: "prop-arrow",
          snapshotChecks: [
            { expectedCoefficient: 1.728, talentLevel: 1 },
            { expectedCoefficient: 3.1104, talentLevel: 10 }
          ]
        }
      ],
      element: lyneyDefinition.element,
      evaluator: "declared_direct",
      id: "lyney.normal.card_force_translocation.second_charge.prop_arrow.cryo_aura_melt",
      aimedArrowDamagePartIds: ["prop-arrow"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "prop-arrow-damage",
          parameterIndex: 10,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      attackKind: "charged",
      characterId: "Lyney",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "pyrotechnic-strike-damage",
          id: "c6-pyrotechnic-strike-reprised",
          snapshotChecks: [
            { expectedCoefficient: 2.12, talentLevel: 1 },
            { expectedCoefficient: 3.816, talentLevel: 10 }
          ]
        }
      ],
      element: lyneyDefinition.element,
      evaluator: "declared_direct",
      id: "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "pyrotechnic-strike-damage",
          // GO 98aafa1f: Characters/Lyney/index.tsx dm.charged.pyrotechnicDmg = auto[14]; auto[12] is hat HP.
          parameterIndex: 14,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-pyrotechnic-strike-reprised-ready",
          label: "C6 违心的笑：礼花术弹·重奏已触发",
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
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-pyrotechnic-strike-reprised-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0.8, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-pyrotechnic-strike-reprised",
            id: "c6-pyrotechnic-strike-reprised",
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
      condition: { elements: ["pyro"], kind: "team_element_count", minimum: 1 },
      id: "lyney.passive.conclusive_ovation.pyro_affected_target.base_damage_bonus",
      label: "固有天赋 · 完场喝彩（目标处于火元素影响下，伤害提高60%）",
      source: { characterId: "Lyney", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "lyney.normal.card_force_translocation.second_charge.prop_arrow.no_reaction",
          "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised"
        ],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "conclusive-ovation-pyro-affected-target-base-damage-bonus",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "automatic",
      condition: { elements: ["pyro"], kind: "team_element_count", minimum: 2 },
      id: "lyney.passive.conclusive_ovation.first_other_pyro_member.damage_bonus",
      label: "固有天赋 · 完场喝彩（第1名林尼以外的火元素队员，伤害提高20%）",
      source: { characterId: "Lyney", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "lyney.normal.card_force_translocation.second_charge.prop_arrow.no_reaction",
          "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised"
        ],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "conclusive-ovation-damage-bonus-per-other-pyro-member",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "automatic",
      condition: { elements: ["pyro"], kind: "team_element_count", minimum: 3 },
      id: "lyney.passive.conclusive_ovation.second_other_pyro_member.damage_bonus",
      label: "固有天赋 · 完场喝彩（第2名林尼以外的火元素队员，伤害提高20%）",
      source: { characterId: "Lyney", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: {
        actionIds: [
          "lyney.normal.card_force_translocation.second_charge.prop_arrow.no_reaction",
          "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised"
        ],
        elements: ["pyro"],
        recipientSourceRelation: "source"
      },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "conclusive-ovation-damage-bonus-per-other-pyro-member",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    ...lyneyConstellationProjection.actionEffects
  ],
  characterId: "Lyney",
  metrics: [
    {
      actionId: "lyney.normal.card_force_translocation.second_charge.prop_arrow.hydro_aura_vaporize",
      characterId: "Lyney",
      id: "lyney.normal.card_force_translocation.second_charge.prop_arrow.hydro_aura_vaporize",
      kind: "damage",
      label: "普通攻击·迫牌易位 / 二段蓄力 Prop Arrow·水底蒸发",
      sourceActionId: "lyney.normal.card_force_translocation.second_charge.prop_arrow.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "lyney.normal.card_force_translocation.second_charge.prop_arrow.cryo_aura_melt",
      characterId: "Lyney",
      id: "lyney.normal.card_force_translocation.second_charge.prop_arrow.cryo_aura_melt",
      kind: "damage",
      label: "普通攻击·迫牌易位 / 二段蓄力 Prop Arrow·冰底融化",
      sourceActionId: "lyney.normal.card_force_translocation.second_charge.prop_arrow.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised",
      characterId: "Lyney",
      id: "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "违心的笑 / 礼花术弹·重奏（无反应）",
      sourceActionId: "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The core Prop Arrow uses Attack × auto[10], with mutually exclusive no-reaction, Vaporize and Melt variants. C6 Pyrotechnic Strike: Reprised uses Attack × auto[14] × 80% at the cumulative normal-talent level (450.5% × 80% at effective level 13), not the hat-HP row auto[12], and does not receive A1's hat-only addition. The approved no-reaction Prop Arrow and C6 snapshots assume a Pyro-affected target: A4 grants 60% plus 20% per other Pyro member, capped at 100%; Vaporize and Melt do not receive it. C2 automatically grants full-stack Crit DMG only while Lyney is the actual foreground character; off-field or unknown-foreground sources receive none. C4 assumes an earlier own Pyro charged hit has prepared the enemy debuff, which persists after exit and benefits eligible party Pyro damage. The C6 metric is unavailable below C6. Per user decision, C1's additional hats and Prop Surplus and A1's hat damage are not added as metrics or merged into the single Prop Arrow. Timing and rotation remain outside the result.",
  label: lyneyDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: lyneyConstellationProjection.talentLevelConstellationBonuses
}
