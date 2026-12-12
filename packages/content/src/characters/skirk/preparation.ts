import type { CombatCapabilityRequirement } from "../../combat/capabilities.js"
import type { CombatActionPreparedParameter, CombatQualifiedProviderCountSelector } from "../../combat/prepared-parameters.js"
import type { CombatEventCoefficientMultiplier } from "../../combat/types.js"

export const skirkNormalActionId = "skirk.skill.seven_phase_flash.normal.fifth_hit"
export const skirkBurstActionId = "skirk.burst.havoc_ruin.slash"
export const skirkC6RetaliationActionId = "skirk.constellation.6.to_the_source.damage_taken_retaliation.three_hits"
export const skirkC1CrystalBladeActionId = "skirk.constellation.1.far_to_fall.void_rift.crystal_blade"

/** Prior native-element hits may be prepared on field, without sharing that foreground with current buffs. */
export const skirkCrossingProviders: CombatQualifiedProviderCountSelector = {
  nativeElements: ["hydro", "cryo"], requireNativeElementHit: true, excludeSource: true, prepareProviderOnField: true
}

/** Only the listed Cryo reactions qualify; Pyro Melt and Dendro alone cannot create rifts. */
export const skirkRiftCapability: CombatCapabilityRequirement = {
  kind: "reaction_trigger", reactionFamily: "any", provider: "party", recipient: "source",
  elements: ["cryo", "anemo", "geo"], counterpartElements: ["cryo", "hydro", "electro"], reactionElements: ["cryo"]
}

export const skirkCrossingParameter: CombatActionPreparedParameter = {
  kind: "qualified_provider_count", id: "prepared-deaths-crossing-count", label: "万流归寂 · 合格水冰队友数",
  minimumSourceAscension: 4, selector: skirkCrossingProviders
}

export const skirkRiftsParameter: CombatActionPreparedParameter = {
  kind: "gated", id: "prepared-void-rift-count", label: "理外之理 · 可达时默认汲取三枚虚境裂隙", defaultValue: 0,
  cases: [{ minimumSourceAscension: 1, triggerCapability: skirkRiftCapability, value: 3 }]
}

export const skirkBurstResourceParameter: CombatActionPreparedParameter = {
  kind: "gated", id: "prepared-burst-excess-subtlety", label: "极恶技·灭 · 超出50点的可用蛇之狡谋", defaultValue: 0,
  cases: [
    { minimumSourceConstellation: 2, value: 5 },
    { minimumSourceAscension: 1, triggerCapability: skirkRiftCapability, value: 12 },
    { minimumSourceAscension: 1, minimumSourceConstellation: 2, triggerCapability: skirkRiftCapability, value: 22 }
  ]
}

export const skirkBurstReadyParameter: CombatActionPreparedParameter = {
  kind: "gated", id: "prepared-burst-ready", label: "极恶技·灭 · 是否达到50点施放需求", defaultValue: 0,
  cases: [
    { minimumSourceConstellation: 2, value: 1 },
    { minimumSourceAscension: 1, triggerCapability: skirkRiftCapability, value: 1 }
  ]
}

/** Scales only the hit's own coefficients, before any external flat addition. */
export function skirkCrossingMultiplier(kind: "normal" | "burst"): CombatEventCoefficientMultiplier {
  const values = kind === "normal" ? [1, 1.1, 1.2, 1.7] : [1, 1.05, 1.15, 1.6]
  return { kind: "scenario_parameter_lookup", parameterId: skirkCrossingParameter.id,
    values: values.map((multiplier, parameterValue) => ({ multiplier, parameterValue })) }
}
