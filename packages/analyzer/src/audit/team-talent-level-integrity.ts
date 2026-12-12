import type { CharacterCombatCoverage } from "@gscombat/content"
import { isTravelerCharacterId } from "../core/build-variant.js"

import type { CombatRegistryIntegrityIssue } from "./types.js"

const elements = new Set(["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"])
const slots = new Set(["normal", "skill", "burst"])

/** Validates source-owned team levels without evaluating a particular party or mutating a Build. */
export function validateTeamTalentLevelBonuses(
  coverage: CharacterCombatCoverage,
  ids: Set<string>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  for (const bonus of coverage.teamTalentLevelBonuses ?? []) {
    const issueBase = { characterId: coverage.characterId, effectId: bonus.id }
    if (ids.has(bonus.id)) {
      issues.push({ ...issueBase, code: "duplicate-team-talent-level-bonus-id",
        message: `Team talent-level bonus ${bonus.id} is declared more than once` })
    }
    ids.add(bonus.id)
    const source = bonus.source
    const validGate = (value: number | undefined, minimum: number) => value === undefined ||
      (Number.isInteger(value) && value >= minimum && value <= 6)
    const condition = bonus.condition
    const allowed = condition?.elements ?? []
    const required = condition?.requiredElements ?? []
    if (!bonus.id.trim() || !bonus.label.trim() || source.characterId !== coverage.characterId ||
      !slots.has(bonus.talentSlot) || !Number.isSafeInteger(bonus.value) || bonus.value <= 0 ||
      (bonus.recipientSourceRelation !== undefined && bonus.recipientSourceRelation !== "source") ||
      !validGate(source.minimumSourceAscension, 0) || !validGate(source.minimumSourceConstellation, 1) ||
      (source.travelerElement !== undefined &&
        (!isTravelerCharacterId(source.characterId) || !elements.has(source.travelerElement))) ||
      (condition !== undefined && (condition.kind !== "team_element_subset" || !allowed.length ||
        new Set(allowed).size !== allowed.length || allowed.some((element) => !elements.has(element)) ||
        new Set(required).size !== required.length || required.some((element) => !allowed.includes(element))))) {
      issues.push({ ...issueBase, code: "invalid-team-talent-level-bonus",
        message: `Team talent-level bonus ${bonus.id} requires its own source, a valid levelled slot, positive integer value and valid gates/element condition` })
    }
  }
}
