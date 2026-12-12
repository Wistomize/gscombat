import { weaponSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { starsealedEdictCombatActionEffects } from "./effects.js"

export const equipmentCoverage = {
  kind: "weapon", equipmentId: "StarsealedEdict",
  clauses: [{ id: "weapon.starsealed-edict.passive", label: "秘星典谕 · 常驻暴伤、战技精通、反应三层与辉映星超导暴伤",
    effectIds: starsealedEdictCombatActionEffects.map(effect => effect.id),
    source: weaponSource("StarsealedEdict"), status: "implemented" }]
} satisfies EquipmentCoverageEntry
