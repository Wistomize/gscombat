import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { barbaraConstellationProjection, barbaraConstellations } from "./constellations.js"
import { barbaraDefinition } from "./definition.js"

const periodicHealingCapabilityId = "barbara.kit.melody-loop.periodic-healing"
const attackHitHealingCapabilityId = "barbara.kit.melody-loop.attack-hit-party-healing"

export const barbaraCombatCoverage: CharacterCombatCoverage = {
  constellations: barbaraConstellations,
  capabilities: [
    { id: "barbara.kit.self-aura", label: "演唱开始音符之环为前台施加水附着", kind: "self_aura", elements: ["hydro"], recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    { id: "barbara.kit.healing", label: "元素爆发治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: periodicHealingCapabilityId, label: "歌声之环周期治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    { id: attackHitHealingCapabilityId, label: "芭芭拉前台普攻或重击命中时治疗队伍", kind: "healing", recipient: "party", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("barbara", 6),
    ...barbaraConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(barbaraDefinition),
    declareHitCapability("barbara.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Barbara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.3784, talentLevel: 1 },
            { expectedCoefficient: 0.68112, talentLevel: 10 }
          ]
        }
      ],
      element: barbaraDefinition.element,
      evaluator: "declared_direct",
      id: "barbara.normal.auto.first_hit",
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
      characterId: "Barbara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "let-the-show-begin-water-drop-damage",
          id: "let-the-show-begin-water-drop",
          snapshotChecks: [
            { expectedCoefficient: 0.584, talentLevel: 1 },
            { expectedCoefficient: 1.0512, talentLevel: 10 }
          ]
        }
      ],
      element: barbaraDefinition.element,
      evaluator: "declared_direct",
      id: "barbara.skill.let_the_show_begin.water_drop",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "let-the-show-begin-water-drop-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Barbara",
      element: barbaraDefinition.element,
      id: "barbara.skill.let_the_show_begin.melody_loop.healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "melody-loop-periodic-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "melody-loop-periodic-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "melody-loop-hit-healing-percentage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "melody-loop-hit-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Barbara",
      element: barbaraDefinition.element,
      id: "barbara.burst.shining_miracle.party_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "shining-miracle-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "shining-miracle-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: barbaraConstellationProjection.actionEffects,
  characterId: "Barbara",
  metrics: [
    {
      characterId: "Barbara",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-periodic-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 385.18774, talentLevel: 1 },
          { expectedValue: 847.4773, talentLevel: 10 }
        ]
      },
      id: "barbara.skill.let_the_show_begin.melody_loop.periodic_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "演唱，开始♪ / 歌声之环单次持续治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-periodic-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.04, talentLevel: 1 },
          { expectedValue: 0.072, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceActionId: "barbara.skill.let_the_show_begin.melody_loop.healing",
      sourceHealingCapabilityId: periodicHealingCapabilityId,
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Barbara",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-hit-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 72.2227, talentLevel: 1 },
          { expectedValue: 158.902, talentLevel: 10 }
        ]
      },
      id: "barbara.skill.let_the_show_begin.melody_loop.normal_attack_hit.party_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "演唱，开始♪ / 普通攻击命中单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-hit-healing-percentage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.0075, talentLevel: 1 },
          { expectedValue: 0.0135, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceActionId: "barbara.skill.let_the_show_begin.melody_loop.healing",
      sourceHealingCapabilityId: attackHitHealingCapabilityId,
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Barbara",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-hit-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 72.2227, talentLevel: 1 },
          { expectedValue: 158.902, talentLevel: 10 }
        ],
        valueMultiplier: 4
      },
      id: "barbara.skill.let_the_show_begin.melody_loop.charged_attack_hit.party_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "演唱，开始♪ / 重击命中单名队员治疗量（4倍）",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "melody-loop-hit-healing-percentage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.0075, talentLevel: 1 },
          { expectedValue: 0.0135, talentLevel: 10 }
        ],
        valueMultiplier: 4
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceActionId: "barbara.skill.let_the_show_begin.melody_loop.healing",
      sourceHealingCapabilityId: attackHitHealingCapabilityId,
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Barbara",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "shining-miracle-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1694.2819, talentLevel: 1 },
          { expectedValue: 3727.7026, talentLevel: 10 }
        ]
      },
      id: "barbara.burst.shining_miracle.party_member_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "闪耀奇迹♪ / 单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "shining-miracle-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.176, talentLevel: 1 },
          { expectedValue: 0.3168, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceActionId: "barbara.burst.shining_miracle.party_healing",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "One first normal-attack hit and one Let the Show Begin Water Drop are verified as attack-scaling Hydro hits. Healing metrics now include one Melody Loop periodic tick as max HP × skill[0] + skill[1], one normal-attack-hit party heal as max HP × skill[2] + skill[3], and one charged-attack-hit party heal with both terms multiplied by four, plus Shining Miracle's party heal as max HP × burst[0] + burst[1]. Source Healing Bonus and recipient Incoming Healing Bonus apply after each base formula. Periodic healing requires the selected recipient to be the actual foreground character; attack-hit healing requires Barbara herself to be the actual foreground attacker and can target a party recipient. If foreground identity is unknown, the actual value is zero while the potential value remains visible. C2 retains its explicit current-foreground 15% Hydro Damage Bonus and contributes a 0.85 Skill cooldown profile alongside the base 32-second profile. C3 raises Burst by three levels and C5 raises Skill by three levels, so C5 and C6 configurations read level-13 Skill healing parameters when the saved Skill talent is level 10. C1/C4 energy recovery and C6 revival remain outside single-output calculation, as do Melody Loop duration totals, hit counts and rotation healing.",
  label: barbaraDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: barbaraConstellationProjection.talentLevelConstellationBonuses
}
