import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Reviewed source and unlock gate for Ororon's Hypersense damage term. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
    damagePartId: "super-sensory-thunderbolt",
    source: {
      sourcePath: "src/data/ChineseSimplified/talents/ororon.json",
      upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
      upstreamRepository: "https://github.com/theBowja/genshin-db"
    },
    terms: [{
      coefficientParameterId: "nightshade-synesthesia-super-sensory-thunderbolt-damage",
      explanation: "Nightshade Synesthesia unlocks at ascension one and deals 160% Attack per prepared Hypersense hit. The fixed SQLite maps this coefficient to passive1[1]; it is passive Electro direct damage, not Lunar-Charged or burst damage.",
      groupId: "passive1",
      minimumSourceAscension: 1,
      parameterIndex: 1,
      snapshotChecks: [{ expectedCoefficient: 1.6, talentLevel: 1 }],
      stat: "attack",
      symbol: "passive1.hypersense.dmg",
      talentSlot: "passive"
    }]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
