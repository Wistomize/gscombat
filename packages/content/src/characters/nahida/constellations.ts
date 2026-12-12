import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { createShrinePyroBonus } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/nahida.json"
const currentActionTest = "packages/analyzer/test/integration/effects/constellation-current-action-effects.test.ts"
const cumulativeTest = "packages/analyzer/test/system/c6-cumulative-character-effects.test.ts"
const karmicOblivionActions = [
  "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit",
  "nahida.constellation.6.fruit_of_reason.karmic_oblivion.single_hit.spread"
] as const

const c2DefenseReduction: CombatActionEffect = {
  activation: "active",
  id: "nahida.constellation.2.seed_of_stored_knowledge.quicken_related_target.defense_reduction",
  label: "正等善见之根 · C2 纳西妲自身蕴种印目标的减防已生效（原激化/超激化/蔓激化后30%，8秒）",
  source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 2 },
  target: "enemyDefenseReduction",
  value: { kind: "fixed", value: 0.3 }
}

const c2TransformativeCriticalEffects = [
  {
    activation: "automatic",
    id: "nahida.constellation.2.seed_of_stored_knowledge.marked_transformative.crit_rate",
    label: "正等善见之根 · C2蕴种印目标的燃烧/绽放/超绽放/烈绽放固定暴击率20%",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 2 },
    target: "transformativeReactionCritRate",
    targetFilter: { reactionKinds: ["burning", "bloom", "hyperbloom", "burgeon"] },
    value: { kind: "fixed", value: 0.2 }
  },
  {
    activation: "automatic",
    id: "nahida.constellation.2.seed_of_stored_knowledge.marked_transformative.crit_damage",
    label: "正等善见之根 · C2蕴种印目标的燃烧/绽放/超绽放/烈绽放固定暴击伤害100%",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 2 },
    target: "transformativeReactionCritDamage",
    targetFilter: { reactionKinds: ["burning", "bloom", "hyperbloom", "burgeon"] },
    value: { kind: "fixed", value: 1 }
  }
] as const satisfies readonly CombatActionEffect[]

const c2LunarBloomCriticalEffects = [
  {
    activation: "automatic",
    id: "nahida.constellation.2.seed_of_stored_knowledge.marked_lunar_bloom.crit_rate",
    label: "正等善见之根 · C2蕴种印目标的月绽放暴击率提高10%",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 2 },
    target: "critRate",
    targetFilter: { specialReactionKinds: ["lunar_bloom"] },
    value: { kind: "fixed", value: 0.1 }
  },
  {
    activation: "automatic",
    id: "nahida.constellation.2.seed_of_stored_knowledge.marked_lunar_bloom.crit_damage",
    label: "正等善见之根 · C2蕴种印目标的月绽放暴击伤害提高20%",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 2 },
    target: "critDamage",
    targetFilter: { specialReactionKinds: ["lunar_bloom"] },
    value: { kind: "fixed", value: 0.2 }
  }
] as const satisfies readonly CombatActionEffect[]

const c4ElementalMasteryEffects = ([100, 120, 140, 160] as const).map((elementalMastery, index) => ({
  activation: "automatic" as const,
  condition: {
    kind: "enemy_count" as const,
    ...(index < 3 ? { maximum: index + 1 } : {}),
    minimum: index + 1
  },
  exclusivity: {
    group: "nahida-c4-marked-enemy-count",
    variant: index < 3 ? `${index + 1}-enemies` : "4-or-more-enemies"
  },
  id: `nahida.constellation.4.the_stem_of_manifest_inference.${index + 1}_marked_enemies.elemental_mastery`,
  label: `比量现行之茎 · C4 附近${index < 3 ? `${index + 1}名` : "至少4名"}敌人处于蕴种印状态（元素精通提高${elementalMastery}点）`,
  source: { characterId: "Nahida", kind: "character" as const, minimumSourceConstellation: 4 },
  target: "elementalMastery" as const,
  targetFilter: { recipientSourceRelation: "source" as const },
  value: { kind: "fixed" as const, value: elementalMastery }
})) satisfies readonly CombatActionEffect[]

const c6KarmicOblivionEffects = [
  {
    activation: "maximum_reachable",
    id: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.attack_base_damage",
    label: "大辨圆成之实 · C6 灭净三业·业障除基础伤害（200%攻击力）",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 6 },
    target: "matchedActionAdditiveDamageTerm",
    targetFilter: { actionIds: karmicOblivionActions, recipientSourceRelation: "source" },
    value: {
      coefficient: { kind: "fixed", value: 2 },
      kind: "matched_action_additive_damage_term",
      scalingStat: "attack"
    }
  },
  {
    activation: "maximum_reachable",
    id: "nahida.constellation.6.fruit_of_reason.karmic_oblivion.elemental_mastery_base_damage",
    label: "大辨圆成之实 · C6 灭净三业·业障除基础伤害（400%元素精通）",
    source: { characterId: "Nahida", kind: "character", minimumSourceConstellation: 6 },
    target: "matchedActionAdditiveDamageTerm",
    targetFilter: { actionIds: karmicOblivionActions, recipientSourceRelation: "source" },
    value: {
      coefficient: { kind: "fixed", value: 4 },
      kind: "matched_action_additive_damage_term",
      scalingStat: "elementalMastery"
    }
  }
] as const satisfies readonly CombatActionEffect[]

/** Owns Nahida's six constellation ranks without disguising unsupported reaction or rotation semantics. */
export const nahidaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Nahida", rank: 1 },
    clauses: [
      {
        id: "nahida.c1.burst-element-counts",
        summary: "摩耶之殿的火元素人数额外计入1名：无火取一名档，有火取两名档，替换而非叠加原档位。",
        status: "implemented",
        evidence: [`${source}#c1`, "Nahida/burst/0、1：读取累计C5后的有效Q等级。",
          "packages/analyzer/test/integration/characters/nahida-a1-party-mastery-share.test.ts"],
        execution: { actionEffects: [createShrinePyroBonus(1, 1), createShrinePyroBonus(2, 1)] }
      },
      {
        id: "nahida.c1.electro-trigger-interval",
        summary: "摩耶之殿的雷元素人数额外计入1名，按对应档位缩短灭净三业触发间隔。",
        status: "unimplemented",
        evidence: [`${source}#c1`],
        reason: "用户确认本批不模拟实际反应触发频率，该间隔缩短暂不计入装备命中次数；C1火元素增伤及现有单次伤害照常计算，不把间隔降低折算为伤害倍率。"
      },
      {
        id: "nahida.c1.hydro-field-duration",
        summary: "摩耶之殿的水元素人数额外计入1名，按对应档位延长领域持续时间。",
        status: "out_of_scope",
        evidence: [`${source}#c1`],
        reason: "当前指标沿用领域已准备的一次快照，不模拟领域结束或覆盖率；延长持续时间不额外提高这次伤害。"
      }
    ]
  },
  {
    source: { characterId: "Nahida", rank: 2 },
    clauses: [
      {
        id: "nahida.c2.marked-burning-and-bloom-family-critical",
        summary: "纳西妲自身蕴种印目标受到的燃烧、绽放、超绽放、烈绽放伤害可暴击，固定暴击率20%、暴击伤害100%。",
        status: "implemented",
        evidence: [`${source}#c2`, "2026-10-29用户确认目标默认已被本人E标记；前后台均可受益，反应暴击率可叠加，不读取普通角色双暴。"],
        execution: { actionEffects: c2TransformativeCriticalEffects }
      },
      {
        id: "nahida.c2.quicken-related-defense-reduction",
        summary: "纳西妲自身蕴种印目标受到原激化、超激化或蔓激化影响后8秒内，防御力降低30%。",
        status: "implemented",
        evidence: [`${source}#c2`, currentActionTest],
        execution: { actionEffects: [c2DefenseReduction] }
      },
      {
        id: "nahida.c2.marked-lunar-bloom-critical",
        summary: "纳西妲自身蕴种印目标受到月绽放伤害时，暴击率提高10%、暴击伤害提高20%。",
        status: "implemented",
        evidence: [`${source}#c2`, "2026-10-29用户确认目标默认已被本人E标记；只提高月绽放双暴，不作为普通面板分享。"],
        execution: { actionEffects: c2LunarBloomCriticalEffects }
      }
    ]
  },
  {
    source: { characterId: "Nahida", rank: 3 },
    clauses: [{
      id: "nahida.c3.skill-level",
      summary: "所闻遍计等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source}#c3`, cumulativeTest],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Nahida", rank: 4 },
    clauses: [{
      id: "nahida.c4.marked-enemy-count-elemental-mastery",
      summary: "附近1/2/3/4名或更多敌人处于蕴种印状态时，纳西妲元素精通提高100/120/140/160点。",
      status: "implemented",
      evidence: [`${source}#c4`, cumulativeTest,
        "packages/analyzer/test/integration/characters/nahida-a1-party-mastery-share.test.ts"],
      execution: { actionEffects: c4ElementalMasteryEffects }
    }]
  },
  {
    source: { characterId: "Nahida", rank: 5 },
    clauses: [{
      id: "nahida.c5.burst-level",
      summary: "心景幻成等级提高3级，最高15级。",
      status: "implemented",
      evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Nahida", rank: 6 },
    clauses: [
      {
        id: "nahida.c6.karmic-oblivion-single-hit",
        summary: "施放心景幻成后，普攻或重击命中自身蕴种印目标时，释放一次视为战技伤害的业障除，造成200%攻击力与400%元素精通的草元素伤害。",
        status: "implemented",
        evidence: [`${source}#c6`, cumulativeTest],
        execution: {
          actionEffects: c6KarmicOblivionEffects,
          references: karmicOblivionActions.flatMap((actionId) => [
            { kind: "metric" as const, metricId: actionId },
            {
              actionId,
              field: "rangeBySourceConstellation" as const,
              index: 0,
              kind: "scenario_parameter" as const,
              parameterId: "c6-karmic-oblivion-ready"
            }
          ])
        }
      },
      {
        id: "nahida.c6.karmic-oblivion-quota-and-timing",
        summary: "业障除每0.2秒至多触发一次，效果持续至多10秒，并在释放6次后移除。",
        status: "out_of_scope",
        evidence: [`${source}#c6`],
        reason: "当前指标只计算一次已经准备完成的业障除，不模拟持续时间、触发间隔或六次额度；这些限制不改变所选单次伤害。"
      }
    ]
  }
]
