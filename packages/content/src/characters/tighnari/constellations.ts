import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/tighnari.json"
const mechanicsSource = "https://library.keqingmains.com/evidence/characters/dendro/tighnari"
const extraArrowActionId = "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread"

/** Owns cumulative ranks with reviewed party mastery preparation and charged-hit qualification. */
export const tighnariConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Tighnari", rank: 1 }, clauses: [
    { id: "tighnari.c1.maintained-charged-crit-rate",
      summary: "本人所有重击的暴击率提高15%，不提高可供分享的面板暴击率。",
      status: "implemented", evidence: [`${source}#c1`, "重击身份统一筛选，不再限定两个动作ID；暴击率仅影响重击命中。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "tighnari.constellation.1.wreath_arrow.crit_rate",
        label: "由根须断定肇始 · C1 重击暴击率提高15%",
        source: { characterId: "Tighnari", kind: "character", minimumSourceConstellation: 1 },
        target: "critRate",
        critRateScope: "hit",
        targetFilter: { attackKinds: ["charged"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.15 }
      }] }
    }
  ] },
  { source: { characterId: "Tighnari", rank: 2 }, clauses: [{ id: "tighnari.c2.field-dendro-damage-bonus",
    summary: "识蕴领域有敌人时本人获得20%草元素伤害加成；领域结束或敌人离开后最多持续6秒。",
    status: "implemented", evidence: [`${source}#c2`, "保持原默认关闭的领域/残留窗口手选，不自动猜测准备。"],
    execution: { actionEffects: [{
      activation: "active",
      id: "tighnari.constellation.2.known_by_the_stem.dendro_field.damage_bonus",
      label: "由茎干剖析来缘 · C2 识蕴领域内存在敌人或残留期间（提纳里草元素伤害提高20%）",
      source: { characterId: "Tighnari", kind: "character", minimumSourceConstellation: 2 },
      target: "damageBonus",
      targetFilter: { elements: ["dendro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.2 }
    }] }
  }] },
  { source: { characterId: "Tighnari", rank: 3 }, clauses: [{ id: "tighnari.c3.burst-level",
    summary: "造生缠藤箭等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Tighnari", rank: 4 }, clauses: [
    { id: "tighnari.c4.burst-party-elemental-mastery",
      summary: "施放造生缠藤箭时，全队附近角色的元素精通提高60点，持续8秒。",
      status: "implemented", evidence: [`${source}#c4`, "用户确认Q与增益窗口默认已准备；包含提纳里本人，全队前后台受益。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "tighnari.constellation.4.withering_glimpsed.party_elemental_mastery",
        label: "由片叶管窥枯荣 · C4 施放造生缠藤箭后全队精通提高60",
        source: { characterId: "Tighnari", kind: "character", minimumSourceConstellation: 4 },
        lifecycle: {
          kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
          explanation: "用户确认已施放Q、8秒增益窗口已准备；本人及全队前后台均受益，来源退场不移除。"
        },
        target: "elementalMastery",
        value: { kind: "fixed", value: 60 }
      }] }
    },
    { id: "tighnari.c4.reaction-party-elemental-mastery",
      summary: "造生缠藤箭触发燃烧、绽放、月绽放、原激化或蔓激化时，再提高60点精通并刷新持续时间。",
      status: "implemented", evidence: [`${source}#c4`, "用户确认按本人草元素Q与队伍火/水/雷附着能力自动准备指定草反应，不由当前单箭无反应标签否定历史准备。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "tighnari.constellation.4.withering_glimpsed.reaction_party_elemental_mastery",
        label: "由片叶管窥枯荣 · C4 造生缠藤箭触发指定草反应后全队额外精通提高60",
        source: { characterId: "Tighnari", kind: "character", minimumSourceConstellation: 4 },
        lifecycle: { kind: "all_of", alternatives: [
          {
            kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "capability", sourceFieldPresence: "on_field",
              capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["burst"], elements: ["dendro"] } },
            explanation: "限定提纳里本人草元素爆发可命中，不由队友的战技或其他元素命中代为满足。"
          },
          {
            kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "capability", sourceFieldPresence: "on_field",
              capability: { kind: "reaction_trigger", provider: "source", recipient: "source", reactionFamily: "any",
                elements: ["dendro"], counterpartElements: ["pyro", "hydro", "electro"] } },
            explanation: "队伍具备本人草Q与火/水/雷附着触发燃烧、绽放/月绽放或激化的条件时，默认额外60精通已准备；全队前后台受益，不要求当前所选单箭触发反应。"
          }
        ] },
        target: "elementalMastery",
        value: { kind: "fixed", value: 60 }
      }] }
    }
  ] },
  { source: { characterId: "Tighnari", rank: 5 }, clauses: [{ id: "tighnari.c5.skill-level",
    summary: "识果种雷等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Tighnari", rank: 6 }, clauses: [
    { id: "tighnari.c6.charging-time", summary: "花筥箭所需蓄力时间减少0.9秒。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "蓄力时间不改变当前单次命中倍率，不折算完整循环频率或增加当前指标命中数。"
    },
    { id: "tighnari.c6.extra-clusterbloom-arrow",
      summary: "花筥箭命中后额外产生一枚藏蕴花矢，造成150%攻击力的重击伤害；独立附着可触发蔓激化。",
      status: "implemented", evidence: [`${source}#c6`, `${mechanicsSource}#c6-karma-adjudged-from-the-leaden-fruit`,
        "保留现有独立指标、重击类别与独立蔓激化，不合入主箭，不把蓄力缩短换算成伤害。"],
      execution: {
        actionEffects: [{
          activation: "maximum_reachable",
          id: "tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.base_damage",
          label: "由硕实品论应果 · C6 额外藏蕴花矢基础伤害（150%攻击力）",
          source: { characterId: "Tighnari", kind: "character", minimumSourceConstellation: 6 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: {
            actionIds: ["tighnari.constellation.6.karma_adjudged.extra_clusterbloom_arrow.spread"],
            recipientSourceRelation: "source"
          },
          value: {
            coefficient: { kind: "fixed", value: 1.5 },
            kind: "matched_action_additive_damage_term",
            scalingStat: "attack"
          }
        }],
        references: [
          { kind: "scenario_parameter", actionId: extraArrowActionId, parameterId: "c6-extra-clusterbloom-arrow-count",
            field: "rangeBySourceConstellation", index: 0 },
          { kind: "metric", metricId: extraArrowActionId }
        ]
      }
    }
  ] }
]

export const tighnariConstellationProjection = projectCombatConstellations(tighnariConstellations)
