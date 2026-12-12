import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Reviewed fixed coefficient and damage category for Lohen's independent C2 blade. */
export const reviewedMultiScalingEvidence = [{
  actionId: "lohen.constellation.2.blade.single_hit",
  damagePartId: "blade",
  source: {
    sourcePath: "libs/gi/sheets/src/Characters/Lohen/index.tsx",
    upstreamCommit: "f8912283ab92237ea349fe5aadd5019a3d4b1f41",
    upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
  },
  terms: [{ fixedCoefficient: 5, stat: "attack", symbol: "dm.constellation2.dmg",
    explanation: "The pinned sheet uses a 500% ATK independent Cryo custom damage node, not skill or burst damage. The owning event requires C2 and the source on field; Will and C6's E/Q critical damage do not apply." }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
