import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { yoimiyaConstellations, yoimiyaConstellationProjection } from "./constellations.js"
import { yoimiyaDefinition } from "./definition.js"

export const yoimiyaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "yoimiya.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "yoimiya.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 4 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("yoimiya", 2),
    ...declareWeaponHitCapabilities(yoimiyaDefinition),
    declareHitCapability("yoimiya.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Yoimiya",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.3564, talentLevel: 1 },
            { expectedCoefficient: 0.63585, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "yoimiya.normal.auto.first_hit",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      characterId: "Yoimiya",
      damageKind: "direct",
      damageParts: [
        {
          id: "niwabi-fire-dance-fifth-hit",
          scalingTerms: [
            {
              coefficientMultiplierParameterId: "niwabi-fire-dance-normal-damage-multiplier",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 1.37909, talentLevel: 1 },
                { expectedCoefficient: 1.61744, talentLevel: 10 }
              ],
              coefficientParameterId: "niwabi-fire-dance-fifth-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 1.05864, talentLevel: 1 },
                { expectedCoefficient: 1.88871, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: yoimiyaDefinition.element,
      evaluator: "declared_direct",
      id: "yoimiya.normal.niwabi_fire_dance.fifth_hit.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "niwabi-fire-dance-fifth-hit-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "niwabi-fire-dance-normal-damage-multiplier",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      characterId: "Yoimiya",
      damageKind: "direct",
      damageParts: [
        {
          id: "niwabi-fire-dance-fifth-hit",
          scalingTerms: [
            {
              coefficientMultiplierParameterId: "niwabi-fire-dance-normal-damage-multiplier",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 1.37909, talentLevel: 1 },
                { expectedCoefficient: 1.61744, talentLevel: 10 }
              ],
              coefficientParameterId: "niwabi-fire-dance-fifth-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 1.05864, talentLevel: 1 },
                { expectedCoefficient: 1.88871, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: yoimiyaDefinition.element,
      evaluator: "declared_direct",
      id: "yoimiya.normal.niwabi_fire_dance.fifth_hit.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "niwabi-fire-dance-fifth-hit-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "niwabi-fire-dance-normal-damage-multiplier",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Yoimiya",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ryukin-saxifrage-skill-damage",
          id: "ryukin-saxifrage-initial-arrow",
          snapshotChecks: [
            { expectedCoefficient: 1.272, talentLevel: 1 },
            { expectedCoefficient: 2.2896, talentLevel: 10 }
          ]
        }
      ],
      element: yoimiyaDefinition.element,
      evaluator: "declared_direct",
      id: "yoimiya.burst.ryukin_saxifrage.initial_arrow",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "ryukin-saxifrage-skill-damage",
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
      attackKind: "normal",
      characterId: "Yoimiya",
      damageKind: "direct",
      damageParts: [
        {
          id: "c6-niwabi-fire-dance-fifth-hit-blazing-arrow",
          scalingTerms: [
            {
              coefficientMultiplierParameterId: "niwabi-fire-dance-normal-damage-multiplier",
              coefficientMultiplierSnapshotChecks: [
                { expectedCoefficient: 1.37909, talentLevel: 1 },
                { expectedCoefficient: 1.61744, talentLevel: 10 }
              ],
              coefficientParameterId: "niwabi-fire-dance-fifth-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 1.05864, talentLevel: 1 },
                { expectedCoefficient: 1.88871, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: yoimiyaDefinition.element,
      evaluator: "declared_direct",
      id: "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "niwabi-fire-dance-fifth-hit-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "niwabi-fire-dance-normal-damage-multiplier",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-naganohara-meteor-swarm-ready",
          label: "C6 长野原龙势流星群：焰硝庭火舞普攻追加炽焰箭的期望伤害",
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
              parameterId: "c6-naganohara-meteor-swarm-ready",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0.6, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-niwabi-fire-dance-fifth-hit-blazing-arrow",
            id: "c6-niwabi-fire-dance-fifth-hit-blazing-arrow",
            expectedTriggerProbability: 0.5,
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    ...yoimiyaConstellationProjection.actionEffects,
    {
      activation: "automatic",
      id: "yoimiya.passive.tricks_of_the_trouble_maker.full_stacks.pyro_damage_bonus",
      label: "袖火百景图 · 此前焰硝庭火舞普攻已叠满10层（本人火元素伤害提高20%）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "默认此前本人在前台施放E并以普攻叠满10层，取值仍在最近一次叠层刷新的3秒窗口内；可在该窗口读取Q或已发射箭矢，不模拟首轮叠层，也不把E结束等同于已有层数立即清空。"
      },
      source: { characterId: "Yoimiya", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: { elements: ["pyro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.2 }
    },
    {
      activation: "automatic",
      id: "yoimiya.passive.summernights_dawn.full_stacks.party_attack_percent",
      label: "炎昼风物诗 · 满层袖火百景图后施放Q（其他队友攻击力提高20%）",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "默认宵宫在袖火百景图满10层时已施放Q，当前处于15秒增益窗口；按施放时层数固定10%＋10×1%，其他队友前后台均受益，宵宫本人不受益，后续A1层数消失不撤回本次Q的加攻快照。"
      },
      source: { characterId: "Yoimiya", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 0.2 }
    }
  ],
  characterId: "Yoimiya",
  constellations: yoimiyaConstellations,
  metrics: [
    {
      actionId: "yoimiya.normal.niwabi_fire_dance.fifth_hit.hydro_aura_vaporize",
      characterId: "Yoimiya",
      id: "yoimiya.normal.niwabi_fire_dance.fifth_hit.hydro_aura_vaporize",
      kind: "damage",
      label: "焰硝庭火舞 / 第五段普攻·水底蒸发",
      sourceActionId: "yoimiya.normal.niwabi_fire_dance.fifth_hit.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yoimiya.normal.niwabi_fire_dance.fifth_hit.cryo_aura_melt",
      characterId: "Yoimiya",
      id: "yoimiya.normal.niwabi_fire_dance.fifth_hit.cryo_aura_melt",
      kind: "damage",
      label: "焰硝庭火舞 / 第五段普攻·冰底融化",
      sourceActionId: "yoimiya.normal.niwabi_fire_dance.fifth_hit.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction",
      characterId: "Yoimiya",
      id: "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "长野原龙势流星群 / 第五段追加炽焰箭期望伤害（无反应）",
      sourceActionId: "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected core action is one fifth normal-attack hit during Niwabi Fire-Dance: Attack × auto[4] × skill[3], with separate Hydro-aura Vaporize and Cryo-aura Melt alternatives. Effective talent levels include cumulative C3 skill and C5 burst upgrades. The independent C6 Blazing Arrow retains its normal-attack identity and 50% trigger probability × 60% original fifth-hit base; it does not inherit Vaporize or Melt and is not an Aurous Blaze burst explosion. A1 assumes ten stacks were previously prepared on field and its last refreshed three-second window still covers the evaluated hit, including Q; it supplies 20% self-only Pyro Damage Bonus after ascension one. A4 assumes Q was already cast at ten A1 stacks: other party members receive 20% Attack for the prepared fifteen-second window, including off-field recipients, while Yoimiya herself is excluded. This uses the stacks at Q cast rather than the later live A1 count. C2 automatically prepares the prior Pyro-critical-hit window and gives Yoimiya 25% Pyro Damage Bonus, including off-field triggering and retention; it does not force the current hit to crit. C1 retains its explicit marked-enemy-defeated selection. C4 cooldown reduction remains explicitly unimplemented by user decision; no explosion frequency or extra skill casts are inferred. Full normal-attack ICD sequences, mark transfers, burst-explosion counts and rotations remain outside these single-event metrics.",
  label: yoimiyaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: yoimiyaConstellationProjection.talentLevelConstellationBonuses
}
