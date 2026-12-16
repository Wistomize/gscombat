import { artifactSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { empyreanSojournCombatActionEffects as effects } from "./effects.js"

export const equipmentCoverage = {
  kind: "artifact_set", equipmentId: "EmpyreanSojourn",
  clauses: [
    { id: "artifact.empyrean-sojourn.2pc", label: "遥天奉翠华引 · 充能",
      source: artifactSource("EmpyreanSojourn", 2), status: "implemented",
      effectIds: effects.slice(0, 1).map(effect => effect.id) },
    { id: "artifact.empyrean-sojourn.4pc", label: "遥天奉翠华引 · 战技和爆发伤害",
      source: artifactSource("EmpyreanSojourn", 4), status: "implemented",
      effectIds: effects.slice(1).map(effect => effect.id) }
  ]
} satisfies EquipmentCoverageEntry
