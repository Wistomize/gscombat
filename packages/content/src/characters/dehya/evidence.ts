import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Human-reviewed mappings for this character's multi-scaling damage parts. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "dehya.skill.molten_inferno.fiery_sanctum.coordinated_attack",
    damagePartId: "fiery-sanctum",
    source: {
      sourcePath: "src/data/ChineseSimplified/talents/dehya.json",
      upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
      upstreamRepository: "https://github.com/theBowja/genshin-db"
    },
    terms: [
      {
        coefficientParameterId: "fiery-sanctum-attack",
        explanation: "The pinned Fiery Sanctum label binds its ATK term to skill parameter 3 (zero-based index 2).",
        groupId: "skill", parameterIndex: 2, stat: "attack", symbol: "param3", talentSlot: "skill",
        snapshotChecks: [
          { expectedCoefficient: 0.602, talentLevel: 1 },
          { expectedCoefficient: 1.0836, talentLevel: 10 }
        ]
      },
      {
        coefficientParameterId: "fiery-sanctum-hp",
        explanation: "The same pinned Fiery Sanctum label binds its HP term to skill parameter 4 (zero-based index 3).",
        groupId: "skill", parameterIndex: 3, stat: "hp", symbol: "param4", talentSlot: "skill",
        snapshotChecks: [
          { expectedCoefficient: 0.01032, talentLevel: 1 },
          { expectedCoefficient: 0.018576, talentLevel: 10 }
        ]
      }
    ]
  },
  {
    actionId: "dehya.burst.flame_manes_fist",
    damagePartId: "flame-manes-fist",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Dehya/index.tsx",
      upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "flame-manes-fist-attack",
        explanation: "The pinned sheet binds burst[0] to fistDmgAtk and passes it as the first Flame-Mane's Fist term.",
        groupId: "burst",
        parameterIndex: 0,
        snapshotChecks: [
          { expectedCoefficient: 0.987, talentLevel: 1 },
          { expectedCoefficient: 1.7766, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "fistDmgAtk",
        talentSlot: "burst"
      },
      {
        coefficientParameterId: "flame-manes-fist-hp",
        explanation: "The pinned sheet binds burst[1] to fistDmgHp and passes it as the second Flame-Mane's Fist term.",
        groupId: "burst",
        parameterIndex: 1,
        snapshotChecks: [
          { expectedCoefficient: 0.01692, talentLevel: 1 },
          { expectedCoefficient: 0.030456, talentLevel: 10 }
        ],
        stat: "hp",
        symbol: "fistDmgHp",
        talentSlot: "burst"
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
