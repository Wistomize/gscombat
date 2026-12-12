import type { TravelerElement } from "@gscombat/contracts"
import type { CombatCapabilityRequirement } from "./capabilities.js"
import type { MoonsignLevel } from "../rules/moonsign.js"
import type { CombatActionEffectHexereiSecretRiteCondition } from "./types.js"

/** Counts distinct configured actors with their own native-element hit capability, never raw hit entries. */
export interface CombatQualifiedProviderCountSelector {
  readonly nativeElements: readonly TravelerElement[]
  readonly requireNativeElementHit: true
  readonly excludeSource?: boolean
  /** Checks a provider's earlier foreground preparation only; never changes real field or stat-recipient identity. */
  readonly prepareProviderOnField?: true
}

/** Finite source-build and capability gates; no derived-parameter dependencies or executable expressions. */
export interface CombatPreparedParameterGate {
  readonly minimumSourceAscension?: number
  readonly maximumSourceAscension?: number
  readonly minimumSourceConstellation?: number
  readonly maximumSourceConstellation?: number
  readonly minimumMoonsignLevel?: Exclude<MoonsignLevel, "none">
  /** Reuses the existing party condition; this connection does not introduce another Hexerei rule. */
  readonly condition?: CombatActionEffectHexereiSecretRiteCondition
  readonly triggerCapability?: CombatCapabilityRequirement
}

/** An internal read-only snapshot; requests and player-input catalogs cannot supply its value. */
export type CombatActionPreparedParameter =
  | (CombatPreparedParameterGate & {
      readonly kind: "qualified_provider_count"
      readonly id: string
      readonly label: string
      readonly selector: CombatQualifiedProviderCountSelector
    })
  | {
      readonly kind: "gated"
      readonly id: string
      readonly label: string
      readonly defaultValue: number
      /** Applied in declaration order: each matching case overrides the previous value. */
      readonly cases: readonly (CombatPreparedParameterGate & { readonly value: number })[]
    }
