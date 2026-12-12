// @vitest-environment jsdom

import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, CharacterConstellationsResponse } from "@gscombat/contracts"
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CharacterConstellationDetails } from "../../features/calculation-setup/character-constellation-details"

;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true
let root: ReturnType<typeof createRoot> | undefined
let container: HTMLDivElement
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  vi.unstubAllGlobals()
  document.body.innerHTML = ""
})

const qiqi: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Qiqi", constellation: 6 }
const source = { version: "7.1", repository: "fixture", commit: "fixed", path: "constellations/qiqi.json", sha256: "checksum" }
function responseFor(build: CharacterBuild): CharacterConstellationsResponse {
  return { characterId: build.characterId, constellation: build.constellation, gameVersion: "7.1", issues: [],
    ...(build.variant ? { travelerElement: build.variant.element } : {}),
    entries: [1, 2, 3, 4, 5, 6].map((rank) => ({
      id: `${build.characterId}.${build.variant?.element ?? ""}.constellation.${rank}`, rank,
      unlocked: rank <= build.constellation, status: rank === 2 ? "incomplete" : "accounted_for",
      source: { name: `命座 ${rank}`, description: `${build.characterId} 完整原文 ${rank} <img src=x onerror=alert(1)>`,
        source, unlockable: true,
        supplements: rank === 1 ? [{ name: "升级名称", section: "upgraded", description: "完整升级原文", source }] : [] },
      unreviewedSections: [],
      clauses: [{ id: `clause.${rank}`, summary: `机制 ${rank}`, sourceSection: "base",
        status: rank === 2 ? "unimplemented" : rank === 4 ? "out_of_scope" : "implemented", evidence: ["固定证据"],
        ...(rank === 2 ? { reason: "这部分尚未接入计算" } : {}) }]
    })) }
}
async function render(build: CharacterBuild) {
  if (!root) {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  }
  await act(async () => root!.render(createElement(CharacterConstellationDetails, { build, label: build.characterId })))
}
async function toggle() { await act(async () => container.querySelector<HTMLButtonElement>("button[aria-expanded]")!.click()) }

describe("lazy constellation reading", () => {
  it("loads only on explicit opening, retains all wording and scope distinctions, and reuses the loaded document", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(responseFor(qiqi)), { status: 200 }))
    vi.stubGlobal("fetch", fetcher)
    await render(qiqi)
    expect(fetcher).not.toHaveBeenCalled()
    expect(container.textContent).not.toContain("完整原文")
    await toggle()
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher.mock.calls[0]?.[0]).toBe("/api/backend/v1/characters/Qiqi/constellations?constellation=6")
    expect(container.textContent).toContain("不是本次生效清单")
    expect(container.textContent).toContain("完整升级原文")
    expect(container.textContent).toContain("这部分尚未接入计算")
    expect(container.textContent).toContain("当前范围不纳入")
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>")
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelectorAll("[data-coverage-status=implemented]")).toHaveLength(4)
    await toggle()
    expect(container.textContent).not.toContain("完整原文")
    await toggle()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it("cancels stale character/form/rank reads and allows retry without blocking or fetching calculation", async () => {
    const pending: Array<{ url: string; signal: AbortSignal; resolve: (response: Response) => void }> = []
    const fetcher = vi.fn((url: string, init: RequestInit) => new Promise<Response>((resolve) => {
      pending.push({ url, signal: init.signal as AbortSignal, resolve })
    }))
    vi.stubGlobal("fetch", fetcher)
    await render(qiqi)
    await toggle()
    expect(container.textContent).toContain("正在读取")
    const cryo: CharacterBuild = { ...qiqi, characterId: "Traveler",
      variant: { kind: "traveler", element: "cryo", gender: "female" }, constellation: 4 }
    await render(cryo)
    expect(pending[0]!.signal.aborted).toBe(true)
    await toggle()
    expect(pending[1]!.url).toContain("travelerElement=cryo")
    await act(async () => pending[0]!.resolve(new Response(JSON.stringify(responseFor(qiqi)), { status: 200 })))
    expect(container.textContent).not.toContain("Qiqi 完整原文")
    await act(async () => pending[1]!.resolve(new Response("unavailable", { status: 503 })))
    expect(container.textContent).toContain("不影响继续计算")
    await act(async () => [...container.querySelectorAll<HTMLButtonElement>("button")].find((button) => button.textContent?.includes("重试"))!.click())
    await act(async () => pending[2]!.resolve(new Response(JSON.stringify(responseFor(cryo)), { status: 200 })))
    expect(container.textContent).toContain("当前配置 C4")
    expect(container.textContent).toContain("未解锁")
    const dendro = { ...cryo, variant: { ...cryo.variant!, element: "dendro" as const } }
    await render(dendro)
    expect(container.textContent).not.toContain("完整原文")
    await toggle()
    expect(pending[3]!.url).toContain("travelerElement=dendro")
    await render({ ...dendro, constellation: 6 })
    expect(pending[3]!.signal.aborted).toBe(true)
    expect(container.textContent).not.toContain("当前配置 C4")
    expect(pending.every((request) => request.url.includes("/constellations?"))).toBe(true)
  })
})
