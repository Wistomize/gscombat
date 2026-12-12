import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionPreparedParameter } from "../../combat/prepared-parameters.js"

export const cynoActionIds = {
  normal: "cyno.burst.sacred_rite_wolfs_swiftness.pactsworn_pathclearer.normal.first_hit",
  bolt: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.no_reaction",
  aggravateBolt: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.aggravate",
  stellarBolt: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct"
} as const

export const cynoRadianceCapability = {
  kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source"
} as const satisfies CombatCapabilityRequirement

export const cynoForegroundNormalCapability = {
  kind: "damage_hit", hitKinds: ["normal"], elements: ["electro"], provider: "source", recipient: "source"
} as const satisfies CombatCapabilityRequirement

/** The inherited buff belongs to the actual foreground, never every separately evaluated contributor. */
export const cynoTogetherHolderLifecycle: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "on_field", capability: cynoRadianceCapability },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "辉映星超导可达时，默认赛诺进入启途誓使并已将偕日共升转交本次真实前台；未知前台不分配，后台受益者不持有。"
}

/** One prepared single bolt; the ordinary and Starsame branches never coexist. */
export function cynoPreparedBoltCount(stellar: boolean): CombatActionPreparedParameter {
  return {
    kind: "gated", id: "prepared-duststalker-bolt-count",
    label: "A1及C6解锁后，按辉映／偕日共升选择普通渡荒之雷或星偕，单次命中互斥",
    defaultValue: 0,
    cases: [{ minimumSourceAscension: 1, minimumSourceConstellation: 6,
      triggerCapability: { ...cynoRadianceCapability, present: stellar }, value: 1 }]
  }
}
