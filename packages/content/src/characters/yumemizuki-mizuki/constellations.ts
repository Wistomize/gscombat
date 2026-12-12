import type { CombatConstellationDefinition } from "../../combat/constellations.js"

/** Six-rank ownership including the pinned upgraded text; original effects and single-action scope are preserved. */
export const yumemizukiMizukiConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "YumemizukiMizuki", rank: 1 }, clauses: [
      {
        id: "yumemizuki_mizuki.c1.reaction-additions",
        summary: "梦浮期间标记可用的一次普通扩散/星扩散分别增加1100%/550%最终精通的后置伤害",
        status: "implemented",
        evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"],
        execution: {
          actionEffects: [{
            activation: "automatic",
            id: "yumemizuki_mizuki.constellation.1.awaiting_stellar_swirl.flat_damage_addition",
            label: "宿雾若水遥 · C1二十三夜待被星扩散触发（550%最终元素精通）",
            requiresSourceOnField: true,
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 1 },
            target: "specialReactionFlatDamageAddition",
            targetFilter: {
              actionIds: ["yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl"],
              eventIds: ["radiance-stellar-swirl-trigger"],
              recipientSourceRelation: "source",
              specialReactionKinds: ["stellar_swirl"]
            },
            value: {
              kind: "final_elemental_mastery",
              multiplier: { kind: "fixed", value: 5.5 }
            }
          },
          {
            activation: "automatic",
            id: "yumemizuki_mizuki.constellation.1.awaiting_swirl.flat_damage_addition",
            label: "宿雾若水遥 · C1二十三夜待被普通扩散触发（1100%最终元素精通）",
            requiresSourceOnField: true,
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 1 },
            target: "transformativeReactionFlatDamageAddition",
            targetFilter: {
              actionIds: ["yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_pyro_swirl"],
              recipientSourceRelation: "source", reactionKinds: ["swirl"]
            },
            value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 11 } }
          }],
        }
      },
      {
        id: "yumemizuki_mizuki.c1.radiance-additional-hit",
        summary: "辉映升级：消耗标记时现有直伤指标额外包含一次400%精通星扩散",
        status: "implemented",
        sourceSection: "upgraded",
        evidence: ["https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_YumemizukiMizuki_gen.json#upgradedDescription"],
        execution: {
          references: [
            {
              "kind": "scaling_term",
              "actionId": "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.radiance_stellar_swirl_combo",
              "damagePartId": "c1-awaiting-stellar-swirl-damage",
              "index": 0
            },
            {
              "kind": "event",
              "actionId": "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.radiance_stellar_swirl_combo",
              "eventId": "c1-awaiting-stellar-swirl-damage"
            }
          ],
        }
      },
      { id: "yumemizuki_mizuki.c1.non-radiance-additional-hit", sourceSection: "upgraded", summary: "非辉映时消耗标记额外造成1000%精通普通风伤", status: "out_of_scope", reason: "用户于2026-10-22确认普通扩散指标保持纯反应，不合入这段独立风伤，也不新增指标。", evidence: ["genshin-optimizer 98aafa1f135f086524b611c7d5b5bfb78d98bb6d / char_YumemizukiMizuki_gen.json / constellation1.upgradedDescription"] },
      { id: "yumemizuki_mizuki.c1.mark-timing", summary: "每3.5秒施加持续3秒的标记，触发后移除", status: "out_of_scope", reason: "当前单次指标已明确标记可用；不模拟标记持续、刷新与消耗序列。", evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"] }
    ]
  },
  {
    source: { characterId: "YumemizukiMizuki", rank: 2 }, clauses: [
      {
        id: "yumemizuki_mizuki.c2.party-elemental-bonus",
        summary: "梦浮期间其他队友每点来源精通获得0.04%火水雷冰伤害加成",
        status: "implemented",
        evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"],
        execution: {
          actionEffects: [{
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.2.dreamdrifter.party_phec_damage_bonus",
            requiresSourceOnField: true,
            label: "缠忆君影梦相见 · C2梦浮期间其他角色火水雷冰元素伤害加成",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 2 },
            target: "damageBonus",
            targetFilter: {
              elements: ["pyro", "hydro", "electro", "cryo"],
              recipientSourceRelation: "not_source"
            },
            value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 0.0004 } }
          }],
        }
      },
      {
        id: "yumemizuki_mizuki.c2.radiance-resistance",
        summary: "辉映升级：梦浮期间降低敌人火水雷冰风抗性20%",
        status: "implemented",
        sourceSection: "upgraded",
        evidence: ["https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_YumemizukiMizuki_gen.json#upgradedDescription"],
        execution: {
          actionEffects: [{
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.2.dreamdrifter.enemy_phec_anemo_resistance_reduction",
            requiresSourceOnField: true,
            label: "缠忆君影梦相见 · C2梦浮期间敌人火水雷冰风元素抗性降低20%",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 2 },
            target: "enemyResistanceReduction",
            targetFilter: { elements: ["pyro", "hydro", "electro", "cryo", "anemo"] },
            value: { kind: "fixed", value: 0.2 }
          }],
        }
      }
    ]
  },
  {
    source: { characterId: "YumemizukiMizuki", rank: 3 }, clauses: [
      { id: "yumemizuki_mizuki.c3.skill-level", summary: "元素战技等级提高3级，至多15级", status: "implemented", evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"], execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }
    ]
  },
  {
    source: { characterId: "YumemizukiMizuki", rank: 4 }, clauses: [
      {
        id: "yumemizuki_mizuki.c4.snack-healing",
        summary: "C4点心同时治疗，不再要求拾取者生命不高于70%",
        status: "implemented",
        evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"],
        execution: {
          references: [
            {
              "kind": "metric_term",
              "metricId": "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal",
              "field": "recipientRequirements",
              "index": 0
            }
          ],
        }
      },
      {
        id: "yumemizuki_mizuki.c4.radiance-additional-healing",
        summary: "辉映升级：现有额外低生命队友治疗指标为266%精通",
        status: "implemented",
        sourceSection: "upgraded",
        evidence: ["https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_YumemizukiMizuki_gen.json#upgradedDescription"],
        execution: {
          references: [
            {
              "kind": "metric",
              "metricId": "yumemizuki_mizuki.constellation.4.snack.additional_low_hp_party_heal"
            }
          ],
        }
      },
      { id: "yumemizuki_mizuki.c4.snack-damage", summary: "点心同时造成伤害", status: "out_of_scope", reason: "用户于2026-10-22确认不新增点心伤害指标；保留现有治疗指标，不将独立伤害混入治疗。", evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"] },
      { id: "yumemizuki_mizuki.c4.energy-return", summary: "每次拾取恢复5点能量、每次爆发至多4次", status: "out_of_scope", reason: "回能影响循环与充能需求，不直接修改本次伤害或治疗值。", evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"] }
    ]
  },
  {
    source: { characterId: "YumemizukiMizuki", rank: 5 }, clauses: [
      { id: "yumemizuki_mizuki.c5.burst-level", summary: "元素爆发等级提高3级，至多15级", status: "implemented", evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"], execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }
    ]
  },
  {
    source: { characterId: "YumemizukiMizuki", rank: 6 }, clauses: [
      {
        id: "yumemizuki_mizuki.c6.radiance-em-to-crit",
        summary: "辉映升级：精通超过500的部分转为暴击率/暴击伤害，分别封顶20%/80%",
        status: "implemented",
        sourceSection: "upgraded",
        evidence: ["https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_YumemizukiMizuki_gen.json#upgradedDescription"],
        execution: {
          actionEffects: [{
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.elemental_mastery_over_500.crit_rate",
            label: "慕念萦心间 · C6最终元素精通超过500的部分提升暴击率（最高20%）",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "critRate",
            targetFilter: { recipientSourceRelation: "source" },
            value: {
              kind: "final_elemental_mastery",
              maximumValue: { kind: "fixed", value: 0.2 },
              multiplier: { kind: "fixed", value: 0.0004 },
              offset: -500
            }
          },
          {
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.elemental_mastery_over_500.crit_damage",
            label: "慕念萦心间 · C6最终元素精通超过500的部分提升暴击伤害（最高80%）",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "critDamage",
            targetFilter: { recipientSourceRelation: "source" },
            value: {
              kind: "final_elemental_mastery",
              maximumValue: { kind: "fixed", value: 0.8 },
              multiplier: { kind: "fixed", value: 0.0016 },
              offset: -500
            }
          }],
        }
      },
      {
        id: "yumemizuki_mizuki.c6.party-stellar-crit",
        summary: "梦浮期间全队星扩散获得10%暴击率和20%暴击伤害",
        status: "implemented",
        evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"],
        execution: {
          actionEffects: [{
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.dreamdrifter.party_stellar_swirl.crit_rate",
            requiresSourceOnField: true,
            label: "慕念萦心间 · C6梦浮期间全队星扩散暴击率提升10%",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "critRate",
            targetFilter: { specialReactionKinds: ["stellar_swirl"] },
            value: { kind: "fixed", value: 0.1 }
          },
          {
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.dreamdrifter.party_stellar_swirl.crit_damage",
            requiresSourceOnField: true,
            label: "慕念萦心间 · C6梦浮期间全队星扩散暴击伤害提升20%",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "critDamage",
            targetFilter: { specialReactionKinds: ["stellar_swirl"] },
            value: { kind: "fixed", value: 0.2 }
          }],
        }
      },
      {
        id: "yumemizuki_mizuki.c6.party-swirl-crit",
        summary: "梦浮期间全队普通扩散采用固定30%暴击率和100%暴击伤害",
        status: "implemented",
        evidence: ["genshin-db 49a6544a6c6ae36089cb42fa591fc46f01de8bcf: ChineseSimplified/constellations/yumemizukimizuki.json"],
        execution: {
          actionEffects: [{
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.dreamdrifter.party_swirl.crit_rate",
            requiresSourceOnField: true,
            label: "慕念萦心间 · C6梦浮期间全队普通扩散固定暴击率30%",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "transformativeReactionCritRate",
            targetFilter: { reactionKinds: ["swirl"] },
            value: { kind: "fixed", value: 0.3 }
          },
          {
            activation: "maximum_reachable",
            id: "yumemizuki_mizuki.constellation.6.dreamdrifter.party_swirl.crit_damage",
            requiresSourceOnField: true,
            label: "慕念萦心间 · C6梦浮期间全队普通扩散固定暴击伤害100%",
            source: { characterId: "YumemizukiMizuki", kind: "character", minimumSourceConstellation: 6 },
            target: "transformativeReactionCritDamage",
            targetFilter: { reactionKinds: ["swirl"] },
            value: { kind: "fixed", value: 1 }
          }],
        }
      }
    ]
  }
]
