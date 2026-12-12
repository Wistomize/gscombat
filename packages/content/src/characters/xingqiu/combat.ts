import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatDamagePart, CombatActionIntegerScenarioParameter } from "../../combat/types.js"

import { xingqiuDefinition } from "./definition.js"
import { xingqiuConstellationProjection, xingqiuConstellations } from "./constellations.js"

const skillParameters: readonly CombatActionIntegerScenarioParameter[] = [{
  id: "evilsoother-prepared", label: "孤舟斩蛟 · E自身基础倍率百分数（C4自动150%）", defaultValue: 100,
  allowedValues: [100, 150], minimumValue: 100, maximumValue: 150,
  minimumSourceConstellationByValue: [{ minimumSourceConstellation: 4, value: 150 }]
}]
const skillParts: readonly [CombatDamagePart, CombatDamagePart] = [
  { id: "first-hit", scalingTerms: [{ coefficientParameterId: "first-hit-multiplier", stat: "attack",
    coefficientMultiplierScenarioParameterId: "evilsoother-prepared", coefficientMultiplierScenarioParameterScale: 0.01,
    snapshotChecks: [{ expectedCoefficient: 1.68, talentLevel: 1 }, { expectedCoefficient: 3.024, talentLevel: 10 }] }] },
  { id: "second-hit", scalingTerms: [{ coefficientParameterId: "second-hit-multiplier", stat: "attack",
    coefficientMultiplierScenarioParameterId: "evilsoother-prepared", coefficientMultiplierScenarioParameterScale: 0.01,
    snapshotChecks: [{ expectedCoefficient: 1.912, talentLevel: 1 }, { expectedCoefficient: 3.4416, talentLevel: 10 }] }] }
]

export const xingqiuCombatCoverage: CharacterCombatCoverage = {
  constellations: xingqiuConstellations,
  capabilities: [
    { id: "xingqiu.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "xingqiu.kit.weapon-healing-qualification", label: "生水要诀雨帘剑消失时治疗当前角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false, minimumSourceAscension: 1 },
    declareSkillCastCapability("xingqiu", 4),
    ...declareWeaponHitCapabilities(xingqiuDefinition),
    declareHitCapability("xingqiu.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Xingqiu",
      damageKind: "direct",
      damageParts: skillParts,
      element: xingqiuDefinition.element,
      evaluator: "declared_direct",
      id: "xingqiu.skill.fatal_rainscreen",
      scenarioParameters: skillParameters,
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "first-hit-multiplier",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "second-hit-multiplier",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "vaporize_forward" },
      characterId: "Xingqiu",
      damageKind: "direct",
      damageParts: skillParts,
      element: xingqiuDefinition.element,
      evaluator: "declared_direct",
      id: "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize",
      scenarioParameters: skillParameters,
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "first-hit-multiplier",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "second-hit-multiplier",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Xingqiu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "rain-sword-damage",
          id: "rain-sword",
          snapshotChecks: [
            { expectedCoefficient: 0.54272, talentLevel: 1 },
            { expectedCoefficient: 0.976896, talentLevel: 10 }
          ]
        }
      ],
      element: xingqiuDefinition.element,
      evaluator: "declared_direct",
      id: "xingqiu.burst.raincutter.rain_sword.single_volley",
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "rain-sword-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [2, 3, 5],
          defaultValue: 3,
          id: "rain-sword-hit-count",
          label: "本次雨帘剑数量",
          maximumValue: 5,
          minimumSourceConstellationByValue: [{ minimumSourceConstellation: 6, value: 5 }],
          minimumValue: 2
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "rain-sword",
            hitCount: { kind: "scenario_parameter", parameterId: "rain-sword-hit-count" },
            id: "rain-sword-volley",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Xingqiu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.46612, talentLevel: 1 },
            { expectedCoefficient: 0.9214, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xingqiu.normal.auto.first_hit",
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
    }
  ],
  actionEffects: [
    { activation: "automatic", id: "xingqiu.passive.blades_amidst_raindrops.hydro_damage_bonus",
      label: "虚实工笔 · 水元素伤害加成20%",
      source: { kind: "character", characterId: "Xingqiu", minimumSourceAscension: 4 },
      target: "damageBonus", targetFilter: { recipientSourceRelation: "source", elements: ["hydro"] },
      value: { kind: "fixed", value: 0.2 } },
    ...xingqiuConstellationProjection.actionEffects
  ],
  characterId: "Xingqiu",
  metrics: [
    {
      actionId: "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize",
      characterId: "Xingqiu",
      id: "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize",
      kind: "damage",
      label: "画雨笼山 / 双段火底蒸发",
      sourceActionId: "xingqiu.skill.fatal_rainscreen.double_pyro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "xingqiu.burst.raincutter.rain_sword.single_volley",
      characterId: "Xingqiu",
      id: "xingqiu.burst.raincutter.rain_sword.single_volley",
      kind: "damage",
      label: "古华剑·裁雨留虹 / 单轮剑雨（选择剑数）",
      sourceActionId: "xingqiu.burst.raincutter.rain_sword.single_volley",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "画雨笼山双段火底蒸发要求两段分别具备火底，不模拟附着准备。虚实工笔20%水伤统一用于全部自身水伤。C2减水抗与C4强化按用户确认默认Q已准备；C4仅把E自身基础倍率乘1.5，不进入普通增伤，不放大外部基础加值。剑雨单轮按所选2/3/5剑计算，五剑要求C6，C1护身剑不改变剑雨数量；来源可前台或后台，其他增益仍读取同一真实前台。C3/C5累计加级，未合计触发频率、持续时间或回能，护身雨帘剑治疗不在当前指标内。",
  label: xingqiuDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: xingqiuConstellationProjection.talentLevelConstellationBonuses
}
