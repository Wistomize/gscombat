import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/diona.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Diona_gen.json"
const fieldTest = "packages/analyzer/test/integration/effects/constellation-support-field-scope.test.ts"
const frontHpTest = "packages/analyzer/test/integration/diona-front-hp.test.ts"
const superconductPrepared: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "any", capability: {
    kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct"
  } },
  explanation: "珍选秘藏要求极星辉域；队伍具备星超导转换与冰雷附着能力时准备辉映·星超导。"
}
const swirlPrepared: CombatEffectLifecycle = {
  kind: "all_of", alternatives: [
    { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_swirl"
      } }, explanation: "队伍具备星扩散转换与风冰附着能力时，按8秒辉映窗口已准备。" },
    { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct", present: false
      } }, explanation: "辉映·星超导优先；不能同时准备两个辉映分支，手选也不能绕过。" }
  ]
}

/** Field buffs are recipient-scoped; source HP and existing shield/heal formulas remain independent. */
export const dionaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Diona", rank: 1 },
    clauses: [{ id: "diona.c1.burst-end.energy", summary: "最烈特调结束时，为迪奥娜恢复15点元素能量。",
      evidence: [`${source}#c1`], status: "out_of_scope", reason: "当前不模拟爆发结束时的能量回复与循环。" }]
  },
  {
    source: { characterId: "Diona", rank: 2 },
    clauses: [
      { id: "diona.c2.icy-paws.damage", summary: "猫爪冻冻造成的伤害提高15%。", evidence: [`${source}#c2`],
        status: "implemented", execution: { actionEffects: [{ activation: "automatic",
          id: "diona.constellation.2.icy_paws.damage_bonus", label: "猫爪冰摇 · C2 猫爪伤害提高15%",
          source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 2 },
          target: "damageBonus", targetFilter: { actionIds: ["diona.skill.icy_paws.paw_damage"], recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.15 }
        }] } },
      { id: "diona.c2.icy-paws.shield", summary: "猫爪冻冻护盾的整体伤害吸收量提高15%。",
        evidence: [`${source}#c2`, "packages/content/src/characters/diona/combat.ts"], status: "implemented",
        execution: { references: [{ kind: "metric_term", metricId: "diona.skill.icy_paws.press.base_absorption",
          field: "shieldAbsorptionMultipliers", index: 0 }] } },
      { id: "diona.c2.nearby-player-shield", summary: "猫爪命中时，为附近其他当前场上角色生成50%吸收量护盾，持续5秒。",
        evidence: [`${source}#c2`], status: "out_of_scope",
        reason: "联机其他场上角色的独立护盾不属于当前单人点按护盾指标，不能与自身护盾相加。" }
    ]
  },
  {
    source: { characterId: "Diona", rank: 3 },
    clauses: [{ id: "diona.c3.burst-level", summary: "最烈特调等级提高3级，至多15级。", evidence: [`${source}#c3`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Diona", rank: 4 },
    clauses: [{ id: "diona.c4.aimed-charge-time", summary: "最烈特调领域内，迪奥娜瞄准射击蓄力时间减少60%。",
      evidence: [`${source}#c4`], status: "out_of_scope", reason: "不影响当前单次护盾与治疗数值，不模拟蓄力时间与循环。" }]
  },
  {
    source: { characterId: "Diona", rank: 5 },
    clauses: [{ id: "diona.c5.skill-level", summary: "猫爪冻冻等级提高3级，至多15级。", evidence: [`${source}#c5`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Diona", rank: 6 },
    clauses: [
      {
        id: "diona.c6.low-hp.incoming-healing",
        summary: "最烈特调领域内生命值不高于50%的当前场上角色受治疗加成提高30%，适用于任意合规治疗来源。",
        evidence: [`${source}#c6`, frontHpTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          condition: { comparison: "at_most", kind: "on_field_hp_fraction", threshold: 0.5 },
          id: "diona.constellation.6.cat_tail_closing_time.low_hp.incoming_healing_bonus",
          label: "猫尾酒馆打烊之时 · C6 最烈特调领域内生命值不高于50%（受治疗加成提高30%）",
          requiresRecipientOnField: true,
          source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
          target: "incomingHealingBonus",
          value: { kind: "fixed", value: 0.3 }
        }] }
      },
      {
        id: "diona.c6.high-hp.elemental-mastery",
        summary: "最烈特调领域内生命值高于50%的当前场上角色自动获得200元素精通。",
        evidence: [`${source}#c6`, frontHpTest], status: "implemented",
        execution: { actionEffects: [{ activation: "automatic",
          condition: { comparison: "above", kind: "on_field_hp_fraction", threshold: 0.5 },
          id: "diona.constellation.6.cat_tail_closing_time.high_hp.elemental_mastery",
          requiresRecipientOnField: true,
          label: "猫尾酒馆打烊之时 · C6 最烈特调领域内生命值高于50%（元素精通提高200）",
          source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
          target: "elementalMastery", value: { kind: "fixed", value: 200 }
        }] }
      },
      {
        id: "diona.c6.self-max-hp", sourceSection: "upgraded", summary: "迪奥娜自身生命值上限提高25%，前后台均生效并参与护盾及治疗计算。",
        evidence: [`${upgraded}#L180-L200`, fieldTest], status: "implemented",
        execution: { actionEffects: [{ activation: "automatic",
          id: "diona.constellation.6.cat_tail_closing_time.self_hp_percent",
          label: "猫尾酒馆打烊之时 · C6 迪奥娜生命值上限提高25%",
          source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
          target: "hpPercent", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.25 }
        }] }
      },
      {
        id: "diona.c6.radiance.superconduct", sourceSection: "upgraded",
        summary: "辉映·星超导状态：领域内当前场上角色的超导与星超导伤害提高40%，不授予后台角色。",
        evidence: [`${upgraded}#L180-L200`, fieldTest], status: "implemented",
        execution: { actionEffects: [
          { activation: "active", id: "diona.constellation.6.cat_tail_closing_time.superconduct_damage_bonus",
            lifecycle: superconductPrepared,
            requiresRecipientOnField: true,
            label: "猫尾酒馆打烊之时 · C6 最烈特调领域内·辉映：星超导（超导反应伤害提高40%）",
            source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
            target: "reactionDamageBonus", targetFilter: { reactionKinds: ["superconduct"] }, value: { kind: "fixed", value: 0.4 } },
          { activation: "active", id: "diona.constellation.6.cat_tail_closing_time.stellar_superconduct_damage_bonus",
            lifecycle: superconductPrepared,
            requiresRecipientOnField: true,
            label: "猫尾酒馆打烊之时 · C6 最烈特调领域内·辉映：星超导（星超导反应伤害提高40%）",
            source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
            target: "specialReactionDamageBonus", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
            value: { kind: "fixed", value: 0.4 } }
        ] }
      },
      {
        id: "diona.c6.radiance.swirl", sourceSection: "upgraded",
        summary: "仅辉映·星扩散可达时，领域内当前场上角色的冰元素扩散与星扩散伤害提高40%；星超导辉映优先，不授予后台角色。",
        evidence: [`${upgraded}#L180-L200`, fieldTest], status: "implemented",
        execution: { actionEffects: [
          { activation: "active", id: "diona.constellation.6.cat_tail_closing_time.cryo_swirl_damage_bonus",
            lifecycle: swirlPrepared,
            requiresRecipientOnField: true,
            label: "猫尾酒馆打烊之时 · C6 最烈特调领域内·辉映：星扩散（冰元素扩散反应伤害提高40%）",
            source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
            target: "reactionDamageBonus", targetFilter: { elements: ["cryo"], reactionKinds: ["swirl"] },
            value: { kind: "fixed", value: 0.4 } },
          { activation: "active", id: "diona.constellation.6.cat_tail_closing_time.stellar_swirl_damage_bonus",
            lifecycle: swirlPrepared,
            requiresRecipientOnField: true,
            label: "猫尾酒馆打烊之时 · C6 最烈特调领域内·辉映：星扩散（星扩散反应伤害提高40%）",
            source: { characterId: "Diona", kind: "character", minimumSourceConstellation: 6 },
            target: "specialReactionDamageBonus", targetFilter: { specialReactionKinds: ["stellar_swirl"] },
            value: { kind: "fixed", value: 0.4 } }
        ] }
      }
    ]
  }
]
