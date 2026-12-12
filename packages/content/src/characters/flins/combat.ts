import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { flinsConstellationProjection, flinsConstellations } from "./constellations.js"
import { flinsDefinition } from "./definition.js"

export const flinsCombatCoverage: CharacterCombatCoverage = {
  constellations: flinsConstellations,
  capabilities: [
    { id: "flins.kit.lunar_charged-damage", label: "已维护的本人月曜伤害动作", kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "on_field", sustained: true, specialReactions: ["lunar_charged"] },
    declareSkillCastCapability("flins", 9),
    { ...declareSkillCastCapability("flins.spearstorm", 7, {
      initialUses: 2, nonDamagingInitialUses: 1, ignoreExternalCooldownModifiers: true
    }), sourceFieldPresence: "on_field" },
    ...flinsConstellationProjection.capabilities,
    { id: "flins.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换", kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["lunar_charged"] },
    ...declareWeaponHitCapabilities(flinsDefinition),
    declareHitCapability("flins.kit.spearstorm-hit", "幽焰显迹期间北国枪阵战技命中", ["skill"], ["electro"], false, "on_field"),
    declareHitCapability("flins.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Flins",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.44726, talentLevel: 1 },
            { expectedCoefficient: 0.884119, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "flins.normal.auto.first_hit",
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
      characterId: "Flins",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "elemental-burst-initial-direct-hit-damage",
          id: "elemental-burst-initial-direct-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.5984, talentLevel: 1 },
            { expectedCoefficient: 4.67712, talentLevel: 10 }
          ]
        }
      ],
      element: flinsDefinition.element,
      evaluator: "declared_direct",
      id: "flins.burst.initial_direct_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "elemental-burst-initial-direct-hit-damage",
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
      characterId: "Flins",
      damageKind: "special_reaction",
      damageParts: [
        {
          coefficientParameterId: "thunder-symphony-lunar-charged-damage",
          id: "thunder-symphony-lunar-charged",
          snapshotChecks: [
            { expectedCoefficient: 0.71456, talentLevel: 1 },
            { expectedCoefficient: 1.286208, talentLevel: 10 }
          ]
        }
      ],
      element: flinsDefinition.element,
      evaluator: "declared_special_reaction",
      id: "flins.burst.thunder_symphony.lunar_charged",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "thunder-symphony-lunar-charged-damage",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      specialReaction: { kind: "lunar_charged" },
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Flins",
      damageKind: "direct",
      fieldPresence: "on_field",
      damageParts: [
        {
          coefficientParameterId: "thunder-symphony-additional-lunar-charged-damage",
          id: "thunder-symphony-additional-lunar-charged",
          snapshotChecks: [
            { expectedCoefficient: 1.03936, talentLevel: 1 },
            { expectedCoefficient: 1.870848, talentLevel: 10 }
          ]
        }
      ],
      element: flinsDefinition.element,
      evaluator: "declared_direct",
      id: "flins.burst.thunder_symphony.additional_lunar_charged",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "thunder-symphony-additional-lunar-charged-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst",
      timeline: { duration: 1, damageEvents: [{
        id: "thunder-symphony-additional-lunar-charged", damagePartId: "thunder-symphony-additional-lunar-charged",
        at: 0, snapshot: "hit", specialReaction: { kind: "lunar_charged" },
        minimumMoonsignLevel: "ascendant_gleam",
        triggerCapability: { kind: "reaction_trigger", reactionFamily: "lunar", specialReactions: ["lunar_charged"],
          provider: "party", recipient: "source" }
      }] }
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "flins.passive.moonsign_benediction.lunar_charged_base_damage_bonus",
      label: "月兆祝赐·旧世潜藏 · 月感电基础伤害加成",
      source: { characterId: "Flins", kind: "character" },
      target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["lunar_charged"] },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive3",
            id: "lunar-charged-base-damage-bonus-maximum",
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
            id: "lunar-charged-base-damage-bonus-per-100-attack",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceAttackSnapshotEffectIds: ["flins.constellation.4.attack_percent"]
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
      id: "flins.passive.winters_symphony.lunar_charged_damage_bonus",
      label: "寒冬的交响 · 满辉月感电反应伤害提升",
      source: { characterId: "Flins", kind: "character", minimumSourceAscension: 1 },
      target: "specialReactionDamageBonus",
      targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["lunar_charged"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive1",
          id: "full-moonsign-lunar-charged-damage-bonus",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "automatic",
      exclusivity: { group: "flins-attack-to-elemental-mastery", variant: "base", automaticPriority: 0 },
      id: "flins.passive.whispers_of_the_spectral_flame.elemental_mastery",
      label: "幽焰的呢喃 · 攻击力的8%转为元素精通（至多160点）",
      source: { characterId: "Flins", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "attack-to-elemental-mastery-maximum",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "attack-to-elemental-mastery-ratio",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        sourceAttackSnapshotEffectIds: ["flins.constellation.4.attack_percent"]
      }
    },
    // Preserve the original evaluation order while moving ownership to the six-rank declaration.
    ...flinsConstellationProjection.actionEffects.filter((effect) =>
      effect.id === "flins.constellation.4.whispers_of_the_spectral_flame.elemental_mastery"),
    ...flinsConstellationProjection.actionEffects.filter((effect) =>
      effect.id !== "flins.constellation.4.whispers_of_the_spectral_flame.elemental_mastery")
  ],
  characterId: "Flins",
  metrics: [
    {
      actionId: "flins.burst.thunder_symphony.lunar_charged",
      characterId: "Flins",
      id: "flins.burst.thunder_symphony.lunar_charged",
      kind: "damage",
      label: "雷霆交响 / 月感电单次伤害",
      sourceActionId: "flins.burst.thunder_symphony.lunar_charged",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "flins.burst.thunder_symphony.additional_lunar_charged",
      characterId: "Flins",
      id: "flins.burst.thunder_symphony.additional_lunar_charged",
      kind: "damage",
      label: "雷霆交响 / 满辉雷暴云额外月感电伤害",
      sourceActionId: "flins.burst.thunder_symphony.additional_lunar_charged",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "保留雷霆交响单次月感电与满辉雷暴云额外单次月感电两个指标。额外段须满辉且队伍可触发月感电，缺任一资格则整段不生成；普通主段不受此额外门槛限制。两者使用最终攻击、月感电系数及专属公式，不吃普通增伤和防御。A4的8%攻击转精通上限160，C4替换为10%上限220并累计本人20%攻击；C2满辉默认本人此前前台雷命中，7秒减抗窗口退场保留，敌人雷抗降低25%。C6本人35%与满辉全队10%擢升累计。北国枪阵固定6秒、C1为4秒，不吃外部减冷却或重置；不模拟完整循环。按用户决定，C2独立50%攻击月伤明确未计入，也不合入雷霆交响。",
  label: flinsDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: flinsConstellationProjection.talentLevelConstellationBonuses
}
