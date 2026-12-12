import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { pruneDefinition } from "./definition.js"
import { pruneConstellations, pruneConstellationProjection } from "./constellations.js"
import { preparePruneRallyReaction, pruneRallyPreparation } from "./preparation.js"

export const pruneCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("prune", 2),
    ...declareWeaponHitCapabilities(pruneDefinition),
    declareHitCapability("prune.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Prune",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.486208, talentLevel: 1 },
            { expectedCoefficient: 0.875174, talentLevel: 10 }
          ]
        }
      ],
      element: pruneDefinition.element,
      evaluator: "declared_direct",
      id: "prune.normal.auto.first_hit",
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
      characterId: "Prune",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ding-ding-ding-demon-hunting-sound-damage",
          id: "ding-ding-ding-demon-hunting-sound-base-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.6744, talentLevel: 1 },
            { expectedCoefficient: 3.01392, talentLevel: 10 }
          ]
        }
      ],
      element: pruneDefinition.element,
      evaluator: "declared_direct",
      id: "prune.skill.ding_ding_ding.demon_hunting_sound.base_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "ding-ding-ding-demon-hunting-sound-damage",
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
      characterId: "Prune",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "the-bell-tolls-the-hunt-is-on-initial-hit-damage",
          id: "the-bell-tolls-the-hunt-is-on-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.9696, talentLevel: 1 },
            { expectedCoefficient: 1.74528, talentLevel: 10 }
          ]
        }
      ],
      element: pruneDefinition.element,
      evaluator: "declared_direct",
      id: "prune.burst.the_bell_tolls_the_hunt_is_on.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "the-bell-tolls-the-hunt-is-on-initial-hit-damage",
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
      characterId: "Prune",
      element: pruneDefinition.element,
      id: "prune.passive.resonant_ringing.all_damage_bonus",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive2",
          id: "resonant-ringing-damage-bonus-per-attack",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "resonant-ringing-duration",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "resonant-ringing-maximum-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "resonant-ringing-attack-threshold",
          parameterIndex: 3,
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
      activation: "automatic",
      condition: { kind: "hexerei_secret_rite" },
      lifecycle: preparePruneRallyReaction({ kind: "reaction_trigger", reactionFamily: "any", provider: "party",
        recipient: "source", excludeSourceProvider: true, providerHexereiRequired: true }),
      id: "prune.locked_passive.demon_hunters_oath.reaction_triggered.self_attack_percent",
      label: "魔女的前夜礼·寻魔之誓 · 受振铃鼓舞的魔导角色触发反应后自身攻击力",
      source: { characterId: "Prune", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.6 }
    },
    {
      activation: "automatic",
      condition: { kind: "hexerei_secret_rite" },
      lifecycle: { kind: "any_of", alternatives: (["swirl", "stellar_swirl"] as const).map(reactionFamily =>
        preparePruneRallyReaction({ kind: "reaction_trigger", reactionFamily, provider: "recipient",
          recipient: "recipient", excludeSourceProvider: true, providerHexereiRequired: true })) },
      id: "prune.locked_passive.demon_hunters_oath.swirl_triggered.hexerei_attack_percent",
      label: "魔女的前夜礼·寻魔之誓 · 触发扩散的魔导角色自身攻击力",
      source: { characterId: "Prune", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientHexereiRequired: true, recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 0.3 }
    },
    {
      activation: "automatic",
      lifecycle: pruneRallyPreparation,
      id: "prune.passive.resonant_ringing.all_damage_bonus",
      label: "振铃同心 · 振铃鼓舞普攻/重击/下落/战技/爆发增伤",
      source: { characterId: "Prune", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { recipientSourceRelation: "not_source", talentSlots: ["normal", "skill", "burst"] },
      value: {
        kind: "source_final_attack",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "resonant-ringing-maximum-damage-bonus",
            parameterIndex: 2,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "resonant-ringing-damage-bonus-per-attack",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        },
        offset: -2000
      }
    },
    ...pruneConstellationProjection.actionEffects
  ],
  constellations: pruneConstellations,
  characterId: "Prune",
  metrics: [
    {
      characterId: "Prune",
      id: "prune.passive.resonant_ringing.all_damage_bonus",
      kind: "scalar",
      label: "振铃同心 / 振铃鼓舞增伤",
      minimumSourceAscension: 4,
      flat: 0,
      appliesTo: ["normal", "charged", "plunge", "skill", "burst"],
      postCapActionEffectIds: ["prune.passive.resonant_ringing.all_damage_bonus"],
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受益角色位于鼓舞范围内" },
        { kind: "recipient_source_relation", relation: "not_source", label: "振铃鼓舞仅作用于布伦妮以外的队友" }
      ],
      semantic: "damage_bonus",
      sourceActionId: "prune.passive.resonant_ringing.all_damage_bonus",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "保留振铃鼓舞辅助指标及三个底层风伤动作，六阶效果按配置累计。C2默认寻猎满层40%攻击；"
    + "本人可触发扩散/星扩散时默认转化锤命中，突破四后其他队友获得max(0,来源攻击−2000)×0.025%、最高50%的普/重/下落/E/Q增伤。"
    + "辅助与伤害共用同一A4效果及来源属性；独立命座伤害不吃。魔导天赋要求同一名其他受鼓舞魔导角色具备反应资格，"
    + "60%攻击只给本人，30%只给能扩散/星扩散的对应魔导队友。C6按其他受鼓舞角色的反应能力自动准备，"
    + "本人及真实前台其他队友各350攻击，未知前台不给其他队友。C4弹跳按用户决定不新增、不合入辅助值；回能与持续时间不折算循环。",
  label: pruneDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: pruneConstellationProjection.talentLevelConstellationBonuses
}
