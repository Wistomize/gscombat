import { weaponSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { blazingLionfangCombatActionEffects as effects } from "./effects.js"

export const equipmentCoverage = {
  kind: "weapon", equipmentId: "BlazingLionfang",
  clauses: [
    { id: "weapon.blazing-lionfang.passive", label: "炎烈狮牙 · 前后台均已准备，不合入切入独立伤害",
      source: weaponSource("BlazingLionfang"), status: "implemented",
      effectIds: effects.slice(0).map(effect => effect.id) }
  ]
} satisfies EquipmentCoverageEntry
