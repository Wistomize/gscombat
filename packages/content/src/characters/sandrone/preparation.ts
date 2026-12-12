import type { CombatCapabilityRequirement } from "../../combat/capabilities.js"
import type { CombatActionPreparedParameter } from "../../combat/prepared-parameters.js"

export const sandroneActionIds = {
  normal: "sandrone.normal.auto.first_hit",
  prism: "sandrone.skill.phenomenon_calculus.prism_bullet",
  stellarPrism: "sandrone.skill.phenomenon_calculus.prism_bullet.stellar_superconduct",
  ray: "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
  burst: "sandrone.burst.phenomenon_calculus.negative_temperature_beam.stellar_superconduct"
} as const

export const sandroneC6ClusterBeamActionIds = {
  ordinary: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.ordinary",
  stellarSuperconduct: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.stellar_superconduct",
  stellarSwirl: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.stellar_swirl"
} as const

export const sandroneSuperconductCapability: CombatCapabilityRequirement = {
  kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source"
}

const swirlCapability: CombatCapabilityRequirement = {
  kind: "reaction_trigger", reactionFamily: "stellar_swirl", provider: "party", recipient: "source"
}

/** Branch preparation uses actual application capabilities; Superconduct takes precedence over Swirl. */
export function sandronePreparedHitCount(
  branch: "ordinary" | "stellar_superconduct" | "stellar_swirl", count: number
): CombatActionPreparedParameter {
  return {
    kind: "gated", id: "prepared-branch-hit-count", label: "辉映资格与星超导优先 · 实际生成命中数",
    defaultValue: branch === "ordinary" ? count : 0,
    cases: [
      { triggerCapability: swirlCapability, value: branch === "stellar_swirl" ? count : 0 },
      { triggerCapability: sandroneSuperconductCapability, value: branch === "stellar_superconduct" ? count : 0 }
    ]
  }
}

export const sandroneHighPowerParameter: CombatActionPreparedParameter = {
  kind: "gated", id: "prepared-high-power-prism-multiplier",
  label: "悠久的演算机关 · 突破一且辉映时默认高功率棱晶弹", defaultValue: 1,
  cases: [{ minimumSourceAscension: 1, triggerCapability: sandroneSuperconductCapability, value: 4 }]
}
