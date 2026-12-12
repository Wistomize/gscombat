import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { detonation, discharge, overflow, overload } from "./actions.js"

const source = {
  sourcePath: "src/data/ChineseSimplified/talents/mitya.json",
  upstreamCommit: "8e5badd60b5d894284ccc927a56c9683529d2592",
  upstreamRepository: "https://github.com/theBowja/genshin-db"
} as const

/** 每枚信标的精通倍率。引爆数量及稳态 C6 都在事件上单独处理。 */
export const reviewedMultiScalingEvidence = [
  { actionId: overload, damagePartId: "beacon", source, terms: [{
    stat: "elementalMastery", coefficientParameterId: "beacon", talentSlot: "normal", groupId: "auto", parameterIndex: 9,
    symbol: "combat1.attributes.labels[8].param10", explanation: "过载重击消耗一枚信标的星超导，不含普通重击雷伤。",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 2.24 }, { talentLevel: 10, expectedCoefficient: 4.032 }]
  }] },
  { actionId: overflow, damagePartId: "beacon", source, terms: [{
    stat: "elementalMastery", coefficientParameterId: "beacon", talentSlot: "skill", groupId: "skill", parameterIndex: 3,
    symbol: "combat2.attributes.labels[3].param4", explanation: "稳态炉心在超过持有上限时消耗一枚信标。",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.8 }, { talentLevel: 10, expectedCoefficient: 1.44 }]
  }] },
  { actionId: detonation, damagePartId: "beacon", source, terms: [{
    stat: "elementalMastery", coefficientParameterId: "beacon", talentSlot: "skill", groupId: "skill", parameterIndex: 4,
    symbol: "combat2.attributes.labels[4].param5", explanation: "稳态结束引爆的每枚倍率；全部信标合计一次命中。",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.92 }, { talentLevel: 10, expectedCoefficient: 1.656 }]
  }] },
  { actionId: discharge, damagePartId: "beacon",
    source: { ...source, sourcePath: "src/data/ChineseSimplified/constellations/mitya.json" }, terms: [{
      stat: "elementalMastery", fixedCoefficient: 3, minimumSourceConstellation: 4,
      symbol: "c4.description", explanation: "累计消耗五枚后单独造成一次 300% 精通的星超导伤害。"
    }] }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
