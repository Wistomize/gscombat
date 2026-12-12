import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"

type Conditions = EvaluationScenario["conditions"]

/** Edits one party resource snapshot; it does not infer each character's live resource state. */
export function PartyNightsoulControl({ partyBuilds, conditions, onConditionsChange }: {
  readonly partyBuilds: readonly CharacterBuild[]
  readonly conditions: Conditions
  readonly onConditionsChange: (update: (current: Conditions) => Conditions) => void
}) {
  if (!partyBuilds.some(build => build.characterId === "Ifa" && build.ascension >= 1)) return null
  return <div className="scenarioControls">
    <label>
      <span>全队当前夜魂值</span>
      <input aria-label="全队当前夜魂值" type="number" min={0} max={100000} step={1}
        value={conditions.partyCurrentNightsoulPoints ?? 80}
        onChange={event => {
          const value = Number(event.target.value)
          if (Number.isInteger(value) && value >= 0 && value <= 100000) {
            onConditionsChange(current => ({ ...current, partyCurrentNightsoulPoints: value }))
          }
        }} />
    </label>
    <p>默认80点，仅计伊法施放战技获得的夜魂值；请按当前全队总值修改。救援要义只在伊法前台夜魂加持时生效。</p>
  </div>
}
