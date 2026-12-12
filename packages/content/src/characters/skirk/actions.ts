import type { CombatActionMetadata, CombatActionFlatIntrinsicEffect, CombatActionIntegerScenarioParameter,
  CombatDamageEventTemplate } from "../../combat/types.js"
import { skirkBurstActionId, skirkBurstReadyParameter, skirkBurstResourceParameter, skirkC1CrystalBladeActionId,
  skirkC6RetaliationActionId, skirkCrossingMultiplier, skirkCrossingParameter, skirkNormalActionId,
  skirkRiftCapability, skirkRiftsParameter } from "./preparation.js"

/** Retains old fixed input IDs for saved workspaces; execution uses read-only preparation instead. */
const legacyCrossing: CombatActionIntegerScenarioParameter = {
  id: "a4-deaths-crossing-stack-count", label: "旧版兼容参数（不参与取值）", allowedValues: [3],
  defaultValue: 3, minimumValue: 3, maximumValue: 3
}

const witherEffects: readonly CombatActionFlatIntrinsicEffect[] = [
  { kind: "flat", label: "极恶技·尽 · 凋尽（未汲取裂隙）", target: "damageBonus", coefficientParameterId: "wither-zero-rifts",
    scenarioParameterMultiplier: { parameterId: skirkRiftsParameter.id, values: [
      { parameterValue: 0, multiplier: 1 }, { parameterValue: 3, multiplier: 0 }
    ] } },
  { kind: "flat", label: "极恶技·尽 · 凋尽（汲取三枚裂隙）", target: "damageBonus", coefficientParameterId: "wither-three-rifts",
    scenarioParameterMultiplier: { parameterId: skirkRiftsParameter.id, values: [
      { parameterValue: 0, multiplier: 0 }, { parameterValue: 3, multiplier: 1 }
    ] } }
]

const order = ["first", "second", "third"] as const

/** C6 remains separate hits, sharing only the appropriate own-damage multiplier, never Q resource terms. */
function coordinatedEvents(kind: "normal" | "burst"): CombatDamageEventTemplate[] {
  const prefix = kind === "normal" ? "seven_phase_flash.fifth_hit" : "havoc_ruin.maximum_sever_stacks"
  return order.map(position => ({
    id: `skirk.constellation.6.to_the_source.${prefix}.${position}_coordinated_attack`,
    at: 0, snapshot: "hit", damagePartId: "c6-coordinated-attack", minimumSourceConstellation: 6,
    minimumSourceAscension: 1, triggerCapability: skirkRiftCapability,
    coefficientMultiplier: skirkCrossingMultiplier(kind)
  }))
}

export const skirkActions: readonly CombatActionMetadata[] = [
  { characterId: "Skirk", id: "skirk.normal.auto.first_hit", kind: "damage", damageKind: "direct", element: "physical",
    evaluator: "declared_direct", scalingStat: "attack", talentSlot: "normal", status: "verified",
    damageParts: [{ id: "normal-attack-first-hit", coefficientParameterId: "normal-attack-first-hit-damage",
      snapshotChecks: [{ expectedCoefficient: 0.54524, talentLevel: 1 }, { expectedCoefficient: 1.0778, talentLevel: 10 }] }],
    parameterReferences: [{ groupId: "auto", id: "normal-attack-first-hit-damage", parameterIndex: 0, source: "talent", talentSlot: "normal" }] },
  { characterId: "Skirk", id: skirkNormalActionId, kind: "damage", damageKind: "direct", element: "cryo",
    evaluator: "declared_direct", talentSlot: "skill", attackKind: "normal", status: "verified",
    fieldPresence: "on_field", preparedParameters: [skirkCrossingParameter, skirkRiftsParameter],
    scenarioParameters: [legacyCrossing], intrinsicEffects: witherEffects,
    damageParts: [
      { id: "seven-phase-flash-normal-attack-fifth-hit", scalingTerms: [{ stat: "attack", coefficientParameterId: "seven-phase-flash-normal-attack-fifth-hit-damage",
        snapshotChecks: [{ expectedCoefficient: 1.966244, talentLevel: 1 }, { expectedCoefficient: 3.886761, talentLevel: 10 }] }] },
      { id: "c6-coordinated-attack", scalingTerms: [{ fixedCoefficient: 1.8, stat: "attack" }] }
    ],
    parameterReferences: [
      { groupId: "skill", id: "seven-phase-flash-normal-attack-fifth-hit-damage", parameterIndex: 6, source: "talent", talentSlot: "skill" },
      { groupId: "burst", id: "wither-zero-rifts", parameterIndex: 3, source: "talent", talentSlot: "burst" },
      { groupId: "burst", id: "wither-three-rifts", parameterIndex: 6, source: "talent", talentSlot: "burst" }
    ],
    legacyAutomaticEffectIds: coordinatedEvents("normal").map(event => event.id),
    timeline: { duration: 1, damageEvents: [
      { at: 0, id: "seven-phase-flash-normal-attack-fifth-hit", damagePartId: "seven-phase-flash-normal-attack-fifth-hit",
        snapshot: "hit", coefficientMultiplier: skirkCrossingMultiplier("normal") }, ...coordinatedEvents("normal")
    ] } },
  { characterId: "Skirk", id: skirkBurstActionId, kind: "damage", damageKind: "direct", element: "cryo",
    evaluator: "declared_direct", talentSlot: "burst", status: "verified", fieldPresence: "on_field",
    preparationAtSnapshot: { elementalNormalHit: false }, scenarioParameters: [legacyCrossing],
    preparedParameters: [skirkCrossingParameter, skirkBurstResourceParameter, skirkBurstReadyParameter],
    damageParts: [
      { id: "havoc-ruin-slash", scalingTerms: [
        { stat: "attack", coefficientParameterId: "havoc-ruin-slash-damage",
          snapshotChecks: [{ expectedCoefficient: 1.2276, talentLevel: 1 }, { expectedCoefficient: 2.20968, talentLevel: 10 }] },
        { stat: "attack", coefficientParameterId: "havoc-ruin-excess-subtlety",
          snapshotChecks: [{ expectedCoefficient: 0.193233, talentLevel: 1 }, { expectedCoefficient: 0.34782, talentLevel: 10 }],
          coefficientMultiplierScenarioParameterId: skirkBurstResourceParameter.id }
      ] },
      { id: "c6-coordinated-attack", scalingTerms: [{ fixedCoefficient: 7.5, stat: "attack" }] }
    ],
    parameterReferences: [
      { groupId: "burst", id: "havoc-ruin-slash-damage", parameterIndex: 0, source: "talent", talentSlot: "burst" },
      { groupId: "burst", id: "havoc-ruin-excess-subtlety", parameterIndex: 2, source: "talent", talentSlot: "burst" }
    ],
    legacyAutomaticEffectIds: coordinatedEvents("burst").map(event => event.id),
    timeline: { duration: 1, damageEvents: [
      { at: 0, id: "havoc-ruin-slash", damagePartId: "havoc-ruin-slash", snapshot: "hit",
        hitCount: { kind: "scenario_parameter", parameterId: skirkBurstReadyParameter.id },
        coefficientMultiplier: skirkCrossingMultiplier("burst") }, ...coordinatedEvents("burst")
    ] } },
  ...([
    { id: skirkC6RetaliationActionId, part: "damage-taken-retaliation", event: "damage-taken-retaliation-three-hits",
      rank: 6, coefficient: 1.8, hits: 3, legacy: "c6-damage-taken-retaliation-ready" },
    { id: skirkC1CrystalBladeActionId, part: "void-rift-crystal-blade", event: "void-rift-crystal-blade",
      rank: 1, coefficient: 5, hits: 1, legacy: "c1-void-rift-absorbed" }
  ] as const).map((entry): CombatActionMetadata => ({
    characterId: "Skirk", id: entry.id, kind: "damage" as const, damageKind: "direct" as const, element: "cryo" as const,
    evaluator: "declared_direct" as const, talentSlot: "skill" as const,
    attackKind: "charged" as const, status: "verified" as const, fieldPresence: "on_field" as const,
    damageParts: [{ id: entry.part, scalingTerms: [{ fixedCoefficient: entry.coefficient, stat: "attack" as const }] as const }],
    legacyAutomaticEffectIds: [entry.rank === 1 ? "skirk.constellation.1.far_to_fall.void_rift.crystal_blade.damage"
      : "skirk.constellation.6.to_the_source.damage_taken_retaliation.damage"],
    parameterReferences: [],
    scenarioParameters: [{ id: entry.legacy, label: "旧版兼容参数（不参与取值）", allowedValues: [0, 1],
      defaultValue: 0, minimumValue: 0, maximumValue: 0, rangeBySourceConstellation: [
        { defaultValue: 1, maximumValue: 1, minimumValue: 1, minimumSourceConstellation: entry.rank }
      ] }],
    timeline: { duration: 1, damageEvents: [{ at: 0, id: entry.event, damagePartId: entry.part, snapshot: "hit" as const,
      hitCount: entry.hits, minimumSourceAscension: 1, minimumSourceConstellation: entry.rank,
      triggerCapability: skirkRiftCapability }] }
  }))
]
