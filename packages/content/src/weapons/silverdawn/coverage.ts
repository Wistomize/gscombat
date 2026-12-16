import { weaponSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { silverdawnCombatActionEffects as effects } from "./effects.js"

export const equipmentCoverage = {
  kind: "weapon", equipmentId: "Silverdawn",
  clauses: [
    { id: "weapon.silverdawn.passive", label: "银昼 · 施放战技或爆发后加攻及星烁暴伤；不折算延时与回能",
      source: weaponSource("Silverdawn"), status: "implemented",
      effectIds: effects.slice(0).map(effect => effect.id) }
  ]
} satisfies EquipmentCoverageEntry
