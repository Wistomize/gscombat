import { mualaniConstellations, mualaniConstellationProjection, mualaniLegacyC6ActionId } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { mualaniDefinition } from "./definition.js"

export const mualaniCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("mualani", 5),
    ...declareWeaponHitCapabilities(mualaniDefinition),
    declareHitCapability("mualani.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "Mualani",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.51396, talentLevel: 1 },
            { expectedCoefficient: 0.925128, talentLevel: 10 }
          ]
        }
      ],
      element: mualaniDefinition.element,
      evaluator: "declared_direct",
      id: "mualani.normal.auto.first_hit",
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
      characterId: "Mualani",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "boomsharka-laka-skill-damage",
          id: "boomsharka-laka-tracking-missile",
          snapshotChecks: [
            { expectedCoefficient: 0.584392, talentLevel: 1 },
            { expectedCoefficient: 1.051906, talentLevel: 10 }
          ]
        }
      ],
      element: mualaniDefinition.element,
      evaluator: "declared_direct",
      id: "mualani.burst.boomsharka_laka.tracking_missile",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "boomsharka-laka-skill-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Mualani",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "sharkys-bite-base-damage",
          id: "sharkys-surging-bite",
          snapshotChecks: [
            { expectedCoefficient: 0.0868, talentLevel: 1 },
            { expectedCoefficient: 0.15624, talentLevel: 10 }
          ]
        }
      ],
      element: mualaniDefinition.element,
      evaluator: "declared_direct",
      id: "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "sharkys-bite-base-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "wave-momentum-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "sharkys-surging-bite-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      scenarioParameters: [
        {
          allowedValues: [3],
          defaultValue: 3,
          id: "wave-momentum-stack-count",
          label: "浪势层数（本指标固定满层）",
          maximumValue: 3,
          minimumValue: 3
        },
        {
          id: "c6-c1-sharkys-surging-bite-count", label: "旧次数参数（只作兼容，本指标始终单次）",
          allowedValues: [3], defaultValue: 3, minimumValue: 3, maximumValue: 3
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
              parameterId: "wave-momentum-stack-count",
              values: [{ multiplier: 5, parameterValue: 3 }]
            },
            damagePartId: "sharkys-surging-bite",
            elementalApplication: { icd: { kind: "none" } },
            id: "sharkys-surging-bite",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1, windowSeconds: 20 },
      exclusivity: { group: "mualani-wavechasers-exploits-stacks", variant: "1-stack" },
      id: "mualani.passive.natlans_greatest_guide.wavechasers_exploits.one_stack.hp_additive_damage",
      label: "固有天赋 · 纳塔最好的向导（逐浪心得1层，爆瀑飞弹生命值倍率加算15%）",
      source: { characterId: "Mualani", kind: "character", minimumSourceAscension: 4 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["mualani.burst.boomsharka_laka.tracking_missile"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 0.15 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "hp"
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 2, windowSeconds: 20 },
      exclusivity: { group: "mualani-wavechasers-exploits-stacks", variant: "2-stack" },
      id: "mualani.passive.natlans_greatest_guide.wavechasers_exploits.two_stacks.hp_additive_damage",
      label: "固有天赋 · 纳塔最好的向导（逐浪心得2层，爆瀑飞弹生命值倍率加算30%）",
      source: { characterId: "Mualani", kind: "character", minimumSourceAscension: 4 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["mualani.burst.boomsharka_laka.tracking_missile"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 0.3 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "hp"
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 3, windowSeconds: 20 },
      exclusivity: { group: "mualani-wavechasers-exploits-stacks", variant: "3-stack" },
      id: "mualani.passive.natlans_greatest_guide.wavechasers_exploits.three_stacks.hp_additive_damage",
      label: "固有天赋 · 纳塔最好的向导（逐浪心得3层，爆瀑飞弹生命值倍率加算45%）",
      source: { characterId: "Mualani", kind: "character", minimumSourceAscension: 4 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["mualani.burst.boomsharka_laka.tracking_missile"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 0.45 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "hp"
      }
    },
    ...mualaniConstellationProjection.actionEffects
  ],
  constellations: mualaniConstellations,
  characterId: "Mualani",
  metrics: [
    {
      actionId: "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum",
      characterId: "Mualani",
      id: "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum",
      kind: "damage",
      label: "踏鲨破浪 / 本轮首次满层鲨鲨撕咬（单次，火底蒸发需火附着）",
      legacyIds: [mualaniLegacyC6ActionId],
      sourceActionId: "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "mualani.burst.boomsharka_laka.tracking_missile",
      characterId: "Mualani",
      id: "mualani.burst.boomsharka_laka.tracking_missile",
      kind: "damage",
      label: "爆瀑飞弹 / 飞弹伤害（逐浪心得按队伍最大可达层数）",
      sourceActionId: "mualani.burst.boomsharka_laka.tracking_missile",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "仅选择本轮首次满层巨浪鲨鲨撕咬与爆瀑飞弹两类单次指标。满层撕咬为本人前台普攻伤害，读有效E倍率的五倍，C1自动加入66%最终生命同段基础；C6只取消首次限制，同次仍只加一份66%，不再合计三次。旧C6指标ID映射到同一撕咬，旧次数参数3只兼容输入、不改变事件数。C3/C5累计提高E/Q等级，C4给Q75%普通增伤；A4按队伍可达夜魂迸发准备15%/30%/45%生命同段加值，须突破四。撕咬仅显式火附着才蒸发；不模拟飞弹多目标衰减、豚豚球资源或循环。",
  label: mualaniDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: mualaniConstellationProjection.talentLevelConstellationBonuses
}
