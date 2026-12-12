import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Human-reviewed mappings for this character's multi-scaling damage parts. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: "varesa.normal.fiery_passion.high_plunge.follow_up_strike",
    damagePartId: "fiery-passion-high-plunge-with-follow-up-strike",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Varesa/index.tsx",
      upstreamCommit: "f8912283ab92237ea349fe5aadd5019a3d4b1f41",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "fiery-passion-high-plunge-impact-damage",
        explanation: "The pinned fphigh node uses auto[15] dm.fp.plunging.high as the Fiery Passion High Plunge Attack term.",
        groupId: "auto",
        parameterIndex: 15,
        snapshotChecks: [
          { expectedCoefficient: 2.794334, talentLevel: 1 },
          { expectedCoefficient: 5.523683, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "dm.fp.plunging.high",
        talentSlot: "normal"
      },
      {
        coefficientParameterId: "rainbow-upon-the-burning-mountain-fiery-passion-impact-bonus",
        minimumSourceAscension: 1,
        explanation: "The pinned fpPlungingAddl pre-multiplier maps passive1[1] fpImpact_dmgInc into the same plunge impact's Attack term.",
        groupId: "passive1",
        parameterIndex: 1,
        snapshotChecks: [{ expectedCoefficient: 1.8, talentLevel: 1 }],
        stat: "attack",
        symbol: "dm.passive1.fpImpact_dmgInc",
        talentSlot: "passive"
      }
    ]
  },
  {
    actionId: "varesa.burst.guardian_of_the_sacred_mountain.apex_drive.volcano",
    damagePartId: "apex-drive-volcano-impact",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Varesa/index.tsx",
      upstreamCommit: "f8912283ab92237ea349fe5aadd5019a3d4b1f41",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "apex-drive-volcano-damage", groupId: "burst", parameterIndex: 4,
        talentSlot: "burst", stat: "attack", symbol: "dm.burst.volcanoDmg",
        explanation: "The pinned q.volcano uses burst.volcanoDmg with plunging_impact identity and explicit burst talent scaling.",
        snapshotChecks: [{ expectedCoefficient: 4.0264, talentLevel: 1 }, { expectedCoefficient: 7.24752, talentLevel: 10 }]
      },
      {
        coefficientParameterId: "c1-volcano-rainbow-plunge", groupId: "passive1", parameterIndex: 1,
        talentSlot: "passive", stat: "attack", symbol: "a1Rainbow_fpImpact_dmgInc",
        minimumSourceAscension: 1, minimumSourceConstellation: 1,
        explanation: "q.volcano gates the same-hit Rainbow Plunge addend with C1 and A1; it does not reuse the already consumed C0 follow-up or add a separate hit.",
        snapshotChecks: [{ expectedCoefficient: 1.8, talentLevel: 1 }]
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
