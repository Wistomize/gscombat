import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { vesnaTranspositionId } from "./transposition.js"

const source = {
  sourcePath: "libs/gi/sheets/src/Characters/Vesna/index.tsx",
  upstreamCommit: "f8912283ab92237ea349fe5aadd5019a3d4b1f41",
  upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
} as const

/** Reviewed C6 coefficients; event gates and the spirit-only multiplier stay in the owning action. */
export const reviewedMultiScalingEvidence = [
  { actionId: vesnaTranspositionId, damagePartId: "transposition", source,
    terms: [{ fixedCoefficient: 1.5, stat: "attack", symbol: "dm.constellation6.transposeDmg",
      explanation: "固定来源为150%攻击的独立风伤，不属于战技/爆发/普攻，也不获得整肃灵剑倍率。" }] },
  { actionId: vesnaTranspositionId, damagePartId: "spirit-blade", source,
    terms: [{ fixedCoefficient: 2, stat: "attack", symbol: "dm.constellation6.spiritDmg",
      explanation: "固定来源为200%攻击的独立灵剑；普通风伤和直接星扩散互斥。突破一整肃通过事件自身倍率乘1.6，不放大外部固定加值。" }] }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
