import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { chevreuseConstellationProjection, chevreuseConstellations } from "./constellations.js"
import { chevreuseDefinition } from "./definition.js"

export const chevreuseCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "chevreuse.kit.healing", label: "长按元素战技治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("chevreuse", 8),
    ...chevreuseConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(chevreuseDefinition),
    declareHitCapability("chevreuse.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Chevreuse",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "explosive-shell-damage",
          id: "explosive-shell",
          snapshotChecks: [
            { expectedCoefficient: 3.6816, talentLevel: 1 },
            { expectedCoefficient: 6.62688, talentLevel: 10 }
          ]
        }
      ],
      element: chevreuseDefinition.element,
      evaluator: "declared_direct",
      id: "chevreuse.burst.ring_of_bursting_grenades.explosive_shell",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "explosive-shell-damage",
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
      characterId: "Chevreuse",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "short-range-rapid-interdiction-fire-press-damage",
          id: "short-range-rapid-interdiction-fire-press",
          snapshotChecks: [
            { expectedCoefficient: 1.152, talentLevel: 1 },
            { expectedCoefficient: 2.0736, talentLevel: 10 }
          ]
        }
      ],
      element: chevreuseDefinition.element,
      evaluator: "declared_direct",
      id: "chevreuse.skill.short_range_rapid_interdiction_fire.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "short-range-rapid-interdiction-fire-press-damage",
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
      characterId: "Chevreuse",
      element: chevreuseDefinition.element,
      id: "chevreuse.passive.vertical_force_coordination.attack_buff",
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive2",
          id: "vertical-force-coordination-attack-bonus-per-1000-hp",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        {
          groupId: "passive2",
          id: "vertical-force-coordination-attack-bonus-cap",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: {
        allowedElements: ["pyro", "electro"],
        kind: "team_element_subset",
        requiredElements: ["pyro", "electro"]
      },
      id: "chevreuse.passive.vanguards_coordinated_tactics.pyro_electro_resistance_reduction",
      label: "尖兵协同战法 · 超载后火/雷元素抗性降低",
      source: { characterId: "Chevreuse", kind: "character", minimumSourceAscension: 1 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["pyro", "electro"] },
      value: { kind: "fixed", value: 0.4 }
    },
    {
      activation: "automatic",
      id: "chevreuse.passive.vertical_force_coordination.attack_bonus",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "any", capability: {
          kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "any",
          elements: ["pyro"], counterpartElements: ["electro"]
        } },
        explanation: "队伍能够触发超载时默认已发射超量装药弹，加攻不要求纯火雷队。"
      },
      label: "纵阵武力统筹 · 火雷角色攻击力提升",
      source: { characterId: "Chevreuse", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientNativeElements: ["pyro", "electro"] },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 0.4 },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.001,
          parameter: {
            groupId: "passive2",
            id: "vertical-force-coordination-attack-bonus-per-1000-hp",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    ...chevreuseConstellationProjection.actionEffects
  ],
  characterId: "Chevreuse",
  constellations: chevreuseConstellations,
  metrics: [
    {
      characterId: "Chevreuse",
      id: "chevreuse.passive.vertical_force_coordination.attack_bonus",
      kind: "scalar",
      label: "纵阵武力统筹 / 火雷角色攻击力提升",
      maximumValue: 0.4,
      ratioParameter: {
        reference: {
          groupId: "passive2",
          id: "vertical-force-coordination-attack-bonus-per-1000-hp",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        snapshotChecks: [{ expectedValue: 0.01, talentLevel: 1 }],
        valueMultiplier: 0.001
      },
      minimumSourceAscension: 4,
      sourceEffectRequirement: { effectIds: ["chevreuse.passive.vertical_force_coordination.attack_bonus"], label: "队伍可触发超载，受益角色为火或雷元素" },
      recipientRequirements: [],
      scalingStat: "hp",
      semantic: "attack_buff",
      sourceActionId: "chevreuse.passive.vertical_force_coordination.attack_buff",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "One Ring of Bursting Grenades explosive grenade hit and one Short-Range Rapid Interdiction Fire press hit remain verified attack-scaling Pyro actions for lower-level calculation, but neither is a selected metric because Chevreuse's role-defining output is her support effect. The selected metric calculates Vertical Force Coordination's Attack bonus after an Overcharged Ball from the held Skill hits: Chevreuse's final max HP × (passive2[0] ÷ 1,000), capped at passive2[2], or final max HP × 0.00001 capped at 40%. It is available only after Ascension 4, requires a reachable Overloaded reaction (other elements are allowed), and affects nearby Pyro or Electro party members for 30 seconds; the displayed recipient is manually selected and its element eligibility is declared here rather than inferred from a current main DPS. For a complete Pyro/Electro party, maximum-reachable evaluation resolves Vanguard's Coordinated Tactics after Overloaded as 40% Pyro/Electro Resistance reduction. At C6, three reached Skill-healing stacks resolve as 60% Pyro/Electro Damage Bonus. C3 raises Skill level and C5 raises Burst level, but neither changes these support values. Applicable equipment and party stat effects are resolved by the shared source-stat evaluator. Reaction timing and independently expiring stacks are not simulated; those boundaries do not exclude cumulative constellations or applicable external stat effects.",
  label: chevreuseDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: chevreuseConstellationProjection.talentLevelConstellationBonuses
}
