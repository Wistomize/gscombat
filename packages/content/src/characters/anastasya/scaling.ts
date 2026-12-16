import type { CombatTalentParameterReference } from "../../combat/types.js"

// 14932 / 14939: one-based raw slots, not the damage category of the hit.
const checks: Record<"skill" | "burst", Record<number, readonly [number, number]>> = {
  skill: {
    3: [0.64, 1.152],
    4: [0.336, 0.6048],
    5: [0.504, 0.9072],
    6: [0.626984, 1.128571],
    7: [0.328488, 0.591278],
    8: [0.797496, 1.435493],
    9: [0.294176, 0.529517],
    10: [0.354328, 0.63779],
    11: [0.433362, 0.780051],
    12: [0.650042, 1.170076],
    13: [0.454093, 0.817367],
    14: [0.681139, 1.226051],
    15: [0.551219, 0.992195],
    16: [0.826829, 1.488292],
    17: [0.630021, 1.134038],
    18: [0.945032, 1.701058],
    19: [0.768709, 1.383677],
    20: [1.153064, 2.075515]
  },
  burst: {
    3: [0.112, 0.2016],
    4: [0.168, 0.3024],
    5: [2.226667, 4.008],
    6: [3.34, 6.012],
    7: [3.117333, 5.6112],
    8: [4.676, 8.4168],
    9: [0.2672, 0.48096],
    10: [0.668, 1.2024],
    11: [1.002, 1.8036],
    12: [1.113333, 2.004],
    13: [1.67, 3.006],
    14: [1.558667, 2.8056],
    15: [2.338, 4.2084]
  }
}

export function scaling(slot: "skill" | "burst", index: number) {
  const id = slot + "-" + index
  const [one, ten] = checks[slot][index]!
  const reference: CombatTalentParameterReference = {
    id, groupId: slot, source: "talent", talentSlot: slot, parameterIndex: index - 1
  }
  return { reference, part: { id, coefficientParameterId: id, snapshotChecks: [
    { talentLevel: 1, expectedCoefficient: one }, { talentLevel: 10, expectedCoefficient: ten }
  ] } }
}
