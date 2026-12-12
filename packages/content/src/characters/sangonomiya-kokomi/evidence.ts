import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Human-reviewed mappings for Kokomi's Burst-state Normal Attack damage terms. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
    damagePartId: "ceremonial-garment-final-normal-hit",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/SangonomiyaKokomi/index.tsx",
      upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "normal-attack-final-hit-damage",
        explanation: "The pinned sheet maps auto[2] to the third and final Normal Attack's Attack term.",
        groupId: "auto",
        parameterIndex: 2,
        snapshotChecks: [
          { expectedCoefficient: 0.943056, talentLevel: 1 },
          { expectedCoefficient: 1.697501, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "dm.normal.hitArr[2]",
        talentSlot: "normal"
      },
      {
        coefficientParameterId: "ceremonial-garment-normal-attack-hp-damage-bonus",
        explanation: "The pinned sheet maps burst[3] to the Burst-state Normal Attack max-HP damage term.",
        groupId: "burst",
        parameterIndex: 3,
        snapshotChecks: [
          { expectedCoefficient: 0.0484, talentLevel: 1 },
          { expectedCoefficient: 0.08712, talentLevel: 10 }
        ],
        stat: "hp",
        symbol: "dm.burst.nBonus_",
        talentSlot: "burst"
      },
      {
        coefficientMultiplierStat: "healingBonus",
        explanation:
          "At ascension 4+, the pinned Song of Pearls expression adds 15% of Kokomi's outgoing Healing Bonus " +
          "to the same max-HP coefficient.",
        fixedCoefficient: 0.15,
        minimumSourceAscension: 4,
        stat: "hp",
        symbol: "dm.p2.heal_ratio_ * input.premod.heal_"
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
