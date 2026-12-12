import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { skirkBurstActionId, skirkC1CrystalBladeActionId, skirkC6RetaliationActionId, skirkNormalActionId } from "./preparation.js"

const talentSource = {
  sourcePath: "src/data/ChineseSimplified/talents/skirk.json",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf",
  upstreamRepository: "https://github.com/theBowja/genshin-db"
}

/** Reviewed own-base terms; A4 scales the complete own coefficient, never external flat additions. */
export const reviewedMultiScalingEvidence: readonly ReviewedMultiScalingEvidenceRecord[] = [
  { actionId: skirkNormalActionId, damagePartId: "seven-phase-flash-normal-attack-fifth-hit", source: talentSource,
    terms: [{ coefficientParameterId: "seven-phase-flash-normal-attack-fifth-hit-damage", groupId: "skill", parameterIndex: 6,
      stat: "attack", talentSlot: "skill", symbol: "skill[6]",
      explanation: "Seven-Phase fifth hit reads effective E. Its A4 own multiplier is event-owned, not an ordinary damage bonus.",
      snapshotChecks: [{ expectedCoefficient: 1.966244, talentLevel: 1 }, { expectedCoefficient: 3.886761, talentLevel: 10 }] }] },
  { actionId: skirkBurstActionId, damagePartId: "havoc-ruin-slash", source: talentSource,
    terms: [
      { coefficientParameterId: "havoc-ruin-slash-damage", groupId: "burst", parameterIndex: 0,
        stat: "attack", talentSlot: "burst", symbol: "burst[0]",
        explanation: "One of the first five slashes, not all five or the final slash. Add excess resource before A4.",
        snapshotChecks: [{ expectedCoefficient: 1.2276, talentLevel: 1 }, { expectedCoefficient: 2.20968, talentLevel: 10 }] },
      { coefficientParameterId: "havoc-ruin-excess-subtlety", groupId: "burst", parameterIndex: 2,
        coefficientMultiplierScenarioParameterId: "prepared-burst-excess-subtlety", stat: "attack", talentSlot: "burst",
        symbol: "burst[2] * prepared excess", explanation: "Reviewed 12/22 point caps, or only 5 at C2 without rifts; excludes independent C6 damage.",
        snapshotChecks: [{ expectedCoefficient: 0.193233, talentLevel: 1 }, { expectedCoefficient: 0.34782, talentLevel: 10 }] }
    ] },
  ...([
    [skirkNormalActionId, "c6-coordinated-attack", 1.8],
    [skirkBurstActionId, "c6-coordinated-attack", 7.5],
    [skirkC1CrystalBladeActionId, "void-rift-crystal-blade", 5],
    [skirkC6RetaliationActionId, "damage-taken-retaliation", 1.8]
  ] as const).map(([actionId, damagePartId, fixedCoefficient]): ReviewedMultiScalingEvidenceRecord => ({
    actionId, damagePartId, source: { ...talentSource, sourcePath: "src/data/ChineseSimplified/constellations/skirk.json" },
    terms: [{ fixedCoefficient, stat: "attack", symbol: `${fixedCoefficient} * ATK`,
      explanation: "Fixed independent C1/C6 coefficient; the entire event requires its cumulative rank, A1 and reachable rifts. Only normal/burst coordinated hits receive their corresponding A4 own multiplier." }]
  }))
]
