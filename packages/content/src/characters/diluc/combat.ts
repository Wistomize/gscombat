import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { dilucConstellationProjection, dilucConstellations } from "./constellations.js"
import { dilucDefinition } from "./definition.js"

export const dilucCombatCoverage: CharacterCombatCoverage = {
  constellations: dilucConstellations,
  capabilities: [
    { id: "diluc.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("diluc", 3, {"castsPerUse":3}),
    ...declareWeaponHitCapabilities(dilucDefinition),
    declareHitCapability("diluc.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "searing-onslaught-first-hit-damage",
          id: "searing-onslaught-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.944, talentLevel: 1 },
            { expectedCoefficient: 1.6992, talentLevel: 10 }
          ]
        }
      ],
      element: dilucDefinition.element,
      evaluator: "declared_direct",
      id: "diluc.skill.searing_onslaught.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "searing-onslaught-first-hit-damage",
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
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "searing-onslaught-third-hit-damage",
          id: "searing-onslaught-third-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.288, talentLevel: 1 },
            { expectedCoefficient: 2.3184, talentLevel: 10 }
          ]
        }
      ],
      element: dilucDefinition.element,
      evaluator: "declared_direct",
      id: "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "searing-onslaught-third-hit-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "searing-onslaught-third-hit-damage",
          id: "searing-onslaught-third-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.288, talentLevel: 1 },
            { expectedCoefficient: 2.3184, talentLevel: 10 }
          ]
        }
      ],
      element: dilucDefinition.element,
      evaluator: "declared_direct",
      id: "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "searing-onslaught-third-hit-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dawn-slash-damage",
          id: "dawn-initial-slash",
          snapshotChecks: [
            { expectedCoefficient: 2.04, talentLevel: 1 },
            { expectedCoefficient: 3.672, talentLevel: 10 }
          ]
        }
      ],
      element: dilucDefinition.element,
      evaluator: "declared_direct",
      id: "diluc.burst.dawn.initial_slash",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dawn-slash-damage",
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
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.89698, talentLevel: 1 },
            { expectedCoefficient: 1.7731, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "diluc.normal.auto.first_hit",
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
      characterId: "Diluc",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "c6-post-searing-onslaught-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.89698, talentLevel: 1 },
            { expectedCoefficient: 1.7731, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit",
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
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-post-searing-onslaught-normal-attack-current",
          label: "C6 清算黑暗的炎之剑：施放逆焰之刃后的下一次普通攻击",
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
              parameterId: "c6-post-searing-onslaught-normal-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-post-searing-onslaught-normal-attack-first-hit",
            id: "c6-post-searing-onslaught-normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "diluc.passive.blessing_of_phoenix.pyro_damage_bonus",
      label: "熔毁之翼 · 黎明火元素附魔期间自身火元素伤害提高20%",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认默认已施放黎明并处于其后火伤增益窗口；不回溯给当次黎明初始斩击，不改变明确无附魔的普通攻击元素。"
      },
      source: { characterId: "Diluc", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: {
        elements: ["pyro"],
        excludedActionIds: ["diluc.burst.dawn.initial_slash"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.2 }
    },
    ...dilucConstellationProjection.actionEffects
  ],
  characterId: "Diluc",
  metrics: [
    {
      actionId: "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
      characterId: "Diluc",
      id: "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
      kind: "damage",
      label: "逆焰之刃 / 第三段·水底蒸发",
      sourceActionId: "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt",
      characterId: "Diluc",
      id: "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt",
      kind: "damage",
      label: "逆焰之刃 / 第三段·冰底融化",
      sourceActionId: "diluc.skill.searing_onslaught.third_hit.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit",
      characterId: "Diluc",
      id: "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "清算黑暗的炎之剑 / C6 逆焰之刃后无附魔普通攻击首段",
      sourceActionId: "diluc.constellation.6.flaming_sword_nemesis.post_searing_onslaught.normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One first Searing Onslaught hit, Dawn's initial slash, and one uninfused normal first hit remain verified lower-level baseline actions. The selected core action is the third Searing Onslaught hit: Attack × skill[2]. The pinned snapshot gives skill[2] as 1.288 at Skill Level 1 and 2.3184 at Level 10; the fixed Genshin Optimizer sheet maps the first, second, and third Searing Onslaught hits to skill[0], skill[1], and skill[2]. Mutually exclusive no-reaction, Hydro-aura Vaporize and Cryo-aura Melt alternatives reuse this exact third hit; they do not form a sequence or rotation. C1's enemy-above-half-health 15% Damage Bonus and C2's manually confirmed full three-stack 30% Attack bonus remain default-off choices applying only to Diluc. C4 automatically prepares the reviewed two-second cadence for the selected third hit and adds 40% Damage Bonus, including its reaction variants, but not the first skill hit. At ascension four, Blessing of Phoenix automatically prepares the reviewed post-Dawn window and grants Diluc 20% Pyro Damage Bonus, excluding Dawn's current initial slash. The declared uninfused Normal Attacks remain Physical. C6's dedicated metric is unavailable through C5, and both maintained evaluation entries reject requests below C6. At C6 it evaluates one uninfused first Normal Attack after Searing Onslaught with the constellation's automatic 30% Damage Bonus. Its 30% Attack Speed and preservation of the normal-attack sequence change timing rather than this one hit's expected damage. The selected model does not infer enemy HP, receiving hits, stack timing, or rotations. Dawn's traveling phoenix and terminal explosion, automatic post-burst Pyro infusion, and other unmodeled character states remain outside the maintained single-hit metrics.",
  label: dilucDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: dilucConstellationProjection.talentLevelConstellationBonuses
}
