import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { xinyanDefinition } from "./definition.js"
import { xinyanConstellationProjection, xinyanConstellations } from "./constellations.js"

export const xinyanCombatCoverage: CharacterCombatCoverage = {
  constellations: xinyanConstellations,
  capabilities: [
    { id: "xinyan.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "xinyan.kit.self-aura", label: "热情拂扫护盾生成及切换时给当前角色火附着", kind: "self_aura", elements: ["pyro"], recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("xinyan", 9),
    { id: "xinyan.kit.retained-shield", label: "热情拂扫护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(xinyanDefinition),
    declareHitCapability("xinyan.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
    { ...declareHitCapability("xinyan.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true, "any"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 }, minimumEnemyCount: 3 },
    { ...declareHitCapability("xinyan.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true, "any"), id: "xinyan.kit.ascension-sustained-skill-hits", skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 }, minimumEnemyCount: 2, minimumSourceAscension: 1 },
    ...xinyanConstellationProjection.capabilities,
  ],
  actions: [
    {
      characterId: "Xinyan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sweeping-fervor-swing-damage",
          id: "sweeping-fervor-swing-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.696, talentLevel: 1 },
            { expectedCoefficient: 3.0528, talentLevel: 10 }
          ]
        }
      ],
      element: xinyanDefinition.element,
      evaluator: "declared_direct",
      id: "xinyan.skill.sweeping_fervor.swing",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "sweeping-fervor-swing-damage",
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
      characterId: "Xinyan",
      element: xinyanDefinition.element,
      id: "xinyan.skill.sweeping_fervor.level_three_shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "sweeping-fervor-level-three-shield-defense-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "sweeping-fervor-level-three-shield-flat-absorption",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Xinyan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "riff-revolution-skill-damage",
          id: "riff-revolution-initial-strum",
          snapshotChecks: [
            { expectedCoefficient: 3.408, talentLevel: 1 },
            { expectedCoefficient: 6.1344, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xinyan.burst.riff_revolution.initial_strum",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "riff-revolution-skill-damage",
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
      characterId: "Xinyan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.7654, talentLevel: 1 },
            { expectedCoefficient: 1.513, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xinyan.normal.auto.first_hit",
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
      attackKind: "charged",
      characterId: "Xinyan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-looping-damage",
          id: "c6-charged-attack-looping-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.625455, talentLevel: 1 },
            { expectedCoefficient: 1.236364, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-looping-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-charged-attack-current",
          label: "C6 地狱里摇摆 / 当前重击循环命中",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-charged-attack-looping-hit",
            elementOverrideTarget: "charged_attack",
            elementalApplication: { icd: { kind: "none" } },
            id: "c6-charged-attack-looping-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    ...xinyanConstellationProjection.actionEffects,
    {
      activation: "automatic", id: "xinyan.passive.now_thats_rock_n_roll.shielded_physical_damage_bonus",
      label: "「…这才是摇滚！」 · A4 热情拂扫护盾下真实前台物理伤害提高15%",
      source: { characterId: "Xinyan", kind: "character", minimumSourceAscension: 4 },
      requiresRecipientOnField: true,
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "while_applicable",
        trigger: { event: "capability", sourceFieldPresence: "any",
          capability: { kind: "shield", provider: "source", recipient: "recipient" } },
        explanation: "用户确认辛焱护盾默认已准备；仅受该来源护盾保护的真实前台获得物伤，不能借其他盾或后台身份触发。" },
      target: "damageBonus", targetFilter: { elements: ["physical"] }, value: { kind: "fixed", value: 0.15 }
    }
  ],
  characterId: "Xinyan",
  metrics: [
    {
      actionId: "xinyan.burst.riff_revolution.initial_strum",
      characterId: "Xinyan",
      id: "xinyan.burst.riff_revolution.initial_strum",
      kind: "damage",
      label: "叛逆刮弦 / 开场单次物理命中（无反应）",
      sourceActionId: "xinyan.burst.riff_revolution.initial_strum",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Xinyan",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "sweeping-fervor-level-three-shield-flat-absorption",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 692.8066, talentLevel: 1 },
          { expectedValue: 1524.29, talentLevel: 10 }
        ]
      },
      id: "xinyan.skill.sweeping_fervor.level_three_shield.base_absorption",
      kind: "scalar",
      label: "热情拂扫 / 三级护盾基础吸收量（非火元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "sweeping-fervor-level-three-shield-defense-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 1.44, talentLevel: 1 },
          { expectedValue: 2.592, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "defense",
      sourceShieldCapabilityId: "xinyan.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "xinyan.skill.sweeping_fervor.level_three_shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      actionId: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit",
      characterId: "Xinyan",
      id: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "地狱里摇摆 / 重击循环单次物理命中（50%防御力转攻击力）",
      sourceActionId: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Maintains one physical burst opening hit, one level-three shield's non-Pyro base absorption, and one C6 physical charged-loop hit. C2 adds 100% burst-physical critical rate, clamped to 100%, and grants the level-three shield preparation independently of enemy count. A1 lowers the skill-hit requirement for that shield from three to two enemies. A4's prepared shield grants 15% physical damage only to its actual foreground bearer; C4's prepared hit reduces enemy physical resistance by 15% for foreground and background damage. C3/C5 cumulatively add three skill/burst levels. C6 converts 50% final defense into attack only for its maintained charged hit, before that hit's coefficient. Shield value is defense × skill[5] + skill[6], with no duplicate shield from Q, no periodic-hit total and no inferred rotation. Attack speed and stamina clauses remain explicit single-hit scope exclusions.",
  label: xinyanDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: xinyanConstellationProjection.talentLevelConstellationBonuses
}
