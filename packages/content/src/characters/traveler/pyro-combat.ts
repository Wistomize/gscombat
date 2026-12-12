import type { CombatActionMetadata, CombatDamageMetricDefinition } from "../../combat/types.js"
import { travelerPyroNightsoulActionIds } from "./constellations/pyro.js"

const reactions = [undefined, { kind: "vaporize_reverse", bonus: 0 }, { kind: "melt_forward", bonus: 0 }] as const
const labels = ["无反应", "水底蒸发", "冰底融化"] as const

/** C6's prepared E state converts this first normal to fixed, unoverridable Nightsoul Pyro damage. */
export const travelerPyroNightsoulActions: readonly CombatActionMetadata[] = travelerPyroNightsoulActionIds.map((id, index) => ({
  id, characterId: "Traveler", travelerElement: "pyro", kind: "damage", status: "verified",
  fieldPresence: "on_field", attackKind: "normal", talentSlot: "normal", element: "pyro",
  damageKind: "direct", evaluator: "declared_direct", scalingStat: "attack",
  ...(reactions[index] ? { amplifyingReaction: reactions[index] } : {}),
  parameterReferences: [{ id: "first-normal", source: "talent", groupId: "auto", parameterIndex: 0, talentSlot: "normal" }],
  damageParts: [{ id: "first-normal", coefficientParameterId: "first-normal",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.44462 }, { talentLevel: 10, expectedCoefficient: 0.8789 }] }],
  // No elementOverrideTarget: external infusion must not replace C6's Pyro conversion.
  timeline: { duration: 1, damageEvents: [{ id: "nightsoul-first-hit", damagePartId: "first-normal",
    at: 0, snapshot: "hit", minimumSourceConstellation: 6 }] }
}))

export const travelerPyroNightsoulMetrics: readonly CombatDamageMetricDefinition[] = travelerPyroNightsoulActionIds.map((id, index) => ({
  id, actionId: id, sourceActionId: id, characterId: "Traveler", kind: "damage", status: "verified", target: "enemy",
  label: `异邦烈焰 / 夜魂普攻首段 · ${labels[index]}`, minimumSourceConstellation: 6
}))
