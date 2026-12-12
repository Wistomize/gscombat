import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { arlecchinoDefinition } from "./definition.js"
import { arlecchinoBloodfireActionId, arlecchinoConstellations, arlecchinoConstellationProjection } from "./constellations.js"

export const arlecchinoCombatCoverage: CharacterCombatCoverage = {
  constellations: arlecchinoConstellations,
  healingReception: "own_kit_only",
  capabilities: [
    { id: "arlecchino.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "arlecchino.kit.bond-of-life-gain", label: "回收血偿勒令获得自身生命之契", kind: "bond_of_life_gain", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "arlecchino.kit.healing", label: "元素爆发自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("arlecchino", 4),
    { id: "arlecchino.kit.bond-of-life-change", label: "红死之宴普攻持续消耗自身生命之契", kind: "bond_of_life_change", recipient: "self", sustained: true, sourceFieldPresence: "on_field" },
    ...declareWeaponHitCapabilities(arlecchinoDefinition),
    declareHitCapability("arlecchino.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Arlecchino",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "balemoon-rising-aoe-damage",
          id: "balemoon-rising-aoe",
          snapshotChecks: [
            { expectedCoefficient: 3.704, talentLevel: 1 },
            { expectedCoefficient: 6.6672, talentLevel: 10 }
          ]
        }
      ],
      element: arlecchinoDefinition.element,
      evaluator: "declared_direct",
      id: "arlecchino.burst.balemoon_rising.aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "balemoon-rising-aoe-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 100,
          id: "bond-of-life-percent",
          label: "施放爆发前生命之契（生命值上限百分比）",
          maximumValue: 200,
          minimumValue: 0
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Arlecchino",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "all-is-ash-spike-damage",
          id: "all-is-ash-spike",
          snapshotChecks: [
            { expectedCoefficient: 0.1484, talentLevel: 1 },
            { expectedCoefficient: 0.26712, talentLevel: 10 }
          ]
        }
      ],
      element: arlecchinoDefinition.element,
      evaluator: "declared_direct",
      id: "arlecchino.skill.all_is_ash.spike",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "all-is-ash-spike-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      characterId: "Arlecchino",
      damageKind: "direct",
      damageParts: [
        {
          id: "masque-of-the-red-death-normal-attack-first-hit-at-full-bond",
          scalingTerms: [
            {
              coefficientParameterId: "masque-of-the-red-death-normal-attack-first-hit",
              snapshotChecks: [
                { expectedCoefficient: 0.475004, talentLevel: 1 },
                { expectedCoefficient: 0.938961, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "masque-of-the-red-death-normal-attack-bond-life-increase",
              coefficientMultiplierScenarioParameterId: "bond-of-life-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              snapshotChecks: [
                { expectedCoefficient: 1.204, talentLevel: 1 },
                { expectedCoefficient: 2.38, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: arlecchinoDefinition.element,
      evaluator: "declared_direct",
      id: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "masque-of-the-red-death-normal-attack-first-hit",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "masque-of-the-red-death-normal-attack-bond-life-increase",
          parameterIndex: 11,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 100,
          id: "bond-of-life-percent",
          label: "命中前生命之契（至少30%，生命值上限百分比）",
          maximumValue: 200,
          minimumValue: 30
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      characterId: "Arlecchino",
      damageKind: "direct",
      damageParts: [
        {
          id: "masque-of-the-red-death-normal-attack-first-hit-at-full-bond",
          scalingTerms: [
            {
              coefficientParameterId: "masque-of-the-red-death-normal-attack-first-hit",
              snapshotChecks: [
                { expectedCoefficient: 0.475004, talentLevel: 1 },
                { expectedCoefficient: 0.938961, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "masque-of-the-red-death-normal-attack-bond-life-increase",
              coefficientMultiplierScenarioParameterId: "bond-of-life-percent",
              coefficientMultiplierScenarioParameterScale: 0.01,
              snapshotChecks: [
                { expectedCoefficient: 1.204, talentLevel: 1 },
                { expectedCoefficient: 2.38, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: arlecchinoDefinition.element,
      evaluator: "declared_direct",
      id: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "masque-of-the-red-death-normal-attack-first-hit",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "auto",
          id: "masque-of-the-red-death-normal-attack-bond-life-increase",
          parameterIndex: 11,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 100,
          id: "bond-of-life-percent",
          label: "命中前生命之契（至少30%，生命值上限百分比）",
          maximumValue: 200,
          minimumValue: 30
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Arlecchino", damageKind: "direct", element: "pyro", evaluator: "declared_direct",
      fieldPresence: "on_field", id: arlecchinoBloodfireActionId, kind: "damage", talentSlot: "passive",
      status: "verified",
      damageParts: [{ id: "balemoon-bloodfire", scalingTerms: [{ fixedCoefficient: 9, stat: "attack" }] }],
      parameterReferences: [{ groupId: "constellation2", id: "balemoon-bloodfire-attack-ratio", path: [0], source: "raw" }],
      timeline: { duration: 1, damageEvents: [{ at: 0, id: "balemoon-bloodfire", damagePartId: "balemoon-bloodfire",
        minimumSourceAscension: 1, minimumSourceConstellation: 2, snapshot: "hit" }] }
    }
  ],
  actionEffects: [
    ...arlecchinoConstellationProjection.actionEffects,
    {
      activation: "automatic", id: "arlecchino.passive.the_balemoon_alone_may_know.pyro_damage_bonus",
      label: "唯厄月可知晓 · 战斗中本人40%火元素伤害加成",
      source: { characterId: "Arlecchino", kind: "character" }, target: "damageBonus",
      targetFilter: { recipientSourceRelation: "source", elements: ["pyro"] },
      value: { kind: "talent_parameter", parameter: { groupId: "passive3",
        id: "the-balemoon-alone-shall-know-pyro-damage-bonus", parameterIndex: 0, source: "talent", talentSlot: "passive" } }
    }
  ],
  characterId: "Arlecchino",
  metrics: [
    {
      actionId: "arlecchino.burst.balemoon_rising.aoe",
      characterId: "Arlecchino",
      id: "arlecchino.burst.balemoon_rising.aoe",
      kind: "damage",
      label: "厄月将升 / 单次范围伤害（C6 按当前生命之契追加倍率）",
      sourceActionId: "arlecchino.burst.balemoon_rising.aoe",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize",
      characterId: "Arlecchino",
      id: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize",
      kind: "damage",
      label: "红死之宴 / 强化第一段普攻·水底蒸发",
      sourceActionId: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.cryo_aura_melt",
      characterId: "Arlecchino",
      id: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.cryo_aura_melt",
      kind: "damage",
      label: "红死之宴 / 强化第一段普攻·冰底融化",
      sourceActionId: "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: arlecchinoBloodfireActionId, characterId: "Arlecchino", id: arlecchinoBloodfireActionId,
      kind: "damage", label: "厄月血火 / 回收血偿勒令·结单次伤害（无反应）",
      minimumSourceConstellation: 2, sourceActionId: arlecchinoBloodfireActionId, status: "verified", target: "enemy"
    }
  ],
  detail:
    "Masque's first normal hit uses ATK × (auto[0] + (auto[11] + C1 1.0) × pre-hit Bond ratio), with an approved 30–200% input and 100% default; Q retains 0–200%. Existing equipment may raise the bounded action parameter. One source-owned innate 40% Pyro bonus applies to all own Pyro damage, without duplicating the former normal intrinsic. C6 retains its prepared post-E normal/burst hit crit and Q's 7 × ATK × Bond same-hit addition. C2 Bloodfire is one separately selectable, on-field, ascension-one-gated 900% ATK passive Pyro hit with recovery/cooldown ready; it is not skill/burst damage and never inherits C6 normal/burst crit. No healing amount, Bond consumption history, hit-frequency cooldown reductions or full rotation is inferred. Stable existing action IDs remain unchanged.",
  label: arlecchinoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: arlecchinoConstellationProjection.talentLevelConstellationBonuses
}
