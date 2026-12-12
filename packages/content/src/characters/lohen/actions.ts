import type { CombatActionIntegerScenarioParameter, CombatActionMetadata } from "../../combat/types.js"

// Keep the historical ID for saved configurations; the reviewed metric now totals all four hits.
export const lohenSkillActionId = "lohen.skill.bone_chilling_heart.single_hit"
export const lohenBurstActionId = "lohen.burst.six_hits"
export const lohenBladeActionId = "lohen.constellation.2.blade.single_hit"
export const lohenWillParameterId = "will-to-win-consumed"

/** A single resource snapshot, not a simulation of generation or consumption over a rotation. */
function willParameter(burst: boolean): CombatActionIntegerScenarioParameter {
  return { id: lohenWillParameterId, label: "本次争胜快照（C6免消耗）", defaultValue: 100, minimumValue: 0, maximumValue: 100,
    allowedValues: Array.from({ length: 16 }, (_, index) => index * 20),
    rangeBySourceConstellation: [
      { minimumSourceConstellation: 1, defaultValue: 300, maximumValue: 300 },
      ...(burst ? [{ minimumSourceConstellation: 4, defaultValue: 300, minimumValue: 300, maximumValue: 300 }] : [])
    ] }
}

/** Both talents multiply only their own coefficients before per-hit external flat additions. */
function resourceAction(burst: boolean): CombatActionMetadata {
  const slot = burst ? "burst" : "skill"
  const partId = burst ? "castigation" : "bone-chilling-heart"
  return {
    characterId: "Lohen", id: burst ? lohenBurstActionId : lohenSkillActionId, kind: "damage", status: "verified",
    fieldPresence: "on_field", damageKind: "direct", evaluator: "declared_direct", element: "cryo",
    scalingStat: "attack", talentSlot: slot,
    damageParts: [{ id: partId, coefficientParameterId: partId,
      snapshotChecks: [{ expectedCoefficient: burst ? 1.188 : 0.6, talentLevel: 1 },
        { expectedCoefficient: burst ? 2.1384 : 1.08, talentLevel: 10 }] }],
    parameterReferences: [
      { id: partId, source: "talent", groupId: slot, talentSlot: slot, parameterIndex: burst ? 0 : 16 },
      { id: "will-multiplier", source: "talent", groupId: slot, talentSlot: slot, parameterIndex: burst ? 1 : 17 }
    ],
    scenarioParameters: [willParameter(burst)],
    timeline: { duration: 1, damageEvents: [{
      id: partId, damagePartId: partId, at: 0, snapshot: "hit", hitCount: burst ? 6 : 4,
      coefficientMultiplier: { kind: "scenario_parameter_talent_linear", base: 1, parameterId: lohenWillParameterId,
        perParameterTalentCoefficientId: "will-multiplier", perParameterTalentCoefficientSnapshotChecks: [
          { expectedCoefficient: 0.004, talentLevel: 1 }, { expectedCoefficient: 0.004, talentLevel: 10 }
        ] }
    }] }
  }
}

export const lohenActions: readonly CombatActionMetadata[] = [resourceAction(false), resourceAction(true), {
  characterId: "Lohen", id: lohenBladeActionId, kind: "damage", status: "verified", fieldPresence: "on_field",
  damageKind: "direct", evaluator: "declared_direct", element: "cryo", talentSlot: "passive",
  parameterReferences: [{ id: "blade-attack-ratio", groupId: "constellation2", source: "raw", path: [0] }],
  damageParts: [{ id: "blade", scalingTerms: [{ stat: "attack", fixedCoefficient: 5 }] }],
  timeline: { duration: 1, damageEvents: [{ id: "blade", damagePartId: "blade", at: 0, snapshot: "hit",
    minimumSourceConstellation: 2 }] }
}]
