import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { naviaDefinition } from "./definition.js"
import { naviaConstellations, naviaConstellationProjection } from "./constellations.js"

export const naviaCombatCoverage: CharacterCombatCoverage = {
  constellations: naviaConstellations,
  capabilities: [
    declareSkillCastCapability("navia", 3, {"initialUses":2}),
    ...declareWeaponHitCapabilities(naviaDefinition),
    declareHitCapability("navia.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "Navia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "rosula-shard-base-damage",
          id: "rosula-shard-base-damage",
          snapshotChecks: [
            { expectedCoefficient: 3.948, talentLevel: 1 },
            { expectedCoefficient: 7.1064, talentLevel: 10 }
          ]
        }
      ],
      element: naviaDefinition.element,
      evaluator: "declared_direct",
      id: "navia.skill.ceremonial_crystalshot",
      fieldPresence: "on_field",
      intrinsicEffects: [{ kind: "flat", target: "damageBonus", coefficientParameterId: "excess-shrapnel-bonus",
        label: "典仪式晶火 · 超过3枚裂晶弹片，每枚提高本次玫瑰晶弹15%伤害",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.15 }],
        scenarioParameterMultiplier: { parameterId: "crystal-shrapnel-count",
          values: [0, 0, 0, 0, 1, 2, 3].map((multiplier, parameterValue) => ({ parameterValue, multiplier })) }
      }],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "rosula-shard-base-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        { id: "excess-shrapnel-bonus", source: "talent", groupId: "skill", talentSlot: "skill", parameterIndex: 1 }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          defaultValue: 6,
          id: "crystal-shrapnel-count",
          label: "裂晶弹片消耗数",
          maximumValue: 6,
          minimumValue: 0
        },
        {
          defaultValue: 11,
          id: "rosula-shard-hit-count",
          label: "玫瑰晶弹实际命中数",
          maximumValue: 11,
          maximumValueByParameter: {
            parameterId: "crystal-shrapnel-count",
            values: [
              { maximumValue: 5, parameterValue: 0 },
              { maximumValue: 7, parameterValue: 1 },
              { maximumValue: 9, parameterValue: 2 },
              { maximumValue: 11, parameterValue: 3 },
              { maximumValue: 11, parameterValue: 4 },
              { maximumValue: 11, parameterValue: 5 },
              { maximumValue: 11, parameterValue: 6 }
            ]
          },
          minimumValue: 1
        }
      ],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "rosula-shard-hit-count",
              values: [
                { multiplier: 1, parameterValue: 1 },
                { multiplier: 1.05, parameterValue: 2 },
                { multiplier: 1.1, parameterValue: 3 },
                { multiplier: 1.15, parameterValue: 4 },
                { multiplier: 1.2, parameterValue: 5 },
                { multiplier: 1.36, parameterValue: 6 },
                { multiplier: 1.4, parameterValue: 7 },
                { multiplier: 1.6, parameterValue: 8 },
                { multiplier: 1.66, parameterValue: 9 },
                { multiplier: 1.9, parameterValue: 10 },
                { multiplier: 2, parameterValue: 11 }
              ]
            },
            damagePartId: "rosula-shard-base-damage",
            id: "ceremonial-crystalshot",
            snapshot: "cast"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Navia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.93519, talentLevel: 1 },
            { expectedCoefficient: 1.848631, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "navia.normal.auto.first_hit",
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
      characterId: "Navia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "as-the-sunlit-skys-singing-salute-initial-aoe-damage",
          id: "as-the-sunlit-skys-singing-salute-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.752, talentLevel: 1 },
            { expectedCoefficient: 1.3536, talentLevel: 10 }
          ]
        }
      ],
      element: naviaDefinition.element,
      evaluator: "declared_direct",
      id: "navia.burst.as_the_sunlit_skys_singing_salute.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "as-the-sunlit-skys-singing-salute-initial-aoe-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Navia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "as-the-sunlit-skys-singing-salute-support-cannonfire-damage",
          id: "as-the-sunlit-skys-singing-salute-support-cannonfire",
          snapshotChecks: [
            { expectedCoefficient: 0.4315, talentLevel: 1 },
            { expectedCoefficient: 0.7767, talentLevel: 10 }
          ]
        }
      ],
      element: naviaDefinition.element,
      evaluator: "declared_direct",
      id: "navia.burst.as_the_sunlit_skys_singing_salute.support_cannonfire",
      fieldPresence: "off_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "as-the-sunlit-skys-singing-salute-support-cannonfire-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    ...naviaConstellationProjection.actionEffects,
    ...[1, 2].map(minimum => ({
      activation: "automatic" as const, id: `navia.passive.mutual_assistance_network.${minimum}.attack_percent`,
      label: `互助关系网 · 第${minimum}名火/水/雷/冰队友提高20%攻击力（最多40%）`,
      source: { characterId: "Navia", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      condition: { kind: "team_element_count", elements: ["pyro", "hydro", "electro", "cryo"], minimum },
      value: { kind: "talent_parameter", parameter: { id: "mutual-assistance-network", source: "talent",
        groupId: "passive2", parameterIndex: 0, talentSlot: "passive" } }
    } as const))
  ],
  characterId: "Navia",
  metrics: [
    {
      actionId: "navia.skill.ceremonial_crystalshot",
      characterId: "Navia",
      id: "navia.skill.ceremonial_crystalshot",
      kind: "damage",
      label: "典仪式晶火 / 玫瑰晶弹（C2起含一次支援炮击）",
      sourceActionId: "navia.skill.ceremonial_crystalshot",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "navia.burst.as_the_sunlit_skys_singing_salute.initial_aoe",
      characterId: "Navia",
      id: "navia.burst.as_the_sunlit_skys_singing_salute.initial_aoe",
      kind: "damage",
      label: "如霰澄天的鸣礼 / 初始范围伤害",
      sourceActionId: "navia.burst.as_the_sunlit_skys_singing_salute.initial_aoe",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "navia.burst.as_the_sunlit_skys_singing_salute.support_cannonfire",
      characterId: "Navia",
      id: "navia.burst.as_the_sunlit_skys_singing_salute.single_support_cannonfire",
      kind: "damage",
      label: "如霰澄天的鸣礼 / 单次支援炮击（后台）",
      sourceActionId: "navia.burst.as_the_sunlit_skys_singing_salute.support_cannonfire",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Ceremonial Crystalshot uses a single validated 0–6 consumed-shrapnel snapshot, default six. Shots beyond three each give 15% ordinary DMG; C2 gives 12% CRIT Rate per consumed stack capped at 36%, and C6 gives 45% CRIT DMG per excess stack. One C2 support cannonfire is aggregated as an independent burst-category hit using the effective Q level, without inheriting E-specific bonuses. C4 defaults to a prior Q hit within its window, retaining the enemy debuff for all party damage. A4 counts actual Pyro/Hydro/Electro/Cryo teammates, capped at two. The raw physical normal action is not an after-E infusion metric. No rotation, resource generation or ordinary Crystallize shield metric is exposed.",
  label: naviaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: naviaConstellationProjection.talentLevelConstellationBonuses
}
