import type { ReviewedMultiScalingEvidenceRecord } from "../evidence.js"
import { chioriCoordinatedActionId, chioriKinuActionId } from "./actions.js"

const talentSource = { upstreamRepository: "https://github.com/theBowja/genshin-db",
  upstreamCommit: "49a6544a6c6ae36089cb42fa591fc46f01de8bcf", sourcePath: "src/data/ChineseSimplified/talents/chiori.json" }

/** Human-reviewed mappings for this character's multi-scaling damage parts. */
export const reviewedMultiScalingEvidence = [
  { actionId: chioriCoordinatedActionId, damagePartId: "coordinated-upward-sweep", source: talentSource,
    terms: [
      { coefficientParameterId: "upward-sweep-attack", groupId: "skill", parameterIndex: 4,
        talentSlot: "skill", stat: "attack", symbol: "upwardSweepAtk",
        explanation: "量体裁衣协同攻击为羽袖一触上挑攻击的100%，不是袖攻击。skill[4]为上挑攻击项，依有效E等级取值。",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.4928 }, { talentLevel: 10, expectedCoefficient: 2.68704 }] },
      { coefficientParameterId: "upward-sweep-defense", groupId: "skill", parameterIndex: 5,
        talentSlot: "skill", stat: "defense", symbol: "upwardSweepDef",
        explanation: "同一上挑倍率的防御项skill[5]，与攻击项相加后统一普通伤害乘区。",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.866 }, { talentLevel: 10, expectedCoefficient: 3.3588 }] }
    ] },
  { actionId: chioriKinuActionId, damagePartId: "kinu", source: talentSource,
    terms: [
      { coefficientParameterId: "tamoto-attack", groupId: "skill", parameterIndex: 0,
        talentSlot: "skill", stat: "attack", symbol: "kinuTamotoAtk",
        explanation: "C2/C4绢按单只袖的170%伤害；此项为袖的原攻击倍率，事件层仅将自身两项系数乘1.7，不放大外部固定加值。",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.8208 }, { talentLevel: 10, expectedCoefficient: 1.47744 }] },
      { coefficientParameterId: "tamoto-defense", groupId: "skill", parameterIndex: 1,
        talentSlot: "skill", stat: "defense", symbol: "kinuTamotoDef",
        explanation: "此项为袖原防御倍率，和攻击项一同在事件层乘1.7，仍属于战技伤害；不是上挑防御倍率。",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.026 }, { talentLevel: 10, expectedCoefficient: 1.8468 }] }
    ] },
  {
    actionId: "chiori.skill.fluttering_hasode.tamoto_attack",
    damagePartId: "tamoto-attack",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Chiori/index.tsx",
      upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "tamoto-attack-attack-ratio",
        explanation: "The pinned sheet passes skill[0] as the attack term of turretDmg.",
        groupId: "skill",
        parameterIndex: 0,
        snapshotChecks: [
          { expectedCoefficient: 0.8208, talentLevel: 1 },
          { expectedCoefficient: 1.47744, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "turretDmg_atk",
        talentSlot: "skill"
      },
      {
        coefficientParameterId: "tamoto-attack-defense-ratio",
        explanation: "The pinned sheet passes skill[1] as the defense term of turretDmg.",
        groupId: "skill",
        parameterIndex: 1,
        snapshotChecks: [
          { expectedCoefficient: 1.026, talentLevel: 1 },
          { expectedCoefficient: 1.8468, talentLevel: 10 }
        ],
        stat: "defense",
        symbol: "turretDmg_def",
        talentSlot: "skill"
      }
    ]
  },
  {
    actionId: "chiori.burst.hiyoku_twin_blades",
    damagePartId: "hiyoku-twin-blades",
    source: {
      sourcePath: "libs/gi/sheets/src/Characters/Chiori/index.tsx",
      upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
      upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
    },
    terms: [
      {
        coefficientParameterId: "hiyoku-twin-blades-attack-ratio",
        explanation: "The pinned sheet passes burst[0] as the attack term of bloomDmg.",
        groupId: "burst",
        parameterIndex: 0,
        snapshotChecks: [
          { expectedCoefficient: 2.5632, talentLevel: 1 },
          { expectedCoefficient: 4.61376, talentLevel: 10 }
        ],
        stat: "attack",
        symbol: "bloomDmg_atk",
        talentSlot: "burst"
      },
      {
        coefficientParameterId: "hiyoku-twin-blades-defense-ratio",
        explanation: "The pinned sheet passes burst[1] as the defense term of bloomDmg.",
        groupId: "burst",
        parameterIndex: 1,
        snapshotChecks: [
          { expectedCoefficient: 3.204, talentLevel: 1 },
          { expectedCoefficient: 5.7672, talentLevel: 10 }
        ],
        stat: "defense",
        symbol: "bloomDmg_def",
        talentSlot: "burst"
      }
    ]
  }
] as const satisfies readonly ReviewedMultiScalingEvidenceRecord[]
