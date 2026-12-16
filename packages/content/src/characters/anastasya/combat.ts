import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { actions, glory, metrics } from "./actions.js"
import { constellations, projection, stellar } from "./constellations.js"
import { anastasyaDefinition } from "./definition.js"
import { honours } from "./honours.js"

const source = { kind: "character", characterId: "Anastasya" } as const
const damage = { kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true } as const

export const anastasyaCombatCoverage: CharacterCombatCoverage = {
  characterId: "Anastasya", label: "安娜丝塔夏", status: "verified",
  detail: "队友默认慈爱自封；荣耀按实际人数分享荣勋。星超导优先。突破四的星扩散反应系数10%待核实，未计入。",
  stellarPreparation: { minimumSourceAscension: 4, additionalApplications: 1, minimumVortexStacks: 3 },
  actions, metrics, constellations, talentLevelConstellationBonuses: projection.talentLevelConstellationBonuses,
  capabilities: [
    ...declareWeaponHitCapabilities(anastasyaDefinition), declareSkillCastCapability("anastasya", 22),
    declareHitCapability("anastasya.skill", "苍星圣冕", ["skill"], ["cryo"], true),
    declareHitCapability("anastasya.spear", "圣佑之枪", ["normal"], ["cryo"], true, "on_field"),
    declareHitCapability("anastasya.burst", "致新世界", ["burst"], ["cryo"]),
    { id: "anastasya.conversion", label: "超导与冰扩散转星烁", kind: "reaction_conversion", recipient: "party",
      sourceFieldPresence: "any", sustained: true, specialReactions: [...stellar.specialReactionKinds] },
    { ...damage, id: "anastasya.native", label: "原生星超导", specialReactions: ["stellar_superconduct"],
      triggerCapability: { kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_swirl", present: false } },
    { ...damage, id: "anastasya.conduct", label: "辉映·星超导", specialReactions: ["stellar_superconduct"],
      requiredTeamReaction: "stellar_superconduct" },
    { ...damage, id: "anastasya.swirl", label: "辉映·星扩散", specialReactions: ["stellar_swirl"],
      requiredTeamReaction: "stellar_swirl",
      triggerCapability: { kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct", present: false } }
  ],
  actionEffects: [
    ...honours(0), ...projection.actionEffects,
    { id: "anastasya.blessing", label: "安娜丝塔夏 · 星耀祝礼（最高14%）", activation: "automatic",
      source, target: "specialReactionBaseDamageBonus", targetFilter: stellar,
      value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
        multiplier: { kind: "fixed", value: 0.00007 }, maximumValue: { kind: "fixed", value: 0.14 } } },
    { id: "anastasya.mercy", label: "致新世界 · 全队星烁反应增伤", activation: "automatic",
      source, target: "specialReactionDamageBonus", targetFilter: { ...stellar, excludedActionIds: glory },
      value: { kind: "talent_parameter", parameter: { id: "mercy", groupId: "burst", source: "talent",
        talentSlot: "burst", parameterIndex: 1 } } }
  ]
}
