import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kaeyaConstellationProjection, kaeyaConstellations } from "./constellations.js"
import { kaeyaDefinition } from "./definition.js"

export const kaeyaCombatCoverage: CharacterCombatCoverage = {
  constellations: kaeyaConstellations,
  capabilities: [
    { id: "kaeya.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "kaeya.kit.weapon-healing-qualification", label: "冷血之剑战技命中自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false, minimumSourceAscension: 1 },
    declareSkillCastCapability("kaeya", 1),
    ...declareWeaponHitCapabilities(kaeyaDefinition),
    declareHitCapability("kaeya.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Kaeya",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "frostgnaw-damage",
          id: "frostgnaw",
          snapshotChecks: [
            { expectedCoefficient: 1.912, talentLevel: 1 },
            { expectedCoefficient: 3.4416, talentLevel: 10 }
          ]
        }
      ],
      element: kaeyaDefinition.element,
      evaluator: "declared_direct",
      id: "kaeya.skill.frostgnaw",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "frostgnaw-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      attackKind: "normal",
      characterId: "Kaeya",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.5375, talentLevel: 1 },
            { expectedCoefficient: 1.0625, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "kaeya.normal.auto.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Kaeya",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "glacial-waltz-icicle-damage",
          id: "c6-additional-glacial-waltz-icicle",
          snapshotChecks: [
            { expectedCoefficient: 0.776, talentLevel: 1 },
            { expectedCoefficient: 1.3968, talentLevel: 10 }
          ]
        }
      ],
      element: kaeyaDefinition.element,
      evaluator: "declared_direct",
      id: "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle",
      preparationAtSnapshot: { energyNotFull: false },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "glacial-waltz-icicle-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-additional-icicle-count",
          label: "C6 轮旋的冰凌：元素爆发额外冰棱数量",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-additional-icicle-count",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-additional-glacial-waltz-icicle",
            id: "c6-additional-glacial-waltz-icicle",
            snapshot: "cast"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: kaeyaConstellationProjection.actionEffects,
  characterId: "Kaeya",
  metrics: [
    {
      actionId: "kaeya.skill.frostgnaw",
      characterId: "Kaeya",
      id: "kaeya.skill.frostgnaw.single_hit",
      kind: "damage",
      label: "霜袭 / 单次伤害（无反应）",
      sourceActionId: "kaeya.skill.frostgnaw",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle",
      characterId: "Kaeya",
      id: "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "轮旋的冰凌 / 元素爆发额外冰棱单次命中",
      sourceActionId: "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "霜袭按固定数据skill[0]计算单次冰伤；普通首段保持未附魔物伤，C3/C5累计提高E/Q等级。C1保留目标已有冰附着的手选，仅给本人普攻/重击15%命中暴击，不进入可分享面板。C6额外冰棱保持独立单次指标，仅C6可选，低命座请求拒绝，不将额外冰棱或持续时间合成循环。用户确认不新增A1冷血之剑自疗及C4低血救急盾指标，二者明确未计入；已有自疗能力仍可用于装备触发资格。C2时长、C6返还能量和A4冻敌产球不折算成单次伤害。",
  label: kaeyaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kaeyaConstellationProjection.talentLevelConstellationBonuses
}
