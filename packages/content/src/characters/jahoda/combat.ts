import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { jahodaDefinition } from "./definition.js"
import { jahodaConstellations, jahodaConstellationProjection } from "./constellations.js"

export const jahodaCombatCoverage: CharacterCombatCoverage = {
  constellations: jahodaConstellations,
  capabilities: [
    { id: "jahoda.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 7 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "jahoda.kit.weapon-healing-qualification", label: "爆发猫型协调器治疗前台", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("jahoda", 5),
    ...declareWeaponHitCapabilities(jahodaDefinition),
    declareHitCapability("jahoda.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Jahoda",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.416739, talentLevel: 1 },
            { expectedCoefficient: 0.823786, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "jahoda.normal.auto.first_hit",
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
      characterId: "Jahoda",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "savvy-strategy-smoke-bomb-damage",
          id: "savvy-strategy-smoke-bomb",
          snapshotChecks: [
            { expectedCoefficient: 1.59, talentLevel: 1 },
            { expectedCoefficient: 2.862, talentLevel: 10 }
          ]
        }
      ],
      element: jahodaDefinition.element,
      evaluator: "declared_direct",
      id: "jahoda.skill.savvy_strategy_splitting_the_spoils.smoke_bomb.on_miss",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "savvy-strategy-smoke-bomb-damage",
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
      characterId: "Jahoda",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "hidden-aces-seven-tools-of-the-hunter-initial-hit-damage",
          id: "hidden-aces-seven-tools-of-the-hunter-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.072, talentLevel: 1 },
            { expectedCoefficient: 3.7296, talentLevel: 10 }
          ]
        }
      ],
      element: jahodaDefinition.element,
      evaluator: "declared_direct",
      id: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "hidden-aces-seven-tools-of-the-hunter-initial-hit-damage",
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
      characterId: "Jahoda",
      element: jahodaDefinition.element,
      id: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "hidden-aces-seven-tools-of-the-hunter-robot-healing-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "hidden-aces-seven-tools-of-the-hunter-robot-healing-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    ...jahodaConstellationProjection.actionEffects,
    {
      activation: "automatic",
      id: "jahoda.passive.robot_healing.foreground.elemental_mastery",
      label: "固有天赋 · 蜜莓的嘉赏（治疗已准备，前台生命高于70%，元素精通提高100）",
      source: { characterId: "Jahoda", kind: "character", minimumSourceAscension: 4 },
      requiresRecipientOnField: true,
      condition: { kind: "on_field_hp_fraction", comparison: "above", threshold: 0.7 },
      target: "elementalMastery", value: { kind: "fixed", value: 100 }
    }
  ],
  characterId: "Jahoda",
  metrics: [
    {
      characterId: "Jahoda",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "hidden-aces-seven-tools-of-the-hunter-robot-healing-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 500.73764, talentLevel: 1 },
          { expectedValue: 1101.7063, talentLevel: 10 }
        ]
      },
      id: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick",
      includeHealingBonus: true,
      sourceHealingMultipliers: [
        { label: "索酬的巧计 · 水元素人数第一（单跳治疗独立×1.2）", value: 1.2,
          minimumSourceAscension: 1,
          condition: { kind: "party_element_rank", priority: ["pyro", "hydro", "electro", "cryo"], element: "hydro", rank: 1 } },
        { label: "索酬的巧计 · C2满辉水元素人数第二（单跳治疗独立×1.2）", value: 1.2,
          minimumSourceAscension: 1, minimumSourceConstellation: 2, minimumMoonsignLevel: "ascendant_gleam",
          condition: { kind: "party_element_rank", priority: ["pyro", "hydro", "electro", "cryo"], element: "hydro", rank: 2 } }
      ],
      kind: "healing",
      label: "秘器·猎人的七道具 / 猫型家用互助协调器单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "hidden-aces-seven-tools-of-the-hunter-robot-healing-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.79872, talentLevel: 1 },
          { expectedValue: 1.437696, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      sourceHealingCapabilityId: "jahoda.kit.weapon-healing-qualification",
      scalingStat: "attack",
      sourceActionId: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "The selected support metric is one robot healing tick: final ATK × burst[3] + burst[4], then the shared additive healing and incoming-healing bonus pool. A1 independently multiplies the whole heal by 1.2 if Hydro ranks first by actual party count; C2 with Ascendant Gleam also admits Hydro ranked second. Ties follow Pyro > Hydro > Electro > Cryo, absent elements are excluded, ascension 1 is required, and the two branches never stack. C3/C5 apply cumulatively. A4 defaults robot healing to prepared and grants 100 EM only to the actual foreground above 70% HP; damage and support snapshots share this HP ratio. The separate lowest-relative-HP additional heal is not merged. C6 requires Ascendant Gleam and party Pyro/Hydro/Electro/Cryo hit capability to prepare the full-flask window, then grants only Moonsign recipients 5% CR and 40% CD, on or off field. C1 bouncing damage is explicitly uncounted by user decision. No extra damage metric or rotation total is introduced.",
  label: jahodaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: jahodaConstellationProjection.talentLevelConstellationBonuses
}
