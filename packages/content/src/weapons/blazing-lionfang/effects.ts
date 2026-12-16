import type { CombatActionEffect } from "../../combat/types.js"

export const blazingLionfangCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "weapon.blazing-lionfang.attack", label: "炎烈狮牙 · 后台已准备，切入后保留攻击加成",
    activation: "automatic", source: { kind: "weapon", weaponId: "BlazingLionfang" }, target: "attackPercent",
    value: { kind: "refinement_table", values: [0.2, 0.25, 0.3, 0.35, 0.4] } }
]
