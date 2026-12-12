import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { sandroneActionIds, sandroneC6ClusterBeamActionIds } from "./preparation.js"

const source = {
  sourcePath: "src/data/ChineseSimplified/talents/sandrone.json",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
  upstreamRepository: "https://github.com/theBowja/genshin-db"
}

/** Own-base coefficients and A1 are reviewed separately from external post-reaction flat additions. */
export const reviewedMultiScalingEvidence: readonly ReviewedMultiScalingEvidenceRecord[] = [
  { actionId: sandroneActionIds.burst, damagePartId: "negative-temperature-beam-stellar-superconduct", source,
    terms: [
      { coefficientParameterId: "negative-temperature-beam-stellar-superconduct-damage",
        groupId: "burst", parameterIndex: 2, talentSlot: "burst", stat: "attack", symbol: "burst[2]",
        explanation: "One Negative-Temperature Beam Stellar-Superconduct hit; effective Q includes cumulative C5 and any eligible team talent bonuses.",
        snapshotChecks: [{ expectedCoefficient: 2.205333, talentLevel: 1 }, { expectedCoefficient: 3.9696, talentLevel: 10 }] },
      { coefficientParameterId: "negative-temperature-beam-stellar-superconduct-damage",
        groupId: "burst", parameterIndex: 2, talentSlot: "burst", stat: "attack", minimumSourceAscension: 1,
        coefficientMultiplierParameterId: "negative-temperature-beam-damage-increase-per-improved-tactics-stack",
        coefficientMultiplierScenarioParameterId: "improved-tactics-stacks",
        coefficientMultiplierSnapshotChecks: [{ expectedCoefficient: 0.1, talentLevel: 1 }],
        symbol: "burst[2] * passive1[1] * improved-tactics-stacks",
        explanation: "A1 adds 10% of the same effective Q coefficient per selected 0-10 stack after ascension one. The immutable passive1[1] group is [0.1], with only a level-one row; the passive ratio does not scale with Q level. This own-base term never scales external flat additions.",
        snapshotChecks: [{ expectedCoefficient: 2.205333, talentLevel: 1 }, { expectedCoefficient: 3.9696, talentLevel: 10 }] }
    ] },
  ...([
    [sandroneC6ClusterBeamActionIds.ordinary, "condensed-cluster-beam-ordinary", 1, 0],
    [sandroneC6ClusterBeamActionIds.stellarSuperconduct, "condensed-cluster-beam-stellar-superconduct", 0.8, 1],
    [sandroneC6ClusterBeamActionIds.stellarSwirl, "condensed-cluster-beam-stellar-swirl", 1.2, 3]
  ] as const).map(([actionId, damagePartId, fixedCoefficient, parameterIndex]): ReviewedMultiScalingEvidenceRecord => ({
    actionId, damagePartId, source: { ...source, sourcePath: "src/data/ChineseSimplified/constellations/sandrone.json" },
    terms: [{ stat: "attack", fixedCoefficient, symbol: `constellation6[${parameterIndex}] * ATK`,
      explanation: "Fixed independent C6 own coefficient, four identical hits per selected metric. The whole event requires C6 and the real party's matching Radiance branch, with Superconduct priority. Independent passive damage identity follows the fixed GO reference and user-approved interpretation, not an in-game category measurement; no E/charged bonus or talent-level scaling. External flat additions remain separate." }]
  }))
]
