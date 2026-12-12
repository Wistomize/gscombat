import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

const elementalDamageElements = ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"] as const

const nicoleHistoricalElementalHit: CombatCapabilityRequirement = {
  elements: elementalDamageElements,
  kind: "damage_hit",
  provider: "on_field",
  recipient: "source"
}

function historicalNicoleAscensionLifecycle(
  applicability: NonNullable<Extract<CombatEffectLifecycle, { kind: "conditional" }>["applicability"]>,
  explanation: string
): CombatEffectLifecycle {
  return {
    kind: "conditional",
    preparation: "qualified",
    retention: "retain_on_exit",
    trigger: {
      capability: nicoleHistoricalElementalHit,
      event: "capability",
      sourceFieldPresence: "any"
    },
    applicability,
    explanation
  }
}

/** A1's prepared observation is retained after Nicole leaves, but only the actual foreground teammate keeps Guidance. */
export const nicoleOtherOnFieldGuidanceLifecycle: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  applicability: { recipientFieldPresence: "on_field", recipientSourceRelation: "not_source" },
  explanation: "尼可施放元素战技后的观测窗口已准备；普通队友已在场3秒，魔导角色则立即升变，且受益者仍为实际前台"
}

/** A4 follows a real foreground elemental hit without rewriting that foreground actor to Nicole. */
export const nicoleSelfGuidanceLifecycle = historicalNicoleAscensionLifecycle(
  { recipientSourceRelation: "source" },
  "队伍中的实际前台角色已造成元素伤害，使尼可自身圣祝之引在8秒准备窗口内生效；当前前台身份不因此被改写"
)

/** The enemy debuff follows Nicole's own prepared Guidance, not the build whose damage is currently evaluated. */
export const nicoleSelfAscendedLifecycle = historicalNicoleAscensionLifecycle(
  {},
  "队伍中的实际前台角色已造成元素伤害，尼可完成自身圣祝之引升变；当前伤害角色不必是尼可"
)

/** C6 makes other members' Guidance persistent once Nicole has completed her own A4 ascension. */
export const nicoleC6OffFieldGuidanceLifecycle = historicalNicoleAscensionLifecycle(
  { recipientFieldPresence: "off_field", recipientSourceRelation: "not_source" },
  "队伍中的实际前台角色已造成元素伤害，尼可完成自身升变；C6使其他队员的圣祝之引在退场后继续保留"
)

/** C2 reads the real foreground Guidance holder's native element, independently of the current damage owner. */
export function nicoleOtherOnFieldResistanceLifecycle(
  element: (typeof elementalDamageElements)[number]
): CombatEffectLifecycle {
  return {
    kind: "conditional",
    preparation: "qualified",
    retention: "retain_on_exit",
    trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
    applicability: { onFieldNativeElements: [element], onFieldSourceRelation: "not_source" },
    explanation: `尼可施放元素战技后的观测窗口已准备；实际前台其他角色持有${element}元素圣祝之引`
  }
}

/** C6 derives each native-element debuff from the actual party composition after Nicole's own ascension. */
export function nicoleC6TeamResistanceLifecycle(
  element: (typeof elementalDamageElements)[number]
): CombatEffectLifecycle {
  return historicalNicoleAscensionLifecycle(
    { teamElements: [element] },
    `尼可已完成自身升变；C6使队伍中的${element}元素角色持有不会退场还原的圣祝之引`
  )
}

export const nicoleGuidanceAttackEffectIds = {
  a1OtherOnField: "nicole.passive.shared_grace.other_on_field_guidance.flat_attack",
  a4Self: "nicole.passive.virtue_seeking.self_guidance.flat_attack",
  c2Grace: "nicole.constellation.2.guided_path.grace.flat_attack",
  c6OffFieldTeammate: "nicole.constellation.6.correct_path.off_field_teammate_guidance.flat_attack"
} as const

/** Base-passive Guidance attack additions; constellation-owned additions are projected separately. */
export const nicolePassiveGuidanceAttackEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: nicoleGuidanceAttackEffectIds.a1OtherOnField,
    label: "分有 · 圣祝之引使实际前台其他角色额外提升300点攻击力",
    lifecycle: nicoleOtherOnFieldGuidanceLifecycle,
    source: { characterId: "Nicole", kind: "character", minimumSourceAscension: 1 },
    statResolutionStage: "post_source_attack_share",
    target: "flatAttack",
    targetFilter: { recipientSourceRelation: "not_source" },
    value: { kind: "fixed", value: 300 }
  },
  {
    activation: "automatic",
    id: nicoleGuidanceAttackEffectIds.a4Self,
    label: "慕善 · 尼可自身圣祝之引额外提升300点攻击力",
    lifecycle: nicoleSelfGuidanceLifecycle,
    source: { characterId: "Nicole", kind: "character", minimumSourceAscension: 4 },
    statResolutionStage: "post_source_attack_share",
    target: "flatAttack",
    targetFilter: { recipientSourceRelation: "source" },
    value: { kind: "fixed", value: 300 }
  }
]
