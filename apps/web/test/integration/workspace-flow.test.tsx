// @vitest-environment jsdom

import { evaluateExpectedDamage, evaluateRotation } from "@gscombat/calculator"
import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { ActiveScenarioEffectOption, AnalysisResponse, CatalogResponse, WorkspaceDocument } from "@gscombat/contracts"
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { BuildEditor } from "../../features/build-editor/build-editor"
import { OrderedDamageReport } from "../../features/calculation-report/damage-report"
import { TeamCalculationWorkspace } from "../../features/calculation-workspace/calculation-workspace"
import { getMaximumReachableConditions } from "../../features/calculation-setup/model"
import { ConfigurationWorkspace } from "../../features/configuration-workspace/configuration-workspace"
import { webCatalog } from "../../lib/catalog"
import {
  BUILD_LIBRARY_STORAGE_KEY,
  getVolatileWorkspaceStorage,
  loadBuildLibrary,
  saveBuildLibrary,
  saveParty
} from "../../lib/workspace/workspace-config"

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }))

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }))
// Keep the existing full-workspace suite as the explicit rollback/legacy loading contract.
// The independent request lifecycle and stale responses are exercised in deferred-equipment.test.tsx.
vi.mock("../../features/calculation-workspace/use-equipment-comparisons", async importOriginal => ({
  ...await importOriginal<typeof import("../../features/calculation-workspace/use-equipment-comparisons")>(),
  DEFERRED_EQUIPMENT_ENABLED: false
}))

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const traceResult = evaluateExpectedDamage({
  action: {
    canCrit: true,
    multiplier: 2,
    tags: { actionId: "raiden.burst.initial_slash", element: "electro", ownerId: "raiden", talent: "burst" }
  },
  enemy: { defenseReduction: 0, level: 100, resistance: 0.1 },
  modifiers: [],
  stats: {
    attackPercent: 1.471,
    baseAttack: 945.3,
    critDamage: 1.238,
    critRate: 0.625,
    damageBonus: 2.413,
    elementalMastery: 0,
    flatAttack: 1394.5,
    level: 90
  }
})

const analysisResponse: AnalysisResponse = {
  artifactPreparations: [{ effectId: "artifact.test.preparation", label: "测试套装准备", sourceBuildId: raidenNationalBuiltinScenario.primary.buildId,
    sourceCharacterId: "RaidenShogun", sourcePresence: "on_field", qualified: false, applied: false,
    capabilitySourceIds: [], reason: "当前来源不满足后台条件" }],
  analysis: {
    baselineExpectedDamage: traceResult.expectedDamage,
    effectiveArtifacts: [],
    marginalSubstats: [{
      averageRoll: 0.033,
      deltaDamage: 12.34,
      gainRatio: 0.01234,
      label: "暴击率",
      stat: "crit_rate",
      weight: 1
    }],
    progressionGains: [{
      deltaDamage: 45.67,
      gainRatio: 0.04567,
      id: "talent.burst.10",
      label: "元素爆发提升至 10 级",
      weight: 1
    }],
    totalEffectiveRolls: 0,
    weapons: [{
      expectedDamage: traceResult.expectedDamage,
      gainRatio: 0,
      label: "薙草之稻光",
      rarity: 5,
      refinement: 1,
      weaponId: "EngulfingLightning"
    }]
  },
  engineVersion: "test",
  evaluation: {
    appliedBuffs: [{ label: "万众狂欢 · 满气氛值", sourceId: "test.furina", stat: "damage_bonus", value: 0.75 }],
    appliedEffects: [{
      id: "artifact.test.damage-bonus",
      label: "测试圣遗物增伤",
      sourceId: raidenNationalBuiltinScenario.primary.buildId,
      target: "damageBonus",
      value: 0.15
    }],
    formulaAuthority: "rotation_events",
    result: { ...traceResult, trace: [...traceResult.trace] },
    rotation: {
      dpr: traceResult.expectedDamage,
      dps: traceResult.expectedDamage,
      duration: 1,
      events: [{
        appliedEffectIds: [],
        critDamage: traceResult.critDamage,
        element: "electro",
        expectedDamage: traceResult.expectedDamage,
        hitCount: 1,
        id: "test.raiden.initial-slash",
        nonCritDamage: traceResult.nonCritDamage,
        ownerId: raidenNationalBuiltinScenario.primary.buildId,
        statSnapshotTime: 0,
        time: 0,
        trace: [
          { after: 200, before: 0, coefficient: 2, kind: "scaling", stat: "attack", value: 100 },
          { after: 290, before: 200, bonus: 0.45, kind: "damage_bonus", multiplier: 1.45 },
          {
            after: 403.28125,
            before: 290,
            critDamage: 1.238,
            critRate: 0.625,
            kind: "expected_crit",
            multiplier: 1.390625
          }
        ]
      }]
    },
    teamState: {
      activeResonanceIds: ["resonance.pyro"],
      hexereiSecretRite: false,
      moonsign: {
        characterBuildIds: [raidenNationalBuiltinScenario.primary.buildId],
        characterCount: 2,
        level: "ascendant_gleam"
      },
      nightsoulBurst: {
        characterBuildIds: [],
        characterCount: 0,
        cooldownSeconds: null,
        hasXilonenIndependentTrigger: false
      }
    },
    stats: {
      attackPercent: 1.471,
      baseAttack: 945.3,
      baseDefense: 0,
      baseElementalMastery: 0,
      baseHp: 0,
      critDamage: 1.238,
      critRate: 0.625,
      damageBonus: 2.413,
      defensePercent: 0,
      effectiveAttack: 3729.4,
      effectiveDefense: 0,
      effectiveHp: 0,
      elementalMastery: 0,
      energyRecharge: 3.1,
      flatAttack: 1394.5,
      flatDefense: 0,
      flatElementalMastery: 0,
      flatHp: 0,
      hpPercent: 0,
      resistanceReduction: 0,
      statContributions: [
        { label: "角色基础攻击 · 雷电将军", stage: "baseAttack", value: 337 },
        { label: "武器基础攻击 · 薙草之稻光", stage: "baseAttack", value: 608 },
        { label: "时之沙主词条 · 攻击力%", stage: "attackPercent", value: 0.466 },
        { label: "测试精通来源", stage: "elementalMastery", value: 80 },
        { label: "测试暴击率来源", stage: "critRate", value: 0.2 },
        { label: "测试暴击伤害来源", stage: "critDamage", value: 0.4 },
        { label: "空之杯主词条 · 雷元素伤害加成", stage: "damageBonus", value: 0.466 },
        { label: "固有天赋 · 殊胜之御体", stage: "damageBonus", value: 0.8 }
      ],
      talentMultiplier: 2
    }
  }
}

function constellationDiagnostics(
  characterId: string, buildId: string, metricId: string, scope: "damage_execution" | "support_execution"
) {
  const source = { characterId, buildId, constellation: 1 }
  return {
    constellationWarnings: { ...source, clauses: [
      { id: "gap", rank: 1, status: "unimplemented" as const, summary: "未计入条款样例" }
    ] },
    constellationExplanation: { ...source, metricId, scope, clauses: [
      { id: "observed", rank: 1, unlocked: true, coverage: "implemented" as const, summary: "命座观察样例", references: [] }
    ] }
  }
}

function expectNoConstellationPanels() {
  const results = document.querySelector("#results")
  expect(results).not.toBeNull()
  expect(results!.textContent).not.toMatch(/未计入条款样例|命座观察样例|本次命座生效解释|项命座机制/)
}

function createCalculationFetchMock(
  response: AnalysisResponse,
  effectOptions: readonly Record<string, unknown>[] = []
) {
  return vi.fn(async (input: string | URL | Request, _init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    const candidate = url.endsWith("/weapon-comparison") ? JSON.parse(String(_init?.body)) : null
    const body = url.includes("/v1/action-effect-options") ? { options: effectOptions }
      : candidate ? { baselineExpectedDamage: response.analysis.baselineExpectedDamage,
        weapon: { ...response.analysis.weapons.find((weapon) => weapon.weaponId === candidate.weaponId), refinement: candidate.refinement } }
      : response
    return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" }, status: 200 })
  })
}

let root: ReturnType<typeof createRoot> | undefined

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  document.body.innerHTML = ""
  window.localStorage.clear()
  window.sessionStorage.clear()
  getVolatileWorkspaceStorage().storage.clear()
  routerPush.mockReset()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function render(component: ReturnType<typeof createElement>) {
  const container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root?.render(component))
}

async function click(button: HTMLElement | null | undefined) {
  if (!button) throw new Error("Missing button")
  await act(async () => button.click())
}

async function changeSelect(select: HTMLSelectElement | null | undefined, value: string) {
  if (!select) throw new Error("Missing select")
  await act(async () => {
    select.value = value
    select.dispatchEvent(new Event("change", { bubbles: true }))
  })
}

async function changeInput(input: HTMLInputElement | null | undefined, value: string) {
  if (!input) throw new Error("Missing input")
  await act(async () => {
    const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
    valueSetter?.call(input, value)
    input.dispatchEvent(new Event("input", { bubbles: true }))
  })
}

async function flushAsyncWork(delay = 0) {
  await act(async () => new Promise((resolve) => setTimeout(resolve, delay)))
}

function findButton(label: string): HTMLButtonElement | undefined {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent?.includes(label))
}

describe("damage trace presentation", () => {
  it.each([[3, 0], [5, 0], [5, 4]])("groups %i ice spears with %i charged additions", async (hits, charges) => {
    const id = "qiqi.dongxuan"
    const events: AnalysisResponse["evaluation"]["rotation"]["events"] = Array.from({ length: hits }, (_, index) => {
      const flatDamageAddition = index < charges ? 50 : 0
      const after = 100 + flatDamageAddition
      return {
        ...analysisResponse.evaluation.rotation.events[0]!, element: "cryo", id: `ice-spear-${index + 1}`,
        appliedEffectIds: index < charges ? [id] : [], expectedDamage: after, nonCritDamage: after, critDamage: after,
        trace: [
          { kind: "special_reaction", stage: "base_damage", before: 0, after: 100,
            formula: { kind: "special_reaction_base_damage", value: 100 } },
          { kind: "special_reaction", stage: "flat_damage_addition", before: 100, after,
            formula: { kind: "special_reaction_flat_damage_addition", flatDamageAddition } }
        ]
      }
    })
    const dpr = hits * 100 + charges * 50
    const report: AnalysisResponse = { ...analysisResponse, evaluation: { ...analysisResponse.evaluation,
      appliedEffects: charges ? [{ id, label: "洞玄", sourceId: "qiqi", target: "specialReactionFlatDamageAddition", value: 50 }] : [],
      rotation: { events, dpr, dps: dpr, duration: 1 } } }
    await render(createElement(OrderedDamageReport, { analysis: report, build: raidenNationalBuiltinScenario.primary,
      catalog: webCatalog, targetAction: undefined, onWeaponRefinementChange: vi.fn() }))
    const groups = document.querySelectorAll(".traceEvent")
    expect(groups).toHaveLength(charges ? 2 : 1)
    const count = charges || hits
    const single = charges ? 150 : 100
    expect(groups[0]!.querySelector('[data-stage="hit_count"]')?.textContent)
      .toContain(`${single}.0 × ${count} 段 = ${single * count}.0`)
    if (charges) {
      expect(groups[0]!.textContent).toContain("洞玄")
      expect(groups[1]!.textContent).not.toContain("洞玄")
    }
    expect(document.querySelector(".damageHero strong")?.textContent).toBe(`${dpr}.0`)
    expect(events).toHaveLength(hits)
    expect(events.every(event => event.hitCount === 1 && event.trace.length === 2)).toBe(true)
  })

  it("shows a fixed base addition only on events that actually retain its charge", async () => {
    const id = "test.fixed-base-quota", label = "冰翎额度测试来源"
    const rotation = evaluateRotation({ duration: 1, enemy: { level: 100, resistance: 0.1, defenseReduction: 0 },
      events: [100, 0].map((flatDamage, index) => ({ id: `quota-event-${index}`, ownerId: "primary",
        time: 0, element: "cryo" as const, canCrit: true, hitCount: 1, appliedEffectIds: index === 0 ? [id] : [],
        scaling: { stat: "attack" as const, coefficient: 1, flatDamage },
        stats: { attack: 100, defense: 100, hp: 1000, elementalMastery: 0, critRate: 0, critDamage: 0.5,
          damageBonus: 0, level: 90 } })) })
    const report: AnalysisResponse = { ...analysisResponse, evaluation: { ...analysisResponse.evaluation,
      appliedEffects: [{ id, label, sourceId: "source", target: "baseDamageFlat", value: 100 }],
      // Exercise the mutable HTTP wire shape rather than passing readonly calculator arrays to the view.
      rotation: JSON.parse(JSON.stringify(rotation)) } }
    await render(createElement(OrderedDamageReport, { analysis: report, build: raidenNationalBuiltinScenario.primary,
      catalog: webCatalog, targetAction: undefined, onWeaponRefinementChange: vi.fn() }))
    const events = document.querySelectorAll(".traceEvent")
    expect(events).toHaveLength(2)
    expect(events[0]!.textContent).toContain(label)
    expect(events[1]!.textContent).not.toContain(label)
    expect(events[1]!.textContent).toContain("基础伤害")
  })

  it("combines identical timed batches once and keeps a different source even at equal damage", async () => {
    const events: AnalysisResponse["evaluation"]["rotation"]["events"] = [0, 0.1, 0.2].map((time, index) => ({
      ...analysisResponse.evaluation.rotation.events[0]!, id: `batch-${index}`, time, statSnapshotTime: time,
      appliedEffectIds: [index === 2 ? "other" : "shared"], hitCount: 2, expectedDamage: 200,
      trace: [
        { kind: "scaling", stat: "attack", coefficient: 1, value: 100, before: 0, after: 100 },
        { kind: "hit_count", hitCount: 2, before: 100, after: 200 }
      ]
    }))
    const report: AnalysisResponse = { ...analysisResponse, evaluation: { ...analysisResponse.evaluation,
      rotation: { events, dpr: 600, dps: 600, duration: 1 } } }
    await render(createElement(OrderedDamageReport, { analysis: report, build: raidenNationalBuiltinScenario.primary,
      catalog: webCatalog, targetAction: undefined, onWeaponRefinementChange: vi.fn() }))
    const totals = document.querySelectorAll('.traceEvent [data-stage="hit_count"]')
    expect(totals).toHaveLength(2)
    expect(totals[0]!.textContent).toContain("100.0 × 4 段 = 400.0")
    expect(totals[1]!.textContent).toContain("100.0 × 2 段 = 200.0")
    expect(document.querySelector(".traceEventTitle")?.textContent).toContain("0.00–0.10s")
  })
})

describe("build editor artifact display", () => {
  it("places compact choices before refinement and highlights only the updated weapon after reordering", async () => {
    vi.useFakeTimers()
    try {
      const weapon = { ...analysisResponse.analysis.weapons[0]!, choiceGroups: [{ id: "condition", label: "特效条件",
        defaultVariant: "off", options: [{ id: "off", label: "关闭" }, { id: "on", label: "开启" }] }], choices: { condition: "off" } }
      const other = { ...weapon, weaponId: "TheCatch", label: "渔获", choiceGroups: [] }
      const report = { ...analysisResponse, analysis: { ...analysisResponse.analysis, weapons: [other, weapon] } }
      const onChange = vi.fn()
      const props = { analysis: report, build: raidenNationalBuiltinScenario.primary, catalog: webCatalog,
        targetAction: undefined, onWeaponRefinementChange: onChange }
      await render(createElement(OrderedDamageReport, props))
      const controls = document.querySelectorAll(".weaponControls")[1]!
      expect(controls).toBeTruthy()
      const choice = controls.querySelector<HTMLSelectElement>(".weaponChoice select")!
      const refinement = controls.querySelector(".weaponRefinement")!
      expect(choice.compareDocumentPosition(refinement) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(document.querySelector('[data-updated="true"]')).toBeNull()
      await changeSelect(choice, "on")
      expect(onChange).toHaveBeenCalledWith(weapon.weaponId, weapon.refinement, { condition: "on" })
      const updated = { ...report, analysis: { ...report.analysis, weapons: [{ ...weapon, choices: { condition: "on" } }, other] } }
      await act(async () => root!.render(createElement(OrderedDamageReport, { ...props, analysis: updated })))
      expect(document.querySelectorAll('[data-updated="true"]')).toHaveLength(1)
      expect(document.querySelector('.weaponRow[data-updated="true"]')?.textContent).toContain(weapon.label)
      await act(async () => vi.advanceTimersByTime(3200))
      expect(document.querySelector('[data-updated="true"]')).toBeNull()
    } finally { vi.useRealTimers() }
  })
  it("preserves saved Exaiphanes R3 and defaults a fresh selection to resonance seven at 90/R5", async () => {
    const build = { ...raidenNationalBuiltinScenario.primary, characterId: "Jean", buildId: "local.special-weapon",
      source: { kind: "local" as const },
      weapon: { weaponId: "ExaiphanesBlade", level: 90, ascension: 6, refinement: 3 } }
    saveBuildLibrary(window.localStorage, [build])
    await render(createElement(ConfigurationWorkspace, { catalog: webCatalog,
      initialScenario: { ...raidenNationalBuiltinScenario, primary: build, teammates: [] } }))
    await click(findButton("查看配置"))
    await click(document.querySelector<HTMLButtonElement>(".configurationEditButton"))
    const rank = () => document.querySelector<HTMLSelectElement>('.weaponGrid select[aria-label="精炼"]')!
    expect(rank().value).toBe("3")
    await changeSelect(document.querySelector<HTMLSelectElement>(".weaponGrid select"), "FavoniusSword")
    await changeSelect(document.querySelector<HTMLSelectElement>(".weaponGrid select"), "ExaiphanesBlade")
    expect(rank().value).toBe("5")
    expect([...rank().options].map(option => option.value)).toEqual(["5", "4", "3"])
    await changeSelect(rank(), "4")
    expect(rank().value).toBe("4")
    await changeSelect(rank(), "5")
    const level = document.querySelector<HTMLInputElement>('.weaponGrid input[type="number"]')
    expect(level?.max).toBe("90")
    await changeInput(level, "79.9")
    expect(level?.value).toBe("79")
    await changeInput(level, "100")
    expect(level?.value).toBe("90")
    await click(findButton("保存配置"))
    await flushAsyncWork()
    expect(loadBuildLibrary(window.localStorage, []).builds.find((entry) => entry.buildId === build.buildId)?.weapon)
      .toEqual({ weaponId: "ExaiphanesBlade", level: 90, ascension: 6, refinement: 5 })
  })
  it("follows Mizuki's snack picker and only offers other teammates for the C4 heal", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "YumemizukiMizuki", constellation: 4,
      buildId: "web.snack.mizuki", weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    const jean = { ...primary, buildId: "web.snack.jean", characterId: "Jean", weapon: { ...primary.weapon, weaponId: "DullBlade" } }
    const third = raidenNationalBuiltinScenario.teammates[0]!
    const party = [primary, jean, third]
    const sent: unknown[] = []
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      if (String(url).includes("support-metrics/evaluate")) {
        sent.push(JSON.parse(String(init?.body)))
        return Response.json({ message: "request captured" }, { status: 400 })
      }
      return Response.json({ options: [] })
    })
    saveBuildLibrary(window.localStorage, party)
    saveParty(window.localStorage, { memberBuildIds: party.map(build => build.buildId) })
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog, initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [jean, third] }
    }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("貉灵小食单次治疗"))
    const selector = (label: string) => document.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)
    expect(selector("受益角色")).toBeNull()
    for (const active of [jean, primary]) {
      await changeSelect(selector("本次计算的前台角色"), active.buildId)
      await flushAsyncWork()
      await click(findButton("开始计算"))
      expect(sent.at(-1)).toMatchObject({ context: { onFieldBuildId: active.buildId, recipient: { buildId: active.buildId } } })
    }
    await click(findButton("C4额外低生命队友治疗"))
    await changeSelect(selector("本次计算的前台角色"), jean.buildId)
    expect([...selector("受益角色")!.options].map(option => option.value)).toEqual(["", primary.buildId, third.buildId])
    await changeSelect(selector("受益角色"), primary.buildId)
    await click(document.querySelector('input[aria-label="受益角色位于来源区域"]'))
    await flushAsyncWork()
    await click(findButton("开始计算"))
    expect(sent.at(-1)).toMatchObject({ context: { onFieldBuildId: jean.buildId, recipient: { buildId: primary.buildId, isWithinSourceArea: true } } })
    await changeSelect(selector("本次计算的前台角色"), primary.buildId)
    expect(selector("受益角色")?.value).toBe("")
    expect([...selector("受益角色")!.options].map(option => option.value)).toEqual(["", jean.buildId, third.buildId])
    await changeSelect(selector("本次计算的前台角色"), "")
    expect(selector("受益角色")?.disabled).toBe(true)
  })

  it("requires a support metric's exclusive choice without defaulting or duplicating checkboxes, and submits it", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "Columbina", buildId: "web-support.Columbina", constellation: 1,
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    const metric = webCatalog.characters.find(character => character.characterId === "Columbina")!.supportMetrics
      .find(entry => entry.id === "columbina.constellation.1.rain_sea_shield")!
    expect(metric).toBeDefined()
    const optionIds = ["lunar_charged", "lunar_crystallize"].map(kind => `columbina.constellation.1.gravity_branch.${kind}`)
    const options = optionIds.map((id, index) => ({ id,
      label: `引力干涉主要月反应 · ${index ? "月结晶" : "月感电"}`, selectionMode: "required",
      exclusiveGroup: "columbina.gravity_interference.primary_lunar_reaction", exclusiveVariant: String(index),
      source: { kind: "character", characterId: "Columbina", minimumSourceConstellation: 1 }
    }))
    const fetchMock = vi.fn(async (input: string | URL | Request, _init?: RequestInit) => new Response(JSON.stringify(
      String(input).includes("action-effect-options") ? { options } : { message: "test submitted" }
    ), { status: String(input).includes("action-effect-options") ? 200 : 400, headers: { "Content-Type": "application/json" } }))
    vi.stubGlobal("fetch", fetchMock)
    saveBuildLibrary(window.localStorage, [primary])
    saveParty(window.localStorage, { memberBuildIds: [primary.buildId] })
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog, initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [] }
    }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton(metric.label))
    await flushAsyncWork()
    const selector = document.querySelector<HTMLSelectElement>('select[aria-label="引力干涉主要月反应"]')
    expect(selector?.value).toBe("")
    expect(document.querySelector<HTMLButtonElement>(".calculateButton")?.disabled).toBe(true)
    expect([...document.querySelectorAll(".toggleRow")].filter(entry => entry.textContent?.includes("引力干涉主要月反应"))).toHaveLength(0)
    await changeSelect(selector, optionIds[1]!)
    await changeSelect(document.querySelector('select[aria-label="本次计算的前台角色"]'), primary.buildId)
    expect(document.querySelector('select[aria-label="受益角色"]')).toBeNull()
    await flushAsyncWork()
    expect(document.querySelector<HTMLButtonElement>(".calculateButton")?.disabled).toBe(false)
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const request = fetchMock.mock.calls.find(([input]) => String(input).includes("support-metrics/evaluate"))
    expect(request).toBeDefined()
    expect(JSON.parse(String(request?.[1]?.body)))
      .toMatchObject({ metricId: metric.id, context: { activeEffectIds: [optionIds[1]], onFieldBuildId: primary.buildId,
        recipient: { buildId: primary.buildId } } })
  })
  it("fetches and submits equipped weapon choices for a support metric without opening weapon comparison", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "Jean", buildId: "web-support.Jean",
      weapon: { weaponId: "BlackcliffLongsword", level: 90, ascension: 6, refinement: 1 } }
    const metric = webCatalog.characters.find((character) => character.characterId === "Jean")!.supportMetrics[0]!
    const group = "blackcliff-longsword-defeated-enemy"
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body))
      const body = String(input).includes("action-effect-options") ? { options: [], weaponChoices: [{
        sourceBuildId: primary.buildId, weaponId: primary.weapon.weaponId, choices: { [group]: "none" },
        choiceGroups: [{ id: group, label: "击败敌人层数", defaultVariant: "none",
          options: [{ id: "none", label: "0 层" }, { id: "three-stack", label: "3 层" }] }]
      }] } : { ...constellationDiagnostics(primary.characterId, primary.buildId, request.metricId, "support_execution"),
        engineVersion: "test", metric: {
        id: request.metricId, sourceActionId: metric.sourceActionId, kind: "healing", label: metric.label,
        conditions: [], value: 100, potentialValue: 100, sourceValue: 100, unit: "hp",
        flatAmount: 0, healingBonus: 0, incomingHealingBonus: 0, percentage: 1, scalingStat: "attack", scalingValue: 100,
        formula: { kind: "multiply", label: "条件治疗量", value: 100, operands: [
          { kind: "term", role: "constant", label: "治疗量", value: 100 },
          { kind: "add", label: "独立倍率", value: 1, operands: [
            { kind: "term", role: "constant", label: "基础倍率", value: 1 },
            { kind: "condition", satisfied: false, value: 0,
              condition: { kind: "source_constellation", label: "未解锁的倍率", satisfied: false,
                actualConstellation: 0, minimumConstellation: 6 },
              operand: { kind: "term", role: "source_modifier", label: "条件增量", value: 0.2 } }
          ] }
        ] },
        recipient: { kind: "friendly_recipient", buildId: primary.buildId, characterId: primary.characterId }
      } }
      return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } })
    })
    vi.stubGlobal("fetch", fetchMock)
    saveBuildLibrary(window.localStorage, [primary])
    saveParty(window.localStorage, { memberBuildIds: [primary.buildId] })
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog, initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [] }
    }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton(metric.label))
    await flushAsyncWork()
    const optionsRequest = fetchMock.mock.calls.find(([input]) => String(input).includes("action-effect-options"))![1]!
    expect(JSON.parse(String(optionsRequest.body))).toMatchObject({
      actionId: metric.sourceActionId, supportMetricId: metric.id, primary: { buildId: primary.buildId }
    })
    await changeSelect(document.querySelector('select[aria-label="黑岩长剑 · 击败敌人层数"]'), "three-stack")
    await changeSelect(document.querySelector('select[aria-label="本次计算的前台角色"]'), primary.buildId)
    await changeSelect(document.querySelector('select[aria-label="受益角色"]'), primary.buildId)
    await flushAsyncWork()
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const evaluationRequest = fetchMock.mock.calls.find(([input]) => String(input).includes("support-metrics/evaluate"))![1]!
    expect(JSON.parse(String(evaluationRequest.body))).toMatchObject({ metricId: metric.id, context: {
      onFieldBuildId: primary.buildId, weaponEffectChoices: { [primary.buildId]: { [group]: "three-stack" } }
    } })
    expect(document.body.textContent).toContain("辅助指标计算完成")
    expectNoConstellationPanels()
    expect(document.querySelector(".supportFormulaBranch")?.firstElementChild?.textContent).toContain(" + 0.0")
    expect(document.querySelector(".supportFormulaBranch")?.firstElementChild?.textContent).not.toContain(" + 0.2")
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes("weapon-comparison"))).toBe(false)
    const persisted = window.localStorage.getItem(BUILD_LIBRARY_STORAGE_KEY)
    for (const [body, message] of [
      [JSON.stringify({ code: "invalid_metric_context", message: "请选择有效受益人" }), "请选择有效受益人"],
      ["<html>proxy unavailable</html>", "辅助指标接口返回 HTTP 503"],
      [JSON.stringify({ message: 123 }), "辅助指标接口返回 HTTP 503"]
    ]) {
      fetchMock.mockResolvedValueOnce(new Response(body, { status: 503 }))
      await click(findButton("开始计算"))
      await flushAsyncWork()
      expect(document.body.textContent).toContain(message)
      expect(window.localStorage.getItem(BUILD_LIBRARY_STORAGE_KEY)).toBe(persisted)
    }
  })
  it("automates artifact groups without overrides while retaining explicit crystal and frozen choices", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary,
      artifacts: raidenNationalBuiltinScenario.primary.artifacts.map((piece) => ({ ...piece, setId: "MarechausseeHunter" })) }
    const teammate = { ...primary, buildId: "web-artifact.blizzard", characterId: "Kaeya",
      weapon: { weaponId: "FavoniusSword", level: 90, ascension: 6, refinement: 1 },
      artifacts: primary.artifacts.map((piece) => ({ ...piece, setId: "BlizzardStrayer" })) }
    const zero = "artifact.marechaussee-hunter.4pc.hp-change.0-stack.crit-rate"
    const crystal = "artifact.archaic-petra.4pc.crystallize.electro-damage-bonus"
    const tenacity = "artifact.tenacity-of-the-millelith.4pc.after-skill-hit.party-attack-percent"
    const petraHolder = { ...teammate, buildId: "web-artifact.petra", characterId: "Noelle",
      weapon: { ...teammate.weapon, weaponId: "FavoniusGreatsword" },
      artifacts: teammate.artifacts.map((piece) => ({ ...piece, setId: "ArchaicPetra" })) }
    const effectOptions: ActiveScenarioEffectOption[] = [0, 3].map((count) => ({
      exclusiveGroup: "marechaussee-hunter-hp-change",
      id: `artifact.marechaussee-hunter.4pc.hp-change.${count}-stack.crit-rate`,
      label: `逐影猎人 · ${count}层`, selectionMode: "optional", automaticPreparation: count === 3,
      preparationDescription: "按来源能力和前后台判断，显式零层覆盖默认。",
      source: { kind: "artifact_set", setId: "MarechausseeHunter", minimumPieces: 4 }
    }))
    effectOptions.push({
      id: tenacity, label: "千岩牢固 · 持续战技命中", selectionMode: "optional", automaticPreparation: true,
      source: { kind: "artifact_set", setId: "TenacityOfTheMillelith", minimumPieces: 4, holder: "party_member" }
    }, {
      id: crystal, label: "悠古的磐岩 · 已拾取雷元素结晶", selectionMode: "optional", automaticPreparation: false,
      source: { kind: "artifact_set", setId: "ArchaicPetra", minimumPieces: 4, holder: "party_member" }
    })
    const fetchMock = createCalculationFetchMock(analysisResponse, effectOptions)
    vi.stubGlobal("fetch", fetchMock)
    saveBuildLibrary(window.localStorage, [primary, teammate, petraHolder])
    saveParty(window.localStorage, { memberBuildIds: [primary.buildId, teammate.buildId, petraHolder.buildId] })
    await render(createElement(TeamCalculationWorkspace, { catalog: webCatalog,
      initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [teammate, petraHolder] } }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("梦想真说"))
    await flushAsyncWork()
    expect(document.querySelector('select[aria-label="逐影猎人"]')).toBeNull()
    expect(document.querySelector('select[aria-label="千岩牢固"]')).toBeNull()
    expect(document.body.textContent).not.toContain("站位")
    expect(document.body.textContent).toContain("目标处于冻结状态")
    await changeSelect(document.querySelector('select[aria-label="悠古的磐岩"]'), crystal)
    const frozen = [...document.querySelectorAll<HTMLLabelElement>("label")]
      .find((label) => label.textContent?.includes("目标处于冻结状态"))?.querySelector<HTMLInputElement>("input")
    await click(frozen)
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const request = fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/analysis")).at(-1)?.[1] as RequestInit
    expect(JSON.parse(String(request.body)).conditions).toMatchObject({ activeEffectIds: [crystal], targetFrozen: true,
      activeEffectSourceBuildIds: { [crystal]: petraHolder.buildId } })
    // Hidden zero/max selections must not silently survive in requests or their source bindings.
    const oldConditions = { ...raidenNationalBuiltinScenario.conditions,
      activeEffectIds: [zero, tenacity, crystal], activeEffectSourceBuildIds: { [zero]: primary.buildId } }
    const normalized = getMaximumReachableConditions(oldConditions, effectOptions, primary, [teammate, petraHolder],
      [zero, tenacity, crystal])
    expect(normalized.activeEffectIds).toEqual([crystal])
    expect(normalized.activeEffectSourceBuildIds).toEqual({ [crystal]: petraHolder.buildId })
    expect(document.body.textContent).toContain("当前来源不满足后台条件")
  })
  it("selects an active teammate for a background metric and clears the selection for a foreground metric", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "Linnea", buildId: "web-field.Linnea",
      weapon: { weaponId: "FavoniusWarbow", level: 90, ascension: 6, refinement: 1 } }
    const gorou = { ...primary, characterId: "Gorou", buildId: "web-field.Gorou" }
    const actionId = "linnea.skill.lumi.enhanced_hammer.lunar_crystallize"
    const fetchMock = createCalculationFetchMock(analysisResponse)
    vi.stubGlobal("fetch", fetchMock)
    saveBuildLibrary(window.localStorage, [primary, gorou])
    saveParty(window.localStorage, { memberBuildIds: [primary.buildId, gorou.buildId] })
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog, initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [gorou], targetActionId: actionId }
    }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("（后台）"))
    await flushAsyncWork()
    const select = document.querySelector<HTMLSelectElement>('select[aria-label="本次计算的前台角色"]')
    expect([...select!.options].map((option) => option.value)).toEqual(["", gorou.buildId])
    await changeSelect(select, gorou.buildId)
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const request = fetchMock.mock.calls.find(([input]) => String(input).endsWith("/analysis"))?.[1] as RequestInit
    expect(JSON.parse(String(request.body))).toMatchObject({ targetActionId: actionId,
      primary: { buildId: primary.buildId }, conditions: { onFieldBuildId: gorou.buildId } })
    await click(findButton("（前台）"))
    await flushAsyncWork()
    expect(document.querySelector('select[aria-label="本次计算的前台角色"]')).toBeNull()
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const last = fetchMock.mock.calls.filter(([input]) => String(input).endsWith("/analysis")).at(-1)?.[1] as RequestInit
    expect(JSON.parse(String(last.body)).conditions.onFieldBuildId).toBeUndefined()
    await click(findButton("首次单人治疗量"))
    await flushAsyncWork()
    const supportFront = document.querySelector<HTMLSelectElement>('select[aria-label="本次计算的前台角色"]')
    expect([...supportFront!.options].map((option) => option.value)).toEqual(["", primary.buildId, gorou.buildId])
    await changeSelect(supportFront, gorou.buildId)
    await flushAsyncWork()
    expect(document.querySelector<HTMLSelectElement>('select[aria-label="本次计算的前台角色"]')?.value).toBe(gorou.buildId)
  })
  it("identifies an imported build without equipped artifacts", async () => {
    await render(createElement(BuildEditor, {
      build: { ...raidenNationalBuiltinScenario.primary, artifacts: [] },
      catalog: webCatalog as CatalogResponse,
      onChange: vi.fn()
    }))

    expect(document.querySelector(".artifactsSection")?.textContent).toContain("未装备圣遗物")
    expect(document.querySelector(".artifactsSection")?.textContent).toContain("当前配置没有已装备的圣遗物")
  })
})

describe("invite workspace integration", () => {
  it("starts in local mode, optionally logs in, and synchronizes party changes", async () => {
    let authenticated = false
    let nickname = "朋友测试"
    let revision = 0
    let cloudDocument: WorkspaceDocument = { builds: [], party: { memberBuildIds: [] }, schemaVersion: 1 }
    const requests: { readonly document?: WorkspaceDocument; readonly method: string; readonly url: string }[] = []
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? "GET"
      if (url.endsWith("/v1/session") && method === "GET") {
        if (!authenticated) {
          return new Response(JSON.stringify({ code: "session_required", message: "请先输入邀请码" }), {
            headers: { "Content-Type": "application/json" },
            status: 401
          })
        }
        return new Response(JSON.stringify({ authenticated: true, label: nickname }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/session/invite") && method === "POST") {
        authenticated = true
        return new Response(JSON.stringify({ authenticated: true, label: nickname }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/session/label") && method === "PATCH") {
        const payload = JSON.parse(String(init?.body)) as { readonly label: string }
        nickname = payload.label.trim()
        return new Response(JSON.stringify({ authenticated: true, label: nickname }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/session/logout") && method === "POST") {
        authenticated = false
        return new Response(JSON.stringify({ ok: true }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "GET") {
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "PUT") {
        const payload = JSON.parse(String(init?.body)) as {
          readonly document: WorkspaceDocument
          readonly expectedRevision: number
        }
        expect(payload.expectedRevision).toBe(revision)
        cloudDocument = payload.document
        revision += 1
        requests.push({ document: payload.document, method, url })
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    })
    vi.stubGlobal("fetch", fetchMock)

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      cloudEnabled: true,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceLoginCard")).toBeNull()
    expect(document.querySelector(".workspaceLocalSession")?.textContent).toContain("本机模式 · 自动保存")
    expect(document.querySelector(".buildGroups")?.textContent).toContain("雷电将军")
    expect(requests).toHaveLength(0)

    await click(findButton("使用邀请码同步"))
    expect(document.querySelector(".workspaceLoginCard")?.textContent).toContain("使用邀请码同步")
    const loginForm = document.querySelector<HTMLFormElement>(".workspaceLoginCard")
    const credentialUsername = loginForm?.querySelector<HTMLInputElement>('input[name="username"]')
    const inviteInput = loginForm?.querySelector<HTMLInputElement>('input[name="password"]')
    expect(loginForm?.getAttribute("autocomplete")).toBe("on")
    expect(loginForm?.method).toBe("post")
    expect(credentialUsername?.autocomplete).toBe("username")
    expect(credentialUsername?.value).toBe("ysin-workspace")
    expect(inviteInput?.autocomplete).toBe("current-password")
    expect(inviteInput?.type).toBe("password")
    await changeInput(inviteInput, "YSIN-test-invite-code-123456")
    await click(findButton("登录并同步"))
    await flushAsyncWork(25)
    await flushAsyncWork(25)

    expect(document.querySelector(".workspaceMigrationCard")?.textContent).toContain("本机与云端配置不同")
    await click(findButton("使用本机配置覆盖云端"))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceSession")?.textContent).toContain("未设置昵称")
    expect(document.querySelector(".workspaceSession")?.textContent).not.toContain("朋友测试")
    await click(findButton("改名"))
    const nicknameInput = document.querySelector<HTMLInputElement>('input[name="nickname"]')
    expect(nicknameInput?.value).toBe("朋友测试")
    await changeInput(nicknameInput, "派蒙")
    await click(document.querySelector<HTMLButtonElement>('.workspaceSessionRename button[type="submit"]'))
    await flushAsyncWork()
    expect(document.querySelector(".workspaceSession")?.textContent).toContain("派蒙")
    expect(requests[0]?.document?.builds).toHaveLength(4)

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "加入队伍"))
    await flushAsyncWork(450)

    expect(requests.at(-1)?.document?.party.memberBuildIds).toEqual([
      raidenNationalBuiltinScenario.primary.buildId
    ])

    await click(findButton("退出"))
    await flushAsyncWork()
    expect(document.querySelector(".workspaceLocalSession")?.textContent).toContain("本机模式 · 自动保存")
    expect(document.querySelector(".buildGroups")?.textContent).toContain("雷电将军")
  })

  it("uses same-tab storage and warns the guest when durable browser storage is blocked", async () => {
    const originalSetItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (this === window.localStorage) throw new DOMException("local storage blocked", "SecurityError")
      originalSetItem.call(this, key, value)
    })
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      code: "session_required",
      message: "请先输入邀请码"
    }), {
      headers: { "Content-Type": "application/json" },
      status: 401
    })))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      cloudEnabled: true,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceLocalSession")?.textContent).toContain("临时模式")
    expect(document.querySelector(".workspaceStorageWarning")?.textContent).toContain("关闭前请导出 JSON")
    expect(window.sessionStorage.getItem(BUILD_LIBRARY_STORAGE_KEY)).not.toBeNull()

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "加入队伍"))
    await click(findButton("确认队伍并选择指标"))
    expect(routerPush).toHaveBeenCalledWith("/calculate")

    await act(async () => root?.unmount())
    root = undefined
    document.body.innerHTML = ""
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()
    expect(document.querySelector(".calculationParty")?.textContent).toContain("雷电将军")
  })

  it("keeps an in-memory guest workspace usable until the page is refreshed", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("browser storage blocked", "SecurityError")
    })
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      code: "session_required",
      message: "请先输入邀请码"
    }), {
      headers: { "Content-Type": "application/json" },
      status: 401
    })))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      cloudEnabled: true,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceLocalSession")?.textContent).toContain("未缓存")
    expect(document.querySelector(".workspaceStorageWarning")?.textContent).toContain("JSON 导入和导出")

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "加入队伍"))
    await click(findButton("确认队伍并选择指标"))
    expect(routerPush).toHaveBeenCalledWith("/calculate")

    await act(async () => root?.unmount())
    root = undefined
    document.body.innerHTML = ""
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()
    expect(document.querySelector(".calculationParty")?.textContent).toContain("雷电将军")
  })

  it("deletes one selected configuration, clears its party slot, and saves the complete cloud document", async () => {
    const raidenBuild = raidenNationalBuiltinScenario.primary
    const alternateRaidenBuild = {
      ...raidenBuild,
      buildId: "local.test.raiden-to-delete",
      label: "雷电将军 · 待删除配置",
      source: { kind: "local" as const }
    }
    const xianglingBuild = raidenNationalBuiltinScenario.teammates[0]!
    let revision = 4
    let cloudDocument: WorkspaceDocument = {
      builds: [raidenBuild, alternateRaidenBuild, xianglingBuild],
      party: { memberBuildIds: [alternateRaidenBuild.buildId, xianglingBuild.buildId] },
      schemaVersion: 1
    }
    const savedDocuments: WorkspaceDocument[] = []
    vi.stubGlobal("confirm", vi.fn(() => true))
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? "GET"
      if (url.endsWith("/v1/session") && method === "GET") {
        return new Response(JSON.stringify({ authenticated: true, label: "派蒙" }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "GET") {
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "PUT") {
        const payload = JSON.parse(String(init?.body)) as { readonly document: WorkspaceDocument }
        cloudDocument = payload.document
        savedDocuments.push(payload.document)
        revision += 1
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      cloudEnabled: true,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "查看配置"))
    const deleteButton = document.querySelector<HTMLButtonElement>(
      'button[aria-label="删除配置：雷电将军 · 待删除配置"]'
    )
    expect(deleteButton).not.toBeNull()

    await click(deleteButton)
    await flushAsyncWork(500)

    expect(cloudDocument.builds.map((build) => build.buildId)).toEqual([
      raidenBuild.buildId,
      xianglingBuild.buildId
    ])
    expect(cloudDocument.party.memberBuildIds).toEqual([xianglingBuild.buildId])
    expect(savedDocuments.at(-1)).toEqual(cloudDocument)
    expect(document.querySelector(".partySlots")?.textContent).not.toContain("待删除配置")
  })

  it("preserves a queued deletion when an earlier cloud save fails", async () => {
    const raidenBuild = raidenNationalBuiltinScenario.primary
    const alternateRaidenBuild = {
      ...raidenBuild,
      buildId: "local.test.raiden-to-delete-after-failed-save",
      label: "雷电将军 · 待删除失败重试",
      source: { kind: "local" as const }
    }
    const xianglingBuild = raidenNationalBuiltinScenario.teammates[1]!
    let revision = 5
    let cloudDocument: WorkspaceDocument = {
      builds: [raidenBuild, alternateRaidenBuild, xianglingBuild],
      party: { memberBuildIds: [alternateRaidenBuild.buildId] },
      schemaVersion: 1
    }
    const putDocuments: WorkspaceDocument[] = []
    let rejectFirstPut: ((reason?: unknown) => void) | undefined
    vi.stubGlobal("confirm", vi.fn(() => true))
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
      const method = init?.method ?? "GET"
      if (url.endsWith("/v1/session") && method === "GET") {
        return new Response(JSON.stringify({ authenticated: true, label: "派蒙" }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "GET") {
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      if (url.endsWith("/v1/workspace") && method === "PUT") {
        const payload = JSON.parse(String(init?.body)) as { readonly document: WorkspaceDocument }
        putDocuments.push(payload.document)
        if (putDocuments.length === 1) {
          return new Promise<Response>((_resolve, reject) => {
            rejectFirstPut = reject
          })
        }
        cloudDocument = payload.document
        revision += 1
        return new Response(JSON.stringify({ document: cloudDocument, revision }), {
          headers: { "Content-Type": "application/json" },
          status: 200
        })
      }
      throw new Error(`Unexpected request: ${method} ${url}`)
    }))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      cloudEnabled: true,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    const xianglingCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("香菱")
    )
    await click([...xianglingCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "加入队伍"))
    await flushAsyncWork(450)
    expect(putDocuments).toHaveLength(1)
    expect(putDocuments[0]?.party.memberBuildIds).toEqual([
      alternateRaidenBuild.buildId,
      xianglingBuild.buildId
    ])

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []]
      .find((button) => button.textContent === "查看配置"))
    const deleteButton = document.querySelector<HTMLButtonElement>(
      'button[aria-label="删除配置：雷电将军 · 待删除失败重试"]'
    )
    expect(deleteButton).not.toBeNull()
    await click(deleteButton)
    await flushAsyncWork()

    rejectFirstPut?.(new Error("temporary workspace failure"))
    await flushAsyncWork(450)

    expect(putDocuments).toHaveLength(2)
    expect(putDocuments[1]?.builds.map((build) => build.buildId)).toEqual([
      raidenBuild.buildId,
      xianglingBuild.buildId
    ])
    expect(putDocuments[1]?.party.memberBuildIds).toEqual([xianglingBuild.buildId])
    expect(cloudDocument).toEqual(putDocuments[1])
  })
})

describe("showcase import feedback", () => {
  it("shows the API error message instead of only an HTTP status", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      code: "showcase_unavailable",
      message: "该 UID 的角色展示柜暂时不可读取"
    }), {
      headers: { "Content-Type": "application/json" },
      status: 500
    })))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    await click(findButton("导入展示柜配置"))
    const showcaseInput = document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')
    await changeInput(showcaseInput, "249548209")
    await click(findButton("确认导入"))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceError")?.textContent).toContain("该 UID 的角色展示柜暂时不可读取")
  })

  it("summarizes all skipped showcase characters after a partial import", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      builds: [raidenNationalBuiltinScenario.primary],
      nickname: "旅行者",
      skipped: [
        { count: 2, reason: "incomplete_equipment" },
        { count: 1, reason: "unsupported_character" }
      ],
      ttl: 60,
      uid: "249548209"
    }), {
      headers: { "Content-Type": "application/json" },
      status: 200
    })))

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))
    await flushAsyncWork()

    await click(findButton("导入展示柜配置"))
    const showcaseInput = document.querySelector<HTMLInputElement>('input[inputmode="numeric"]')
    await changeInput(showcaseInput, "249548209")
    await click(findButton("确认导入"))
    await flushAsyncWork()

    expect(document.querySelector(".workspaceHeader")?.textContent)
      .toContain("已导入 旅行者 的 1 份配置，跳过 3 个不完整或暂不支持角色")
  })
})

describe("team-first workspace integration", () => {
  it("selects a Vortex level from the real catalog and displays elemental-slot reaction formulas", async () => {
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "YumemizukiMizuki", buildId: "test.web.mizuki",
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    const actionId = "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl_vortex"
    const response: AnalysisResponse = {
      ...analysisResponse,
      evaluation: { ...analysisResponse.evaluation,
        rotation: { ...analysisResponse.evaluation.rotation, events: [{
          ...analysisResponse.evaluation.rotation.events[0]!, element: "cryo", id: `${actionId}.stellar-swirl-vortex`,
          trace: [{ kind: "stellar_swirl_participant_aggregation", event: "vortex", vortexLevel: 2,
            before: 0, after: 1000, reactionCoefficient: 2, participants: [] }]
        }] }
      }
    }
    const fetchMock = createCalculationFetchMock(response)
    vi.stubGlobal("fetch", fetchMock)
    saveBuildLibrary(window.localStorage, [primary])
    saveParty(window.localStorage, { memberBuildIds: [primary.buildId] })
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: { ...raidenNationalBuiltinScenario, primary, teammates: [], targetActionId: actionId }
    }))
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("反应星扩散·冰"))
    await flushAsyncWork()
    const select = document.querySelector<HTMLSelectElement>('select[aria-label="风旋等级（1–2级倍率2，3–6级倍率3）数值"]')
    expect(select?.value).toBe("6")
    expect([...select!.options].map((option) => option.value)).toEqual(["1", "2", "3", "4", "5", "6"])
    await changeSelect(select, "2")
    await click(findButton("开始计算"))
    await flushAsyncWork()
    const request = fetchMock.mock.calls.find(([input]) => String(input).endsWith("/analysis"))?.[1] as RequestInit
    expect(JSON.parse(String(request.body))).toMatchObject({ targetActionId: actionId, conditions: { actionParameters: { vortex_level: 2 } } })
    expect(document.body.textContent).toContain("60% 冰元素贡献 + 30% 风元素贡献")
    expect(document.body.textContent).toContain("风旋等级 = 2")
    expect(document.body.textContent).not.toContain("四名角色分别结算后")
  })
  it("groups multiple configurations under one character avatar and chooses the configuration in the party picker", async () => {
    const raidenBuild = raidenNationalBuiltinScenario.primary
    const localRaidenBuild = {
      ...raidenBuild,
      buildId: "local.test.raiden",
      label: "雷电将军 · 手动配置",
      source: { kind: "local" as const }
    }
    saveBuildLibrary(window.localStorage, [raidenBuild, localRaidenBuild])

    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))

    const characterCards = document.querySelectorAll<HTMLElement>(".buildGroup")
    expect(characterCards).toHaveLength(1)
    expect(characterCards[0]?.textContent).toContain("2 套配置")
    await click(characterCards[0]?.querySelector<HTMLButtonElement>(".buildCardActions button:last-child"))

    const choices = document.querySelectorAll<HTMLButtonElement>(".configurationChoiceList button")
    expect(choices).toHaveLength(2)
    expect(document.querySelectorAll('.configurationChoiceList img[alt="雷电将军头像"]')).toHaveLength(2)
    await click(choices[1])

    expect(document.querySelector(".partySlot--filled")?.textContent).toContain("手动配置")
    expect(document.querySelector('.partySlot--filled img[alt="雷电将军头像"]')).not.toBeNull()
  })

  it("persists a configured party, selects one member as metric owner, and renders reports in product order", async () => {
    await render(createElement(ConfigurationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))

    await click(findButton("手动初始化角色配置"))
    await click(findButton("雷元素"))
    expect(document.querySelector<HTMLImageElement>('img[alt="雷电将军头像"]')).not.toBeNull()
    await click(findButton("取消"))

    const raidenCard = [...document.querySelectorAll<HTMLElement>(".buildGroup")].find((card) =>
      card.textContent?.includes("雷电将军")
    )
    await click([...raidenCard?.querySelectorAll<HTMLButtonElement>("button") ?? []].find((button) => button.textContent === "加入队伍"))
    expect(document.querySelector(".partySlot--filled")?.textContent).toContain("雷电将军")
    expect(document.querySelector('.partySlot--filled img[alt="雷电将军头像"]')).not.toBeNull()
    await click(findButton("确认队伍并选择指标"))
    expect(routerPush).toHaveBeenCalledWith("/calculate")

    await act(async () => root?.unmount())
    root = undefined
    document.body.innerHTML = ""

    const { characterId, buildId } = raidenNationalBuiltinScenario.primary
    const fetchMock = createCalculationFetchMock({
      ...analysisResponse, ...constellationDiagnostics(characterId, buildId, "raiden.burst.initial_slash", "damage_execution")
    })
    vi.stubGlobal("fetch", fetchMock)
    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: raidenNationalBuiltinScenario
    }))

    expect(document.querySelector('.calculationParty img[alt="雷电将军头像"]')).not.toBeNull()
    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(document.querySelector<HTMLButtonElement>(".metricGroups button"))
    await flushAsyncWork()
    const shieldToggle = [...document.querySelectorAll<HTMLLabelElement>("label")]
      .find((label) => label.textContent?.includes("角色处于护盾保护"))?.querySelector<HTMLInputElement>("input")
    const frozenToggle = [...document.querySelectorAll<HTMLLabelElement>("label")]
      .find((label) => label.textContent?.includes("目标处于冻结状态"))?.querySelector<HTMLInputElement>("input")
    expect(shieldToggle).toBeUndefined()
    expect(frozenToggle).toBeUndefined()
    await click(findButton("开始计算"))

    const effectRequest = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined
    const effectPayload = JSON.parse(String(effectRequest?.body)) as { actionId: string; primary: { buildId: string } }
    expect(effectPayload.actionId).toBe("raiden.burst.initial_slash")
    expect(effectPayload.primary.buildId).toBe(raidenNationalBuiltinScenario.primary.buildId)
    const request = fetchMock.mock.calls.at(-1)?.[1] as RequestInit | undefined
    const scenario = JSON.parse(String(request?.body)) as {
      conditions: { primaryShielded?: boolean; targetFrozen?: boolean }
      primary: { buildId: string }
      teammates: unknown[]
    }
    expect(scenario.primary.buildId).toBe(raidenNationalBuiltinScenario.primary.buildId)
    expect(scenario.teammates).toHaveLength(0)
    expect(scenario.conditions).not.toHaveProperty("primaryShielded", true)
    expect(scenario.conditions).not.toHaveProperty("targetFrozen", true)

    const reportOrder = [...document.querySelectorAll<HTMLElement>(".orderedReport > article")].map((article) => article.textContent ?? "")
    expect(reportOrder[0]).toContain("指标期望结果")
    expectNoConstellationPanels()
    expect(reportOrder[1]).toContain("结算面板")
    expect(reportOrder[2]).toContain("结算轨迹")
    expect(reportOrder[3]).toContain("圣遗物有效词条")
    expect(reportOrder[4]).toContain("圣遗物原始值输入")
    expect(reportOrder[5]).toContain("词条增加的边际收益")
    expect(reportOrder[6]).toContain("更换武器收益")
    expect(document.querySelector(".teamStateStrip")?.textContent).toContain("热诚之火")
    expect(document.querySelector(".teamStateStrip")?.textContent).toContain("月兆·满辉")
    expect(document.querySelector('.rawArtifactRows img[alt*="绝缘之旗印"]')).not.toBeNull()
    expect(document.querySelector('.weaponRows img[alt="薙草之稻光图标"]')).not.toBeNull()
    const disclosures = [...document.querySelectorAll<HTMLElement>(".traceContributionDetails summary")]
      .map((summary) => summary.textContent)
    expect(disclosures).toContain("展开属性倍率")
    expect(disclosures).toContain("展开增伤来源")
    expect(disclosures).toContain("展开元素精通来源")
    expect(disclosures).toContain("展开双暴来源")
    expect(document.querySelector(".substatReport")?.textContent).toContain("+1.23%")
    expect(document.querySelector(".substatReport")?.textContent).toContain("元素爆发提升至 10 级")
    expect(document.querySelector(".substatReport")?.textContent).toContain("+4.57%")
    expect(document.querySelector(".traceReport")?.textContent).toContain("时之沙主词条 · 攻击力%")
    expect(document.querySelector(".traceReport")?.textContent).toContain("空之杯主词条 · 雷元素伤害加成")
    expect(document.querySelector('.traceStep[data-stage="neutral_reaction"]')?.textContent).toContain("无反应倍率")
    expect(document.querySelector('.traceStep[data-stage="neutral_reaction"]')?.textContent).toContain("测试精通来源")
    expect([...document.querySelectorAll<HTMLElement>(".traceStep")].map((step) => step.dataset.stage)).toEqual([
      "scaling", "damage_bonus", "neutral_reaction", "crit"
    ])
    expect([...document.querySelectorAll(".traceStage > span")].map((step) => step.textContent)).toEqual([
      "01", "02", "03", "04"
    ])
    expect(document.querySelector(".traceLegendItem")?.className).toContain("traceLegendItem--scaling")
    expect(disclosures.filter((label) => label === "展开元素精通来源")).toHaveLength(1)
    expect(document.querySelector('.traceStep[data-stage="crit"]')?.textContent).toContain("测试暴击率来源")
    expect(document.querySelector('.traceStep[data-stage="crit"]')?.textContent).toContain("测试暴击伤害来源")
    const refinementSelect = document.querySelector<HTMLSelectElement>('select[aria-label="薙草之稻光精炼等级"]')
    expect(refinementSelect?.querySelectorAll("option")).toHaveLength(5)
    await changeSelect(refinementSelect, "5")
    await flushAsyncWork()
    const refinedRequest = fetchMock.mock.calls[2]?.[1] as RequestInit | undefined
    const refinedPayload = JSON.parse(String(refinedRequest?.body))
    expect(fetchMock.mock.calls[2]?.[0]).toBe("/api/backend/v1/analysis/weapon-comparison")
    const { weaponComparisonRefinements: _overrides, weaponComparisonChoices: _choices, ...frozenScenario } = JSON.parse(String(request?.body))
    expect(refinedPayload).toMatchObject({ weaponId: "EngulfingLightning", refinement: 5, scenario: frozenScenario })
    expect(refinementSelect?.value).toBe("5")
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith("/analysis"))).toHaveLength(1)
    await click(findButton("开始计算"))
    const recalculation = fetchMock.mock.calls.at(-1)?.[1] as RequestInit
    expect(JSON.parse(String(recalculation.body)).weaponComparisonRefinements).toEqual({ EngulfingLightning: 5 })
  })

  it("uses action-owned trace presentation to show Nefer's final phantom hit while preserving the five-hit total", async () => {
    const nefer = {
      ...raidenNationalBuiltinScenario.primary,
      buildId: "test.nefer.trace-presentation",
      characterId: "Nefer",
      label: "奈芙尔 · 轨迹展示",
      weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "FavoniusCodex" }
    }
    const eventTemplate = analysisResponse.evaluation.rotation.events[0]
    if (!eventTemplate) throw new Error("Expected one reusable rotation event")
    const eventIds = [
      "phantom-performance-self-first-hit",
      "phantom-performance-self-second-hit",
      "phantom-performance-shade-first-hit",
      "phantom-performance-shade-second-hit",
      "phantom-performance-shade-third-hit"
    ]
    const neferAnalysis: AnalysisResponse = {
      ...analysisResponse,
      evaluation: {
        ...analysisResponse.evaluation,
        rotation: {
          ...analysisResponse.evaluation.rotation,
          events: eventIds.map((eventId) => ({
            ...eventTemplate,
            id: `nefer.skill.senet_strategy.phantom_performance.second_hit.${eventId}`
          }))
        }
      }
    }
    saveBuildLibrary(window.localStorage, [nefer])
    saveParty(window.localStorage, { memberBuildIds: [nefer.buildId] })
    vi.stubGlobal("fetch", createCalculationFetchMock(neferAnalysis))

    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: { ...raidenNationalBuiltinScenario, primary: nefer, teammates: [] }
    }))

    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("弈术·千夜一舞 / 自身两段 + 幻影三次命中期望伤害"))
    await flushAsyncWork()
    await click(findButton("开始计算"))

    const traceEvents = document.querySelectorAll<HTMLElement>(".traceReport .traceEvent")
    expect(traceEvents).toHaveLength(1)
    expect(traceEvents[0]?.querySelector(".traceEventTitle")?.textContent).toContain("幻影第三次月绽放伤害")
    expect(traceEvents[0]?.querySelector('[aria-label*="phantom-performance-shade-third-hit"]')).not.toBeNull()
    expect(traceEvents[0]?.querySelector('[aria-label*="phantom-performance-self-first-hit"]')).toBeNull()
    expect(document.querySelector(".traceReport")?.textContent).toContain("自身与幻影月绽放完整合计（C6替换第二段并追加终结段）")
    expect(document.querySelector(".damageHero")?.textContent).toContain("自身两段 + 幻影三次命中期望伤害")
  })

  it("offers mutually exclusive Widsith themes and sends only the selected theme", async () => {
    const widsithBuild = {
      ...raidenNationalBuiltinScenario.primary,
      buildId: "test.neuvillette.widsith",
      characterId: "Neuvillette",
      label: "那维莱特 · 流浪乐章",
      weapon: { ascension: 6, level: 90, refinement: 5, weaponId: "TheWidsith" }
    }
    const scenario = { ...raidenNationalBuiltinScenario, primary: widsithBuild, teammates: [] }
    saveBuildLibrary(window.localStorage, [widsithBuild])
    saveParty(window.localStorage, { memberBuildIds: [widsithBuild.buildId] })
    const fetchMock = createCalculationFetchMock(analysisResponse, [
      {
        exclusiveGroup: "weapon.the-widsith.theme",
        id: "weapon.the-widsith.recitative.attack-percent",
        label: "流浪乐章 · 登场主题：宣叙调",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "TheWidsith" }
      },
      {
        exclusiveGroup: "weapon.the-widsith.theme",
        id: "weapon.the-widsith.aria.all-element-damage-bonus",
        label: "流浪乐章 · 登场主题：咏叹调",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "TheWidsith" }
      },
      {
        exclusiveGroup: "weapon.the-widsith.theme",
        id: "weapon.the-widsith.interlude.elemental-mastery",
        label: "流浪乐章 · 登场主题：间奏曲",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "TheWidsith" }
      }
    ])
    vi.stubGlobal("fetch", fetchMock)

    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: scenario
    }))

    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("如水从平 / 衡平推裁单次命中"))
    await flushAsyncWork()
    const themeSelect = document.querySelector<HTMLSelectElement>('select[aria-label="流浪乐章"]')
    expect(themeSelect?.querySelectorAll("option")).toHaveLength(4)
    await changeSelect(themeSelect, "weapon.the-widsith.aria.all-element-damage-bonus")
    await click(findButton("开始计算"))

    const request = fetchMock.mock.calls.at(-1)?.[1] as RequestInit | undefined
    const payload = JSON.parse(String(request?.body)) as { conditions: { activeEffectIds: string[] } }
    expect(payload.conditions.activeEffectIds).toContain("weapon.the-widsith.aria.all-element-damage-bonus")
    expect(payload.conditions.activeEffectIds.filter((effectId) => effectId.startsWith("weapon.the-widsith."))).toHaveLength(1)
  })

  it("selects every stat contribution belonging to one weapon Buff variant", async () => {
    const cashflowBuild = {
      ...raidenNationalBuiltinScenario.primary,
      buildId: "test.neuvillette.cashflow",
      characterId: "Neuvillette",
      label: "那维莱特 · 金流监督",
      weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "CashflowSupervision" }
    }
    const scenario = { ...raidenNationalBuiltinScenario, primary: cashflowBuild, teammates: [] }
    saveBuildLibrary(window.localStorage, [cashflowBuild])
    saveParty(window.localStorage, { memberBuildIds: [cashflowBuild.buildId] })
    const twoStackId = "weapon.cashflow-supervision.hp-change.2-stack.charged-damage-bonus"
    const threeStackChargedId = "weapon.cashflow-supervision.hp-change.3-stack.charged-damage-bonus"
    const threeStackStellarId = "weapon.cashflow-supervision.hp-change.3-stack.star-superconduct-damage-bonus"
    const fetchMock = createCalculationFetchMock(analysisResponse, [
      {
        exclusiveGroup: "cashflow-supervision-hp-change",
        exclusiveVariant: "2-stack",
        id: twoStackId,
        label: "金流监督：生命值变化后的2层收益",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "CashflowSupervision" }
      },
      {
        exclusiveGroup: "cashflow-supervision-hp-change",
        exclusiveVariant: "3-stack",
        id: threeStackChargedId,
        label: "金流监督：生命值变化后的3层收益",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "CashflowSupervision" }
      },
      {
        exclusiveGroup: "cashflow-supervision-hp-change",
        exclusiveVariant: "3-stack",
        id: threeStackStellarId,
        label: "金流监督：生命值变化后的3层星超导收益",
        selectionMode: "optional",
        source: { kind: "weapon", weaponId: "CashflowSupervision" }
      }
    ])
    vi.stubGlobal("fetch", fetchMock)

    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: scenario
    }))

    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("如水从平 / 衡平推裁单次命中"))
    await flushAsyncWork()
    const stackSelect = document.querySelector<HTMLSelectElement>('select[aria-label="金流监督"]')
    expect(stackSelect?.querySelectorAll("option")).toHaveLength(3)
    await changeSelect(stackSelect, threeStackChargedId)
    await flushAsyncWork()
    expect(stackSelect?.value).toBe(threeStackChargedId)
    await click(findButton("开始计算"))

    const request = fetchMock.mock.calls.at(-1)?.[1] as RequestInit | undefined
    const payload = JSON.parse(String(request?.body)) as { conditions: { activeEffectIds: string[] } }
    expect(payload.conditions.activeEffectIds).toEqual(expect.arrayContaining([
      threeStackChargedId,
      threeStackStellarId
    ]))
    expect(payload.conditions.activeEffectIds).not.toContain(twoStackId)
  })

  it("requires a Slingshot holder to choose the arrow flight-time Buff before calculation", async () => {
    const tighnariBuild = {
      ...raidenNationalBuiltinScenario.primary,
      buildId: "test.tighnari.slingshot",
      characterId: "Tighnari",
      label: "提纳里 · 弹弓",
      weapon: { ascension: 6, level: 90, refinement: 5, weaponId: "Slingshot" }
    }
    const scenario = { ...raidenNationalBuiltinScenario, primary: tighnariBuild, teammates: [] }
    saveBuildLibrary(window.localStorage, [tighnariBuild])
    saveParty(window.localStorage, { memberBuildIds: [tighnariBuild.buildId] })
    const fetchMock = createCalculationFetchMock(analysisResponse, [
      {
        exclusiveGroup: "slingshot-flight-time",
        id: "weapon.slingshot.flight-time.within-0.3-seconds.damage-bonus",
        label: "弹弓 · 箭矢命中时机：发射后0.3秒内命中（伤害提高）",
        selectionMode: "required",
        source: { kind: "weapon", weaponId: "Slingshot" }
      },
      {
        exclusiveGroup: "slingshot-flight-time",
        id: "weapon.slingshot.flight-time.after-0.3-seconds.damage-penalty",
        label: "弹弓 · 箭矢命中时机：发射后超过0.3秒命中（伤害降低）",
        selectionMode: "required",
        source: { kind: "weapon", weaponId: "Slingshot" }
      }
    ])
    vi.stubGlobal("fetch", fetchMock)

    await render(createElement(TeamCalculationWorkspace, {
      catalog: webCatalog as CatalogResponse,
      initialScenario: scenario
    }))

    await click(document.querySelector<HTMLButtonElement>(".calculationParty button"))
    await click(findButton("藏蕴破障 / 花筥箭单次命中 · 蔓激化"))
    await flushAsyncWork()
    const flightTimeSelect = document.querySelector<HTMLSelectElement>(
      'select[aria-label="弹弓"]'
    )
    const calculateButton = document.querySelector<HTMLButtonElement>(".calculateButton")
    expect(flightTimeSelect).not.toBeNull()
    expect(flightTimeSelect?.textContent).not.toContain("不触发")
    expect(calculateButton?.disabled).toBe(true)
    expect(calculateButton?.textContent).toBe("请先完成必选 Buff")

    await changeSelect(flightTimeSelect, "weapon.slingshot.flight-time.within-0.3-seconds.damage-bonus")
    expect(calculateButton?.disabled).toBe(false)
    expect(calculateButton?.textContent).toBe("开始计算")
    await click(calculateButton)

    const request = fetchMock.mock.calls[1]?.[1] as RequestInit | undefined
    const payload = JSON.parse(String(request?.body)) as { conditions: { activeEffectIds: string[] } }
    expect(payload.conditions.activeEffectIds).toContain(
      "weapon.slingshot.flight-time.within-0.3-seconds.damage-bonus"
    )
    expect(payload.conditions.activeEffectIds).not.toContain(
      "weapon.slingshot.flight-time.after-0.3-seconds.damage-penalty"
    )
  })
})
