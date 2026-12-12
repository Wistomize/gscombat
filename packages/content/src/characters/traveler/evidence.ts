import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Cryo Q uses one spear plus its consumed-stack addition per independent hit, not the energy-cost row. */
export const reviewedMultiScalingEvidence = [{
  actionId: "traveler.cryo.burst.ice_forged_edge.full_cold_radiance.stellar_superconduct",
  damagePartId: "ice-spear",
  source: {
    sourcePath: "src/data/ChineseSimplified/talents/travelercryo.json",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
    upstreamRepository: "https://github.com/theBowja/genshin-db"
  },
  terms: [{
    coefficientParameterId: "stellar-superconduct-spear-hit-damage", groupId: "burst", parameterIndex: 7,
    talentSlot: "burst", stat: "attack", symbol: "combat3.attributes.labels.param8",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.36754 }, { talentLevel: 10, expectedCoefficient: 0.661572 }],
    explanation: "原文星超导投矛单段为param8，对应自有SQLite burst[7]；男女表一致。按用户批准将3/5次放在独立事件，不乘进本段倍率。"
  }, {
    coefficientParameterId: "stellar-superconduct-cold-radiance-damage-increase", groupId: "burst", parameterIndex: 8,
    coefficientMultiplierScenarioParameterId: "cold-radiance-stacks", talentSlot: "burst", stat: "attack",
    symbol: "combat3.attributes.labels.param9",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.018377 }, { talentLevel: 10, expectedCoefficient: 0.033079 }],
    explanation: "原文星超导寒辉提升为param9，对应自有SQLite burst[8]；每次命中加上有效Q系数乘本次0～8层输入，不改C6此前满层准备。"
  }]
}] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
