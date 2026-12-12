import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { faruzanConstellations } from "./constellations.js"
import { faruzanDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(faruzanConstellations)

export const faruzanCombatCoverage: CharacterCombatCoverage = {
  constellations: faruzanConstellations,
  capabilities: [
    { id: "faruzan.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "faruzan.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 6 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("faruzan", 3),
    ...constellationExecution.capabilities,
    ...declareWeaponHitCapabilities(faruzanDefinition),
    declareHitCapability("faruzan.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Faruzan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "wind-realm-of-nasana-skill-damage",
          id: "wind-realm-of-nasana-skill-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.488, talentLevel: 1 },
            { expectedCoefficient: 2.6784, talentLevel: 10 }
          ]
        }
      ],
      element: faruzanDefinition.element,
      evaluator: "declared_direct",
      id: "faruzan.skill.wind_realm_of_nasamjnin.skill_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "wind-realm-of-nasana-skill-damage",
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
      characterId: "Faruzan",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "the-winds-secret-ways-initial-hit-damage",
          id: "the-winds-secret-ways-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 3.776, talentLevel: 1 },
            { expectedCoefficient: 6.7968, talentLevel: 10 }
          ]
        }
      ],
      element: faruzanDefinition.element,
      evaluator: "declared_direct",
      id: "faruzan.burst.the_winds_secret_ways.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "the-winds-secret-ways-initial-hit-damage",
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
      characterId: "Faruzan",
      element: faruzanDefinition.element,
      id: "faruzan.burst.the_winds_secret_ways.prayerful_wind_benefit",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Faruzan",
      element: faruzanDefinition.element,
      id: "faruzan.burst.the_winds_secret_ways.perfidious_wind_bale",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-resistance-reduction",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: "faruzan.burst.prayerful_wind_benefit.anemo_damage_bonus",
      label: "祈风之赐 · 风元素伤害加成",
      source: { characterId: "Faruzan", kind: "character" },
      target: "damageBonus",
      targetFilter: { elements: ["anemo"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      }
    },
    {
      activation: "maximum_reachable",
      id: "faruzan.burst.perfidious_wind_bale.anemo_resistance_reduction",
      label: "诡风之祸 · 风元素抗性降低",
      source: { characterId: "Faruzan", kind: "character" },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["anemo"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-resistance-reduction",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Faruzan",
  metrics: [
    {
      characterId: "Faruzan",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.18, talentLevel: 1 },
          { expectedValue: 0.324, talentLevel: 10 }
        ]
      },
      id: "faruzan.burst.prayerful_wind_benefit.anemo_damage_bonus",
      kind: "scalar",
      label: "抟风秘道 / 祈风之赐·风元素伤害加成",
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受益角色位于旋风脉冲的祈风之赐范围内" }
      ],
      semantic: "damage_bonus",
      sourceActionId: "faruzan.burst.the_winds_secret_ways.prayerful_wind_benefit",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      characterId: "Faruzan",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "the-winds-secret-ways-anemo-resistance-reduction",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.3, talentLevel: 1 },
          { expectedValue: 0.3, talentLevel: 10 }
        ]
      },
      id: "faruzan.burst.perfidious_wind_bale.anemo_resistance_reduction",
      kind: "scalar",
      label: "抟风秘道 / 诡风之祸·风元素抗性降低",
      semantic: "resistance_reduction",
      sourceActionId: "faruzan.burst.the_winds_secret_ways.perfidious_wind_bale",
      status: "verified",
      target: "enemy",
      unit: "ratio"
    }
  ],
  detail:
    "Faruzan's selected indicators are her own support outputs, not filler personal damage. Prayerful Wind's Benefit grants one nearby recipient Anemo Damage Bonus from burst[1], and Perfidious Wind's Bale separately exposes 30% Anemo resistance reduction. C3 and C5 cumulatively raise Skill and Burst levels. When explicitly selected, C6 adds 40% Anemo Crit DMG to any affected character's Anemo damage; the on-field restriction belongs only to the Pressurized Collapse trigger. For C6 equipment qualification, Prayerful Wind is assumed prepared, but the actual foreground must have its own damage-hit capability; only then does Faruzan supply sustained Skill hits on or off field. Unknown foreground cannot borrow another background teammate's trigger. The shared three-second trigger interval is not converted into a rotation hit count, and the user explicitly excluded an independent Pressurized Collapse damage indicator. Hurricane Arrows, duration, energy restoration and rotation behavior remain explicitly unmodeled.",
  label: faruzanDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
