import type { TravelerElement } from "@gscombat/contracts"
import type { CombatConstellationClause, CombatConstellationDefinition, CombatConstellationRank } from "../../../combat/constellations.js"

const sourceRoot = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations"

type OptionalEvidence<T extends { readonly evidence: readonly string[] }> = T extends unknown
  ? Omit<T, "evidence"> & { readonly evidence?: readonly string[] } : never

/** Associates one form's clauses with its pinned original text; it does not interpret or execute them. */
export function travelerConstellation(element: TravelerElement, rank: CombatConstellationRank,
  clauses: readonly OptionalEvidence<CombatConstellationClause>[]
): CombatConstellationDefinition {
  return { source: { characterId: "Traveler", travelerElement: element, rank },
    clauses: clauses.map(clause => ({ ...clause,
      evidence: [`${sourceRoot}/traveler${element}.json#c${rank}`, ...clause.evidence ?? []]
    })) }
}

/** Preserves each form's existing cumulative C3/C5 talent upgrade and its original execution identity. */
export function travelerTalentConstellation(element: TravelerElement, rank: 3 | 5,
  talentSlot: "skill" | "burst"): CombatConstellationDefinition {
  return travelerConstellation(element, rank, [{
    id: `traveler.${element}.c${rank}.${talentSlot}-level`, status: "implemented",
    summary: `${talentSlot === "skill" ? "元素战技" : "元素爆发"}等级提高3级，最高15级；仅当前元素形态。`,
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: rank, talentSlot,
      travelerElement: element, value: 3 }] }
  }])
}
