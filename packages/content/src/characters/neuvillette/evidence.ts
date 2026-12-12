import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Pinned C6 text: each of the two torrents deals 10% maximum HP as charged damage. */
export const reviewedMultiScalingEvidence = [{
  actionId: "neuvillette.constellation.6.wrathful_recompense.three_droplets.six_waterfalls",
  damagePartId: "wrathful-recompense-waterfall",
  source: {
    sourcePath: "src/data/ChineseSimplified/constellations/neuvillette.json",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
    upstreamRepository: "https://github.com/theBowja/genshin-db"
  },
  terms: [{
    stat: "hp", fixedCoefficient: 0.1, symbol: "c6.description",
    explanation: "C6 produces two separate 10% maximum-HP torrents per trigger; each is charged damage. "
      + "The event gates enforce C6 and apply the actual A1 stack multiplier separately; C3 does not increase this fixed coefficient."
  }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
