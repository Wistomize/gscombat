import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { albedoConstellations } from "./constellations.js"
import { albedoDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(albedoConstellations)

export const albedoCombatCoverage: CharacterCombatCoverage = {
  constellations: albedoConstellations,
  capabilities: [
    { id: "albedo.kit.geo-construct", label: "拟造阳华可生成岩创造物", kind: "geo_construct",
      recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "albedo.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("albedo", 3),
    { id: "albedo.kit.plunge-access", label: "阳华电梯提供腾空条件", kind: "plunge_access", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(albedoDefinition),
    declareHitCapability("albedo.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
    { ...declareHitCapability("albedo.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["geo"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Albedo",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "transient-blossom-damage",
          id: "transient-blossom",
          snapshotChecks: [
            { expectedCoefficient: 1.336, talentLevel: 1 },
            { expectedCoefficient: 2.4048, talentLevel: 10 }
          ]
        }
      ],
      element: albedoDefinition.element,
      evaluator: "declared_direct",
      id: "albedo.skill.transient_blossom",
      fieldPresence: "off_field",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "transient-blossom-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Albedo",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "rite-of-progeniture-tectonic-tide-initial-hit-damage",
          id: "rite-of-progeniture-tectonic-tide-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 3.672, talentLevel: 1 },
            { expectedCoefficient: 6.6096, talentLevel: 10 }
          ]
        }
      ],
      element: albedoDefinition.element,
      evaluator: "declared_direct",
      id: "albedo.burst.rite_of_progeniture_tectonic_tide.initial_hit",
      preparationAtSnapshot: { energyNotFull: false },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "rite-of-progeniture-tectonic-tide-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Albedo",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "abiogenesis-solar-isotoma-initial-hit-damage",
          id: "abiogenesis-solar-isotoma-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.304, talentLevel: 1 },
            { expectedCoefficient: 2.3472, talentLevel: 10 }
          ]
        }
      ],
      element: albedoDefinition.element,
      evaluator: "declared_direct",
      id: "albedo.skill.abiogenesis_solar_isotoma.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "abiogenesis-solar-isotoma-initial-hit-damage",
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
      characterId: "Albedo",
      element: albedoDefinition.element,
      id: "albedo.passive.homuncular_nature",
      kind: "support",
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "albedo.locked_passive.white_radiance_book.solar_isotoma.party_damage_bonus",
      label: "魔女的前夜礼·白芒之书 · 阳华炼成后全队伤害提升",
      source: { characterId: "Albedo", kind: "character" },
      target: "sourceFinalDefenseToDamageBonus",
      targetFilter: { talentSlots: ["normal", "skill", "burst"] },
      value: {
        kind: "source_final_defense",
        maximumValue: { kind: "fixed", value: 0.12 },
        multiplier: { kind: "fixed", value: 0.00004 }
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "albedo.locked_passive.white_radiance_book.quicksilver.hexerei_damage_bonus",
      label: "魔女的前夜礼·白芒之书 · 瑰银炼成后魔导角色伤害提升",
      source: { characterId: "Albedo", kind: "character" },
      target: "sourceFinalDefenseToDamageBonus",
      targetFilter: { recipientHexereiRequired: true, talentSlots: ["normal", "skill", "burst"] },
      value: {
        kind: "source_final_defense",
        maximumValue: { kind: "fixed", value: 0.3 },
        multiplier: { kind: "fixed", value: 0.0001 }
      }
    },
    {
      activation: "maximum_reachable",
      id: "albedo.passive.homuncular_nature.elemental_mastery_buff",
      label: "瓶中人的天慧 · 队伍元素精通提升",
      source: { characterId: "Albedo", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      value: { kind: "fixed", value: 125 }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Albedo",
  metrics: [
    {
      actionId: "albedo.skill.transient_blossom",
      characterId: "Albedo",
      id: "albedo.skill.transient_blossom",
      kind: "damage",
      label: "创生法·拟造阳华 / 单次刹那之花（后台）",
      sourceActionId: "albedo.skill.transient_blossom",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Albedo",
      flat: 0,
      id: "albedo.passive.homuncular_nature.elemental_mastery_buff",
      kind: "scalar",
      label: "瓶中人的天慧 / 元素精通提升",
      postCapActionEffectIds: ["albedo.passive.homuncular_nature.elemental_mastery_buff"],
      recipientRequirements: [],
      semantic: "elemental_mastery_buff",
      sourceActionId: "albedo.passive.homuncular_nature",
      status: "verified",
      target: "friendly_recipient",
      unit: "elemental_mastery"
    }
  ],
  detail:
    "公开指标保留后台单次刹那之花及瓶中人的天慧精通。突破四后默认Q已准备，全队前后台（含本人）获得125精通，辅助指标引用同一效果，C2后台触发不重复增加第二份。魔导阳华/瑰银的防御转增伤仅用于普攻、重击、下落、E和Q，不加给独立伤害。C1默认E后自身50%防御已准备，退场保留；C2仅本人真实前台时默认四层生灭计数，给既有Q初段添加120%本人最终防御的同段基础伤害，不新增公开Q指标。C3/C5累计提高E/Q三级。C4给前台30%下落增伤，双魔导瑰银跳跃另给明确坠地冲击30%，不加给空中碰撞。C6手选17%增伤仍要求前台处于阳华领域且有结晶盾或月笼。按用户范围，生灭之花及其C2/C6防御加值均明确未计入，也不合并进刹那之花。不模拟循环、准确时长或护盾/月笼生成过程。",
  label: albedoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
