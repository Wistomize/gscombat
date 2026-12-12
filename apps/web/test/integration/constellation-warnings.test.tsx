// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, it, vi } from "vitest"
import type { CatalogResponse, ConstellationWarnings, SupportMetricEvaluationResponse } from "@gscombat/contracts"
import { CalculationResults } from "../../features/calculation-report/calculation-results"
import { ConstellationExplanation } from "../../features/calculation-report/constellation-explanation"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
let root: ReturnType<typeof createRoot> | undefined
afterEach(async () => { await act(async () => root?.unmount()); vi.unstubAllGlobals() })

it("renders partial runtime states from completed identity without deriving them from coverage or fetching again", async () => {
  const fetcher = vi.fn()
  vi.stubGlobal("fetch", fetcher)
  const container = document.createElement("div")
  root = createRoot(container)
  await act(async () => root!.render(createElement(ConstellationExplanation, { label: "班尼特", explanation: {
    buildId: "completed.bennett", characterId: "Bennett", constellation: 6, metricId: "bennett.burst.initial_hit",
    scope: "damage_execution", clauses: [
      { id: "applied", rank: 1, summary: "<img src=x>", unlocked: true, coverage: "implemented",
        references: [{ kind: "action_effect", id: "effect", status: "applied", reason: "正式结果" }] },
      { id: "denied", rank: 2, summary: "低血", unlocked: true, coverage: "implemented",
        references: [{ kind: "action_effect", id: "hp", status: "condition_unmet", reason: "未开启" }] },
      { id: "scaling", rank: 2, summary: "倍率项", unlocked: true, coverage: "implemented",
        references: [{ kind: "scaling_term", id: "part-term", status: "applied", reason: "正式伤害部件已消费" }] },
      { id: "value-bonus", rank: 2, summary: "效果内加值", unlocked: true, coverage: "implemented",
        references: [{ kind: "effect_value_bonus", id: "value-parent", status: "applied", reason: "所属效果已实际使用" }] },
      { id: "parameter", rank: 2, summary: "参数范围", unlocked: true, coverage: "implemented",
        references: [{ kind: "scenario_parameter", id: "range", status: "condition_unmet", reason: "采用更高阶范围" }] },
      { id: "prepared", rank: 2, summary: "自动准备", unlocked: true, coverage: "implemented",
        references: [{ kind: "prepared_parameter", id: "prepared", status: "condition_unmet", reason: "被后续档位覆盖" }] },
      { id: "option", rank: 2, summary: "可选触发状态", unlocked: true, coverage: "implemented",
        references: [{ kind: "scenario_effect_option", id: "selected-option", status: "not_connected",
          reason: "已选择，但能力消费尚未接通" }] },
      { id: "metric", rank: 6, summary: "独立指标", unlocked: true, coverage: "implemented",
        references: [{ kind: "metric", id: "metric", status: "metric_irrelevant", reason: "不是本次指标" }] },
      { id: "infused", rank: 6, summary: "命中附魔", unlocked: true, coverage: "implemented",
        references: [{ kind: "element_override", id: "used-infusion", status: "applied", reason: "正式命中已转换" }] },
      { id: "quota", rank: 6, summary: "额度免扣", unlocked: true, coverage: "implemented",
        references: [{ kind: "effect_hit_quota_exemption", id: "quota", status: "condition_unmet", reason: "额度已耗尽" }] },
      { id: "not-connected", rank: 6, summary: "附魔", unlocked: true, coverage: "implemented",
        references: [{ kind: "element_override", id: "infusion", status: "not_connected", reason: "尚未观察" }] }
    ]
  } })))
  expect(container.textContent).toContain("班尼特 · C6：本次命座生效解释")
  expect(container.textContent).toContain("已应用")
  expect(container.textContent).toContain("条件不满足")
  expect(container.textContent).toContain("尚未接通观察")
  expect(container.textContent).toContain("未接通不等于未计算")
  expect(container.textContent).toContain("动作输入范围及自动准备取值")
  expect(container.textContent).toContain("准备参数 · 条件不满足")
  expect(container.textContent).toContain("被后续档位覆盖")
  expect(container.textContent).toContain("可选状态 · 尚未接通观察")
  expect(container.textContent).toContain("勾选不等于已应用")
  expect(container.textContent).toContain("倍率项 · 已应用")
  expect(container.textContent).toContain("效果数值加成 · 已应用")
  expect(container.textContent).toContain("参数范围 · 条件不满足")
  expect(container.textContent).toContain("指标 · 指标不相关")
  expect(container.textContent).toContain("附魔 · 已应用")
  expect(container.textContent).toContain("次数豁免 · 条件不满足")
  expect(container.textContent).toContain("窗口准备不等于命中使用")
  expect(container.textContent).toContain("免扣次数不恢复耗尽的额度")
  expect(container.textContent).toContain("双岩护盾来源仅在对应共鸣实际进入增伤区或抗性区后报告")
  expect(container.textContent).toContain("伤害段须有有效命中，自动准备参数须被实际使用")
  expect(container.querySelector("img")).toBeNull()
  expect(container.querySelector("details")?.open).toBe(false)
  await act(async () => root!.render(createElement(ConstellationExplanation, { label: "当前角色", explanation: undefined })))
  expect(container.textContent).toBe("")
  expect(fetcher).not.toHaveBeenCalled()
})

it("shows current-report gaps without fetching, hiding results, or treating coverage as actual application", async () => {
  const fetcher = vi.fn()
  vi.stubGlobal("fetch", fetcher)
  const container = document.createElement("div")
  root = createRoot(container)
  const warnings: ConstellationWarnings = { buildId: "source", characterId: "Qiqi", constellation: 6, clauses: [
    { id: "pending", rank: 6, status: "unreviewed", summary: "机制待核实 <img src=x onerror=alert(1)>" }
  ] }
  const response: SupportMetricEvaluationResponse = {
    engineVersion: "test", constellationWarnings: warnings,
    constellationExplanation: { buildId: "source", characterId: "Qiqi", constellation: 6,
      metricId: "healing", scope: "support_execution", clauses: [{ id: "healing", rank: 4,
        summary: "命座治疗", coverage: "implemented", unlocked: true,
        references: [{ kind: "metric", id: "healing", status: "applied", reason: "正式辅助公式" }] }] },
    metric: {
      id: "healing", kind: "healing", label: "单次治疗", unit: "hp", value: 1234, potentialValue: 1234,
      sourceValue: 1234, flatAmount: 0, percentage: 1, talentLevel: 10, scalingStat: "attack", scalingValue: 1234,
      sourceActionId: "healing", healingBonus: 0, incomingHealingBonus: 0, conditions: [],
      recipient: { buildId: "source", characterId: "Qiqi", kind: "friendly_recipient" },
      formula: { kind: "term", label: "治疗量", role: "source_stat", stat: "attack", value: 1234 }
    }
  }
  const catalog = { characters: [{ characterId: "Qiqi", label: "七七", supportMetrics: [] }] } as unknown as CatalogResponse
  const render = async (supportMetricResponse: SupportMetricEvaluationResponse) => act(async () => root!.render(createElement(CalculationResults, {
    analysis: null, catalog, supportMetricResponse, selectedSupportMetric: undefined, targetAction: undefined,
    targetBuild: undefined, onWeaponRefinementChange: () => {}
  })))
  await render(response)
  expect(container.textContent).toContain("七七 · C6：1 项命座机制")
  expect(container.textContent).toContain("这是机制缺项，不代表每项都会影响当前指标")
  expect(container.textContent).toContain("1,234.0")
  expect(container.textContent).toContain("七七 · C6：本次命座生效解释")
  expect(container.textContent).toContain("已接通本次辅助指标的整体条件")
  expect(container.textContent).toContain("直接效果引用")
  expect(container.textContent).toContain("效果内数值加成")
  expect(container.textContent).toContain("治疗/护盾能力")
  expect(container.textContent).toContain("实际使用的本地与共享来源属性")
  expect(container.textContent).toContain("来源快照仅在公式实际使用后回溯")
  expect(container.textContent).toContain("已消费效果的间接天赋加级")
  expect(container.textContent).toContain("装备叠层采用的施放、冷却或重置能力")
  expect(container.textContent).toContain("装备直接触发资格")
  expect(container.textContent).toContain("已沿原查询接通所采用的嵌套能力及多种命中类别证明")
  expect(container.textContent).toContain("角色效果触发与辅助条件沿原查询记录实际来源")
  expect(container.textContent).toContain("其他间接路径尚未全部接通")
  expect(container.textContent).not.toContain("辅助指标的运行时观察尚未接通")
  expect(container.querySelector("img")).toBeNull()
  await render({ ...response, constellationWarnings: { ...warnings, constellation: 0, clauses: [] } })
  expect(container.querySelector('[aria-label="当前角色命座缺项"]')).toBeNull()
  const { constellationWarnings: _warnings, constellationExplanation: _explanation, ...legacy } = response
  await render(legacy)
  expect(container.querySelector('[aria-label="当前角色命座缺项"]')).toBeNull()
  expect(container.querySelector('[aria-label="本次命座生效解释"]')).toBeNull()
  expect(container.textContent).toContain("单次治疗")
  expect(fetcher).not.toHaveBeenCalled()
})
