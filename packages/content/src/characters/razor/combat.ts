import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { razorConstellations, razorConstellationProjection } from "./constellations.js"
import { razorDefinition } from "./definition.js"

export const razorCombatCoverage: CharacterCombatCoverage = {
  constellations: razorConstellations,
  capabilities: [
    { id: "razor.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "razor.kit.self-aura", label: "雷牙期间自身雷附着", kind: "self_aura", elements: ["electro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("razor", 5),
    { ...declareSkillCastCapability("razor", 5, { cooldownMultiplier: 0.82 }), id: "razor.kit.passive-skill-cooldown", minimumSourceAscension: 1 },
    { id: "razor.kit.passive-skill-reset", label: "觉醒 · 已准备E→Q→E", kind: "skill_reset",
      minimumSourceAscension: 1, recipient: "self", sourceFieldPresence: "any", sustained: false },
    ...declareWeaponHitCapabilities(razorDefinition),
    declareHitCapability("razor.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Razor",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "claw-and-thunder-point-press-damage",
          id: "claw-and-thunder-point-press",
          snapshotChecks: [
            { expectedCoefficient: 1.992, talentLevel: 1 },
            { expectedCoefficient: 3.5856, talentLevel: 10 }
          ]
        }
      ],
      element: razorDefinition.element,
      evaluator: "declared_direct",
      id: "razor.skill.claw_and_thunder.point_press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "claw-and-thunder-point-press-damage",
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
      characterId: "Razor",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lightning-fang-initial-hit-damage",
          id: "lightning-fang-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.6, talentLevel: 1 },
            { expectedCoefficient: 2.88, talentLevel: 10 }
          ]
        }
      ],
      element: razorDefinition.element,
      evaluator: "declared_direct",
      id: "razor.burst.lightning_fang.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "lightning-fang-initial-hit-damage",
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
      characterId: "Razor",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.9592, talentLevel: 1 },
            { expectedCoefficient: 1.7113, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "razor.normal.auto.first_hit",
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
      characterId: "Razor",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-fourth-hit-damage",
          id: "lightning-fang-normal-attack-fourth-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.36048, talentLevel: 1 },
            { expectedCoefficient: 2.42722, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "razor.burst.lightning_fang.normal.fourth_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-fourth-hit-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Razor",
      damageKind: "direct",
      damageParts: [
        {
          id: "lightning-fang-wolf-spirit-fourth-hit",
          scalingTerms: [
            {
              coefficientMultiplierParameterId: "lightning-fang-wolf-spirit-damage-multiplier",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 0.24, talentLevel: 1 },
                { expectedCoefficient: 0.432, talentLevel: 10 }
              ],
              coefficientParameterId: "normal-attack-fourth-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 1.36048, talentLevel: 1 },
                { expectedCoefficient: 2.42722, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: razorDefinition.element,
      evaluator: "declared_direct",
      id: "razor.burst.lightning_fang.wolf_spirit.fourth_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-fourth-hit-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "burst",
          id: "lightning-fang-wolf-spirit-damage-multiplier",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  characterId: "Razor",
  actionEffects: [
    {
      activation: "active",
      id: "razor.passive.hunger.low_energy.energy_recharge",
      label: "饥饿 · 自身元素能量低于 50%（元素充能效率提高 30%）",
      selectionMode: "optional",
      source: { characterId: "Razor", kind: "character", minimumSourceAscension: 4 },
      target: "energyRecharge",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.3 }
    },
    {
      activation: "automatic",
      id: "razor.locked_passive.surging_thunder.wolf_spirit.attack_additive_damage",
      label: "魔女的前夜礼·苍雷奔涌 · 雷狼伤害追加雷泽70%攻击力",
      source: { characterId: "Razor", kind: "character" },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["razor.burst.lightning_fang.wolf_spirit.fourth_hit"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 0.7 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "attack"
      }
    },
    {
      activation: "active",
      condition: { kind: "hexerei_secret_rite" },
      id: "razor.locked_passive.surging_thunder.overflowing_electro_sigil.lightning_strike",
      label: "魔女的前夜礼·苍雷奔涌 · 雷之印溢出时雷狼落雷（冷却已就绪）",
      selectionMode: "optional",
      source: { characterId: "Razor", kind: "character" },
      target: "additionalDamageEvent",
      targetFilter: { recipientSourceRelation: "source" },
      value: {
        canCrit: true,
        coefficient: { kind: "fixed", value: 1.5 },
        element: "electro",
        expectedTriggerProbability: 1,
        kind: "additional_damage_event",
        reactionPolicy: "none",
        scalingStat: "attack"
      }
    },
    ...razorConstellationProjection.actionEffects
  ],
  metrics: [
    {
      actionId: "razor.burst.lightning_fang.normal.fourth_hit",
      characterId: "Razor",
      id: "razor.burst.lightning_fang.normal.fourth_hit",
      kind: "damage",
      label: "雷牙 / 状态普通攻击四段（无反应）",
      sourceActionId: "razor.burst.lightning_fang.normal.fourth_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected core action is Razor's fourth Physical normal hit while Lightning Fang is active; the Wolf Within strike remains a separate verified action. Surging Thunder adds 70% of Razor's Attack to the wolf strike. Its Hexerei Sigil-overflow lightning and C6 charged-claymore lightning remain optional independent events. C1 pickup damage, C4 enemy defense reduction and upgraded C6 consumed-Sigil CRIT bonuses use reviewed prepared windows; C2 low-target-HP CRIT remains an explicit hit-only choice. Upgraded C6 requires Razor's own homework, not two Hexerei members. A1 uses an 18% skill cooldown reduction and one prepared burst reset for equipment opportunities only. A4 requires ascension four and an explicit, default-off choice that Razor's own energy is below 50%, providing 30% self-only recharge on or off field; burst use does not imply low current energy. Sigil generation history and rotation behavior remain unmodeled.",
  label: razorDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: razorConstellationProjection.talentLevelConstellationBonuses
}
