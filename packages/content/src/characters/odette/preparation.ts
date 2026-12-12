import type { CombatCapability, CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionPreparedParameter } from "../../combat/prepared-parameters.js"

export type OdetteStellarReactionKind = "stellar_superconduct" | "stellar_swirl"

const baseSplendorStacks = 4
const additionalC1SplendorStacks = 2
const stellarDamagePercentPerStack = 15
const attackPercentPerStack = 7

/** One numerical source for ordinary holders and the C6 source's retained six stacks. */
export const odetteSplendorValues = {
  baseDamageBonus: baseSplendorStacks * stellarDamagePercentPerStack / 100,
  additionalC1DamageBonus: additionalC1SplendorStacks * stellarDamagePercentPerStack / 100,
  fullDamageBonus: (baseSplendorStacks + additionalC1SplendorStacks) * stellarDamagePercentPerStack / 100,
  fullAttackBonus: (baseSplendorStacks + additionalC1SplendorStacks) * attackPercentPerStack / 100
} as const

export const odetteSuperconductCapability = {
  kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source"
} as const satisfies CombatCapabilityRequirement

const swirlCapability = {
  kind: "reaction_trigger", reactionFamily: "stellar_swirl", provider: "party", recipient: "source"
} as const satisfies CombatCapabilityRequirement

/** Typed trigger evidence; native Coda is not evidence that Radiance itself is available. */
export const odetteStellarDamageCapabilities: readonly CombatCapability[] = [
  { id: "odette.kit.stellar-damage", label: "辉映星超导倒影（优先分支，非C4自身）",
    kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true,
    specialReactions: ["stellar_superconduct"], triggerCapability: odetteSuperconductCapability },
  { id: "odette.kit.prepared-coda-stellar-damage", label: "已准备原生星超导终奏（非C4自身）",
    kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: false,
    specialReactions: ["stellar_superconduct"], triggerCapability: { ...swirlCapability, present: false } },
  { id: "odette.kit.stellar-swirl-damage", label: "仅星扩散辉映可达的倒影（非C4自身）",
    kind: "special_reaction_damage", recipient: "self", sourceFieldPresence: "any", sustained: true,
    specialReactions: ["stellar_swirl"], requiredTeamReaction: swirlCapability.reactionFamily,
    triggerCapability: { ...odetteSuperconductCapability, present: false } }
]

/** Qualified branch selection, including the native non-Radiance Stellar-Superconduct Coda. */
export function odettePreparedHitCount(branch: OdetteStellarReactionKind): CombatActionPreparedParameter {
  return {
    kind: "gated", id: "prepared-radiance-hit-count",
    label: "辉映资格：星超导优先；仅星扩散可达时转星扩散；无辉映仍为星超导，不匹配时不生成命中",
    defaultValue: branch === "stellar_superconduct" ? 1 : 0,
    cases: [
      { triggerCapability: swirlCapability, value: branch === "stellar_swirl" ? 1 : 0 },
      { triggerCapability: odetteSuperconductCapability, value: branch === "stellar_superconduct" ? 1 : 0 }
    ]
  }
}

function presence(
  sourceFieldPresence: "on_field" | "off_field", recipientSourceRelation: "source" | "not_source"
): CombatEffectLifecycle {
  return {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "none", sourceFieldPresence: "any" },
    applicability: { sourceFieldPresence, recipientSourceRelation,
      onFieldSourceRelation: sourceFieldPresence === "on_field" ? "source" : "not_source" },
    explanation: sourceFieldPresence === "on_field"
      ? "奥黛塔真实前台，召唤倒影后本人持有满层华彩，尚未转移给其他队友。"
      : "已知其他角色为真实前台，奥黛塔后台默认完成华彩转移；未知前台不推断转移。"
  }
}

/** Shared holder qualification: self while foreground, every other party member after transfer. */
export const odetteSplendorHolderLifecycle: CombatEffectLifecycle = {
  kind: "any_of", alternatives: [presence("on_field", "source"), presence("off_field", "not_source")]
}

/** Used only by C6-owned effects: the source retains her six stacks after a completed transfer. */
export const odetteRetainedSplendorLifecycle = presence("off_field", "source")

/** All C6 holders, including the source's retained stacks, use one shared eligibility union. */
export const odetteC6SplendorHolderLifecycle: CombatEffectLifecycle = {
  kind: "any_of", alternatives: [odetteSplendorHolderLifecycle, odetteRetainedSplendorLifecycle]
}

function reactionPrepared(capability: CombatCapabilityRequirement): CombatEffectLifecycle {
  return {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any", capability },
    explanation: "倒影默认已准备；按实际队伍反应能力选择辉映，星超导优先，旧选择不能覆盖。"
  }
}

/** The enemy debuff shares the same branch decision without a player toggle or recipient-field restriction. */
export function odetteRadianceLifecycle(branch: OdetteStellarReactionKind): CombatEffectLifecycle {
  return branch === "stellar_superconduct" ? reactionPrepared(odetteSuperconductCapability) : {
    kind: "all_of", alternatives: [reactionPrepared(swirlCapability),
      reactionPrepared({ ...odetteSuperconductCapability, present: false })]
  }
}

/** The independently prepared Burst buff survives exit; C4 coordinated damage does not depend on it. */
export const odetteBurstPreparedLifecycle: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "any" },
  explanation: "默认雪鹄之梦已准备且仍在增益窗口，按来源有效Q等级读取，前后台均保留。"
}
