import { describe, expect, it } from "vitest"
import type { CharacterCombatCoverage, CombatActionEffect } from "./types.js"
import {
  auditCombatConstellations,
  combatConstellationSourceId,
  listCombatConstellationExecutions,
  projectCombatConstellations,
  type CombatConstellationDefinition,
  type CombatConstellationRank
} from "./constellations.js"

const ranks = [1, 2, 3, 4, 5, 6] as const
const effect: CombatActionEffect = {
  id: "test.c1.attack", label: "C1 attack", activation: "automatic",
  source: { kind: "character", characterId: "Test", minimumSourceConstellation: 1 },
  target: "attackPercent", value: { kind: "fixed", value: 0.2 }
}

function inventory(): CombatConstellationDefinition[] {
  return ranks.map((rank) => ({ source: { characterId: "Test", rank }, clauses: [{
    id: `test.c${rank}.timing`, summary: "Only changes duration, not this single hit",
    status: "out_of_scope", reason: "The selected metric is one hit, not a rotation", evidence: ["Pinned constellation text"]
  }] }))
}

function coverage(definitions: readonly CombatConstellationDefinition[]): CharacterCombatCoverage {
  return { characterId: "Test", label: "Test", detail: "Structure fixture", status: "draft", actions: [],
    ...projectCombatConstellations(definitions) }
}

describe("character-owned constellation declarations", () => {
  it("projects existing declarations once without copying their formula or resolving Build conditions", () => {
    const definitions = inventory()
    definitions[0] = { source: { characterId: "Test", rank: 1 }, clauses: [{ id: "test.c1.attack",
      summary: "C1 attack", status: "implemented", evidence: ["Pinned C1 text"], execution: { actionEffects: [effect] } }] }
    const projected = coverage(definitions)
    expect(projected.actionEffects).toHaveLength(1)
    expect(projected.actionEffects?.[0]).toBe(effect)
    expect(auditCombatConstellations(projected, definitions)).toEqual({ errors: [], pending: [], complete: true })
    expect(auditCombatConstellations({ ...projected, actionEffects: [{ ...effect }] }, definitions).errors)
      .toContainEqual(expect.objectContaining({ code: "unprojected_execution" }))
  })

  it("rejects missing ranks, duplicate clauses, dangling references and unowned constellation execution", () => {
    const definitions = inventory()
    definitions[0] = { source: { characterId: "Test", rank: 1 }, clauses: [{ id: "test.c2.timing",
      summary: "Unknown event", status: "implemented", evidence: ["Pinned C1 text"], execution: {
        references: [{ kind: "event", actionId: "missing", eventId: "missing" }]
      } }] }
    const result = auditCombatConstellations({ ...coverage(definitions), actionEffects: [effect] }, definitions.slice(0, 5))
    expect(result.errors.map((issue) => issue.code)).toEqual(expect.arrayContaining([
      "missing_rank", "duplicate_clause", "missing_execution", "unowned_execution"
    ]))
    expect(result.complete).toBe(false)
  })

  it("keeps unreviewed and unimplemented clauses pending instead of claiming complete coverage", () => {
    const definitions = inventory()
    for (const [index, status] of ["unreviewed", "unimplemented"].entries()) {
      definitions[index] = { source: { characterId: "Test", rank: index + 1 as CombatConstellationRank }, clauses: [{
        id: `test.c${index + 1}.pending`, summary: "Mechanism still requires work", evidence: ["Pinned text"],
        status: status as "unreviewed" | "unimplemented", reason: "Needs reviewed formula placement"
      }] }
    }
    const result = auditCombatConstellations(coverage(definitions), definitions)
    expect(result.errors).toEqual([])
    expect(result.pending.map((item) => item.status)).toEqual(["unreviewed", "unimplemented"])
    expect(result.complete).toBe(false)
  })

  it("preserves existing execution while its original mechanism remains unreviewed", () => {
    const definitions = inventory()
    definitions[0] = { source: { characterId: "Test", rank: 1 }, clauses: [{
      id: "test.c1.unreviewed", summary: "Existing execution awaiting source reconciliation", status: "unreviewed",
      evidence: ["Existing effect declaration"], reason: "Pinned text supplement still needs review",
      execution: { actionEffects: [effect] }
    }] }
    const projected = coverage(definitions)
    expect(projected.actionEffects?.[0]).toBe(effect)
    const result = auditCombatConstellations(projected, definitions)
    expect(result.errors).toEqual([])
    expect(result.pending).toHaveLength(1)
    expect(result.complete).toBe(false)
  })

  it("keeps upgraded clauses attached to their canonical rank without copying or changing execution", () => {
    const definitions = inventory()
    definitions[0] = { source: { characterId: "Test", rank: 1 }, clauses: [
      ...definitions[0]!.clauses,
      { id: "test.c1.upgraded", sourceSection: "upgraded", summary: "Upgraded text awaiting semantic review",
        evidence: ["Pinned upgraded source text"], status: "unreviewed", reason: "Original and upgraded variants differ",
        execution: { actionEffects: [effect] } }
    ] }
    const projected = coverage(definitions)
    expect(projected.actionEffects?.[0]).toBe(effect)
    const result = auditCombatConstellations(projected, definitions)
    expect(result.errors).toEqual([])
    expect(result.pending).toEqual([expect.objectContaining({ sourceId: "Test.constellation.1", sourceSection: "upgraded" })])
    expect(result.complete).toBe(false)
    const base = inventory()
    base[0] = { source: { characterId: "Test", rank: 1 }, clauses: [{ id: "test.c1.base", summary: "Review pending",
      status: "unreviewed", reason: "Not reviewed", evidence: ["Pinned base text"] }] }
    expect(auditCombatConstellations(coverage(base), base).pending[0]?.sourceSection).toBe("base")
  })

  it("links nested action and metric gates and attributes replacement to the first replacing constellation", () => {
    const definitions = inventory()
    const content: CharacterCombatCoverage = { ...coverage(definitions), actions: [{
      id: "test.skill", characterId: "Test", kind: "damage", element: "pyro", talentSlot: "skill", status: "verified",
      damageParts: [{ id: "hit", scalingTerms: [{ fixedCoefficient: 2, stat: "attack", minimumSourceConstellation: 1 }] }],
      timeline: { duration: 1, damageEvents: [
        { id: "old", damagePartId: "hit", at: 0, snapshot: "hit", maximumSourceConstellation: 5 },
        { id: "new", damagePartId: "hit", at: 0, snapshot: "hit", minimumSourceConstellation: 6 }
      ] },
      scenarioParameters: [{ id: "stack", label: "Stack", defaultValue: 1, maximumValue: 1, minimumValue: 1,
        rangeBySourceConstellation: [{ minimumSourceConstellation: 4, maximumValue: 2 }] }]
    }], metrics: [{ id: "test.heal", label: "Heal", characterId: "Test", kind: "healing", ratio: 0.1,
      scalingStat: "hp", sourceActionId: "test.skill", status: "verified", target: "friendly_recipient", includeHealingBonus: true,
      conditionalHealingMultipliers: [{ label: "Conditional C4 healing", minimumSourceConstellation: 4, value: 0.5,
        recipientRequirement: { kind: "recipient_hp_fraction", comparison: "less_than", label: "Low HP", threshold: 0.4 } }],
      recipientRequirements: [{ kind: "recipient_hp_fraction", comparison: "less_than", label: "Low HP",
        threshold: 0.5, waivedAtSourceConstellation: 2 }]
    }] }
    const entries = listCombatConstellationExecutions(content)
    expect(entries).toHaveLength(6)
    expect(entries).toContainEqual({ rank: 4, reference: {
      kind: "metric_term", metricId: "test.heal", field: "conditionalHealingMultipliers", index: 0
    } })
    expect(entries).toContainEqual({ rank: 6, reference: {
      kind: "event", actionId: "test.skill", eventId: "old", gate: "replacement"
    } })
    for (const rank of ranks) {
      const references = entries.filter((entry) => entry.rank === rank).map((entry) => entry.reference)
      if (references.length) definitions[rank - 1] = { source: { characterId: "Test", rank }, clauses: [{
        id: `test.c${rank}.linked`, summary: "Reviewed existing inline declarations", status: "implemented",
        evidence: ["Pinned text"], execution: { references }
      }] }
    }
    expect(auditCombatConstellations(content, definitions).errors).toEqual([])
    definitions[1] = { ...definitions[1]!, source: { characterId: "Test", rank: 3 } }
    expect(auditCombatConstellations(content, definitions).errors.map((issue) => issue.code))
      .toEqual(expect.arrayContaining(["rank_mismatch", "duplicate_rank", "missing_rank"]))
  })

  it("keeps Traveler elemental forms distinct and checks every declared form has all six ranks", () => {
    const definitions = inventory().map((definition) => ({ ...definition,
      source: { ...definition.source, characterId: "Traveler", travelerElement: "cryo" as const }
    }))
    const source = definitions[0]!.source
    expect(combatConstellationSourceId(source)).toBe("Traveler.cryo.constellation.1")
    const content = { ...coverage(definitions), characterId: "Traveler" }
    expect(auditCombatConstellations(content, definitions).complete).toBe(true)
    const malformed = [...definitions, { ...definitions[0]!, source: { ...source, travelerElement: "hydro" as const } }]
    expect(auditCombatConstellations(content, malformed).errors.filter((issue) => issue.code === "missing_rank")).toHaveLength(5)
  })
})
