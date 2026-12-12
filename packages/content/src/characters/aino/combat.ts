import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ainoConstellationProjection, ainoConstellations } from "./constellations.js"
import { ainoDefinition } from "./definition.js"

export const ainoCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("aino", 2),
    ...ainoConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(ainoDefinition),
    declareHitCapability("aino.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Aino",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.664986, talentLevel: 1 },
            { expectedCoefficient: 1.314508, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "aino.normal.auto.first_hit",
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
      characterId: "Aino",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "musecatcher-stage-one-damage",
          id: "musecatcher-stage-one",
          snapshotChecks: [
            { expectedCoefficient: 0.656, talentLevel: 1 },
            { expectedCoefficient: 1.1808, talentLevel: 10 }
          ]
        }
      ],
      element: ainoDefinition.element,
      evaluator: "declared_direct",
      id: "aino.skill.musecatcher.stage_one",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "musecatcher-stage-one-damage",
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
      characterId: "Aino",
      damageKind: "direct",
      damageParts: [
        {
          id: "precision-hydronic-cooler-water-ball",
          scalingTerms: [
            {
              coefficientParameterId: "precision-hydronic-cooler-water-ball-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.20112, talentLevel: 1 },
                { expectedCoefficient: 0.362016, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "precision-hydronic-cooler-a4-elemental-mastery-ratio",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 0.5, talentLevel: 1 }],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: ainoDefinition.element,
      evaluator: "declared_direct",
      id: "aino.burst.precision_hydronic_cooler.water_ball",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "precision-hydronic-cooler-water-ball-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "passive2",
          id: "precision-hydronic-cooler-a4-elemental-mastery-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [...ainoConstellationProjection.actionEffects],
  characterId: "Aino",
  constellations: ainoConstellations,
  metrics: [
    {
      actionId: "aino.burst.precision_hydronic_cooler.water_ball",
      characterId: "Aino",
      id: "aino.burst.precision_hydronic_cooler.water_ball",
      kind: "damage",
      label: "精密水冷仪 / 单颗水球伤害（无反应）",
      sourceActionId: "aino.burst.precision_hydronic_cooler.water_ball",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "当前伤害指标为精密水冷仪单颗水球：读取Q天赋攻击倍率，突破4后同段追加50%最终元素精通。C1按已批准的单次准备口径默认常规E/Q已施放：爱诺自身自动获得80精通，另一份80只给本次真实前台且非爱诺的角色；实际前台未知时不授予队友，也不模拟施放时角色离场后的历史保留。C3/C5累计提高Q/E等级。C6默认Q后15秒窗口已准备，五类反应提高15%，满辉再提高20%，但只给予伤害发生时的实际当前场上角色。用户确认C2额外水弹不新增指标，C4固定回能不换算成充能效率或循环收益；E二段、Q持续时间与水球次数也不合计到当前单次指标。",
  label: ainoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: ainoConstellationProjection.talentLevelConstellationBonuses
}
