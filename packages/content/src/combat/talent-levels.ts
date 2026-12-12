import type { Element } from "@gscombat/calculator"
import type { TravelerElement } from "@gscombat/contracts"

/** Entity-owned team talent increase; it does not rewrite a member's saved talent levels. */
export interface CombatTeamTalentLevelBonus {
  readonly id: string
  readonly label: string
  readonly source: {
    readonly characterId: string
    readonly travelerElement?: TravelerElement
    readonly minimumSourceAscension?: number
    readonly minimumSourceConstellation?: number
  }
  readonly talentSlot: "normal" | "skill" | "burst"
  readonly value: number
  /** Omitted preserves the existing party-wide increase; source limits it to the declared source build. */
  readonly recipientSourceRelation?: "source"
  readonly condition?: {
    readonly kind: "team_element_subset"
    readonly elements: readonly Exclude<Element, "physical">[]
    readonly requiredElements?: readonly Exclude<Element, "physical">[]
  }
}
