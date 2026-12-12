import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { clorindeC6PursuitActionId, clorindeNightVigilActionId, clorindePactActionId } from "./constellations.js"

const source = { upstreamRepository: "https://github.com/theBowja/genshin-db",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf", sourcePath: "src/data/ChineseSimplified/constellations/clorinde.json" }

/** Records fixed constellation coefficients separately from the levelled Night Vigil shot. */
export const reviewedMultiScalingEvidence = [
  { actionId: clorindeNightVigilActionId, damagePartId: "night-vigil-normal-attack",
    source: { ...source, sourcePath: "src/data/ChineseSimplified/talents/clorinde.json" },
    terms: [{ coefficientParameterId: "night-vigil-normal-attack-damage", groupId: "skill", parameterIndex: 1,
      talentSlot: "skill", stat: "attack", symbol: "swiftHuntEnhanced",
      explanation: "原文驰猎伤害param1/param2的第二档：生命之契不足100%的强化穿透射击。读取skill[1]的有效E等级，但属于普攻伤害；C1固定追加段不乘E倍率。",
      snapshotChecks: [{ expectedCoefficient: 0.38786, talentLevel: 1 }, { expectedCoefficient: 0.7667, talentLevel: 10 }] }] },
  { actionId: clorindePactActionId, damagePartId: "impale-the-night-pact",
    source: { ...source, sourcePath: "src/data/ChineseSimplified/talents/clorinde.json" },
    terms: [{ coefficientParameterId: "impale-the-night-pact-damage", groupId: "skill", parameterIndex: 6,
      talentSlot: "skill", stat: "attack", symbol: "impaleTheNightPact",
      explanation: "原文贯夜伤害最高档为param7×3：生命之契至少100%的贯夜·契令。skill[6]是每段倍率，时间线声明三次独立普攻命中，各次分别叠加基础加值，不仅将本体倍率乘3。",
      snapshotChecks: [{ expectedCoefficient: 0.25112, talentLevel: 1 }, { expectedCoefficient: 0.4964, talentLevel: 10 }] }] },
  { actionId: clorindeNightVigilActionId, damagePartId: "c1-nightvigil-shade", source,
    terms: [{ fixedCoefficient: 0.3, stat: "attack", symbol: "c1NightvigilShade",
      explanation: "C1原文每次协同为30%攻击雷普攻伤害，事件层门槛C1并生成两次独立命中；不随天赋等级提高，外部基础加值各自结算。" }] },
  { actionId: clorindePactActionId, damagePartId: "c1-nightvigil-shade", source,
    terms: [{ fixedCoefficient: 0.3, stat: "attack", symbol: "c1NightvigilShade",
      explanation: "贯夜·契令属于雷普攻，用户确认冷却已就绪时合计一次C1触发的两次30%攻击协同；不随E升级，也不按三次本体命中重复生成。" }] },
  { actionId: clorindeC6PursuitActionId, damagePartId: "c6-glimbright-shade", source,
    terms: [{ fixedCoefficient: 2, stat: "attack", symbol: "c6GlimbrightShade",
      explanation: "C6原文追击为固定200%攻击雷普攻伤害；单次贯夜·契令触发已准备，事件与指标均有C6门槛，不乘循环六次。" }] }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
