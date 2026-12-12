import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

const source = {
  sourcePath: "src/data/ChineseSimplified/constellations/lauma.json",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
  upstreamRepository: "https://github.com/theBowja/genshin-db"
} as const

/** Fixed C6 Elemental Mastery terms reviewed from the pinned constellation text. */
export const reviewedMultiScalingEvidence = [
  {
    actionId:
      "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.frostgrove_sanctuary.lunar_bloom",
    damagePartId: "frostgrove-sanctuary-c6-lunar-bloom",
    source,
    terms: [{
      explanation: "C6 defines the Frostgrove Sanctuary extra Lunar-Bloom hit as 185% of Lauma's Elemental Mastery.",
      fixedCoefficient: 1.85,
      minimumSourceConstellation: 6,
      stat: "elementalMastery",
      symbol: "Lauma.constellation.6.frostgroveSanctuary.lunarBloom"
    }]
  },
  {
    actionId:
      "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.normal_attack_conversion.lunar_bloom",
    damagePartId: "pale-hymn-c6-normal-conversion-lunar-bloom",
    source,
    terms: [{
      explanation: "C6 converts the selected Normal Attack into Lunar-Bloom damage equal to 150% of Lauma's Elemental Mastery.",
      fixedCoefficient: 1.5,
      minimumSourceConstellation: 6,
      stat: "elementalMastery",
      symbol: "Lauma.constellation.6.paleHymn.normalAttackConversion"
    }]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
