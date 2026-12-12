import type { CombatActionMetadata } from "../../combat/types.js"

export const chioriCoordinatedActionId = "chiori.skill.fluttering_hasode.coordinated_tamoto_attack"
export const chioriKinuActionId = "chiori.constellation.2.kinu.single_attack"

/** A1 uses the upward sweep, while Kinu scales only Tamoto's own two talent coefficients. */
export const chioriTriggeredActions: readonly CombatActionMetadata[] = [
  {
    id: chioriCoordinatedActionId, characterId: "Chiori", kind: "damage", status: "verified",
    damageKind: "direct", evaluator: "declared_direct", element: "geo", talentSlot: "skill",
    fieldPresence: "off_field",
    damageParts: [{ id: "coordinated-upward-sweep", scalingTerms: [
      { stat: "attack", coefficientParameterId: "upward-sweep-attack",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.4928 }, { talentLevel: 10, expectedCoefficient: 2.68704 }] },
      { stat: "defense", coefficientParameterId: "upward-sweep-defense",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.866 }, { talentLevel: 10, expectedCoefficient: 3.3588 }] }
    ] }],
    parameterReferences: [
      { id: "upward-sweep-attack", source: "talent", groupId: "skill", talentSlot: "skill", parameterIndex: 4 },
      { id: "upward-sweep-defense", source: "talent", groupId: "skill", talentSlot: "skill", parameterIndex: 5 }
    ],
    timeline: { duration: 1, damageEvents: [{ id: "coordinated-upward-sweep", damagePartId: "coordinated-upward-sweep",
      at: 0, snapshot: "hit", minimumSourceAscension: 1,
      triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "source",
        hitKinds: ["normal", "charged", "plunge"], excludeSourceProvider: true }
    }] }
  },
  {
    id: chioriKinuActionId, characterId: "Chiori", kind: "damage", status: "verified",
    damageKind: "direct", evaluator: "declared_direct", element: "geo", talentSlot: "skill",
    fieldPresence: "off_field",
    damageParts: [{ id: "kinu", scalingTerms: [
      { stat: "attack", coefficientParameterId: "tamoto-attack",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.8208 }, { talentLevel: 10, expectedCoefficient: 1.47744 }] },
      { stat: "defense", coefficientParameterId: "tamoto-defense",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.026 }, { talentLevel: 10, expectedCoefficient: 1.8468 }] }
    ] }],
    parameterReferences: [
      { id: "tamoto-attack", source: "talent", groupId: "skill", talentSlot: "skill", parameterIndex: 0 },
      { id: "tamoto-defense", source: "talent", groupId: "skill", talentSlot: "skill", parameterIndex: 1 }
    ],
    timeline: { duration: 1, damageEvents: [{ id: "kinu", damagePartId: "kinu", at: 0, snapshot: "hit",
      minimumSourceConstellation: 2, coefficientMultiplier: { kind: "fixed", multiplier: 1.7 }
    }] }
  }
]
