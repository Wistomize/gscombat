import type { ConstellationExplanation as Explanation } from "@gscombat/contracts"
import styles from "./constellation-warnings.module.css"

const states = { locked: "未解锁", condition_unmet: "条件不满足", metric_irrelevant: "指标不相关",
  applied: "已应用", not_connected: "尚未接通观察" } as const
const coverage = { implemented: "已实现", unimplemented: "尚未实现", unreviewed: "待核实",
  out_of_scope: "按约定不计入", unavailable: "游戏不可解锁" } as const
const kinds: Record<string, string> = { action_effect: "属性／伤害效果", talent_bonus: "天赋加级",
  capability: "能力", event: "伤害事件", metric: "指标", metric_term: "辅助数值项",
  element_override: "附魔", team_talent_bonus: "队伍天赋加级", action_talent_bonus: "动作天赋加级",
  effect_hit_quota_exemption: "次数豁免", scaling_term: "倍率项", scenario_parameter: "参数范围",
  prepared_parameter: "准备参数", effect_value_bonus: "效果数值加成", scenario_effect_option: "可选状态" }

/** Only displays observations attached to a completed result; never infers from edited builds. */
export function ConstellationExplanation({ explanation, label }: {
  readonly explanation: Explanation | undefined; readonly label: string
}) {
  if (!explanation?.clauses.length) return null
  return <aside className={styles.root} aria-label="本次命座生效解释"><details>
    <summary>{label} · C{explanation.constellation}：本次命座生效解释（分批接通中）</summary>
    <p>仅解释当前计算角色。实现覆盖与本次生效是两件事；已应用表示参与结算，不代表每一段都受益或必然提高结果。</p>
    <p>{explanation.scope === "not_connected" ? "辅助指标的运行时观察尚未接通，不推断是否生效。" :
      explanation.scope === "support_execution" ?
      "已接通本次辅助指标的整体条件、内嵌命座项、公式天赋加级、实际使用的本地与共享来源属性、直接效果引用、效果内数值加成及治疗/护盾能力。来源快照仅在公式实际使用后回溯，并追踪已消费效果的间接天赋加级。装备直接触发资格、装备叠层采用的施放、冷却或重置能力，也只在装备效果进入主结果后报告应用；已沿原查询接通所采用的嵌套能力及多种命中类别证明，其他间接路径尚未全部接通，未接通不等于未计算。" :
      "已接通主结果的效果判定、本人天赋加级、伤害指标、正式伤害段、实际消费的倍率项、动作输入范围及自动准备取值，以及实际使用的来源属性依赖、效果内数值加成、附魔和次数豁免。已消费效果的间接天赋加级随来源依赖回溯；装备直接触发资格、装备叠层采用的施放、冷却或重置能力，也只在装备效果进入主结果后报告应用。双岩护盾来源仅在对应共鸣实际进入增伤区或抗性区后报告。可选状态还需对应效果实际参与，勾选不等于已应用。窗口准备不等于命中使用，免扣次数不恢复耗尽的额度；已沿原查询接通所采用的嵌套能力及多种命中类别证明，其他间接路径尚未全部接通，未接通不等于未计算。"}</p>
    {explanation.scope !== "not_connected" && <p>
      角色效果触发与辅助条件沿原查询记录实际来源；伤害段须有有效命中，自动准备参数须被实际使用。
      查询或准备成功本身不算生效，未使用的来源属性也不计入。
    </p>}
    <ul>{explanation.clauses.map(clause => <li key={clause.id}>
      <strong>C{clause.rank} · {clause.unlocked ? coverage[clause.coverage] : "未解锁"}</strong>
      <p>{clause.summary}</p>
      {clause.references.length ? <ul>{clause.references.map((reference, index) => <li key={`${reference.kind}:${reference.id}:${index}`}>
        <span>{kinds[reference.kind] ?? "执行引用"} · {states[reference.status]}</span>
        <p className={styles.reason}>{reference.reason}</p>
      </li>)}</ul> : <p className={styles.reason}>本条没有已接通的执行引用；不据覆盖状态推断本次效果。</p>}
    </li>)}</ul>
  </details></aside>
}
