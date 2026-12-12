import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { xilonenConstellations } from "./constellations.js"
import { xilonenDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(xilonenConstellations)

export const xilonenCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "xilonen.kit.healing", label: "两个火水冰雷源音采样时，爆发治疗前台", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: true,
      minimumPartyElementCount: { elements: ["pyro", "hydro", "cryo", "electro"], count: 2 } },
    ...constellationExecution.capabilities,
    declareSkillCastCapability("xilonen", 5),
    ...declareWeaponHitCapabilities(xilonenDefinition),
    declareHitCapability("xilonen.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "Xilonen",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.517918, talentLevel: 1 },
            { expectedCoefficient: 1.023791, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xilonen.normal.auto.first_hit",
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
      attackKind: "normal",
      characterId: "Xilonen",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "evernight-blessing-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.560221, talentLevel: 1 },
            { expectedCoefficient: 1.107414, talentLevel: 10 }
          ]
        }
      ],
      element: xilonenDefinition.element,
      evaluator: "declared_direct",
      id: "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          // GO 98aafa1f: Characters/Xilonen/index.tsx Nightsoul normal uses auto[9] and DEF.
          parameterIndex: 9,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "defense",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-evernight-blessing-current",
          label: "C6 永夜的赐福 / 当前普通攻击处于永夜祝福状态",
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
              parameterId: "c6-evernight-blessing-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "evernight-blessing-normal-attack-first-hit",
            elementalApplication: { icd: { kind: "none" } },
            id: "evernight-blessing-normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Xilonen",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yohuals-scratch-dash-damage",
          id: "yohuals-scratch-dash",
          snapshotChecks: [
            { expectedCoefficient: 1.792, talentLevel: 1 },
            { expectedCoefficient: 3.2256, talentLevel: 10 }
          ]
        }
      ],
      element: xilonenDefinition.element,
      evaluator: "declared_direct",
      id: "xilonen.skill.yohuals_scratch.dash",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "yohuals-scratch-dash-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Xilonen",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ocelotlicues-ode-initial-hit-damage",
          id: "ocelotlicues-ode-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.8128, talentLevel: 1 },
            { expectedCoefficient: 5.06304, talentLevel: 10 }
          ]
        }
      ],
      element: xilonenDefinition.element,
      evaluator: "declared_direct",
      id: "xilonen.burst.ocelotlicues_ode.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "ocelotlicues-ode-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Xilonen",
      element: xilonenDefinition.element,
      id: "xilonen.skill.source_samples.active",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "source-sample-resistance-reduction",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Xilonen",
      element: xilonenDefinition.element,
      id: "xilonen.burst.healing_rhythm",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "healing-flat",
          parameterIndex: 2,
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
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1 },
      id: "xilonen.passive.portable_armored_sheath.after_nightsoul_burst.defense_percent",
      label: "固有天赋 · 便携铠装层（夜魂迸发后15秒，防御力提高）",
      source: { characterId: "Xilonen", kind: "character", minimumSourceAscension: 4 },
      target: "defensePercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.2 }
    },
    {
      activation: "automatic",
      condition: {
        elements: ["pyro", "hydro", "cryo", "electro"],
        kind: "team_element_count",
        minimum: 2
      },
      id: "xilonen.skill.source-samples.resistance-reduction",
      label: "源音采样 · 对应元素抗性降低",
      source: { characterId: "Xilonen", kind: "character" },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["pyro", "hydro", "cryo", "electro", "geo"] },
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "skill",
          id: "source-sample-resistance-reduction",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Xilonen",
  constellations: xilonenConstellations,
  metrics: [
    {
      characterId: "Xilonen",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "source-sample-resistance-reduction",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.09, talentLevel: 1 },
          { expectedValue: 0.36, talentLevel: 10 }
        ]
      },
      id: "xilonen.skill.source_samples.resistance_reduction",
      kind: "scalar",
      label: "源音采样 / 对应元素抗性降低",
      sourceEffectRequirement: {
        effectIds: ["xilonen.skill.source-samples.resistance-reduction", "xilonen.constellation.2.geo.always_active.resistance_reduction"],
        label: "火水冰雷队员至少两人；不足两人时仅 C2 及以上的岩减抗生效"
      },
      semantic: "resistance_reduction",
      sourceActionId: "xilonen.skill.source_samples.active",
      status: "verified",
      target: "enemy",
      unit: "ratio"
    },
    {
      characterId: "Xilonen",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 500.73764, talentLevel: 1 },
          { expectedValue: 1101.7063, talentLevel: 10 }
        ]
      },
      id: "xilonen.burst.healing_rhythm.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "豹烈律动 / 单次持续治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1.04, talentLevel: 1 },
          { expectedValue: 1.872, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受治疗角色位于欢兴律动范围内" }],
      sourceHealingCapabilityId: "xilonen.kit.healing",
      scalingStat: "defense",
      sourceActionId: "xilonen.burst.healing_rhythm",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Xilonen",
      id: "xilonen.constellation.6.evernight_blessing.nearby_party.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "永夜的赐福 / C6 祝福期间单跳治疗量",
      minimumSourceConstellation: 6,
      ratio: 1.2,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为永夜祝福持续期间附近的队伍角色" }
      ],
      scalingStat: "defense",
      sourceActionId: "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit",
      characterId: "Xilonen",
      id: "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "永夜的赐福 / 普通攻击首段（300%防御力追加伤害）",
      sourceActionId: "xilonen.constellation.6.evernight_blessing.normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The support profile retains Source Sample resistance reduction, damage-relevant C2 branches, healing and cumulative talent levels. C2 stat beneficiaries are matched by their native character element, not the damage element of the selected hit; the effects include on-field and off-field party members. Portable Armored Sheath adds 20% Defense after a reachable Nightsoul Burst. The C6 Evernight normal uses the Nightsoul DEF ratio and adds 300% final DEF to that same hit. Selecting C4 Blooming Blessing applies 65% of source Xilonen's final DEF to eligible normal, charged and plunge hits, including her own, but never Skills/Bursts. The text grants six triggers per recipient; each evaluation starts with all six charges and consumes them only on eligible hits within the selected single-target metric, preserving the explicit preparation choice and excluding cross-action or multi-target consumption. The separate C6 heal is one 120% final DEF tick during Evernight Blessing, not an attack-hit-triggered heal. Additional plunge metrics remain explicitly incomplete; cross-action and multi-target charge consumption and rotation timing remain outside the selected single-target scope in constellations.ts.",
  label: xilonenDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
