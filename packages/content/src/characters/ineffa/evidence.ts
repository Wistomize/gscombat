import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

const source = {
  sourcePath: "src/data/ChineseSimplified/constellations/ineffa.json",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
  upstreamRepository: "https://github.com/theBowja/genshin-db"
} as const

/** Independently triggered lunar hits use fixed coefficients from the pinned constellation text. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "ineffa.constellation.2.punishment_edict.lunar_charged",
    damagePartId: "punishment-edict-lunar-charged",
    source,
    terms: [{
      explanation: "C2 Punishment Edict is a separate Lunar-Charged hit equal to 300% of Ineffa's ATK.",
      fixedCoefficient: 3,
      minimumSourceConstellation: 2,
      stat: "attack",
      symbol: "Ineffa.constellation.2.punishmentEdict.lunarCharged"
    }]
  },
  {
    actionId: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
    damagePartId: "a-dawning-morn-for-you-lunar-charged",
    source,
    terms: [{
      explanation: "C6 adds a separate Lunar-Charged hit equal to 135% of Ineffa's ATK, not a multiplier of the A1 hit.",
      fixedCoefficient: 1.35,
      minimumSourceConstellation: 6,
      stat: "attack",
      symbol: "Ineffa.constellation.6.aDawningMornForYou.lunarCharged"
    }]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
