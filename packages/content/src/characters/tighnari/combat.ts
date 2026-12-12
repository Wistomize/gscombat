import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { tighnariConstellationProjection, tighnariConstellations } from "./constellations.js"
import { tighnariDefinition } from "./definition.js"

export const tighnariCombatCoverage: CharacterCombatCoverage = {
  constellations: tighnariConstellations,
  capabilities: [
    { id: "tighnari.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "tighnari.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 2 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("tighnari", 3),
    ...declareWeaponHitCapabilities(tighnariDefinition),
    declareHitCapability("tighnari.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
  ],
  actions: [
    {
      characterId: "Tighnari",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "vijnana-phala-mine-initial-hit-damage",
          id: "vijnana-phala-mine-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.496, talentLevel: 1 },
            { expectedCoefficient: 2.6928, talentLevel: 10 }
          ]
        }
      ],
      element: tighnariDefinition.element,
      evaluator: "declared_direct",
      id: "tighnari.skill.vijnana_phala_mine.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "vijnana-phala-mine-initial-hit-damage",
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
      characterId: "Tighnari",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "fashioners-tanglevine-shaft-primary-shaft-damage",
          id: "fashioners-tanglevine-shaft-primary-shaft",
          snapshotChecks: [
            { expectedCoefficient: 0.5562, talentLevel: 1 },
            { expectedCoefficient: 1.00116, talentLevel: 10 }
          ]
        }
      ],
      element: tighnariDefinition.element,
      evaluator: "declared_direct",
      id: "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 诸叶辨通",
          maximumValueParameterId: "a4-maximum-damage-bonus",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0006, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "fashioners-tanglevine-shaft-primary-shaft-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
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
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      attackKind: "charged",
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Tighnari",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "wreath-arrow-damage",
          id: "wreath-arrow",
          snapshotChecks: [
            { expectedCoefficient: 0.872, talentLevel: 1 },
            { expectedCoefficient: 1.5696, talentLevel: 10 }
          ]
        }
      ],
      element: tighnariDefinition.element,
      evaluator: "declared_direct",
      id: "tighnari.normal.wreath_arrow.single_hit.spread",
      aimedArrowDamagePartIds: ["wreath-arrow"],
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 诸叶辨通",
          maximumValueParameterId: "a4-maximum-damage-bonus",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0006, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "wreath-arrow-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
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
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      attackKind: "charged",
      additiveReaction: { bonus: 0, kind: "spread" },
      characterId: "Tighnari",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "wreath-arrow-damage",
          id: "c6-extra-clusterbloom-arrow",
          snapshotChecks: [
            { expectedCoefficient: 0.872, talentLevel: 1 },
            { expectedCoefficient: 1.5696, talentLevel: 10 }
          ]
        }
      ],
      element: tighnariDefinition.element,
      evaluator: "declared_direct",
      id: "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 诸叶辨通",
          maximumValueParameterId: "a4-maximum-damage-bonus",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0006, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "wreath-arrow-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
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
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-extra-clusterbloom-arrow-count",
          label: "C6 由硕实品论应果 / 本次花筥箭追加的藏蕴花矢数量",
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
              parameterId: "c6-extra-clusterbloom-arrow-count",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 0, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-extra-clusterbloom-arrow",
            hitCount: { kind: "scenario_parameter", parameterId: "c6-extra-clusterbloom-arrow-count" },
            id: "c6-extra-clusterbloom-arrow",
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
      id: "tighnari.passive.keen_sight.prepared.elemental_mastery",
      label: "眼识殊明 · 已发射花筥箭后的自身精通提高50",
      source: { characterId: "Tighnari", kind: "character", minimumSourceAscension: 1 },
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["charged"], elements: ["dendro"] } },
        explanation: "用户确认此前已射过花筥箭、4秒增益已准备；只用于后续花筥箭、C6额外藏蕴花矢与Q，不回溯第一箭快照，不替E初段假定该准备。"
      },
      target: "elementalMastery",
      targetFilter: {
        actionIds: [
          "tighnari.normal.wreath_arrow.single_hit.spread",
          "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread",
          "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft"
        ],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 50 }
    },
    ...tighnariConstellationProjection.actionEffects
  ],
  characterId: "Tighnari",
  metrics: [
    {
      actionId: "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft",
      characterId: "Tighnari",
      id: "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft",
      kind: "damage",
      label: "造生缠藤箭 / 初始缠藤箭单次命中（无反应）",
      sourceActionId: "tighnari.burst.fashioners_tanglevine_shaft.primary_shaft",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "tighnari.normal.wreath_arrow.single_hit.spread",
      characterId: "Tighnari",
      id: "tighnari.normal.wreath_arrow.single_hit.spread",
      kind: "damage",
      label: "藏蕴破障 / 花筥箭单次命中 · 蔓激化",
      sourceActionId: "tighnari.normal.wreath_arrow.single_hit.spread",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread",
      characterId: "Tighnari",
      id: "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "由硕实品论应果 / C6 额外藏蕴花矢单次命中 · 蔓激化",
      sourceActionId: "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "造生缠藤箭保持初始缠藤箭单次命中、无反应指标，不合计六箭或假定全部蔓激化。花筥箭主箭使用auto[6]，独立计算蔓激化；四枚普通藏蕴花矢均未纳入该主箭指标。用户确认此前已射过花筥箭，突破一后的50精通窗口默认准备，用于后续主箭、C6额外箭和Q，不回溯第一箭快照，不加给E初段。C4默认Q已准备，全队前后台60精通；本人草Q与队伍火/水/雷附着可触发指定草反应时再加60。突破四的诸叶辨通按含这些合法加成的最终精通计算min(精通×0.06%,60%)。C1给本人所有重击15%命中暴击率，不进入可分享面板；C3/C5累计提高Q/E等级。C2保留默认关闭的领域或6秒残留窗口手选，仅本人20%草伤。C6保留独立150%攻击额外藏蕴花矢指标，按重击身份享受适用加成并独立蔓激化，低于C6不可选，不合入主箭。蓄力时间、完整循环、其他缠藤箭与次级箭不折算或合计到当前指标。",
  label: tighnariDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: tighnariConstellationProjection.talentLevelConstellationBonuses
}
