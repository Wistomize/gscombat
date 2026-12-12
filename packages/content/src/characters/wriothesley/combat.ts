import {
  afterSkillUntilExit, declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities, whileSourceOnField
} from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import {
  wriothesleyActionIds, wriothesleyActions, wriothesleyMetrics,
  wriothesleyOrdinaryRebukeActionIds, wriothesleyStellarActionIds
} from "./actions.js"
import { wriothesleyConstellationProjection, wriothesleyConstellations } from "./constellations.js"
import { wriothesleyDefinition } from "./definition.js"

export const wriothesleyCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "wriothesley.kit.weapon-healing-qualification", label: "恩典之诫强化重击自疗", kind: "healing",
      recipient: "self", sourceFieldPresence: "on_field", sustained: false, minimumSourceAscension: 1 },
    declareSkillCastCapability("wriothesley", 3),
    ...declareWeaponHitCapabilities(wriothesleyDefinition),
    declareHitCapability("wriothesley.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["cryo"]),
    { id: "wriothesley.skill.chilling_penalty.hp_loss", label: "寒烈的惩裁 · 强化普攻消耗自身生命值",
      kind: "hp_loss", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    { id: "wriothesley.kit.stellar-superconduct", label: "辉映下强化拳与天辉重击造成星超导",
      kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "on_field", sustained: true,
      minimumSourceAscension: 1, specialReactions: ["stellar_superconduct"], requiredTeamReaction: "stellar_superconduct" }
  ],
  actions: wriothesleyActions,
  actionEffects: [
    {
      activation: "automatic", id: "wriothesley.passive.gracious_rebuke.damage_bonus",
      label: "公理终有辩诉之日 · 惩戒·凌跃拳伤害提高50%（C1替换为200%）",
      source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 1 },
      lifecycle: whileSourceOnField("强化重击由事件自身校验低血或C1第五段已准备；只给本人真实前台的普通惩戒拳，不应用于天辉星伤。"),
      exclusivity: { group: "wriothesley-rebuke-damage-bonus", variant: "passive", automaticPriority: 0 },
      target: "damageBonus",
      targetFilter: { actionIds: wriothesleyOrdinaryRebukeActionIds, recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.5 }
    },
    {
      activation: "automatic",
      id: "wriothesley.passive.there_shall_be_a_plea_for_justice.full_stacks.attack_percent",
      label: "罪业终有报偿之时 · 满5层检偿之敕（攻击力提高30%）",
      source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 4 },
      lifecycle: afterSkillUntilExit("本人真实前台已施放E并准备五层检偿之敕；退场清除，不把未强化普攻第一拳扩入本轮获批范围。"),
      target: "attackPercent",
      targetFilter: {
        actionIds: [wriothesleyActionIds.burst, ...wriothesleyOrdinaryRebukeActionIds, ...wriothesleyStellarActionIds],
        recipientSourceRelation: "source"
      },
      value: { kind: "talent_parameter", multiplier: 5, parameter: {
        groupId: "passive2", id: "there-shall-be-a-plea-for-justice-attack-percent-per-stack",
        parameterIndex: 0, source: "talent", talentSlot: "passive"
      } }
    },
    {
      activation: "automatic", id: "wriothesley.passive.radiance.stellar_superconduct.damage_bonus",
      label: "公理终有辩诉之日 · 辉映星超导伤害提高30%",
      source: { characterId: "Wriothesley", kind: "character", minimumSourceAscension: 1 },
      lifecycle: afterSkillUntilExit("辉映资格由实际队伍及本人前台能力校验，生命门槛由逐段事件校验；只提高直接星超导反应增伤。"),
      target: "specialReactionDamageBonus",
      targetFilter: { actionIds: wriothesleyStellarActionIds, recipientSourceRelation: "source",
        specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true },
      value: { kind: "fixed", value: 0.3 }
    },
    ...wriothesleyConstellationProjection.actionEffects
  ],
  constellations: wriothesleyConstellations,
  characterId: "Wriothesley",
  metrics: wriothesleyMetrics,
  detail: "本人前台、E已开启，突破四默认检偿之敕五层。普通惩戒拳C0须生命低于60%，C1起默认此前第五段已准备；C2突破四后自身倍率乘1.3，Q普通增伤200%。辉映强化第三/第五拳须生命高于50%，天辉拳须低于60%，C1不能绕过此生命门槛；N3/N5读取对应普攻倍率×E强化倍率，天辉拳不乘E。三者基础转换为60%/80%/100%，C2且突破四替换为90%/120%/150%；30%天赋及C1第五拳/天辉50%进入星反应增伤区。C6星双暴覆盖三者，N5和天辉各另含一段自身基础20%的独立冰锥，外部固定伤害逐段独立结算。普通两个C6旧指标ID保留；不新增自疗、不模拟持续时间、攻速或循环。C2辉映期间的普通冰伤拳不乘1.25；非辉映满五层普通拳不在当前指标内。",
  label: wriothesleyDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: wriothesleyConstellationProjection.talentLevelConstellationBonuses
}
