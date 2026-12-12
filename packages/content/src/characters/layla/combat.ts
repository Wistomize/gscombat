import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { laylaConstellationProjection, laylaConstellations } from "./constellations.js"
import { laylaDefinition } from "./definition.js"

export const laylaCombatCoverage: CharacterCombatCoverage = {
  constellations: laylaConstellations,
  capabilities: [
    { id: "layla.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("layla", 5),
    { id: "layla.kit.retained-shield", label: "安眠帷幕护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(laylaDefinition),
    declareHitCapability("layla.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    // Reviewed preparation: one completed four-star wave, not additional C6 waves or a cast-to-hit timeline.
    { ...declareHitCapability("layla.kit.sustained_skill_hits", "已准备一轮四枚飞星战技命中", ["skill"], ["cryo"], true),
      skillHitOpportunities: { withinSeconds: 7, count: 4, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Layla",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "nights-of-formal-focus-skill-damage",
          id: "nights-of-formal-focus-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.128, talentLevel: 1 },
            { expectedCoefficient: 0.2304, talentLevel: 10 }
          ]
        }
      ],
      element: laylaDefinition.element,
      evaluator: "declared_direct",
      id: "layla.skill.nights_of_formal_focus.skill_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "nights-of-formal-focus-skill-damage",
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
      characterId: "Layla",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.512173, talentLevel: 1 },
            { expectedCoefficient: 1.012435, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "layla.normal.auto.first_hit",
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
      characterId: "Layla",
      element: laylaDefinition.element,
      id: "layla.skill.nights_of_formal_focus.curtain_of_slumber",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "curtain-of-slumber-shield-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "curtain-of-slumber-shield-flat-absorption",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Layla",
      damageKind: "direct",
      damageParts: [
        {
          id: "shooting-star",
          scalingTerms: [
            {
              coefficientParameterId: "shooting-star-attack-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.1472, talentLevel: 1 },
                { expectedCoefficient: 0.26496, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "a4-shooting-star-max-hp-additive-damage",
              minimumSourceAscension: 4,
              snapshotChecks: [{ expectedCoefficient: 0.015, talentLevel: 1 }],
              stat: "hp"
            }
          ]
        }
      ],
      element: laylaDefinition.element,
      evaluator: "declared_direct",
      id: "layla.skill.nights_of_formal_focus.shooting_star.single_hit",
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "shooting-star-attack-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-shooting-star-max-hp-additive-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Layla",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "starlight-slug-damage",
          id: "starlight-slug",
          snapshotChecks: [
            { expectedCoefficient: 0.046488, talentLevel: 1 },
            { expectedCoefficient: 0.083678, talentLevel: 10 }
          ]
        }
      ],
      element: laylaDefinition.element,
      evaluator: "declared_direct",
      id: "layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit",
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "starlight-slug-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "layla.passive.like_nascent_light.full_stacks.shield_strength",
      label: "侔色 · A1 晚星满4层，前台受盾者护盾强效提高24%",
      requiresRecipientOnField: true,
      source: { characterId: "Layla", kind: "character", minimumSourceAscension: 1 },
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "默认安眠帷幕已准备并生成四颗晚星，只给真实前台受盾者24%护盾强效；不推算生成时间或累加刷新盾量。"
      },
      target: "shieldStrength",
      value: { kind: "fixed", value: 0.24 }
    },
    ...laylaConstellationProjection.actionEffects
  ],
  characterId: "Layla",
  metrics: [
    {
      characterId: "Layla",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "curtain-of-slumber-shield-flat-absorption",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1040.007, talentLevel: 1 },
          { expectedValue: 2288.1887, talentLevel: 10 }
        ]
      },
      id: "layla.skill.nights_of_formal_focus.curtain_of_slumber.initial_absorption",
      kind: "scalar",
      shieldAbsorptionMultipliers: [
        { label: "寐领围垣 · C1 安眠帷幕整体伤害吸收量提高20%", minimumSourceConstellation: 1, value: 1.2 }
      ],
      label: "垂裳端凝之夜 / 安眠帷幕护盾吸收量（侔色已满层，非冰伤）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "curtain-of-slumber-shield-hp-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.108, talentLevel: 1 },
          { expectedValue: 0.1944, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceShieldCapabilityId: "layla.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "layla.skill.nights_of_formal_focus.curtain_of_slumber",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      actionId: "layla.skill.nights_of_formal_focus.shooting_star.single_hit",
      characterId: "Layla",
      id: "layla.skill.nights_of_formal_focus.shooting_star.single_hit",
      kind: "damage",
      label: "垂裳端凝之夜 / 单枚飞星伤害（含勿扰沉眠、无反应）",
      sourceActionId: "layla.skill.nights_of_formal_focus.shooting_star.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit",
      characterId: "Layla",
      id: "layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit",
      kind: "damage",
      label: "星流摇床之梦 / 单枚星光弹伤害（无反应）",
      sourceActionId: "layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "安眠帷幕非冰伤基础吸收量为最终生命×有效E的生命倍率＋固定值；C1整体乘1.2，再乘受盾者护盾强效。突破一后默认侔色已满四层，仅真实前台受盾者增加24%护盾强效，与自身其他强效相加；未知或后台不享受这份天赋。C3/C5累计提高E/Q三级。飞星为攻击倍率＋突破四的1.5%生命基础加值，星光弹使用生命倍率；两种投射物允许前后台，C6各加40%伤害。C4启明给真实前台下一次普攻/重击增加5%莱依拉最终生命基础伤害，沿用0.05秒移除窗口。不推算晚星生成、护盾刷新和循环；C6生成间隔对装备机会的影响仍明确未计入。",
  label: laylaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: laylaConstellationProjection.talentLevelConstellationBonuses
}
