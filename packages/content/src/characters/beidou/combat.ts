import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { beidouDefinition } from "./definition.js"
import { beidouConstellationProjection, beidouConstellations, beidouShieldCapabilityId, beidouShieldMetricId } from "./constellations.js"

export const beidouCombatCoverage: CharacterCombatCoverage = {
  constellations: beidouConstellations,
  capabilities: [
    ...beidouConstellationProjection.capabilities,
    { id: "beidou.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "beidou.kit.self-aura", label: "捉浪期间自身雷附着", kind: "self_aura", elements: ["electro"], recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("beidou", 4),
    ...declareWeaponHitCapabilities(beidouDefinition),
    declareHitCapability("beidou.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    { characterId: "Beidou", element: "electro", id: beidouShieldMetricId,
      kind: "support", status: "verified", talentSlot: "burst" },
    {
      characterId: "Beidou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "stormbreaker-initial-aoe-damage",
          id: "stormbreaker-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 1.216, talentLevel: 1 },
            { expectedCoefficient: 2.1888, talentLevel: 10 }
          ]
        }
      ],
      element: beidouDefinition.element,
      evaluator: "declared_direct",
      id: "beidou.burst.stormbreaker.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "stormbreaker-initial-aoe-damage",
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
      characterId: "Beidou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "tidecaller-press-base-damage",
          id: "tidecaller-press-base-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.216, talentLevel: 1 },
            { expectedCoefficient: 2.1888, talentLevel: 10 }
          ]
        }
      ],
      element: beidouDefinition.element,
      evaluator: "declared_direct",
      id: "beidou.skill.tidecaller.press.base_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tidecaller-press-base-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Beidou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.71122, talentLevel: 1 },
            { expectedCoefficient: 1.4059, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "beidou.normal.auto.first_hit",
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
      characterId: "Beidou",
      damageKind: "direct",
      damageParts: [
        {
          id: "tidecaller-full-counter-damage",
          scalingTerms: [
            {
              coefficientParameterId: "tidecaller-base-damage",
              snapshotChecks: [
                { expectedCoefficient: 1.216, talentLevel: 1 },
                { expectedCoefficient: 2.1888, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "tidecaller-counter-hit-count",
              coefficientParameterId: "tidecaller-damage-bonus-on-hit-taken",
              snapshotChecks: [
                { expectedCoefficient: 1.6, talentLevel: 1 },
                { expectedCoefficient: 2.88, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: beidouDefinition.element,
      evaluator: "declared_direct",
      id: "beidou.skill.tidecaller.full_counter",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tidecaller-base-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "tidecaller-damage-bonus-on-hit-taken",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [2],
          defaultValue: 2,
          id: "tidecaller-counter-hit-count",
          label: "捉浪受击计数（本指标固定完全格挡）",
          maximumValue: 2,
          minimumValue: 2
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Beidou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "stormbreaker-lightning-arc-damage",
          id: "stormbreaker-lightning-arc",
          snapshotChecks: [
            { expectedCoefficient: 0.96, talentLevel: 1 },
            { expectedCoefficient: 1.728, talentLevel: 10 }
          ]
        }
      ],
      element: beidouDefinition.element,
      evaluator: "declared_direct",
      id: "beidou.burst.stormbreaker.lightning_arc",
      fieldPresence: "any",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "stormbreaker-lightning-arc-damage",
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
  actionEffects: beidouConstellationProjection.actionEffects,
  characterId: "Beidou",
  metrics: [
    { characterId: "Beidou", id: beidouShieldMetricId, kind: "scalar",
      label: "鱼龙沉四方 / C1 斫雷护盾吸收量（雷元素伤害吸收量为250%）",
      minimumSourceConstellation: 1, ratio: 0.16, scalingStat: "hp", semantic: "shield",
      recipientRequirements: [{ kind: "recipient_on_field", label: "斫雷护盾保护本次真实前台角色" }],
      sourceActionId: beidouShieldMetricId, sourceShieldCapabilityId: beidouShieldCapabilityId,
      status: "verified", target: "friendly_recipient", unit: "hp" },
    {
      actionId: "beidou.skill.tidecaller.full_counter",
      characterId: "Beidou",
      id: "beidou.skill.tidecaller.full_counter",
      kind: "damage",
      label: "捉浪 / 完全格挡反击（无反应）",
      sourceActionId: "beidou.skill.tidecaller.full_counter",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "beidou.burst.stormbreaker.lightning_arc",
      characterId: "Beidou",
      id: "beidou.burst.stormbreaker.lightning_arc",
      kind: "damage",
      label: "斫雷 / 单次闪雷伤害（无反应）",
      sourceActionId: "beidou.burst.stormbreaker.lightning_arc",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "捉浪计完全格挡反击：skill[2]+2×skill[3]，不因引路明星可自动蓄力再提高最高倍率。闪雷只计单次对一个目标的伤害，可由本人或队友前台触发，不合计C2弹跳。C1盾量为16%最终生命，对雷伤250%吸收，保护真实前台，来源与受益者属性分别计算。C3/C5累计E/Q加级。C6按用户确认Q默认已准备：减雷抗15%不要求辉映且不提高本次Q初始伤害；具备星超导队伍资格时额外减冰抗15%并只给真实前台200精通。C4独立20%攻击雷伤按用户决定不新增。未模拟触发频率、回能或完整循环。",
  label: beidouDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: beidouConstellationProjection.talentLevelConstellationBonuses
}
