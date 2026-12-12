import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import type { SupportMetricContextDraft } from "./model"

type Conditions = EvaluationScenario["conditions"]

/** Edits the shared foreground HP snapshot, including an explicitly described healed foreground. */
export function ForegroundHpControl({ partyBuilds, conditions, supportMetricContext, recipientIsOnField,
  usesOnFieldHpFraction = false, onConditionsChange, onSupportMetricContextChange }: {
  readonly partyBuilds: readonly CharacterBuild[]
  readonly conditions: Conditions
  readonly supportMetricContext: SupportMetricContextDraft
  readonly recipientIsOnField: boolean
  readonly usesOnFieldHpFraction?: boolean
  readonly onConditionsChange: (update: (current: Conditions) => Conditions) => void
  readonly onSupportMetricContextChange: (update: (current: SupportMetricContextDraft) => SupportMetricContextDraft) => void
}) {
  const hasDionaC6 = partyBuilds.some(build => build.characterId === "Diona" && build.constellation >= 6)
  const hasJahodaA4 = partyBuilds.some(build => build.characterId === "Jahoda" && build.ascension >= 4)
  if (!hasDionaC6 && !hasJahodaA4 && !usesOnFieldHpFraction) return null
  const hp = recipientIsOnField
    ? supportMetricContext.recipient?.currentHpFraction ?? conditions.onFieldCurrentHpFraction ?? 1
    : conditions.onFieldCurrentHpFraction ?? 1
  const change = (fraction: number) => {
    onConditionsChange(current => ({ ...current, onFieldCurrentHpFraction: fraction }))
    if (recipientIsOnField && supportMetricContext.recipient?.currentHpFraction !== undefined) {
      onSupportMetricContextChange(current => ({ ...current,
        recipient: { ...current.recipient, currentHpFraction: fraction } }))
    }
  }
  return <div className="scenarioToggles">
    {hasJahodaA4 || usesOnFieldHpFraction ? <label>
      <span>前台角色当前生命值（%）</span>
      <input aria-label="前台角色当前生命值（%）" type="number" min={0} max={100} step={0.1}
        value={Number((hp * 100).toFixed(1))} onChange={event => {
          const percent = Number(event.target.value)
          if (event.target.value !== "" && Number.isFinite(percent)) change(Math.min(100, Math.max(0, percent)) / 100)
        }} />
      <small>{usesOnFieldHpFraction ? "默认满生命；当前指标会按真实前台生命比例校验伤害和属性效果条件。" : ""}
        {hasJahodaA4 ? "雅珂达「蜜莓的嘉赏」仅在严格高于70%时给予真实前台100精通。" : ""}</small>
    </label> : null}
    {hasDionaC6 ? <label className="toggleRow">
      <span>前台角色当前生命值不高于50%</span>
      <input aria-label="前台角色当前生命值不高于50%" type="checkbox" checked={hp <= 0.5}
        onChange={event => change(event.target.checked ? 0.5 : 1)} />
    </label> : null}
  </div>
}
