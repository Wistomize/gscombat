import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** C6 is a fixed independent hit, not a coefficient from the Elemental Skill talent table. */
export const reviewedMultiScalingEvidence = [{
  actionId: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
  damagePartId: "c6-mini-cuilein-anbar",
  source: {
    sourcePath: "src/data/ChineseSimplified/constellations/collei.json",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
    upstreamRepository: "https://github.com/theBowja/genshin-db"
  },
  terms: [{
    explanation: "C6 Miniature Cuilein-Anbar deals an independent hit equal to 200% of Collei's ATK.",
    fixedCoefficient: 2,
    minimumSourceConstellation: 6,
    stat: "attack",
    symbol: "Collei.constellation.6.forestOfFallingArrows.miniCuileinAnbar"
  }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
