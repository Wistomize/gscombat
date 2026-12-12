import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/layla.json"
const shieldMetricId = "layla.skill.nights_of_formal_focus.curtain_of_slumber.initial_absorption"

/** Owns Layla's six constellation ranks and keeps projectile timing separate from single-hit values. */
export const laylaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Layla", rank: 1 },
    clauses: [
      {
        id: "layla.c1.curtain-of-slumber-absorption",
        summary: "垂裳端凝之夜的安眠帷幕护盾伤害吸收量提高20%。",
        evidence: [`${source}#c1`, "既有自身护盾整体吸收量乘区。"],
        status: "implemented",
        execution: { references: [{
          kind: "metric_term",
          metricId: shieldMetricId,
          field: "shieldAbsorptionMultipliers",
          index: 0
        }] }
      },
      {
        id: "layla.c1.nearby-unshielded-characters-shield",
        summary: "施放垂裳端凝之夜时，为附近未受安眠帷幕保护的所有角色生成35%吸收量、持续12秒且对冰伤有250%吸收效果的护盾。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "该条款服务联机附近其他当前角色；当前产品只计算配置队伍中一名受益者的莱依拉自身安眠帷幕，不叠加第二层护盾。"
      }
    ]
  },
  {
    source: { characterId: "Layla", rank: 2 },
    clauses: [{
      id: "layla.c2.shooting-star-energy",
      summary: "每枚飞星命中敌人时为莱依拉恢复1点能量，每枚飞星至多恢复一次。",
      evidence: [`${source}#c2`],
      status: "out_of_scope",
      reason: "命中回能改变循环资源，不改变当前单枚飞星、星光弹或护盾指标，也不等价于元素充能效率。"
    }]
  },
  {
    source: { characterId: "Layla", rank: 3 },
    clauses: [{
      id: "layla.c3.skill-level",
      summary: "垂裳端凝之夜的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Layla", rank: 4 },
    clauses: [{
      id: "layla.c4.dawn-star-normal-charged-base-damage",
      summary: "开始一轮飞星时全队获得启明；下一次普通攻击或重击同段基础伤害增加莱依拉最终生命上限的5%，命中0.05秒后移除。",
      evidence: [`${source}#c4`, "按最大可达的单次启明命中准备；来源最终生命归属莱依拉，不复用受益者生命。"],
      status: "implemented",
      execution: { actionEffects: [{
        activation: "maximum_reachable",
        hitConsumption: { clearAfterSeconds: 0.05 },
        id: "layla.constellation.4.starry_illumination.dawn_star.normal_charged.base_damage",
        label: "星示昭明 · C4 启明（下一次前台普通攻击或重击基础伤害增加莱依拉生命值上限的5%）",
        requiresRecipientOnField: true,
        source: { characterId: "Layla", kind: "character", minimumSourceConstellation: 4 },
        target: "baseDamageFlat",
        targetFilter: { attackKinds: ["normal", "charged"] },
        value: { kind: "final_hp", multiplier: { kind: "fixed", value: 0.05 } }
      }] }
    }]
  },
  {
    source: { characterId: "Layla", rank: 5 },
    clauses: [{
      id: "layla.c5.burst-level",
      summary: "星流摇床之梦的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Layla", rank: 6 },
    clauses: [
      {
        id: "layla.c6.projectile-damage",
        summary: "垂裳端凝之夜的飞星和星流摇床之梦的星光弹造成的伤害分别提高40%。",
        evidence: [`${source}#c6`, "既有两项来源自身单枚投射物增伤。"],
        status: "implemented",
        execution: { actionEffects: [
          {
            activation: "automatic",
            id: "layla.constellation.6.radiant_soulfire.shooting_star.damage_bonus",
            label: "曜光灵炬 · C6 垂裳端凝之夜的飞星伤害提高40%",
            source: { characterId: "Layla", kind: "character", minimumSourceConstellation: 6 },
            target: "damageBonus",
            targetFilter: {
              actionIds: ["layla.skill.nights_of_formal_focus.shooting_star.single_hit"],
              recipientSourceRelation: "source"
            },
            value: { kind: "fixed", value: 0.4 }
          },
          {
            activation: "automatic",
            id: "layla.constellation.6.radiant_soulfire.starlight_slug.damage_bonus",
            label: "曜光灵炬 · C6 星流摇床之梦的星光弹伤害提高40%",
            source: { characterId: "Layla", kind: "character", minimumSourceConstellation: 6 },
            target: "damageBonus",
            targetFilter: {
              actionIds: ["layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit"],
              recipientSourceRelation: "source"
            },
            value: { kind: "fixed", value: 0.4 }
          }
        ] }
      },
      {
        id: "layla.c6.night-star-generation-interval",
        summary: "垂裳端凝之夜产生晚星的间隔时间减少20%。",
        evidence: [`${source}#c6`, "固定原文只给出1.5秒降至1.2秒，未直接给出任意窗口内的命中次数。"],
        status: "unimplemented",
        reason: "用户确认装备按此前一轮四枚飞星已命中准备，C0也可达到；本批不推演C6生成加速带来的额外轮数或更短窗口内次数，不改写单枚伤害。"
      }
    ]
  }
]

export const laylaConstellationProjection = projectCombatConstellations(laylaConstellations)
