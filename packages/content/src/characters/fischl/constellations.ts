import type { CombatConstellationDefinition } from "../../combat/constellations.js"

import { fischlSelfOrOnFieldRecipient } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/fischl.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Fischl_gen.json"
const fieldTest = "packages/analyzer/test/integration/effects/constellation-support-field-scope.test.ts"
export const fischlC6CoordinatedActionId = "fischl.constellation.6.evernight_raven.coordinated_shot"

/** Ordinary Oz bolts remain separate from C1/C6 coordinated hits and cast-only damage. */
export const fischlConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Fischl", rank: 1 },
    clauses: [{ id: "fischl.c1.raven-eye.coordinated-hit", summary: "奥兹不在场时，菲谢尔普通攻击触发鸦眼协同攻击，造成22%攻击力伤害。",
      evidence: [`${source}#c1`], status: "out_of_scope",
      reason: "当前指标为奥兹在场后的单次普通雷弹，不能把奥兹不在场的协同攻击合入；新增独立指标需另行确认。" }]
  },
  {
    source: { characterId: "Fischl", rank: 2 },
    clauses: [{ id: "fischl.c2.summoning-damage", summary: "施放夜巡影翼额外造成200%攻击力伤害，影响范围扩大50%。",
      evidence: [`${source}#c2`], status: "out_of_scope",
      reason: "施放召唤伤害与后续奥兹雷弹不同，当前指标不含召唤伤害或范围。" }]
  },
  {
    source: { characterId: "Fischl", rank: 3 },
    clauses: [{ id: "fischl.c3.skill-level", summary: "夜巡影翼等级提高3级，至多15级。", evidence: [`${source}#c3`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Fischl", rank: 4 },
    clauses: [
      { id: "fischl.c4.burst.cast-damage", summary: "施放至夜幻现时，对周围敌人造成222%攻击力雷元素伤害。",
        evidence: [`${source}#c4`], status: "out_of_scope",
        reason: "2026-11-11用户确认本批不新增此独立指标，明确未计入；不并入奥兹雷弹或C6协同，也不覆盖既有爆发接触伤害。" },
      { id: "fischl.c4.burst-end.healing-capability", summary: "至夜幻现结束时为自身恢复20%生命值；已作为四命限定的自身受疗能力提供给武器条件。",
        evidence: [`${source}#c4`, "packages/content/src/characters/fischl/combat.ts"], status: "implemented",
        execution: { capabilities: [{ id: "fischl.kit.weapon-healing-qualification", label: "四命爆发结束自疗",
          kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false,
          minimumSourceConstellation: 4 }] } },
      { id: "fischl.c4.burst-end.healing-output", summary: "自身20%最大生命值治疗的独立数值输出。",
        evidence: [`${source}#c4`], status: "out_of_scope", reason: "当前未选择该治疗指标，能力证明不等于已实现独立治疗数值输出。" }
    ]
  },
  {
    source: { characterId: "Fischl", rank: 5 },
    clauses: [{ id: "fischl.c5.burst-level", summary: "至夜幻现等级提高3级，至多15级。", evidence: [`${source}#c5`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Fischl", rank: 6 },
    clauses: [
      { id: "fischl.c6.oz.duration", summary: "奥兹存在时间延长2秒。", evidence: [`${source}#c6`],
        status: "out_of_scope", reason: "当前只算单次伤害，不推演持续时间与攻击次数。" },
      { id: "fischl.c6.oz.coordinated-hit", summary: "奥兹协同当前场上角色攻击，造成菲谢尔30%攻击力雷元素伤害。",
        evidence: [`${source}#c6`, "https://library.keqingmains.com/evidence/characters/electro/fischl#c6-evernight-raven",
          "packages/analyzer/test/integration/effects/constellation-trigger-qualification.test.ts"],
        status: "implemented", execution: { references: [
          { kind: "event", actionId: fischlC6CoordinatedActionId, eventId: "c6-evernight-raven-coordinated-shot" },
          { kind: "metric", metricId: fischlC6CoordinatedActionId }
        ] } },
      {
        id: "fischl.c6.hexerei.doubled-buffs", sourceSection: "upgraded",
        summary: "奥兹协同攻击后10秒，宵世幻奏攻击力与精通提升效果提高100%；基础22.5%攻击/90精通再各加一份，只作用于菲谢尔本人及实际前台队友。",
        evidence: [`${upgraded}#L145-L146`, `${upgraded}#L183-L191`, fieldTest], status: "implemented",
        execution: { actionEffects: [
          { activation: "active", condition: { kind: "hexerei_secret_rite" },
            id: "fischl.locked_passive.nocturnal_world_fantasia.c6.after_overload.extra_attack_percent",
            label: "魔女的前夜礼·宵世幻奏 · C6奥兹协同攻击后超载攻击力额外提升",
            lifecycle: fischlSelfOrOnFieldRecipient,
            source: { characterId: "Fischl", kind: "character", minimumSourceConstellation: 6 },
            target: "attackPercent", value: { kind: "fixed", value: 0.225 } },
          { activation: "active", condition: { kind: "hexerei_secret_rite" },
            id: "fischl.locked_passive.nocturnal_world_fantasia.c6.after_electro_charged.extra_elemental_mastery",
            label: "魔女的前夜礼·宵世幻奏 · C6奥兹协同攻击后感电元素精通额外提升",
            lifecycle: fischlSelfOrOnFieldRecipient,
            source: { characterId: "Fischl", kind: "character", minimumSourceConstellation: 6 },
            target: "elementalMastery", value: { kind: "fixed", value: 90 } }
        ] }
      }
    ]
  }
]
