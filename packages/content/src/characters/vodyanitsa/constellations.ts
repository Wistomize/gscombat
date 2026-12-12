import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { prepareWeaponSpecialReaction } from "../../combat/weapon-preparation.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/vodyanitsa.json"
const test = "packages/analyzer/test/integration/vodyanitsa-constellations.test.ts"
const healMetricId = "vodyanitsa.skill.distant_song.heal"
const vortex = prepareWeaponSpecialReaction(["stellar_swirl"], "party")

const c1PartyAttack: CombatActionEffect = {
  id: "vodyanitsa.constellation.1.attack",
  label: "聚光灯下的水华 · 0.8%来源生命转全队固定攻击力",
  activation: "maximum_reachable",
  source: { kind: "character", characterId: "Vodyanitsa", minimumSourceConstellation: 1 },
  target: "flatAttack",
  value: { kind: "final_hp", multiplier: { kind: "fixed", value: 0.008 } }
}

const doubleToneEffects = (party: boolean): readonly CombatActionEffect[] =>
  [false, true].flatMap((stellar): CombatActionEffect[] => [
    {
      id: `vodyanitsa.constellation.2.${party}.${stellar}.hydro-cryo`,
      label: "穿彻风雪的余响 · 水冰暴击伤害",
      activation: "automatic",
      requiresRecipientOnField: !party,
      source: {
        kind: "character",
        characterId: "Vodyanitsa",
        minimumSourceConstellation: party ? 6 : 2
      },
      lifecycle: {
        kind: "all_of",
        alternatives: [
          ...(stellar ? [vortex] : []),
          ...(party ? [{
            kind: "conditional" as const,
            preparation: "qualified" as const,
            retention: "while_applicable" as const,
            trigger: { event: "none" as const, sourceFieldPresence: "any" as const },
            applicability: { recipientFieldPresence: "off_field" as const },
            explanation: "C6仅补后台；前台已由C2计入"
          }] : [])
        ]
      },
      exclusivity: {
        group: `vodyanitsa-c2-${party}`,
        variant: stellar ? "vortex" : "ordinary",
        automaticPriority: stellar ? 2 : 1
      },
      target: "critDamage",
      targetFilter: { elements: ["hydro", "cryo"] },
      value: { kind: "fixed", value: stellar ? 0 : 0.5 }
    },
    {
      id: `vodyanitsa.constellation.2.${party}.${stellar}.stellar`,
      label: "穿彻风雪的余响 · 流荡风旋星扩散暴击伤害",
      activation: "automatic",
      requiresRecipientOnField: !party,
      source: {
        kind: "character",
        characterId: "Vodyanitsa",
        minimumSourceConstellation: party ? 6 : 2
      },
      lifecycle: {
        kind: "all_of",
        alternatives: [
          ...(stellar ? [vortex] : []),
          ...(party ? [{
            kind: "conditional" as const,
            preparation: "qualified" as const,
            retention: "while_applicable" as const,
            trigger: { event: "none" as const, sourceFieldPresence: "any" as const },
            applicability: { recipientFieldPresence: "off_field" as const },
            explanation: "C6仅补后台"
          }] : [])
        ]
      },
      exclusivity: {
        group: `vodyanitsa-c2-${party}`,
        variant: stellar ? "vortex" : "ordinary",
        automaticPriority: stellar ? 2 : 1
      },
      target: "critDamage",
      targetFilter: { specialReactionKinds: ["stellar_swirl"] },
      value: { kind: "fixed", value: stellar ? 0.6 : 0 }
    }
  ])

const c2ForegroundEffects = doubleToneEffects(false)
const c6BackgroundEffects = doubleToneEffects(true)

const c4MaximumHp: CombatActionEffect = {
  id: "vodyanitsa.constellation.4.hp",
  label: "柔波摇漾的低诉 · 受疗目标不低于40%时，三层生命上限",
  activation: "maximum_reachable",
  source: { kind: "character", characterId: "Vodyanitsa", minimumSourceConstellation: 4 },
  target: "hpPercent",
  targetFilter: { recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.6 }
}

const c6StellarElevation: CombatActionEffect = {
  id: "vodyanitsa.constellation.6.stellar",
  label: "永不落幕的盛歌 · 全队星扩散擢升",
  activation: "maximum_reachable",
  source: { kind: "character", characterId: "Vodyanitsa", minimumSourceConstellation: 6 },
  target: "specialReactionElevation",
  targetFilter: { specialReactionKinds: ["stellar_swirl"] },
  value: { kind: "fixed", value: 0.25 }
}

const c6HydroCryoDamageBonus: CombatActionEffect = {
  id: "vodyanitsa.constellation.6.hydro-cryo",
  label: "永不落幕的盛歌 · 水冰元素伤害加成",
  activation: "maximum_reachable",
  source: { kind: "character", characterId: "Vodyanitsa", minimumSourceConstellation: 6 },
  target: "damageBonus",
  targetFilter: { elements: ["hydro", "cryo"] },
  value: { kind: "fixed", value: 0.6 }
}

/** Owns Vodyanitsa's six ranks without inferring total ticks from Song duration. */
export const vodyanitsaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Vodyanitsa", rank: 1 },
    clauses: [{
      id: "vodyanitsa.c1.song-healing-party-attack",
      summary: "遥久之歌治疗触发时，按沃雅妮莎最终生命值上限的0.8%提高附近全队攻击力，持续5秒。",
      evidence: [`${source}#c1`, "既有最大可达攻击力快照读取来源最终生命值。", test],
      status: "implemented",
      execution: { actionEffects: [c1PartyAttack] }
    }]
  },
  {
    source: { characterId: "Vodyanitsa", rank: 2 },
    clauses: [
      {
        id: "vodyanitsa.c2.double-tone-foreground-critical-damage",
        summary: "角笛命中后，实际前台水/冰伤害暴击伤害提高50%；流荡风旋状态下改为星扩散暴击伤害提高60%。",
        evidence: [`${source}#c2`, "普通与流荡风旋分支互斥，且C2只作用于配置中的实际前台角色。", test],
        status: "implemented",
        execution: { actionEffects: c2ForegroundEffects }
      },
      {
        id: "vodyanitsa.c2.song-duration",
        summary: "遥久之歌持续时间延长9秒。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "当前只求值一次治疗或单次伤害；不依据延长时间猜测首次治疗时点、完整跳数或循环总量。"
      }
    ]
  },
  {
    source: { characterId: "Vodyanitsa", rank: 3 },
    clauses: [{
      id: "vodyanitsa.c3.skill-level",
      summary: "宣叙·晨声纷流的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "共享战技天赋等级修正由角笛、治疗与战技减抗参数累计读取。", test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Vodyanitsa", rank: 4 },
    clauses: [
      {
        id: "vodyanitsa.c4.low-hp-healing",
        summary: "受治疗角色生命值低于40%时，本次遥久之歌治疗量提高50%。",
        evidence: [`${source}#c4`, "既有治疗项严格使用小于40%，边界40%不触发。", test],
        status: "implemented",
        execution: {
          references: [{
            field: "conditionalHealingMultipliers",
            index: 0,
            kind: "metric_term",
            metricId: healMetricId
          }]
        }
      },
      {
        id: "vodyanitsa.c4.high-hp-maximum-hp",
        summary: "受治疗角色生命值不低于40%时，沃雅妮莎生命值上限提高20%，当前单次结果按最多三层60%求值。",
        evidence: [`${source}#c4`, "保留既有最大可达三层生命值快照，不改变默认。", test],
        status: "implemented",
        execution: { actionEffects: [c4MaximumHp] }
      },
      {
        id: "vodyanitsa.c4.independent-stack-duration",
        summary: "生命值上限效果持续6秒、至多三层，且每层独立计算持续时间。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "当前单次最大可达快照不建立每层独立获得与到期时间线。"
      }
    ]
  },
  {
    source: { characterId: "Vodyanitsa", rank: 5 },
    clauses: [{
      id: "vodyanitsa.c5.burst-level",
      summary: "终奏·伴尔沉沦的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "共享爆发天赋等级修正由终奏水伤与遥久之歌期间固有加成累计读取。", test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Vodyanitsa", rank: 6 },
    clauses: [
      {
        id: "vodyanitsa.c6.double-tone-party-upgrade",
        summary: "黑与白的双音改为附近全队生效；后台补充分支与C2前台分支互斥，不重复叠加。",
        evidence: [`${source}#c6`, "C6仅向实际后台受益者补充C2的对应普通或流荡风旋分支。", test],
        status: "implemented",
        execution: { actionEffects: c6BackgroundEffects }
      },
      {
        id: "vodyanitsa.c6.song-stellar-swirl-elevation",
        summary: "遥久之歌持续期间，附近全队造成的星扩散反应伤害擢升25%。",
        evidence: [`${source}#c6`, "保留既有遥久之歌最大可达快照。", test],
        status: "implemented",
        execution: { actionEffects: [c6StellarElevation] }
      },
      {
        id: "vodyanitsa.c6.song-hydro-cryo-damage-bonus",
        summary: "遥久之歌持续期间，附近全队造成的水元素与冰元素伤害提高60%。",
        evidence: [`${source}#c6`, "保留既有遥久之歌最大可达快照。", test],
        status: "implemented",
        execution: { actionEffects: [c6HydroCryoDamageBonus] }
      }
    ]
  }
]

export const vodyanitsaConstellationProjection = projectCombatConstellations(vodyanitsaConstellations)
