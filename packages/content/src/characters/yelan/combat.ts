import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { yelanDefinition } from "./definition.js"
import { yelanConstellationProjection, yelanConstellations } from "./constellations.js"

export const yelanCombatCoverage: CharacterCombatCoverage = {
  constellations: yelanConstellations,
  capabilities: [
    ...yelanConstellationProjection.capabilities,
    { id: "yelan.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "yelan.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("yelan", 3),
    ...declareWeaponHitCapabilities(yelanDefinition),
    declareHitCapability("yelan.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Yelan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lingering-lifeline-damage",
          id: "lingering-lifeline-explosion",
          snapshotChecks: [
            { expectedCoefficient: 0.226136, talentLevel: 1 },
            { expectedCoefficient: 0.407045, talentLevel: 10 }
          ]
        }
      ],
      element: yelanDefinition.element,
      evaluator: "declared_direct",
      id: "yelan.skill.lingering_lifeline.explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lingering-lifeline-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Yelan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "depth-clarion-dice-initial-hit-damage",
          id: "depth-clarion-dice-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.07308, talentLevel: 1 },
            { expectedCoefficient: 0.131544, talentLevel: 10 }
          ]
        }
      ],
      element: yelanDefinition.element,
      evaluator: "declared_direct",
      id: "yelan.burst.depth_clarion_dice.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "depth-clarion-dice-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Yelan",
      damageKind: "direct",
      damageParts: [
        {
          id: "exquisite-throw",
          scalingTerms: [{ coefficientParameterId: "exquisite-throw-damage", stat: "hp",
            snapshotChecks: [
              { expectedCoefficient: 0.04872, talentLevel: 1 },
              { expectedCoefficient: 0.087696, talentLevel: 10 }
            ] }]
        },
        {
          id: "c2-additional-water-arrow",
          scalingTerms: [{ fixedCoefficient: 0.14, minimumSourceConstellation: 2, stat: "hp" }]
        }
      ],
      element: yelanDefinition.element,
      evaluator: "declared_direct",
      id: "yelan.burst.exquisite_throw.single_wave",
      kind: "damage",
      fieldPresence: "off_field",
      parameterReferences: [
        {
          groupId: "burst",
          id: "exquisite-throw-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "exquisite-throw",
            hitCount: 3,
            id: "exquisite-throw-wave",
            snapshot: "hit"
          },
          {
            at: 0, damagePartId: "c2-additional-water-arrow", hitCount: 1,
            id: "c2-additional-water-arrow", minimumSourceConstellation: 2, snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      attackKind: "charged",
      characterId: "Yelan",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-strategic-reserve-breakthrough-barb",
          scalingTerms: [
            {
              coefficientMultiplierScenarioParameterId: "c6-strategic-reserve-damage-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              coefficientParameterId: "breakthrough-barb-damage",
              minimumSourceConstellation: 6,
              snapshotChecks: [
                { expectedCoefficient: 0.11576, talentLevel: 1 },
                { expectedCoefficient: 0.208368, talentLevel: 10 }
              ],
              stat: "hp"
            }
          ]
        }
      ],
      element: yelanDefinition.element,
      evaluator: "declared_direct",
      id: "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "breakthrough-barb-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 5],
          defaultValue: 0,
          id: "c6-strategic-reserve-arrow-count",
          label: "C6 取胜者，大小通吃 / 运筹帷幄破局矢数量",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 5, maximumValue: 5, minimumSourceConstellation: 6, minimumValue: 5 }
          ]
        },
        {
          allowedValues: [0, 156],
          defaultValue: 0,
          id: "c6-strategic-reserve-damage-percent",
          label: "C6 取胜者，大小通吃 / 特殊破局矢为普通破局矢伤害的156%",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 156, maximumValue: 156, minimumSourceConstellation: 6, minimumValue: 156 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "c6-strategic-reserve-breakthrough-barb",
            hitCount: { kind: "scenario_parameter", parameterId: "c6-strategic-reserve-arrow-count" },
            id: "c6-strategic-reserve-breakthrough-barbs",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      condition: { kind: "team_unique_element_count", minimum: 1 },
      id: "yelan.passive.turn_control.first_unique_element.hp_percent",
      label: "固有天赋 · 猜先有方（队伍第1种元素，生命值上限提高6%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 1 },
      target: "hpPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.06 }
    },
    {
      activation: "automatic",
      condition: { kind: "team_unique_element_count", minimum: 2 },
      id: "yelan.passive.turn_control.second_unique_element.hp_percent_increment",
      label: "固有天赋 · 猜先有方（队伍第2种元素，生命值上限再提高6%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 1 },
      target: "hpPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.06 }
    },
    {
      activation: "automatic",
      condition: { kind: "team_unique_element_count", minimum: 3 },
      id: "yelan.passive.turn_control.third_unique_element.hp_percent_increment",
      label: "固有天赋 · 猜先有方（队伍第3种元素，生命值上限再提高6%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 1 },
      target: "hpPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.06 }
    },
    {
      activation: "automatic",
      condition: { kind: "team_unique_element_count", minimum: 4 },
      id: "yelan.passive.turn_control.fourth_unique_element.hp_percent_increment",
      label: "固有天赋 · 猜先有方（队伍第4种元素，生命值上限再提高12%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 1 },
      target: "hpPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.12 }
    },
    {
      activation: "automatic",
      id: "yelan.passive.adapt_with_ease.full_stacks.initial_damage_bonus",
      label: "固有天赋 · 妙转随心（满层快照：初始伤害提高1%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 4 },
      requiresRecipientOnField: true,
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认满额增伤窗口已准备，只给真实前台；夜兰退场不移除队友增益。" },
      target: "damageBonus",
      targetFilter: {
        excludedActionIds: ["yelan.burst.depth_clarion_dice.initial_hit"]
      },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "passive2",
          id: "adapt-with-ease-initial-damage-bonus",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    {
      activation: "automatic",
      id: "yelan.passive.adapt_with_ease.full_stacks.elapsed_damage_bonus",
      label: "固有天赋 · 妙转随心（满层快照：每秒3.5%累计14次，共49%）",
      source: { characterId: "Yelan", kind: "character", minimumSourceAscension: 4 },
      requiresRecipientOnField: true,
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认满额50%（1%+49%）已准备；后台受益者不吃，不模拟14秒等待过程。" },
      target: "damageBonus",
      targetFilter: {
        excludedActionIds: ["yelan.burst.depth_clarion_dice.initial_hit"]
      },
      value: {
        kind: "talent_parameter",
        multiplier: 14,
        parameter: {
          groupId: "passive2",
          id: "adapt-with-ease-damage-bonus-per-second",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      }
    },
    ...yelanConstellationProjection.actionEffects
  ],
  characterId: "Yelan",
  metrics: [
    {
      actionId: "yelan.skill.lingering_lifeline.explosion",
      characterId: "Yelan",
      id: "yelan.skill.lingering_lifeline.explosion",
      kind: "damage",
      label: "萦络纵命索 / 生命之线爆发（无反应）",
      sourceActionId: "yelan.skill.lingering_lifeline.explosion",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yelan.burst.exquisite_throw.single_wave",
      characterId: "Yelan",
      id: "yelan.burst.exquisite_throw.single_wave",
      kind: "damage",
      label: "渊图玲珑骰 / 玄掷玲珑三箭（C2起含额外水箭，触发就绪）",
      sourceActionId: "yelan.burst.exquisite_throw.single_wave",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs",
      characterId: "Yelan",
      id: "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "取胜者，大小通吃 / 五枚运筹帷幄破局矢有限合计（视为重击伤害）",
      sourceActionId: "yelan.constellation.6.winner_takes_all.strategic_reserve.breakthrough_barbs",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "萦络纵命索计单次生命倍率水伤。玄掷玲珑指标在C0/C1计三箭，C2及以上按用户确认合计三箭加一枚14%最终生命的爆发水箭；后者按1.8秒触发冷却已就绪，只追加一次，不代表持续每轮皆触发。协同伤害允许本人或队友前台，沿用真实前台决定增益。猜先有方按队伍元素种类提升本人生命；A4满额50%默认已准备，仅真实前台受益，不加给本次Q初始伤害。C4默认四层全队40%生命，退场保留。C1增加E施放机会，C3/C5累计Q/E等级。C6五枚特殊破局矢保持单独有限合计，每枚为普通破局矢156%，视为重击，不混入协同箭或C2水箭。不模拟完整循环、反应或触发频率。",
  label: yelanDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: yelanConstellationProjection.talentLevelConstellationBonuses
}
