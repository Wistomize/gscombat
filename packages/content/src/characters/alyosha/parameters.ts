/** One pinned E parameter shared by the original buff and its C6 second stack. */
export const huntersPrecisionParameter = {
  reference: {
    groupId: "skill" as const,
    id: "hunters-precision-attack-increase",
    parameterIndex: 4,
    source: "talent" as const,
    talentSlot: "skill" as const
  },
  snapshotChecks: [
    { expectedValue: 0.1166, talentLevel: 1 },
    { expectedValue: 0.212, talentLevel: 10 },
    { expectedValue: 0.25016, talentLevel: 13 }
  ]
} as const
