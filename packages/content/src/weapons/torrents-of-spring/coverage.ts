import { weaponSource, type EquipmentCoverageEntry } from "../../equipment-coverage.js"
import { torrentsOfSpringCombatActionEffects as effects } from "./effects.js"

export const equipmentCoverage = {
  kind: "weapon", equipmentId: "TorrentsOfSpring",
  clauses: [
    { id: "weapon.torrents-of-spring.attack", label: "春潮 · 装备者常驻及额外攻击力",
      source: weaponSource("TorrentsOfSpring"), status: "implemented",
      effectIds: effects.slice(0, 2).map(effect => effect.id) },
    { id: "weapon.torrents-of-spring.party", label: "春潮 · 前台星超导增伤及强化",
      source: weaponSource("TorrentsOfSpring", "party_member"), status: "implemented",
      effectIds: effects.slice(2).map(effect => effect.id) }
  ]
} satisfies EquipmentCoverageEntry
