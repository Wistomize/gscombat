import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { gorouConstellations } from "./constellations.js"
import { gorouDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(gorouConstellations)

export const gorouCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "gorou.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "gorou.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    ...constellationExecution.capabilities,
    declareSkillCastCapability("gorou", 4),
    ...declareWeaponHitCapabilities(gorouDefinition),
    declareHitCapability("gorou.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "Gorou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "inuzaka-all-round-defense-damage",
          id: "inuzaka-all-round-defense",
          snapshotChecks: [
            { expectedCoefficient: 1.072, talentLevel: 1 },
            { expectedCoefficient: 1.9296, talentLevel: 10 }
          ]
        }
      ],
      element: gorouDefinition.element,
      evaluator: "declared_direct",
      id: "gorou.skill.inuzaka_all_round_defense",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "inuzaka-all-round-defense-damage",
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
      characterId: "Gorou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "juuga-forward-unto-victory-skill-damage",
          id: "juuga-forward-unto-victory-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.98216, talentLevel: 1 },
            { expectedCoefficient: 1.767888, talentLevel: 10 }
          ]
        }
      ],
      element: gorouDefinition.element,
      evaluator: "declared_direct",
      id: "gorou.burst.juuga_forward_unto_victory.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "juuga-forward-unto-victory-skill-damage",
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
      characterId: "Gorou",
      element: gorouDefinition.element,
      id: "gorou.skill.inuzaka_all_round_defense.field",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "field-defense-flat-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "field-geo-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Gorou",
      element: gorouDefinition.element,
      id: "gorou.burst.general_glory.field",
      kind: "support",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "gorou.skill.field.defense_buff",
      requiresRecipientOnField: true,
      label: "大将旗指物 · 防御力提升",
      source: { characterId: "Gorou", kind: "character" },
      target: "defenseFlat",
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "skill",
          id: "field-defense-flat-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      }
    },
    {
      activation: "maximum_reachable",
      condition: { elements: ["geo"], kind: "team_element_count", minimum: 3 },
      id: "gorou.skill.field.geo_damage_bonus",
      requiresRecipientOnField: true,
      label: "大将旗指物 · 摧碎（岩元素伤害加成）",
      source: { characterId: "Gorou", kind: "character" },
      target: "damageBonus",
      targetFilter: { elements: ["geo"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "skill",
          id: "field-geo-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "gorou.burst.general_glory.defense_percent_buff",
      label: "不畏风雨 · 队伍防御力提升",
      source: { characterId: "Gorou", kind: "character" },
      target: "defensePercent",
      value: { kind: "fixed", value: 0.25 }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Gorou",
  constellations: gorouConstellations,
  metrics: [
    {
      characterId: "Gorou",
      id: "gorou.constellation.4.general_glory.single_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "兽牙逐突形胜战法 / 大将威仪单跳治疗（两岩及以上，当前前台）",
      minimumSourceConstellation: 4,
      ratio: 0.5,
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受益角色位于大将威仪领域内" }],
      scalingStat: "defense",
      sourceActionId: "gorou.burst.general_glory.field",
      sourceHealingCapabilityId: "gorou.c4.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Gorou",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "field-defense-flat-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 206.16, talentLevel: 1 },
          { expectedValue: 371.088, talentLevel: 10 }
        ]
      },
      id: "gorou.skill.field.defense_buff",
      kind: "scalar",
      label: "犬坂吠吠方圆阵 / 防御力提升",
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受益角色位于大将旗指物领域内" },
        { kind: "recipient_on_field", label: "受益角色为当前场上角色" }],
      semantic: "defense_buff",
      sourceActionId: "gorou.skill.inuzaka_all_round_defense.field",
      status: "verified",
      target: "friendly_recipient",
      unit: "defense"
    },
    {
      characterId: "Gorou",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "field-geo-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.15, talentLevel: 1 },
          { expectedValue: 0.15, talentLevel: 10 }
        ]
      },
      id: "gorou.skill.field.geo_damage_bonus",
      kind: "scalar",
      label: "犬坂吠吠方圆阵 / 岩元素伤害加成",
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受益角色位于摧碎领域内" },
        { kind: "recipient_on_field", label: "受益角色为当前场上角色" }],
      sourceEffectRequirement: { effectIds: ["gorou.skill.field.geo_damage_bonus"], label: "队伍至少有三名岩元素角色" },
      semantic: "damage_bonus",
      sourceActionId: "gorou.skill.inuzaka_all_round_defense.field",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      characterId: "Gorou",
      flat: 0.25,
      id: "gorou.burst.general_glory.defense_percent_buff",
      kind: "scalar",
      label: "兽牙逐突形胜战法 / 防御力提升",
      recipientRequirements: [],
      semantic: "defense_buff",
      sourceActionId: "gorou.burst.general_glory.field",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "The support profile reports the field's flat DEF and Geo damage bonuses plus the burst passive's 25% DEF bonus. Field flat DEF and Geo Damage Bonus require the recipient on field; C6's selected 12-second snapshot applies to eligible Geo damage from the whole party. Its mutually exclusive 10%, 20%, and 40% Crit DMG tiers count Geo characters in the configured party, independent of the recipient's native element. C3/C5 raise talents cumulatively. C4 independently reports one heal at 50% final source DEF, requiring at least two Geo party members and a recipient actually on field inside General's Glory; cooldown, duration and rotation timing are not simulated.",
  label: gorouDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
