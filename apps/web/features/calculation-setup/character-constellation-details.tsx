"use client"

import type { CharacterBuild, CharacterConstellationsResponse } from "@gscombat/contracts"
import { useEffect, useState } from "react"

import styles from "./character-constellation-details.module.css"

type Entry = CharacterConstellationsResponse["entries"][number]
type SourceIdentity = NonNullable<Entry["source"]>["source"]

const clauseLabels: Readonly<Record<Entry["clauses"][number]["status"], string>> = {
  implemented: "已实现", unimplemented: "尚未计入", unreviewed: "待核实",
  out_of_scope: "当前范围不纳入", unavailable: "游戏内不可用"
}
const coverageLabels: Readonly<Record<Entry["status"], string>> = {
  accounted_for: "条款已登记", incomplete: "仍有缺项", unreviewed: "仍待审阅", unavailable: "不可解锁"
}

function SourceProvenance({ source }: { readonly source: SourceIdentity }) {
  return <details className={styles.provenance}>
    <summary>固定数据来源 · {source.version}</summary>
    <dl>
      <dt>来源仓库</dt><dd>{source.repository}</dd>
      <dt>提交</dt><dd>{source.commit}</dd>
      <dt>文件</dt><dd>{source.path}</dd>
      <dt>内容校验</dt><dd>{source.sha256}</dd>
    </dl>
  </details>
}

function ConstellationEntry({ entry }: { readonly entry: Entry }) {
  return <details className={styles.entry}>
    <summary>
      <strong>C{entry.rank} · {entry.source?.name ?? "原文暂缺"}</strong>
      <span>{entry.source === null ? "解锁资料缺失" : !entry.source.unlockable ? "游戏内不可解锁"
        : entry.unlocked ? "已解锁" : "未解锁"} · {coverageLabels[entry.status]}</span>
    </summary>
    {entry.source ? <>
      <h4>命座原文</h4>
      <p className={styles.original}>{entry.source.description}</p>
      <SourceProvenance source={entry.source.source} />
      {entry.source.supplements.map((supplement) => <section key={supplement.section}>
        <h4>升级原文 · {supplement.name}</h4>
        <p className={styles.original}>{supplement.description}</p>
        <SourceProvenance source={supplement.source} />
      </section>)}
    </> : <p role="status">当前固定数据中缺少该阶原文，不能据此判断机制完整。</p>}
    <h4>计算覆盖</h4>
    {entry.unreviewedSections.length ? <p className={styles.notice}>尚未完整登记：
      {entry.unreviewedSections.map((section) => section === "base" ? "普通原文" : "升级原文").join("、")}</p> : null}
    <ul>
      {entry.clauses.map((clause) => <li key={clause.id} data-coverage-status={clause.status}>
        <strong>{clauseLabels[clause.status]}{clause.sourceSection === "upgraded" ? " · 升级条款" : ""}</strong>
        <p>{clause.summary}</p>
        {clause.reason ? <p className={styles.reason}>{clause.reason}</p> : null}
        <details className={styles.provenance}>
          <summary>机制身份与核对依据</summary>
          <p>{clause.id}</p>
          <ul>{clause.evidence.map((evidence, index) => <li key={index}>{evidence}</li>)}</ul>
        </details>
      </li>)}
    </ul>
  </details>
}

function ConstellationDetailsReader({ build, label }: { readonly build: CharacterBuild; readonly label: string }) {
  const [open, setOpen] = useState(false)
  const [response, setResponse] = useState<CharacterConstellationsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [retry, setRetry] = useState(0)
  const element = build.variant?.element

  useEffect(() => {
    if (!open || response) return
    const controller = new AbortController()
    setLoading(true)
    setError("")
    const query = new URLSearchParams({ constellation: String(build.constellation) })
    if (element) query.set("travelerElement", element)
    void (async () => {
      try {
        const result = await fetch(`/api/backend/v1/characters/${encodeURIComponent(build.characterId)}/constellations?${query}`, {
          signal: controller.signal
        })
        if (!result.ok) throw new Error(`命座资料暂时无法加载（HTTP ${result.status}）`)
        const body = await result.json() as CharacterConstellationsResponse
        if (controller.signal.aborted) return
        if (body.characterId !== build.characterId || body.constellation !== build.constellation ||
          body.travelerElement !== element || !Array.isArray(body.entries) || body.entries.length !== 6) {
          throw new Error("命座资料与当前角色配置不匹配，请重试")
        }
        setResponse(body)
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "命座资料加载失败")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [open, retry, response, build.characterId, build.constellation, element])

  return <div className={styles.root}>
    <button type="button" className="secondaryButton" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      {open ? "收起" : "查看"}{label}的命座原文与计算覆盖
    </button>
    {open ? <div className={styles.body} aria-busy={loading}>
      <p className={styles.notice}>这里展示机制的实现范围，不是本次生效清单。“已实现”不等于当前条件下已生效；实际取值以计算轨迹为准。</p>
      {loading ? <p role="status">正在读取当前角色的命座资料…</p> : null}
      {error ? <div role="alert"><p>{error}，不影响继续计算。</p>
        <button type="button" className="secondaryButton" onClick={() => setRetry((value) => value + 1)}>重试加载命座资料</button></div> : null}
      {response ? <>
        <p className={styles.meta}>当前配置 C{response.constellation} · 游戏数据 {response.gameVersion} · C6 累计解锁 C1—C5</p>
        {response.issues.length ? <p className={styles.notice}>命座声明仍有 {response.issues.length} 项结构问题，不能视为完整覆盖。</p> : null}
        {response.entries.map((entry) => <ConstellationEntry entry={entry} key={entry.id} />)}
      </> : null}
    </div> : null}
  </div>
}

/** Keeps source text lazy and discards stale responses when character, form or unlocked rank changes. */
export function CharacterConstellationDetails({ build, label }: { readonly build: CharacterBuild; readonly label: string }) {
  return <ConstellationDetailsReader key={`${build.characterId}:${build.variant?.element ?? ""}:${build.constellation}`}
    build={build} label={label} />
}
