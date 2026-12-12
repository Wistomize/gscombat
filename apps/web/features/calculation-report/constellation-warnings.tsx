import type { ConstellationWarnings as Warnings } from "@gscombat/contracts"
import styles from "./constellation-warnings.module.css"

/** Reads the completed report's identity, never the currently edited team or a second calculation. */
export function ConstellationWarnings({ warnings, label }: { readonly warnings: Warnings | undefined; readonly label: string }) {
  if (!warnings?.clauses.length) return null
  return <aside className={styles.root} aria-label="当前角色命座缺项">
    <details>
      <summary>{label} · C{warnings.constellation}：{warnings.clauses.length} 项命座机制尚未计入或待核实</summary>
      <p>结果已保留。这里只列当前计算角色的已解锁命座，不含队友；这是机制缺项，不代表每项都会影响当前指标。</p>
      <ul>{warnings.clauses.map(clause => <li key={clause.id}>
        <strong>C{clause.rank} · {clause.status === "unimplemented" ? "尚未计入" : "待核实"}</strong>
        <p>{clause.summary}</p>
        {clause.reason ? <p className={styles.reason}>{clause.reason}</p> : null}
      </li>)}</ul>
    </details>
  </aside>
}
