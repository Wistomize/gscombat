// @vitest-environment jsdom

import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { EvaluationScenario } from "@gscombat/contracts"
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { Simulate } from "react-dom/test-utils"
import { expect, it, vi } from "vitest"
import { CalculationScenario } from "../../features/calculation-setup/calculation-scenario"
import { CalculationTargetSelector } from "../../features/calculation-setup/calculation-target-selector"
import { createSupportMetricEvaluationContext, type SupportMetricContextDraft } from "../../features/calculation-setup/model"
import { webCatalog } from "../../lib/catalog"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it("edits one party Nightsoul snapshot, preserves it for support, and shows Dahlia's full speed metric at C0", async () => {
  const ifa = { ...structuredClone(raidenNationalBuiltinScenario.primary), characterId: "Ifa", buildId: "web.ifa", constellation: 2 }
  const dahlia = { ...ifa, characterId: "Dahlia", buildId: "web.dahlia", constellation: 0 }
  const character = webCatalog.characters.find(entry => entry.characterId === "Dahlia")!
  const speed = character.supportMetrics.find(metric => metric.id.endsWith("favonian_favor.attack_speed_bonus"))!
  let conditions: EvaluationScenario["conditions"] = { activeEffectIds: [], enemyCount: 1 }
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  const render = async (includeIfa: boolean) => act(async () => root.render(createElement(CalculationScenario, {
    catalog: webCatalog, buffs: [], characterEffectOptions: [], conditions, enemy: raidenNationalBuiltinScenario.enemy,
    hasFrozenCondition: false, hasGeoResonance: false, hasUnselectedRequiredEffect: false,
    partyBuilds: includeIfa ? [ifa, dahlia] : [dahlia], targetBuild: dahlia,
    scenarioEffectOptionsError: "", scenarioEffectOptionsStatus: "ready", selectedCharacterEffectIds: [],
    selectedSupportMetric: speed, selectableEffectGroups: [], supportMetricContext: {}, targetAction: undefined,
    onBuffPresetToggle: vi.fn(), onCharacterEffectToggle: vi.fn(), onEnemyChange: vi.fn(),
    onScenarioEffectSelect: vi.fn(), onReloadEffects: vi.fn(), onRunAnalysis: async () => {},
    onSupportMetricContextChange: vi.fn(), onConditionsChange: update => { conditions = update(conditions) }
  })))
  try {
    await render(true)
    const input = container.querySelector<HTMLInputElement>('[aria-label="全队当前夜魂值"]')!
    expect(input.value).toBe("80")
    await act(async () => { input.value = "88"; Simulate.change(input) })
    expect(conditions.partyCurrentNightsoulPoints).toBe(88)
    const context = createSupportMetricEvaluationContext({}, [ifa], ifa.buildId, false, 1, conditions.partyCurrentNightsoulPoints)
    expect(context).toMatchObject({ onFieldBuildId: ifa.buildId, partyCurrentNightsoulPoints: 88 })
    await render(false)
    expect(container.querySelector('[aria-label="全队当前夜魂值"]')).toBeNull()
    await act(async () => root.render(createElement(CalculationTargetSelector, {
      catalog: webCatalog, partyBuilds: [dahlia], ready: true, targetBuildId: dahlia.buildId,
      targetCharacter: character, targetActionId: "", supportMetricId: speed.id,
      onSelectDamageMetric: vi.fn(), onSelectSupportMetric: vi.fn(), onSelectTargetBuild: vi.fn()
    })))
    expect([...container.querySelectorAll(".metricGroups button")].some(button => button.textContent === speed.label)).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

it("edits Jahoda's 70% boundary and Diona's shortcut through one foreground HP value", async () => {
  const base = structuredClone(raidenNationalBuiltinScenario.primary)
  const jahoda = { ...base, characterId: "Jahoda", buildId: "web.jahoda", ascension: 6 }
  const diona = { ...base, characterId: "Diona", buildId: "web.diona", constellation: 6 }
  const supportMetric = webCatalog.characters.find(entry => entry.characterId === "Jahoda")!.supportMetrics[0]!
  let conditions: EvaluationScenario["conditions"] = { activeEffectIds: [], enemyCount: 1, onFieldBuildId: diona.buildId }
  let context: SupportMetricContextDraft = { recipient: { buildId: diona.buildId, currentHpFraction: 1 } }
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  const render = async () => act(async () => root.render(createElement(CalculationScenario, {
    catalog: webCatalog, buffs: [], characterEffectOptions: [], conditions, enemy: raidenNationalBuiltinScenario.enemy,
    hasFrozenCondition: false, hasGeoResonance: false, hasUnselectedRequiredEffect: false,
    partyBuilds: [jahoda, diona], targetBuild: jahoda, selectedSupportMetric: supportMetric, targetAction: undefined,
    scenarioEffectOptionsError: "", scenarioEffectOptionsStatus: "ready", selectedCharacterEffectIds: [], selectableEffectGroups: [],
    supportMetricContext: context, onBuffPresetToggle: vi.fn(), onCharacterEffectToggle: vi.fn(), onEnemyChange: vi.fn(),
    onScenarioEffectSelect: vi.fn(), onReloadEffects: vi.fn(), onRunAnalysis: async () => {},
    onSupportMetricContextChange: update => { context = update(context) },
    onConditionsChange: update => { conditions = update(conditions) }
  })))
  try {
    await render()
    const input = () => container.querySelector<HTMLInputElement>('[aria-label="前台角色当前生命值（%）"]')!
    const toggle = () => container.querySelector<HTMLInputElement>('[aria-label="前台角色当前生命值不高于50%"]')!
    expect(input().value).toBe("100")
    for (const percent of [70, 70.1, 60]) {
      await act(async () => { input().value = String(percent); Simulate.change(input()) })
      await render()
      expect(conditions.onFieldCurrentHpFraction).toBeCloseTo(percent / 100)
      expect(context.recipient?.currentHpFraction).toBeCloseTo(percent / 100)
      expect(toggle().checked).toBe(false)
    }
    await act(async () => { toggle().checked = true; Simulate.change(toggle()) })
    await render()
    expect(input().value).toBe("50")
    expect(context.recipient?.currentHpFraction).toBe(0.5)
    // An explicitly described background recipient is a different HP state and must not be overwritten.
    context = { recipient: { buildId: jahoda.buildId, currentHpFraction: 0.4 } }
    await render()
    await act(async () => { input().value = "90"; Simulate.change(input()) })
    expect(conditions.onFieldCurrentHpFraction).toBe(0.9)
    expect(context.recipient?.currentHpFraction).toBe(0.4)
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})

it("exposes action-owned HP requirements without a special support character and shares the same scenario value", async () => {
  const wrio = { ...structuredClone(raidenNationalBuiltinScenario.primary), characterId: "Wriothesley", buildId: "web.wrio" }
  const character = webCatalog.characters.find(entry => entry.characterId === "Wriothesley")!
  const charged = character.primaryActions.find(action => action.id === "wriothesley.normal.luster_vaulting_fist.stellar_superconduct")!
  const burst = character.primaryActions.find(action => action.id === "wriothesley.burst.darkgold_wolfbite.single_hit")!
  expect(charged.usesOnFieldHpFraction).toBe(true)
  expect(burst.usesOnFieldHpFraction).toBeUndefined()
  // A self stat effect needs the same input even when the hit itself has no HP gate.
  expect(webCatalog.characters.find(entry => entry.characterId === "Xiao")!.primaryActions
    .every(action => action.usesOnFieldHpFraction)).toBe(true)
  let conditions: EvaluationScenario["conditions"] = { activeEffectIds: [], enemyCount: 1 }
  const container = document.createElement("div")
  document.body.append(container)
  const root = createRoot(container)
  const render = async (targetAction = charged) => act(async () => root.render(createElement(CalculationScenario, {
    catalog: webCatalog, buffs: [], characterEffectOptions: [], conditions, enemy: raidenNationalBuiltinScenario.enemy,
    hasFrozenCondition: false, hasGeoResonance: false, hasUnselectedRequiredEffect: false, partyBuilds: [wrio], targetBuild: wrio,
    selectedSupportMetric: undefined, targetAction, scenarioEffectOptionsError: "", scenarioEffectOptionsStatus: "ready",
    selectedCharacterEffectIds: [], selectableEffectGroups: [], supportMetricContext: {},
    onBuffPresetToggle: vi.fn(), onCharacterEffectToggle: vi.fn(), onEnemyChange: vi.fn(), onScenarioEffectSelect: vi.fn(),
    onReloadEffects: vi.fn(), onRunAnalysis: async () => {}, onSupportMetricContextChange: vi.fn(),
    onConditionsChange: update => { conditions = update(conditions) }
  })))
  try {
    await render()
    const input = () => container.querySelector<HTMLInputElement>('[aria-label="前台角色当前生命值（%）"]')!
    expect(input().value).toBe("100")
    await act(async () => { input().value = "59.9"; Simulate.change(input()) })
    await render()
    expect(conditions.onFieldCurrentHpFraction).toBeCloseTo(0.599)
    await render(burst)
    expect(input()).toBeNull()
    await render()
    expect(input().value).toBe("59.9")
  } finally {
    await act(async () => root.unmount())
    container.remove()
  }
})
