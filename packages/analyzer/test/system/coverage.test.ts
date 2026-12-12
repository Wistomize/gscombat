import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { getCharacterCombatDefinition } from "@gscombat/content"
import { afterAll, describe, expect, it, vi } from "vitest"

import { createCombatAuthoringAuditReport } from "../../src/audit/authoring.js"
import { createCombatCoverageReport } from "../../src/audit/coverage.js"
import { createConstellationCoverageReport, getCharacterConstellationCoverage } from "../../src/audit/constellations.js"
import { getCurrentCharacterConstellationWarnings } from "../../src/audit/constellation-warnings.js"
import { raidenNationalBuiltinBuild } from "@gscombat/content"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

describe("combat coverage report", () => {
  it("serves exactly one character/form with the same coverage as the inventory, without loading all texts", () => {
    const inventory = createConstellationCoverageReport(gameData)
    const listTexts = vi.spyOn(gameData, "listCharacterConstellations")
    const listCharacters = vi.spyOn(gameData, "listCharacters")
    const forms = inventory.entries.filter((entry) => entry.rank === 1)
    try {
      for (const form of forms) {
        const result = getCharacterConstellationCoverage(gameData, form.characterId, form.travelerElement ?? undefined)!
        expect(result.entries).toEqual(inventory.entries.filter((entry) =>
          entry.characterId === form.characterId && entry.travelerElement === form.travelerElement))
        expect(result.issues).toEqual([])
        for (const constellation of [0, 2, 6]) {
          const build = { ...raidenNationalBuiltinBuild, characterId: form.characterId, constellation,
            ...(form.travelerElement ? { variant: { kind: "traveler" as const, element: form.travelerElement, gender: "female" as const } } : {}) }
          const warnings = getCurrentCharacterConstellationWarnings(gameData, build)
          const eligible = result.entries.filter(entry => entry.rank <= constellation && entry.source?.unlockable !== false)
          const expectedIds = eligible.flatMap(entry => entry.clauses.filter(clause =>
            clause.status === "unimplemented" || clause.status === "unreviewed").map(clause => clause.id))
          expect(warnings.clauses.map(clause => clause.id)).toEqual(expect.arrayContaining(expectedIds))
          expect(warnings.clauses.every(clause => clause.rank <= constellation)).toBe(true)
          expect(warnings.travelerElement).toBe(form.travelerElement)
          if (constellation === 0 || form.characterId === "Aloy") expect(warnings.clauses).toEqual([])
          const excludedIds = eligible.flatMap(entry => entry.clauses.filter(clause =>
            clause.status !== "unimplemented" && clause.status !== "unreviewed").map(clause => clause.id))
          expect(warnings.clauses.some(clause => excludedIds.includes(clause.id))).toBe(false)
        }
      }
      expect(listTexts).not.toHaveBeenCalled()
      expect(listCharacters).not.toHaveBeenCalled()
      expect(getCharacterConstellationCoverage(gameData, "missing")).toBeUndefined()
      expect(getCharacterConstellationCoverage(gameData, "Traveler")).toBeUndefined()
      expect(getCharacterConstellationCoverage(gameData, "Qiqi", "cryo")).toBeUndefined()
      const details = getCharacterConstellationCoverage(gameData, "Qiqi")!
      const clause = details.entries.flatMap((entry) => entry.clauses)[0]!
      ;(clause.evidence as string[]).push("mutation must not change content")
      expect(getCharacterConstellationCoverage(gameData, "Qiqi")!.entries.flatMap((entry) => entry.clauses)[0]!.evidence)
        .not.toContain("mutation must not change content")
    } finally {
      listTexts.mockRestore()
      listCharacters.mockRestore()
    }
  })

  it("accounts for every pinned constellation without equating source availability with implementation", () => {
    const report = createConstellationCoverageReport(gameData)
    const sources = gameData.listCharacterConstellations()
    expect(report.issues).toEqual([])
    expect(report.sourceCount).toBe(sources.length)
    expect(report.supplementCount).toBe(sources.reduce((total, source) => total + source.supplements.length, 0))
    expect(report.entries).toHaveLength((gameData.listCharacters().length - 1 + 7) * 6)
    expect(report.entries.every((entry) => entry.source !== null)).toBe(true)
    expect(new Set(report.entries.map((entry) => entry.id)).size).toBe(report.entries.length)
    expect(report.entries.filter((entry) => entry.characterId === "Traveler")).toHaveLength(42)
    expect(report.entries.filter((entry) => entry.status === "unavailable").map((entry) => entry.characterId))
      .toEqual(Array(6).fill("Aloy"))
    expect(Object.values(report.statusCounts).reduce((total, count) => total + count, 0)).toBe(report.entries.length)
    expect(report.statusCounts.unreviewed).toBe(0)
    expect(report.entries.find(entry => entry.id === "Kachina.constellation.2")?.clauses)
      .toContainEqual(expect.objectContaining({ id: "kachina.c2.burst-summons-twirly", status: "out_of_scope" }))
    expect(report.entries.find(entry => entry.id === "Wriothesley.constellation.2")?.clauses)
      .toContainEqual(expect.objectContaining({ id: "wriothesley.c2.upgraded-ordinary-normal-multiplier", status: "out_of_scope" }))
    const excluded = report.entries.find((entry) => entry.id === "Citlali.constellation.4")!
    expect(excluded.clauses.every((clause) => clause.status === "out_of_scope")).toBe(true)
    expect(excluded.status).toBe("accounted_for")
    expect(report.entries.find((entry) => entry.id === "Citlali.constellation.6")?.status).toBe("accounted_for")
  })

  it("does not declare a migrated character complete when its upgraded source has no reviewed clauses", () => {
    const coverage = getCharacterCombatDefinition("YumemizukiMizuki")!
    const onlyBase = { ...coverage, constellations: coverage.constellations!.map((definition) => ({ ...definition,
      clauses: definition.clauses.map((clause) => ({ ...clause, sourceSection: "base" as const }))
    })) }
    const report = createConstellationCoverageReport(gameData, [onlyBase])
    expect(report.issues).toEqual([])
    for (const rank of [1, 2, 4, 6]) {
      const entry = report.entries.find((item) => item.id === `YumemizukiMizuki.constellation.${rank}`)!
      // An execution declaration alone must not count as review of the upgraded text.
      expect(entry.declaredExecutionCount).toBeGreaterThan(0)
      expect(entry.unreviewedSections).toEqual(["upgraded"])
      expect(entry.status).toBe("unreviewed")
    }
  })

  it("keeps the full game-data, action, metric, and readiness views mutually consistent", () => {
    const report = createCombatCoverageReport(gameData)
    const staticCharacters = gameData.listCharacters()
    const variantBoundCharacterIds = new Set(
      createCombatAuthoringAuditReport(gameData).characters
        .filter((character) => character.readiness === "requires_explicit_variant_binding")
        .map((character) => character.staticCharacterId)
    )

    expect(report.totalCharacters).toBe(staticCharacters.length)
    expect(report.characters.map((character) => character.characterId)).toEqual(
      staticCharacters.map((character) => character.id)
    )
    expect(Object.values(report.characterStatusCounts).reduce((total, count) => total + count, 0)).toBe(
      report.totalCharacters
    )
    expect([...variantBoundCharacterIds]).toEqual(["Traveler"])
    expect(report.characters.filter((character) => character.status === "unsupported")).toEqual([])
    expect(report.characters.filter((character) => character.verifiedMetricCount === 0)).toEqual([])

    const listedVerifiedActionCount = report.characters.reduce(
      (total, character) => total + character.actions.filter((action) => action.status === "verified").length,
      0
    )
    const listedVerifiedMetricCount = report.characters.reduce(
      (total, character) => total + character.metrics.filter((metric) => metric.status === "verified").length,
      0
    )
    expect(report.verifiedActionCount).toBe(listedVerifiedActionCount)
    expect(report.verifiedMetricCount).toBe(listedVerifiedMetricCount)

    for (const character of report.characters) {
      const parameterGroups = gameData.listCharacterSkillParameterGroupIds(character.characterId)
      const actionIds = new Set(character.actions.map((action) => action.id))

      expect(character.staticDataAvailable).toBe(true)
      expect(character.detail.trim()).not.toHaveLength(0)
      expect(character.status).toBe(character.maintainedStatus)
      expect(character.hasCoreTalentParameters).toBe(
        ["auto", "skill", "burst"].every((groupId) => parameterGroups.includes(groupId))
      )
      expect(actionIds.size).toBe(character.actions.length)
      expect(character.verifiedActionCount).toBe(
        character.actions.filter((action) => action.status === "verified").length
      )
      expect(character.verifiedMetricCount).toBe(
        character.metrics.filter((metric) => metric.status === "verified").length
      )
      expect(character.canCalculateDamage).toBe(
        character.actions.some((action) => action.kind === "damage" && action.status === "verified")
      )

      for (const action of character.actions) expect(action.characterId).toBe(character.characterId)
      for (const metric of character.metrics) {
        expect(metric.characterId).toBe(character.characterId)
        expect(actionIds.has(metric.sourceActionId)).toBe(true)
      }
    }
  })
})
