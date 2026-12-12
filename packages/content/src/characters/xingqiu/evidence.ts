import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"

/** Both E hits multiply only their own talent coefficients by the automatically prepared C4 factor. */
export const reviewedMultiScalingEvidence = [
  "xingqiu.skill.fatal_rainscreen", "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize"
].flatMap(actionId => [
  { damagePartId: "first-hit", parameterIndex: 0, coefficientParameterId: "first-hit-multiplier",
    snapshotChecks: [{ expectedCoefficient: 1.68, talentLevel: 1 }, { expectedCoefficient: 3.024, talentLevel: 10 }] as const },
  { damagePartId: "second-hit", parameterIndex: 1, coefficientParameterId: "second-hit-multiplier",
    snapshotChecks: [{ expectedCoefficient: 1.912, talentLevel: 1 }, { expectedCoefficient: 3.4416, talentLevel: 10 }] as const }
].map(({ damagePartId, parameterIndex, coefficientParameterId, snapshotChecks }): ReviewedMultiScalingEvidenceRecord => ({
  actionId, damagePartId,
  source: { sourcePath: "src/data/ChineseSimplified/talents/xingqiu.json",
    upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf", upstreamRepository: "https://github.com/theBowja/genshin-db" },
  terms: [{ coefficientParameterId, coefficientMultiplierScenarioParameterId: "evilsoother-prepared",
    explanation: "E uses its cumulative skill talent level; prepared C4 multiplies this own coefficient by 1.5 before external base additions (KQM base-DMG-multiplier).",
    groupId: "skill", parameterIndex, snapshotChecks, stat: "attack", talentSlot: "skill",
    symbol: `skill[${parameterIndex}] × C4.preparedBaseMultiplier` }]
})))
