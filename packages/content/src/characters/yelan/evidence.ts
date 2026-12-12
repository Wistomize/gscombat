import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Human-reviewed mappings for this character's multi-scaling damage parts. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "yelan.burst.exquisite_throw.single_wave",
    damagePartId: "exquisite-throw",
    source: {
      sourcePath: "src/data/ChineseSimplified/talents/yelan.json",
      upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
      upstreamRepository: "https://github.com/theBowja/genshin-db"
    },
    terms: [{ coefficientParameterId: "exquisite-throw-damage", groupId: "burst", parameterIndex: 1,
      talentSlot: "burst", stat: "hp", symbol: "burst.exquisiteThrow.dmg",
      explanation: "Each of the three regular dice arrows uses burst[1] and cumulative C3 talent levels; hitCount applies only to this event.",
      snapshotChecks: [{ expectedCoefficient: 0.04872, talentLevel: 1 }, { expectedCoefficient: 0.087696, talentLevel: 10 }]
    }]
  },
  {
    actionId: "yelan.burst.exquisite_throw.single_wave",
    damagePartId: "c2-additional-water-arrow",
    source: {
      sourcePath: "src/data/ChineseSimplified/constellations/yelan.json",
      upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
      upstreamRepository: "https://github.com/theBowja/genshin-db"
    },
    terms: [{ fixedCoefficient: 0.14, minimumSourceConstellation: 2, stat: "hp",
      symbol: "constellation2.additionalWaterArrow.dmg",
      explanation: "The approved ready wave adds exactly one 14% Max HP burst arrow; the 1.8s trigger interval is not a rotation or a three-arrow multiplier."
    }]
  },
  {
    actionId: "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs",
    damagePartId: "c6-strategic-reserve-breakthrough-barb",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Yelan/index.tsx",
      upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientMultiplierScenarioParameterId: "c6-strategic-reserve-damage-percent",
        coefficientParameterId: "breakthrough-barb-damage",
        minimumSourceConstellation: 6,
        explanation: "Each Strategic Reserve arrow uses auto[6] as its Max HP term and the bounded C6 scenario multiplier applies the documented 156% ratio.",
        groupId: "auto",
        parameterIndex: 6,
        snapshotChecks: [
          { expectedCoefficient: 0.11576, talentLevel: 1 },
          { expectedCoefficient: 0.208368, talentLevel: 10 }
        ],
        stat: "hp",
        symbol: "breakthroughBarb.dmg × c6StrategicReserve",
        talentSlot: "normal"
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
