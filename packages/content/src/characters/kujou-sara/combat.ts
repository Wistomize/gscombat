import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kujouSaraConstellations } from "./constellations.js"
import { kujouSaraDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(kujouSaraConstellations)

export const kujouSaraCombatCoverage: CharacterCombatCoverage = {
  constellations: kujouSaraConstellations,
  capabilities: [
    { id: "kujou-sara.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "kujou-sara.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 2 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("kujou-sara", 3),
    ...constellationExecution.capabilities,
    ...declareWeaponHitCapabilities(kujouSaraDefinition),
    declareHitCapability("kujou-sara.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "KujouSara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "subjugation-koukou-sendou-damage",
          id: "subjugation-koukou-sendou",
          snapshotChecks: [
            { expectedCoefficient: 4.096, talentLevel: 1 },
            { expectedCoefficient: 7.3728, talentLevel: 10 }
          ]
        }
      ],
      element: kujouSaraDefinition.element,
      evaluator: "declared_direct",
      id: "kujou_sara.burst.subjugation_koukou_sendou",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "subjugation-koukou-sendou-damage",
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
      characterId: "KujouSara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "tengu-stormcall-ambush-damage",
          id: "tengu-stormcall-ambush",
          snapshotChecks: [
            { expectedCoefficient: 1.2576, talentLevel: 1 },
            { expectedCoefficient: 2.26368, talentLevel: 10 }
          ]
        }
      ],
      element: kujouSaraDefinition.element,
      evaluator: "declared_direct",
      id: "kujou_sara.skill.tengu_stormcall.ambush",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "tengu-stormcall-ambush-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "kujou_sara.skill.tengu_stormcall.ambush.attack_buff",
      label: "天狗咒雷·伏 · 攻击力提升",
      source: { characterId: "KujouSara", kind: "character" },
      target: "flatAttack",
      value: {
        kind: "source_base_attack",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "skill",
            id: "tengu-stormcall-attack-bonus-ratio",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "skill"
          }
        }
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "KujouSara",
  metrics: [
    {
      affectedStat: "attack_flat",
      characterId: "KujouSara",
      id: "kujou_sara.skill.tengu_stormcall.ambush.attack_buff",
      kind: "stat_buff",
      label: "鸦羽天狗霆雷召咒 / 天狗咒雷·伏单次加攻值",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "tengu-stormcall-attack-bonus-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.4296, talentLevel: 1 },
          { expectedValue: 0.77328, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "当前场上受益角色位于天狗咒雷·伏的命中范围内" }
      ],
      scalingStat: "base_attack",
      sourceActionId: "kujou_sara.skill.tengu_stormcall.ambush",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "One Subjugation: Koukou Sendou hit and one Tengu Juurai: Ambush hit are verified as baseline attack-scaling Electro hits. The selected support metric verifies one six-second Ambush flat ATK bonus as Kujou Sara's Base ATK times skill[1], for the current on-field recipient within the Ambush AoE. C3 and C5 cumulatively raise Burst and Skill levels. When explicitly selected, C6 adds 60% Electro Crit DMG to a current action confirmed to be receiving a Tengu Juurai ATK bonus; it remains separate from the flat-ATK metric and is not restricted to the recipient staying on field. By user decision, C2's 30% weak Ambush and C4's six Stormclusters are recorded but do not create or alter damage indicators. Cooldown, positioning, duration, refresh, non-stacking and rotation behavior remain outside the selected single-output model.",
  label: kujouSaraDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
