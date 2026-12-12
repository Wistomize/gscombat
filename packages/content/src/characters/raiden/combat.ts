import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { raidenConstellationProjection, raidenConstellations } from "./constellations.js"
import { raidenDefinition } from "./definition.js"

export const RAIDEN_SKILL_EYE_EFFECT_ID = "raiden.skill.eye"
const RAIDEN_BURST_INITIAL_SLASH_ACTION_ID = "raiden.burst.initial_slash"

export const raidenCombatCoverage: CharacterCombatCoverage = {
  constellations: raidenConstellations,
  capabilities: [
    { id: "raiden.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("raiden", 4),
    ...declareWeaponHitCapabilities(raidenDefinition),
    declareHitCapability("raiden.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
    { ...declareHitCapability("raiden.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["electro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "RaidenShogun",
      damageKind: "direct",
      damageParts: [
        {
          id: "initial-slash",
          scalingTerms: [
            {
              coefficientParameterId: "initial-slash-multiplier",
              snapshotChecks: [
                { expectedCoefficient: 4.008, talentLevel: 1 },
                { expectedCoefficient: 7.2144, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "resolve-stack-count",
              coefficientParameterId: "resolve-multiplier-per-stack",
              snapshotChecks: [
                { expectedCoefficient: 0.03888, talentLevel: 1 },
                { expectedCoefficient: 0.069984, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      deterministicSnapshotCapabilities: ["after_primary_burst"],
      element: raidenDefinition.element,
      evaluator: "declared_direct",
      id: RAIDEN_BURST_INITIAL_SLASH_ACTION_ID,
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "initial-slash-multiplier",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "resolve-multiplier-per-stack",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 60,
          id: "resolve-stack-count",
          label: "愿力层数",
          maximumValue: 60,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [{ at: 0, damagePartId: "initial-slash", id: "initial-slash", snapshot: "cast" }],
        duration: 1
      }
    },
    {
      characterId: "RaidenShogun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "transcendence-baleful-omen-skill-damage",
          id: "transcendence-baleful-omen-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.172, talentLevel: 1 },
            { expectedCoefficient: 2.1096, talentLevel: 10 }
          ]
        }
      ],
      element: raidenDefinition.element,
      evaluator: "declared_direct",
      id: "raiden.skill.transcendence_baleful_omen.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "transcendence-baleful-omen-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "raiden.passive.enlightened_one.energy_recharge_to_electro_damage_bonus",
      label: "殊胜之御体 · 超过100%的元素充能效率转雷元素伤害加成",
      source: { characterId: "RaidenShogun", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { elements: ["electro"], recipientSourceRelation: "source" },
      value: {
        kind: "source_stat",
        minimumValue: { kind: "fixed", value: 0 },
        multiplier: { kind: "fixed", value: 0.4 },
        offset: -1,
        sourceStat: "energyRecharge"
      }
    },
    {
      activation: "active",
      id: "raiden.skill.eye.burst_damage_bonus",
      label: "雷罚恶曜之眼 · 雷神元素爆发伤害加成",
      requiredActiveEffectIds: [RAIDEN_SKILL_EYE_EFFECT_ID],
      source: { characterId: "RaidenShogun", kind: "character" },
      target: "damageBonus",
      targetFilter: { actionIds: ["raiden.burst.initial_slash"] },
      value: {
        kind: "talent_parameter",
        multiplier: 90,
        parameter: {
          groupId: "skill",
          id: "eye-burst-damage-bonus-per-energy",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      }
    },
    ...raidenConstellationProjection.actionEffects
  ],
  characterId: "RaidenShogun",
  metrics: [
    {
      actionId: RAIDEN_BURST_INITIAL_SLASH_ACTION_ID,
      characterId: "RaidenShogun",
      id: RAIDEN_BURST_INITIAL_SLASH_ACTION_ID,
      kind: "damage",
      label: "奥义 · 梦想真说 / 初始一刀",
      sourceActionId: RAIDEN_BURST_INITIAL_SLASH_ACTION_ID,
      status: "verified",
      target: "enemy"
    }
  ],
  scenarioEffectOptions: [
    {
      actionIds: [RAIDEN_BURST_INITIAL_SLASH_ACTION_ID],
      id: RAIDEN_SKILL_EYE_EFFECT_ID,
      label: "雷罚恶曜之眼"
    }
  ],
  detail:
    "梦想一刀使用爆发基础倍率与最终愿力层数的独立攻击倍率项，C1不重复放大已填写层数。殊胜之御体、雷罚恶曜之眼与C2无视60%防御沿用统一效果；C3/C5累计读取有效Q/E等级。C4仅真实后台时自动准备梦想一心结束后10秒窗口，为其他队友前后台提供30%攻击；本人及未知前台不吃，旧手选ID不绕过条件或重复加成。C6爆发减冷却不折算单次伤害，不扩充循环或协同攻击指标。",
  label: raidenDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: raidenConstellationProjection.talentLevelConstellationBonuses
}
