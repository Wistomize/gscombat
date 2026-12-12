import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Pinned wording and the approved independent, foreground burst-end snapshot. */
export const reviewedMultiScalingEvidence = [{
  actionId: "klee.constellation.4.sparkly_explosion",
  damagePartId: "sparkly-explosion",
  source: {
    sourcePath: "libs/gi/dm-localization/assets/locales/chs/char_Klee_gen.json",
    upstreamCommit: "98aafa1f135f086524b611c7d5b5bfb78d98bb6d",
    upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
  },
  terms: [{ fixedCoefficient: 5.55, stat: "attack", symbol: "constellation4.upgradedDescription.0",
    explanation: "固定升级原文为555%攻击力火元素爆炸。用户确认只计算本人前台Q自然结束的独立单段，非E/Q；100%前台增伤由正式效果另计，不混入基础倍率。" }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
