import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../../combat/capabilities.js"
import { projectCombatConstellations } from "../../../combat/constellations.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

const recipientStellarCapabilities: readonly CombatCapabilityRequirement[] = [
  { kind: "reaction_trigger", reactionFamily: "stellar", provider: "recipient", recipient: "recipient" },
  { kind: "special_reaction_damage", specialReactions: ["stellar_superconduct", "stellar_swirl"],
    provider: "recipient", recipient: "recipient" }
]
const recipientStellarPreparation: CombatEffectLifecycle = {
  kind: "any_of", alternatives: recipientStellarCapabilities.map(capability => ({
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any", capability },
    explanation: "冰晶命中后的5秒窗口已准备；必须由本次真实前台本人触发星烁或造成星烁伤害，120替换60，不由队友代触发。"
  }))
}
const c2Source = { characterId: "Traveler", kind: "character", minimumSourceConstellation: 2, travelerElement: "cryo" } as const

export const travelerCryoConstellations = [
  rank("cryo", 1, [{ id: "traveler.cryo.c1.stellar-energy", status: "out_of_scope",
    summary: "自身星烁伤害恢复5能量，0.5秒冷却。", reason: "不把直接回能换为充能效率或伤害倍率。" }]),
  rank("cryo", 2, [{ id: "traveler.cryo.c2.foreground-mastery", status: "implemented",
    summary: "冰晶命中给真实前台60精通；该受益者触发或造成星烁后替换为120。",
    evidence: ["2026-11-01用户确认：默认冰晶命中、5秒窗口已准备；仅真实前台，按受益者本人星烁能力用120替换60，不新增开关。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.cryo.constellation.2.active_character.elemental_mastery.base",
      label: "嗡鸣的陨冰 · C2 冰晶命中已准备，真实前台元素精通提升60点",
      exclusivity: { group: "traveler-cryo-c2-foreground-mastery", variant: "base", automaticPriority: 0 },
      requiresRecipientOnField: true, source: c2Source,
      target: "elementalMastery", value: { kind: "fixed", value: 60 }
    }, {
      activation: "automatic", id: "traveler.cryo.constellation.2.active_character.elemental_mastery",
      label: "嗡鸣的陨冰 · C2 真实前台本人星烁触发或伤害已准备，元素精通改为提升120点",
      exclusivity: { group: "traveler-cryo-c2-foreground-mastery", variant: "stellar", automaticPriority: 1 },
      lifecycle: recipientStellarPreparation, requiresRecipientOnField: true, source: c2Source,
      target: "elementalMastery", value: { kind: "fixed", value: 120 }
    }] }
  }]),
  level("cryo", 3, "burst"),
  rank("cryo", 4, [{ id: "traveler.cryo.c4.star-duration", status: "out_of_scope",
    summary: "栗烈寒星持续时间延长25%。", reason: "不合计持续冰晶次数，不改变单次指标。" }]),
  level("cryo", 5, "skill"),
  rank("cryo", 6, [{ id: "traveler.cryo.c6.party-stellar-bonus", status: "implemented",
    summary: "Q每消耗一层寒辉给其他队友5%星烁反应增伤，最多40%，持续15秒。",
    evidence: ["2026-11-01用户确认：此前满8层Q及15秒窗口自动准备，其他队友前后台均获40%星伤；不改本人当前Q的手填层数，不新增开关。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.cryo.constellation.6.party_stellar_damage_bonus",
      label: "肃杀的熙冰 · C6此前Q消耗8层寒辉，其他队友星烁反应伤害提升40%（15秒窗口）",
      source: { characterId: "Traveler", kind: "character", minimumSourceConstellation: 6, travelerElement: "cryo" },
      target: "specialReactionDamageBonus",
      targetFilter: { recipientSourceRelation: "not_source", specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: { kind: "fixed", value: 0.4 }
    }] }
  }])
]

export const travelerCryoConstellationProjection = projectCombatConstellations(travelerCryoConstellations)
