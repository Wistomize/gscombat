import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Human-reviewed mappings for this character's multi-scaling damage parts. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
    damagePartId: "shadowpiercing-shot",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Sethos/index.tsx",
      upstreamCommit: "98aafa1f135f086524b611c7d5b5bfb78d98bb6d",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "shadowpiercing-shot-attack-scaling",
        explanation: "The pinned splitScaleDmgNode maps auto[6] shadowAtk into the Attack term of one Shadowpiercing Shot.",
        groupId: "auto",
        parameterIndex: 6,
        snapshotChecks: [
          { expectedCoefficient: 1.4, talentLevel: 1 },
          { expectedCoefficient: 2.52, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "shadowAtk",
        talentSlot: "normal"
      },
      {
        coefficientParameterId: "shadowpiercing-shot-elemental-mastery-scaling",
        explanation: "The same pinned splitScaleDmgNode maps auto[7] shadowEm into the Elemental Mastery term of the same Shadowpiercing Shot.",
        groupId: "auto",
        parameterIndex: 7,
        snapshotChecks: [
          { expectedCoefficient: 1.3456, talentLevel: 1 },
          { expectedCoefficient: 2.42208, talentLevel: 10 }
        ],
        stat: "elementalMastery",
        symbol: "shadowEm",
        talentSlot: "normal"
      },
      {
        coefficientParameterId: "scorching-sandshade-elemental-mastery-flat-ratio",
        explanation: "At ascension 4+, prepared Sandshade adds passive2[1] times final EM to this same charged hit before ordinary multipliers; passive2[0] is its cooldown.",
        groupId: "passive2",
        minimumSourceAscension: 4,
        parameterIndex: 1,
        snapshotChecks: [{ expectedCoefficient: 7, talentLevel: 1 }],
        stat: "elementalMastery",
        symbol: "a4Sandshade_shadow_dmgInc",
        talentSlot: "passive"
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
