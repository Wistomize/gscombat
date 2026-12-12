import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { thomaDefinition } from "./definition.js"
import { thomaConstellations, thomaConstellationProjection } from "./constellations.js"

export const thomaCombatCoverage: CharacterCombatCoverage = {
  constellations: thomaConstellations,
  capabilities: [
    { id: "thoma.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("thoma", 6),
    { id: "thoma.kit.retained-shield", label: "烈烧佑命护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(thomaDefinition),
    declareHitCapability("thoma.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Thoma",
      element: thomaDefinition.element,
      id: "thoma.skill.blazing_blessing.blazing_barrier",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "blazing-barrier-initial-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "blazing-barrier-initial-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Thoma",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "blazing-blessing-initial-kick-damage",
          id: "blazing-blessing-initial-kick",
          snapshotChecks: [
            { expectedCoefficient: 1.464, talentLevel: 1 },
            { expectedCoefficient: 2.6352, talentLevel: 10 }
          ]
        }
      ],
      element: thomaDefinition.element,
      evaluator: "declared_direct",
      id: "thoma.skill.blazing_blessing.initial_kick",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "blazing-blessing-initial-kick-damage",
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
      characterId: "Thoma",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "crimson-ooyoroi-skill-damage",
          id: "crimson-ooyoroi-initial-sweep",
          snapshotChecks: [
            { expectedCoefficient: 0.88, talentLevel: 1 },
            { expectedCoefficient: 1.584, talentLevel: 10 }
          ]
        }
      ],
      element: thomaDefinition.element,
      evaluator: "declared_direct",
      id: "thoma.burst.crimson_ooyoroi.initial_sweep",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "crimson-ooyoroi-skill-damage",
          parameterIndex: 0,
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
    ...thomaConstellationProjection.actionEffects,
    {
      activation: "automatic", id: "thoma.passive.imbricated_armor.shield_strength",
      label: "甲衣交叠 · A1 满5层，前台护盾强效提高25%", requiresRecipientOnField: true,
      source: { characterId: "Thoma", kind: "character", minimumSourceAscension: 1 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认护盾获取/刷新叠满五层，只给真实前台25%护盾强效，不合计刷新盾量。" },
      target: "shieldStrength", value: { kind: "fixed", value: 0.25 }
    }
  ],
  characterId: "Thoma",
  metrics: [
    {
      characterId: "Thoma",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "blazing-barrier-initial-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 693.33484, talentLevel: 1 },
          { expectedValue: 1525.4523, talentLevel: 10 }
        ]
      },
      id: "thoma.skill.blazing_blessing.blazing_barrier.initial_absorption",
      kind: "scalar",
      label: "烈烧佑命之侍护 / 烈烧佑命基础护盾吸收量（非火元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "blazing-barrier-initial-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.072, talentLevel: 1 },
          { expectedValue: 0.1296, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_on_field", label: "受益角色必须为真实前台" }],
      scalingStat: "hp",
      semantic: "shield",
      sourceShieldCapabilityId: "thoma.kit.retained-shield",
      sourceActionId: "thoma.skill.blazing_blessing.blazing_barrier",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    }
  ],
  detail: [
    "所选指标为单面E初始护盾：最终生命×有效E等级skill[1]+skill[2]，再乘受盾者护盾强效。",
    "C3累计提高E等级；A1按用户确认满五层，真实前台获得25%强效，与其装备及其他合法强效相加。",
    "C6默认护盾刷新后窗口已准备，全队普攻/重击/下落增伤15%。不把刷新次数或最大叠盾量合入初始盾，",
    "非火伤盾量不乘250%火伤吸收。C1受击减冷却尚未实现，其他循环范围外条款见角色命座声明。"
  ].join(" "),
  label: thomaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: thomaConstellationProjection.talentLevelConstellationBonuses
}
