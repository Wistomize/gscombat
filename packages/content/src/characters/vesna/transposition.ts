import type { CombatActionMetadata } from "../../combat/types.js"
import { vesnaFullDisciplineBonus, vesnaRadianceRequirement } from "./preparation.js"

export const vesnaTranspositionId = "vesna.constellation.6.soaring_blade.transposition"

/** One prepared C6 operation; only its Spirit Blade changes formula with Radiance. */
export const vesnaTranspositionAction: CombatActionMetadata = {
  id: vesnaTranspositionId, characterId: "Vesna", kind: "damage", status: "verified", fieldPresence: "on_field",
  element: "anemo", talentSlot: "passive", damageKind: "direct", evaluator: "declared_direct",
  parameterReferences: [],
  preparedParameters: [
    { kind: "gated", id: "ordinary-spirit-hit-count", label: "无星扩散辉映时，灵剑仍为普通风伤",
      defaultValue: 1, cases: [{ triggerCapability: vesnaRadianceRequirement, value: 0 }] },
    { kind: "gated", id: "discipline-prepared", label: "仪典·春之行列：突破一后沿用满六层整肃，只强化灵剑自身倍率",
      defaultValue: 0, cases: [{ minimumSourceAscension: 1, value: 1 }] }
  ],
  damageParts: [
    { id: "transposition", scalingTerms: [{ stat: "attack", fixedCoefficient: 1.5 }] },
    { id: "spirit-blade", scalingTerms: [{ stat: "attack", fixedCoefficient: 2 }] }
  ],
  timeline: { duration: 1, damageEvents: [
    { id: "transposition", damagePartId: "transposition", at: 0, snapshot: "hit", minimumSourceConstellation: 6 },
    { id: "ordinary-spirit-blade", damagePartId: "spirit-blade", at: 0, snapshot: "hit", minimumSourceConstellation: 6,
      hitCount: { kind: "scenario_parameter", parameterId: "ordinary-spirit-hit-count" },
      coefficientMultiplier: { kind: "scenario_parameter_lookup", parameterId: "discipline-prepared",
        values: [{ parameterValue: 0, multiplier: 1 }, { parameterValue: 1, multiplier: 1 + vesnaFullDisciplineBonus }] } },
    { id: "stellar-spirit-blade", damagePartId: "spirit-blade", at: 0, snapshot: "hit", minimumSourceConstellation: 6,
      triggerCapability: vesnaRadianceRequirement, specialReaction: { kind: "stellar_swirl" }, damageCategory: "independent",
      coefficientMultiplier: { kind: "scenario_parameter_lookup", parameterId: "discipline-prepared",
        values: [{ parameterValue: 0, multiplier: 1 }, { parameterValue: 1, multiplier: 1 + vesnaFullDisciplineBonus }] } }
  ] }
}
