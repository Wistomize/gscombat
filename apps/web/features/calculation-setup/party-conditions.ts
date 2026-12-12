import type { CatalogResponse, CharacterBuild } from "@gscombat/contracts"

import { getCharacterElement } from "../../components/ui/visual-icons"

/** Finds the existing scenario switches required by this party's elements and equipment. */
export function getPartyConditionAvailability(
  partyBuilds: readonly CharacterBuild[],
  catalog: CatalogResponse
): { readonly hasFrozenCondition: boolean; readonly hasGeoResonance: boolean } {
  const elementCounts = new Map<string, number>()
  for (const build of partyBuilds) {
    const element = getCharacterElement(build.characterId)
    const configuredElement = element === "traveler" && build.variant?.kind === "traveler"
      ? build.variant.element
      : element
    if (configuredElement !== "traveler") {
      elementCounts.set(configuredElement, (elementCounts.get(configuredElement) ?? 0) + 1)
    }
  }
  const hasFrozenCondition = (elementCounts.get("cryo") ?? 0) >= 2 || partyBuilds.some((build) =>
    catalog.weapons.find((weapon) => weapon.weaponId === build.weapon.weaponId)?.conditionRequirements?.some(
      (requirement) => requirement.condition === "targetFrozen")) || partyBuilds.some((build) =>
    catalog.artifactSets.some((set) => set.conditionRequirements?.some((requirement) =>
      requirement.condition === "targetFrozen" &&
      build.artifacts.filter((piece) => piece.setId === set.setId).length >= requirement.minimumPieces)))
  return { hasFrozenCondition, hasGeoResonance: (elementCounts.get("geo") ?? 0) >= 2 }
}
