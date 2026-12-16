// @vitest-environment jsdom

import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CalculationTargetSelector } from "../../features/calculation-setup/calculation-target-selector"
import { webCatalog } from "../../lib/catalog"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
let root: ReturnType<typeof createRoot> | undefined
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
})

describe("selected Build constellation gates use the shared Catalog", () => {
  it.each([
    ["Mitya", "StarsealedEdict", 4, 0], ["Valeriy", "DullBlade", 2, 2],
    ["Danica", "TorrentsOfSpring", 4, 2], ["Anastasya", "Silverdawn", 7, 0]
  ] as const)("renders the reviewed metrics and rank gates for %s", async (characterId, weaponId, damage, support) => {
    const character = webCatalog.characters.find(entry => entry.characterId === characterId)!
    expect(character.primaryActions).toHaveLength(damage)
    expect(character.supportMetrics).toHaveLength(support)
    const container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    for (const constellation of [3, 4, 5, 6, 0]) {
      const owner: CharacterBuild = { ...structuredClone(raidenNationalBuiltinScenario.primary),
        characterId, constellation, buildId: "test.increment",
        weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
      await act(async () => root?.render(createElement(CalculationTargetSelector, {
        catalog: webCatalog, partyBuilds: [owner], ready: true, targetBuildId: owner.buildId, targetCharacter: character,
        targetActionId: character.primaryActions[0]!.id, supportMetricId: character.supportMetrics[0]?.id ?? "",
        onSelectDamageMetric: vi.fn(), onSelectSupportMetric: vi.fn(), onSelectTargetBuild: vi.fn()
      })))
      const labels = [...container.querySelectorAll(".metricGroups button")].map(button => button.textContent)
      expect(container.textContent).not.toContain("命座原文")
      const locked = characterId === "Mitya" && constellation < 4 ? 1 : characterId === "Anastasya" && constellation < 6 ? 2 : 0
      expect(labels).toHaveLength(damage + support - locked)
      for (const metric of [...character.primaryActions, ...character.supportMetrics]) {
        expect(labels.includes(metric.label)).toBe(constellation >= (metric.minimumSourceConstellation ?? 0))
      }
    }
  })

  it("shows Sigewinne's independent C2 shield only after unlocking it, retaining both heals and the spout", async () => {
    const character = webCatalog.characters.find((entry) => entry.characterId === "Sigewinne")!
    const shield = character.supportMetrics.find((entry) => entry.minimumSourceConstellation === 2)!
    expect(shield).toBeDefined()
    expect(character.supportMetrics).toHaveLength(3)
    expect(character.primaryActions).toHaveLength(1)
    const owner: CharacterBuild = { ...structuredClone(raidenNationalBuiltinScenario.primary),
      characterId: "Sigewinne", buildId: "web.constellations.sigewinne", constellation: 1,
      weapon: { weaponId: "HuntersBow", refinement: 1, level: 90, ascension: 6 } }
    const container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    for (const constellation of [1, 2, 6, 1]) {
      await act(async () => root?.render(createElement(CalculationTargetSelector, {
        catalog: webCatalog, partyBuilds: [{ ...owner, constellation }], ready: true, targetBuildId: owner.buildId,
        targetCharacter: character, targetActionId: character.primaryActions[0]!.id, supportMetricId: shield.id,
        onSelectDamageMetric: vi.fn(), onSelectSupportMetric: vi.fn(), onSelectTargetBuild: vi.fn()
      })))
      const labels = [...container.querySelectorAll<HTMLButtonElement>(".metricGroups button")]
        .map((button) => button.textContent)
      expect(labels.includes(shield.label)).toBe(constellation >= 2)
      for (const metric of [...character.primaryActions, ...character.supportMetrics.filter((entry) => entry !== shield)]) {
        expect(labels).toContain(metric.label)
      }
    }
  })

  it("shows both Lauma C6 Lunar-Bloom metrics only for the selected C6 configuration", async () => {
    const character = webCatalog.characters.find((entry) => entry.characterId === "Lauma")!
    const unlocked = character.primaryActions.filter((entry) => entry.minimumSourceConstellation === 6)
    expect(unlocked).toHaveLength(2)
    const owner: CharacterBuild = { ...structuredClone(raidenNationalBuiltinScenario.primary),
      characterId: "Lauma", buildId: "web.constellations.lauma", constellation: 6,
      weapon: { weaponId: "ApprenticesNotes", refinement: 1, level: 90, ascension: 6 } }
    const container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    for (const constellation of [5, 6, 5]) {
      await act(async () => root?.render(createElement(CalculationTargetSelector, {
        catalog: webCatalog, partyBuilds: [{ ...owner, constellation }], ready: true, targetBuildId: owner.buildId,
        targetCharacter: character, targetActionId: unlocked[0]!.id, supportMetricId: "",
        onSelectDamageMetric: vi.fn(), onSelectSupportMetric: vi.fn(), onSelectTargetBuild: vi.fn()
      })))
      const labels = [...container.querySelectorAll<HTMLButtonElement>(".metricGroups button")]
        .map((button) => button.textContent)
      for (const metric of unlocked) expect(labels.includes(metric.label)).toBe(constellation === 6)
    }
  })

  it("exposes C6 damage and healing together, and removes both when the selected Build becomes C5", async () => {
    const character = webCatalog.characters.find((entry) => entry.characterId === "Xilonen")!
    const damage = character.primaryActions.find((entry) => entry.minimumSourceConstellation === 6)!
    const healing = character.supportMetrics.find((entry) => entry.minimumSourceConstellation === 6)!
    expect(damage).toBeDefined()
    expect(healing).toBeDefined()
    const owner: CharacterBuild = { ...structuredClone(raidenNationalBuiltinScenario.primary),
      characterId: "Xilonen", buildId: "web.constellations.xilonen", constellation: 5,
      weapon: { weaponId: "DullBlade", refinement: 1, level: 90, ascension: 6 } }
    const onSelectDamageMetric = vi.fn()
    const onSelectSupportMetric = vi.fn()
    const container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    const renderRank = async (constellation: number) => act(async () => root?.render(createElement(CalculationTargetSelector, {
      catalog: webCatalog, partyBuilds: [{ ...owner, constellation }], ready: true, targetBuildId: owner.buildId,
      targetCharacter: character, targetActionId: damage.id, supportMetricId: healing.id,
      onSelectDamageMetric, onSelectSupportMetric, onSelectTargetBuild: vi.fn()
    })))
    const metricButtons = () => [...container.querySelectorAll<HTMLButtonElement>(".metricGroups button")]
    await renderRank(5)
    expect(metricButtons().some((button) => button.textContent === damage.label)).toBe(false)
    expect(metricButtons().some((button) => button.textContent === healing.label)).toBe(false)
    expect(metricButtons().length).toBeGreaterThan(0)
    await renderRank(6)
    await act(async () => metricButtons().find((button) => button.textContent === damage.label)!.click())
    await act(async () => metricButtons().find((button) => button.textContent === healing.label)!.click())
    expect(onSelectDamageMetric).toHaveBeenCalledExactlyOnceWith(damage)
    expect(onSelectSupportMetric).toHaveBeenCalledExactlyOnceWith(healing)
    // Even stale selected IDs cannot keep an inaccessible button rendered after a Build downgrade.
    await renderRank(5)
    expect(metricButtons().some((button) => [damage.label, healing.label].includes(button.textContent ?? ""))).toBe(false)
  })
})
