import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { fischlC6CoordinatedActionId } from "./constellations.js"

/** Pins the independent C6 coefficient; Oz's levelled periodic bolt remains a different hit. */
export const reviewedMultiScalingEvidence = [{
  actionId: fischlC6CoordinatedActionId,
  damagePartId: "c6-evernight-raven-coordinated-shot",
  source: {
    upstreamRepository: "https://github.com/theBowja/genshin-db",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
    sourcePath: "src/data/ChineseSimplified/constellations/fischl.json"
  },
  terms: [{
    fixedCoefficient: 0.3,
    stat: "attack",
    symbol: "c6EvernightRavenCoordinatedShot",
    explanation: "永夜之禽原文为固定30%菲谢尔攻击力雷伤，不随E等级增加。按KQM机制证据归为战技伤害并沿用奥兹快照；C6门槛下只计算真实前台普攻触发的一发，不合并定时雷弹、不推演攻击频率。"
  }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
