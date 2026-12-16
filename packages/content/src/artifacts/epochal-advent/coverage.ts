import { artifactSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { epochalAdventCombatActionEffects as effects } from "./effects.js"

export const equipmentCoverage = {
  kind: "artifact_set", equipmentId: "EpochalAdvent",
  clauses: [
    { id: "artifact.epochal-advent.2pc", label: "肇史之遗 · 攻击力",
      source: artifactSource("EpochalAdvent", 2), status: "implemented",
      effectIds: effects.slice(0, 1).map(effect => effect.id) },
    { id: "artifact.epochal-advent.4pc", label: "肇史之遗 · 星火冰伤与冰元素星伤暴击率",
      source: artifactSource("EpochalAdvent", 4), status: "implemented",
      effectIds: effects.slice(1).map(effect => effect.id) }
  ]
} satisfies EquipmentCoverageEntry
