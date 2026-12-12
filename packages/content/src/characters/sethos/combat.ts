import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { sethosConstellationProjection, sethosConstellations } from "./constellations.js"
import { sethosDefinition } from "./definition.js"

export const sethosCombatCoverage: CharacterCombatCoverage = {
  constellations: sethosConstellations,
  capabilities: [
    { id: "sethos.kit.aimed-shot-energy-spend", label: "黑鸢的谜喻 · 瞄准加速可分别支付元素能量", kind: "energy_spend",
      energySpend: { withinSeconds: 18, count: 2 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false, minimumSourceAscension: 1 },
    { id: "sethos.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 2 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("sethos", 2),
    ...declareWeaponHitCapabilities(sethosDefinition),
    declareHitCapability("sethos.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Sethos",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ancient-rite-the-thundering-sand-skill-damage",
          id: "ancient-rite-the-thundering-sand-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.156, talentLevel: 1 },
            { expectedCoefficient: 2.0808, talentLevel: 10 }
          ]
        }
      ],
      element: sethosDefinition.element,
      evaluator: "declared_direct",
      id: "sethos.skill.ancient_rite_the_thundering_sand.skill_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "ancient-rite-the-thundering-sand-skill-damage",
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
      attackKind: "charged",
      characterId: "Sethos",
      damageKind: "direct",
      damageParts: [
        {
          id: "shadowpiercing-shot",
          scalingTerms: [
            {
              coefficientParameterId: "shadowpiercing-shot-attack-scaling",
              snapshotChecks: [
                { expectedCoefficient: 1.4, talentLevel: 1 },
                { expectedCoefficient: 2.52, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "shadowpiercing-shot-elemental-mastery-scaling",
              snapshotChecks: [
                { expectedCoefficient: 1.3456, talentLevel: 1 },
                { expectedCoefficient: 2.42208, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            },
            {
              coefficientParameterId: "scorching-sandshade-elemental-mastery-flat-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 7, talentLevel: 1 }],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: sethosDefinition.element,
      evaluator: "declared_direct",
      id: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
      aimedArrowDamagePartIds: ["shadowpiercing-shot"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "shadowpiercing-shot-attack-scaling",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "shadowpiercing-shot-elemental-mastery-scaling",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "passive2",
          id: "scorching-sandshade-elemental-mastery-flat-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: sethosConstellationProjection.actionEffects,
  characterId: "Sethos",
  metrics: [
    {
      actionId: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
      characterId: "Sethos",
      id: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
      kind: "damage",
      label: "王家苇箭术 / 贯影箭单次伤害（无反应）",
      sourceActionId: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "贯影箭按有效普攻等级计算攻击与精通两项倍率，突破四且热砂炫影额度已准备时，同段基础另加700%最终精通（passive2[1]，不把15秒刷新间隔误作倍率）。C1只给贯影箭命中15%暴击；C2突破一可连续扣能、或本人E可触发列明反应时自动两层30%雷伤，否则已准备Q一层15%，不由旧手选覆盖。C4复用敌人数，至少两名时默认此前已穿透，全队前后台获得80精通；不把本次伤害乘敌人数。C3普攻／C5爆发加级累计；C6回能、蓄力时间及完整循环不折算单箭伤害。",
  label: sethosDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: sethosConstellationProjection.talentLevelConstellationBonuses
}
