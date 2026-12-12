import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { alhaithamConstellations, alhaithamConstellationProjection } from "./constellations.js"
import { alhaithamDefinition } from "./definition.js"

export const alhaithamCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "alhaitham.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "alhaitham.kit.normal-infusion", label: "琢光镜草元素普攻重击", kind: "normal_attack_infusion", elements: ["dendro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("alhaitham", 10),
    ...declareWeaponHitCapabilities(alhaithamDefinition),
    declareHitCapability("alhaitham.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
    { ...declareHitCapability("alhaitham.kit.sustained_skill_hits", "琢光镜仅当前台存在时持续战技命中", ["skill"], ["dendro"], true, "on_field"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Alhaitham",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.495257, talentLevel: 1 },
            { expectedCoefficient: 0.978996, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "alhaitham.normal.auto.first_hit",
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
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "normal-attack-first-hit",
            elementalApplication: {
              activation: "while_element_overridden",
              icd: { groupId: "alhaitham.normal", kind: "standard" }
            },
            elementOverrideTarget: "normal_attack",
            id: "normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Alhaitham",
      damageKind: "direct",
      damageParts: [
        {
          id: "chisel-light-mirror-projection-attack",
          scalingTerms: [
            {
              coefficientParameterId:
                "chisel-light-mirror-projection-attack-attack-ratio",
              snapshotChecks: [
                { expectedCoefficient: 0.672, talentLevel: 1 },
                { expectedCoefficient: 1.2096, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId:
                "chisel-light-mirror-projection-attack-elemental-mastery-ratio",
              snapshotChecks: [
                { expectedCoefficient: 1.344, talentLevel: 1 },
                { expectedCoefficient: 2.4192, talentLevel: 10 }
              ],
              stat: "elementalMastery"
            }
          ]
        }
      ],
      element: "dendro",
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "alhaitham.skill.particular_field_fetters_of_phenomena.chisel_light_mirror_projection_attack.spread",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 谜林道破",
          maximumValueParameterId: "a4-maximum-damage-bonus",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.001, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "chisel-light-mirror-projection-attack-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "chisel-light-mirror-projection-attack-elemental-mastery-ratio",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-damage-bonus-per-elemental-mastery",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "a4-maximum-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: alhaithamConstellationProjection.actionEffects,
  characterId: "Alhaitham",
  constellations: alhaithamConstellations,
  detail:
    "The maintained projection metric is one on-field Dendro skill hit with Attack and Elemental Mastery scaling, not a three-hit mirror total; it uses Spread and the ascension-four capped EM damage bonus. C2 automatically prepares four stacks for 200 EM. One team-stable C4 choice selects 0 to 3 consumed mirrors, default zero: other teammates receive 30 EM per consumed mirror and the source receives 10% Dendro bonus per generated mirror. C6 always generates three mirrors and automatically prepares the same-source 10% CRIT Rate and 70% CRIT DMG window. These timed buffs may persist off field, but the projection action cannot. C1 hit-frequency cooldown reduction remains explicitly unimplemented. The raw first normal remains a physical baseline; self infusion, full mirror sequences, timing and rotations are not added by this batch.",
  label: alhaithamDefinition.name,
  metrics: [
    {
      actionId:
        "alhaitham.skill.particular_field_fetters_of_phenomena.chisel_light_mirror_projection_attack.spread",
      id: "alhaitham.skill.particular_field_fetters_of_phenomena.chisel_light_mirror_projection_attack.spread",
      sourceActionId:
        "alhaitham.skill.particular_field_fetters_of_phenomena.chisel_light_mirror_projection_attack.spread",
      characterId: "Alhaitham",
      kind: "damage",
      label: "共相·理式摹写 / 琢光镜光幕攻击单段 · 蔓激化",
      status: "verified",
      target: "enemy"
    }
  ],
  status: "draft",
  talentLevelConstellationBonuses: alhaithamConstellationProjection.talentLevelConstellationBonuses
}
