import type { CombatActionMetadata, CombatTalentParameterReference } from "../../combat/types.js"

export const closeRange = "valeriy.normal.point_blank"
export const shell = "valeriy.burst.heavy_shell"
export const order = "valeriy.normal.order"
export const shield = "valeriy.skill.shield"

export function parameter(id: string, slot: "normal" | "burst" | "skill", index: number): CombatTalentParameterReference {
  return { id, groupId: slot === "normal" ? "auto" : slot, source: "talent", talentSlot: slot, parameterIndex: index }
}

export const valeriyActions: readonly CombatActionMetadata[] = [
  { id: order, characterId: "Valeriy", kind: "support", status: "verified", element: "electro",
    talentSlot: "normal", parameterReferences: [] },
  { id: shield, characterId: "Valeriy", kind: "support", status: "verified", element: "electro",
    talentSlot: "skill", parameterReferences: [parameter("shield-ratio", "skill", 1), parameter("shield-flat", "skill", 2)] },
  { id: closeRange, characterId: "Valeriy", kind: "damage", status: "verified", element: "electro",
    fieldPresence: "on_field", talentSlot: "normal", attackKind: "charged", damageKind: "direct",
    evaluator: "declared_direct", scalingStat: "attack", parameterReferences: [parameter("impact", "normal", 4)],
    damageParts: [{ id: "impact", coefficientParameterId: "impact",
      snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 2.292 }, { talentLevel: 10, expectedCoefficient: 4.1256 }] }] },
  { id: shell, characterId: "Valeriy", kind: "damage", status: "verified", element: "electro",
    fieldPresence: "off_field", talentSlot: "burst", damageKind: "direct",
    evaluator: "declared_direct", scalingStat: "attack", parameterReferences: [parameter("shell", "burst", 1)],
    damageParts: [{ id: "shell", coefficientParameterId: "shell",
      snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.3152 }, { talentLevel: 10, expectedCoefficient: 0.56736 }] }] }
]
