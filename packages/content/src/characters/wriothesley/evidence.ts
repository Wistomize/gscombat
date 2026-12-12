import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

import { wriothesleyActionIds } from "./actions.js"

/** Pinned NA/E mappings; stellar conversion and each C6 icicle scale only the event's own base. */
export const reviewedMultiScalingEvidence: readonly ReviewedMultiScalingEvidenceRecord[] = [
  { actionId: wriothesleyActionIds.stellarThird, parameterIndex: 2, checks: [0.672228, 1.328822], enhancedNormal: true },
  { actionId: wriothesleyActionIds.stellarFifth, parameterIndex: 5, checks: [0.90742, 1.793738], enhancedNormal: true },
  { actionId: wriothesleyActionIds.stellarCharged, parameterIndex: 6, checks: [1.5296, 2.75328], enhancedNormal: false }
].map(({ actionId, parameterIndex, checks, enhancedNormal }): ReviewedMultiScalingEvidenceRecord => ({
  actionId, damagePartId: "stellar-base-hit",
  source: {
    sourcePath: "src/data/ChineseSimplified/talents/wriothesley.json",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
    upstreamRepository: "https://github.com/theBowja/genshin-db"
  },
  terms: [{
    coefficientParameterId: "stellar-hit-normal-coefficient", groupId: "auto", parameterIndex,
    snapshotChecks: [
      { expectedCoefficient: checks[0]!, talentLevel: 1 },
      { expectedCoefficient: checks[1]!, talentLevel: 10 }
    ],
    stat: "attack", talentSlot: "normal",
    symbol: enhancedNormal ? `auto[${parameterIndex}] × skill[0]` : "auto[6]",
    explanation: enhancedNormal
      ? "The enhanced third/fifth normal uses its own effective NA coefficient times the effective E multiplier. Stellar conversion and C6's 20% own-base factor belong to separate events, before external flat additions."
      : "Luster Vaulting Fist uses the effective charged-attack coefficient without the E normal multiplier. C2 conversion and C6's independent icicle are event factors, not multipliers on external flat additions.",
    ...(enhancedNormal ? {
      coefficientMultiplierParameterId: "chilling-penalty-normal-multiplier",
      coefficientMultiplierSnapshotChecks: [
        { expectedCoefficient: 1.431695, talentLevel: 1 },
        { expectedCoefficient: 1.70312, talentLevel: 10 }
      ] as const
    } : {})
  }]
}))
