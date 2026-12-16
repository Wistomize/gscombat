import type { CombatActionStatEffect } from "../../combat/types.js"
import { dawn, glory } from "./actions.js"

const elements = ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"] as const
const collect = glory.filter(id => id !== dawn)
type Filter = NonNullable<CombatActionStatEffect["targetFilter"]>
type Rank = 0 | 1 | 4

/** One share per actual member. C1 triples only the outgoing self-seal share, never a holder's own share. */
export function honours(rank: Rank): CombatActionStatEffect[] {
  const result: CombatActionStatEffect[] = []
  function give(name: string, filter: Filter, size: number | undefined, original: number, upgraded: number) {
    const scale = rank === 4 ? 0.3 : 1
    const crit = rank === 0 ? original : rank === 1 ? upgraded - original : upgraded
    const bonuses = [
      { target: "critDamage", label: "暴击伤害", amount: crit * 0.12 },
      { target: "attackPercent", label: "攻击力", amount: rank ? upgraded * 0.15 : 0, recipientNativeElements: ["cryo"] as const },
      { target: "elementalMastery", label: "元素精通", amount: rank ? upgraded * 60 : 0,
        recipientNativeElements: elements.filter(element => element !== "cryo") }
    ] as const
    for (const bonus of bonuses) {
      if (bonus.amount === 0) continue
      result.push({
        id: `anastasya.honour.${rank}.${name}.${size ?? "all"}.${bonus.target}`,
        label: `煌夜的明威 · ${rank ? "C" + rank + " " : ""}荣勋${bonus.label}`, activation: "automatic",
        source: { kind: "character", characterId: "Anastasya", minimumSourceAscension: 1,
          ...(rank === 0 ? {} : { minimumSourceConstellation: rank }) },
        ...(size ? { condition: { kind: "team_element_count", elements, minimum: size, maximum: size } } : {}),
        target: bonus.target, targetFilter: { ...filter,
          ...("recipientNativeElements" in bonus ? { recipientNativeElements: bonus.recipientNativeElements } : {}) },
        value: { kind: "fixed", value: bonus.amount * scale }
      })
    }
  }
  give("opening", { recipientSourceRelation: "source", actionIds: [dawn] }, undefined, 1, 1)
  for (const size of [1, 2, 3, 4]) {
    give("collect", { recipientSourceRelation: "source", actionIds: collect }, size, size, size)
    give("retain", { recipientSourceRelation: "source", excludedActionIds: glory }, size, size === 1 ? 1 : 0, 1)
    if (size > 1) give("share", { recipientSourceRelation: "not_source", excludedActionIds: glory },
      size, 1 + 1 / (size - 1), 1 + 3 / (size - 1))
  }
  return result
}
