import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { odetteDamageActionIds } from "./ids.js"

const source = {
  sourcePath: "libs/gi/sheets/src/Characters/Odette/index.tsx",
  upstreamCommit: "98aafa1f135f086524b611c7d5b5bfb78d98bb6d",
  upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
} as const

/** Each independent event owns reviewed scaling evidence; a shared result never implies one talent category. */
export const reviewedMultiScalingEvidence = [
  {
    actionId: odetteDamageActionIds.codaStellarSuperconduct, damagePartId: "coda-final-hit", source,
    terms: [{
      coefficientParameterId: "coda-at-dawn-final-stellar-superconduct-damage", groupId: "skill", parameterIndex: 2,
      talentSlot: "skill", stat: "attack", symbol: "skill.stellarconduct_dmg",
      explanation: "Pinned skill[2] supplies the talent-scaled Coda ending, including cumulative C3; no Radiance still uses Stellar-Conduct.",
      snapshotChecks: [
        { talentLevel: 1, expectedCoefficient: 3.0576 }, { talentLevel: 10, expectedCoefficient: 5.50368 }
      ]
    }]
  },
  {
    actionId: odetteDamageActionIds.codaStellarSuperconduct, damagePartId: "c1-additional-hit", source,
    terms: [{
      explanation: "C1 constellation1[3] supplies a separate 300% Attack Stellar-Conduct hit, not Skill/Burst damage; prepared branch gates the whole event.",
      fixedCoefficient: 3, minimumSourceConstellation: 1, stat: "attack", symbol: "constellation1.stellarconduct_dmg"
    }]
  },
  {
    actionId: odetteDamageActionIds.codaStellarSwirl, damagePartId: "coda-final-hit", source,
    terms: [{
      coefficientParameterId: "coda-at-dawn-final-stellar-swirl-damage", groupId: "skill", parameterIndex: 3,
      talentSlot: "skill", stat: "attack", symbol: "skill.stellarswirl_dmg",
      explanation: "Pinned skill[3] supplies the talent-scaled Coda ending only when Stellar-Swirl Radiance is selected; Stellar-Conduct takes priority.",
      snapshotChecks: [
        { talentLevel: 1, expectedCoefficient: 4.5864 }, { talentLevel: 10, expectedCoefficient: 8.25552 }
      ]
    }]
  },
  {
    actionId: odetteDamageActionIds.codaStellarSwirl, damagePartId: "c1-additional-hit", source,
    terms: [{
      explanation: "C1 constellation1[4] supplies a separate 450% Attack Stellar-Swirl hit, not Skill/Burst damage; unavailable branches produce no event or external flat damage.",
      fixedCoefficient: 4.5, minimumSourceConstellation: 1, stat: "attack", symbol: "constellation1.stellarswirl_dmg"
    }]
  },
  {
    actionId: odetteDamageActionIds.c4CoordinatedStellarSuperconduct,
    damagePartId: `${odetteDamageActionIds.c4CoordinatedStellarSuperconduct}.coordinated-hit`, source,
    terms: [{
      explanation: "C4 constellation4[0] supplies an independent 66% Attack Stellar-Conduct coordinated hit; legal party Stellar damage, not Q or C4 recursion, prepares it.",
      fixedCoefficient: 0.66, minimumSourceConstellation: 4, stat: "attack", symbol: "constellation4.stellarconduct_dmg"
    }]
  },
  {
    actionId: odetteDamageActionIds.c4CoordinatedStellarSwirl,
    damagePartId: `${odetteDamageActionIds.c4CoordinatedStellarSwirl}.coordinated-hit`, source,
    terms: [{
      explanation: "C4 constellation4[1] supplies an independent 99% Attack Stellar-Swirl coordinated hit; not Skill/Burst damage, gated to the eligible Radiance branch.",
      fixedCoefficient: 0.99, minimumSourceConstellation: 4, stat: "attack", symbol: "constellation4.stellarswirl_dmg"
    }]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
