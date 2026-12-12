import type {
  CombatActionMetadata,
  CombatDamageEventTemplate,
  CombatDamageMetricDefinition,
  CombatTalentParameterReference
} from "../../combat/types.js"

export const wriothesleyActionIds = {
  normal: "wriothesley.normal.auto.first_hit",
  burst: "wriothesley.burst.darkgold_wolfbite.single_hit",
  rebuke: "wriothesley.normal.rebuke_vaulting_fist.single_hit",
  legacyC6Rebuke: "wriothesley.normal.rebuke_vaulting_fist.c6_maximum_reachable",
  ordinaryIcicle: "wriothesley.constellation.6.esteem_for_the_innocent.rebuke_vaulting_fist.icicle",
  stellarThird: "wriothesley.normal.repelling_fists.third_hit.stellar_superconduct",
  stellarFifth: "wriothesley.normal.repelling_fists.fifth_hit.stellar_superconduct",
  stellarCharged: "wriothesley.normal.luster_vaulting_fist.stellar_superconduct"
} as const

export const wriothesleyOrdinaryRebukeActionIds = [
  wriothesleyActionIds.rebuke, wriothesleyActionIds.legacyC6Rebuke, wriothesleyActionIds.ordinaryIcicle
] as const
export const wriothesleyStellarActionIds = [
  wriothesleyActionIds.stellarThird, wriothesleyActionIds.stellarFifth, wriothesleyActionIds.stellarCharged
] as const
export const wriothesleyStellarAlternatingActionIds = [
  wriothesleyActionIds.stellarFifth, wriothesleyActionIds.stellarCharged
] as const

const chargedParameter: CombatTalentParameterReference = {
  groupId: "auto", id: "charged-attack-damage", parameterIndex: 6, source: "talent", talentSlot: "normal"
}
const chargedChecks = [{ expectedCoefficient: 1.5296, talentLevel: 1 }, { expectedCoefficient: 2.75328, talentLevel: 10 }]
const stellarReaction = {
  kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: "stored-elemental-applications"
} as const
const stellarTrigger = {
  kind: "special_reaction_damage", provider: "source", recipient: "source", specialReactions: ["stellar_superconduct"]
} as const

/** Keeps the C0 low-HP preparation separate from C1's already-prepared fifth normal hit. */
function ordinaryRebukeAction(id: string, legacyReadyParameterId?: string): CombatActionMetadata {
  const partId = id === wriothesleyActionIds.ordinaryIcicle ? "c6-rebuke-vaulting-fist-icicle" : "rebuke-vaulting-fist"
  const baseEvent = { at: 0, damagePartId: partId, snapshot: "hit", minimumSourceAscension: 1 } as const
  const damageEvents: [CombatDamageEventTemplate, ...CombatDamageEventTemplate[]] = legacyReadyParameterId
    ? [
        { ...baseEvent, id: partId, minimumSourceConstellation: 6, maximumSourceAscension: 3 },
        { ...baseEvent, id: `${partId}-c2-full-edicts`, minimumSourceConstellation: 6, minimumSourceAscension: 4,
          coefficientMultiplier: { kind: "fixed", multiplier: 1.3 } as const }
      ]
    : [
        { ...baseEvent, id: partId, maximumSourceConstellation: 0,
          sourceOnFieldHpRequirement: { comparison: "less_than", threshold: 0.6 } },
        { ...baseEvent, id: `${partId}-c1-prepared`, minimumSourceConstellation: 1, maximumSourceConstellation: 1 },
        { ...baseEvent, id: `${partId}-c2-before-a4`, minimumSourceConstellation: 2, maximumSourceAscension: 3 },
        { ...baseEvent, id: `${partId}-c2-full-edicts`, minimumSourceConstellation: 2, minimumSourceAscension: 4,
          coefficientMultiplier: { kind: "fixed", multiplier: 1.3 } as const }
      ]
  return {
    id, characterId: "Wriothesley", attackKind: "charged", fieldPresence: "on_field", element: "cryo",
    damageKind: "direct", evaluator: "declared_direct", kind: "damage", scalingStat: "attack", talentSlot: "normal",
    damageParts: [{ id: partId, coefficientParameterId: chargedParameter.id, snapshotChecks: chargedChecks }],
    parameterReferences: [chargedParameter], status: "verified", timeline: { duration: 1, damageEvents },
    ...(legacyReadyParameterId ? { scenarioParameters: [{
      id: legacyReadyParameterId, label: "C6 予无罪者以念抚：普通惩戒·凌跃拳已准备",
      allowedValues: [0, 1], defaultValue: 0, maximumValue: 0, minimumValue: 0,
      rangeBySourceConstellation: [
        { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
      ]
    }] } : {})
  }
}

/** Declares each stellar hit separately so the C6 factor never scales post-reaction flat additions. */
function stellarAction(input: {
  readonly id: string
  readonly attackKind: "normal" | "charged"
  readonly parameterIndex: number
  readonly coefficientChecks: readonly [number, number]
  readonly baseMultiplier: number
  readonly c2Multiplier: number
  readonly c6Icicle: boolean
}): CombatActionMetadata {
  const partId = "stellar-base-hit"
  const parameterId = "stellar-hit-normal-coefficient"
  const baseEvent = {
    at: 0, damagePartId: partId, snapshot: "hit", minimumSourceAscension: 1,
    specialReaction: stellarReaction, triggerCapability: stellarTrigger,
    sourceOnFieldHpRequirement: input.attackKind === "normal"
      ? { comparison: "above", threshold: 0.5 } as const
      : { comparison: "less_than", threshold: 0.6 } as const
  } as const
  const damageEvents: [CombatDamageEventTemplate, ...CombatDamageEventTemplate[]] = [
    { ...baseEvent, id: "stellar-hit", maximumSourceConstellation: 1,
      coefficientMultiplier: { kind: "fixed", multiplier: input.baseMultiplier } as const },
    { ...baseEvent, id: "stellar-hit-c2-before-a4", minimumSourceConstellation: 2, maximumSourceAscension: 3,
      coefficientMultiplier: { kind: "fixed", multiplier: input.baseMultiplier } as const },
    { ...baseEvent, id: "stellar-hit-c2-full-edicts", minimumSourceConstellation: 2, minimumSourceAscension: 4,
      coefficientMultiplier: { kind: "fixed", multiplier: input.c2Multiplier } as const },
    ...(input.c6Icicle ? [
      { ...baseEvent, id: "c6-stellar-icicle-before-a4", minimumSourceConstellation: 6, maximumSourceAscension: 3,
        coefficientMultiplier: { kind: "fixed", multiplier: input.baseMultiplier * 0.2 } as const },
      { ...baseEvent, id: "c6-stellar-icicle", minimumSourceConstellation: 6, minimumSourceAscension: 4,
        coefficientMultiplier: { kind: "fixed", multiplier: input.c2Multiplier * 0.2 } as const }
    ] : [])
  ]
  return {
    id: input.id, characterId: "Wriothesley", attackKind: input.attackKind, fieldPresence: "on_field", element: "cryo",
    damageKind: "direct", evaluator: "declared_direct", kind: "damage", talentSlot: "normal", status: "verified",
    damageParts: [{ id: partId, scalingTerms: [{
      coefficientParameterId: parameterId, stat: "attack",
      snapshotChecks: [
        { expectedCoefficient: input.coefficientChecks[0], talentLevel: 1 },
        { expectedCoefficient: input.coefficientChecks[1], talentLevel: 10 }
      ],
      ...(input.attackKind === "normal" ? {
        coefficientMultiplierParameterId: "chilling-penalty-normal-multiplier",
        coefficientMultiplierSnapshotChecks: [
          { expectedCoefficient: 1.431695, talentLevel: 1 }, { expectedCoefficient: 1.70312, talentLevel: 10 }
        ]
      } : {})
    }] }],
    parameterReferences: [
      { id: parameterId, groupId: "auto", parameterIndex: input.parameterIndex, source: "talent", talentSlot: "normal" },
      ...(input.attackKind === "normal" ? [{
        id: "chilling-penalty-normal-multiplier", groupId: "skill", parameterIndex: 0,
        source: "talent", talentSlot: "skill"
      } as const] : [])
    ],
    scenarioParameters: [{ id: "stored-elemental-applications", label: "极星辉域已储存元素附着次数（0–12次）",
      defaultValue: 0, minimumValue: 0, maximumValue: 12 }],
    timeline: { duration: 1, damageEvents }
  }
}

export const wriothesleyActions: readonly CombatActionMetadata[] = [
  {
    id: wriothesleyActionIds.normal, characterId: "Wriothesley", damageKind: "direct", element: "cryo",
    evaluator: "declared_direct", kind: "damage", scalingStat: "attack", status: "verified", talentSlot: "normal",
    damageParts: [{ id: "normal-attack-first-hit", coefficientParameterId: "normal-attack-first-hit-damage",
      snapshotChecks: [{ expectedCoefficient: 0.533596, talentLevel: 1 }, { expectedCoefficient: 1.054782, talentLevel: 10 }] }],
    parameterReferences: [{ id: "normal-attack-first-hit-damage", groupId: "auto", parameterIndex: 0,
      source: "talent", talentSlot: "normal" }]
  },
  {
    id: wriothesleyActionIds.burst, characterId: "Wriothesley", damageKind: "direct", fieldPresence: "on_field",
    element: "cryo", evaluator: "declared_direct", kind: "damage", scalingStat: "attack", status: "verified", talentSlot: "burst",
    damageParts: [{ id: "darkgold-wolfbite-single-hit", coefficientParameterId: "darkgold-wolfbite-single-hit-damage",
      snapshotChecks: [{ expectedCoefficient: 1.272, talentLevel: 1 }, { expectedCoefficient: 2.2896, talentLevel: 10 }] }],
    parameterReferences: [{ id: "darkgold-wolfbite-single-hit-damage", groupId: "burst", parameterIndex: 0,
      source: "talent", talentSlot: "burst" }]
  },
  ordinaryRebukeAction(wriothesleyActionIds.legacyC6Rebuke, "c6-rebuke-vaulting-fist-ready"),
  ordinaryRebukeAction(wriothesleyActionIds.ordinaryIcicle, "c6-rebuke-vaulting-fist-icicle-ready"),
  ordinaryRebukeAction(wriothesleyActionIds.rebuke),
  stellarAction({ id: wriothesleyActionIds.stellarThird, attackKind: "normal", parameterIndex: 2,
    coefficientChecks: [0.672228, 1.328822], baseMultiplier: 0.6, c2Multiplier: 0.9, c6Icicle: false }),
  stellarAction({ id: wriothesleyActionIds.stellarFifth, attackKind: "normal", parameterIndex: 5,
    coefficientChecks: [0.90742, 1.793738], baseMultiplier: 0.8, c2Multiplier: 1.2, c6Icicle: true }),
  stellarAction({ id: wriothesleyActionIds.stellarCharged, attackKind: "charged", parameterIndex: 6,
    coefficientChecks: [1.5296, 2.75328], baseMultiplier: 1, c2Multiplier: 1.5, c6Icicle: true })
]

const metricNames: readonly [string, string, number?][] = [
  [wriothesleyActionIds.burst, "黑金狼噬 / 单次主段命中（无反应）"],
  [wriothesleyActionIds.legacyC6Rebuke, "惩戒·凌跃拳 / C6强化重击本体（无反应）", 6],
  [wriothesleyActionIds.ordinaryIcicle, "予无罪者以念抚 / C6惩戒·凌跃拳追加冰锥（无反应）", 6],
  [wriothesleyActionIds.rebuke, "惩戒·凌跃拳 / 强化重击本体（C0生命<60%；C1起已准备，无反应）"],
  [wriothesleyActionIds.stellarThird, "辉映·星超导 / 强化普攻第三拳（生命>50%）"],
  [wriothesleyActionIds.stellarFifth, "辉映·星超导 / 强化普攻第五拳（生命>50%；C6含冰锥）"],
  [wriothesleyActionIds.stellarCharged, "辉映·星超导 / 天辉·凌跃拳（生命<60%；C6含冰锥）"]
]

export const wriothesleyMetrics: readonly CombatDamageMetricDefinition[] = metricNames.map(([id, label, minimumSourceConstellation]) => ({
  id, label, actionId: id, sourceActionId: id, characterId: "Wriothesley", kind: "damage", target: "enemy", status: "verified",
  ...(minimumSourceConstellation === undefined ? {} : { minimumSourceConstellation })
}))
