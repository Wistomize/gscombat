import { declareSkillCastCapability } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/shenhe.json"

/** Owns all six ranks, including the C6 exemption from the shared per-metric Icy Quill quota. */
export const shenheConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Shenhe", rank: 1 },
    clauses: [{ id: "shenhe.c1.extra-skill-charge", summary: "仰灵威召将役咒可使用次数增加一次。",
      status: "implemented", evidence: [`${source}#c1`],
      execution: { capabilities: [{ ...declareSkillCastCapability("shenhe", 7, { initialUses: 2 }),
        id: "shenhe.kit.extra-skill-charge", minimumSourceConstellation: 1 }] } }]
  },
  {
    source: { characterId: "Shenhe", rank: 2 },
    clauses: [
      { id: "shenhe.c2.burst-duration", summary: "神女遣灵真诀持续时间延长6秒。",
        status: "out_of_scope", evidence: [`${source}#c2`],
        reason: "持续时间不改变当前单次冰翎、命中或领域快照，不模拟完整循环。" },
      { id: "shenhe.c2.on-field-cryo-crit-damage", summary: "领域中当前场上角色的冰元素伤害暴击伤害提高15%。",
        status: "implemented", evidence: [`${source}#c2`,
          "packages/analyzer/test/integration/characters/shenhe-c2-current-action-effect.test.ts"],
        execution: { actionEffects: [{
          activation: "active",
          // Preserve the existing selection identity; the original damage-bonus suffix is not the multiplier type.
          id: "shenhe.divine_maidens_deliverance.c2.current_character.cryo_damage_bonus",
          label: "神女遣灵真诀领域内 · C2 当前场上角色冰元素伤害暴击伤害提高15%",
          requiresRecipientOnField: true,
          source: { characterId: "Shenhe", kind: "character", minimumSourceConstellation: 2 },
          target: "critDamage", targetFilter: { elements: ["cryo"] },
          value: { kind: "fixed", value: 0.15 }
        }] } }
    ]
  },
  {
    source: { characterId: "Shenhe", rank: 3 },
    clauses: [{ id: "shenhe.c3.skill-level", summary: "仰灵威召将役咒等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c3`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }]
  },
  {
    source: { characterId: "Shenhe", rank: 4 },
    clauses: [{ id: "shenhe.c4.skyfrost-mantra.skill-bonus", summary: "冰翎触发积累霜霄诀，施放战技时清除全部层数，每层该次战技伤害提高5%，最多50层、持续60秒。",
      status: "implemented", evidence: [`${source}#c4`],
      execution: { actionEffects: [{
        activation: "maximum_reachable",
        id: "shenhe.constellation.4.insight.full_50_stacks.skill_damage_bonus",
        label: "洞观 · C4 霜霄诀50层：本次仰灵威召将役咒伤害提高250%",
        source: { characterId: "Shenhe", kind: "character", minimumSourceConstellation: 4 },
        target: "damageBonus",
        targetFilter: {
          actionIds: ["shenhe.skill.spring_spirit_summoning.press"],
          recipientSourceRelation: "source"
        },
        value: { kind: "fixed", value: 2.5 }
      }] } }]
  },
  {
    source: { characterId: "Shenhe", rank: 5 },
    clauses: [{ id: "shenhe.c5.burst-level", summary: "神女遣灵真诀等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }]
  },
  {
    source: { characterId: "Shenhe", rank: 6 },
    clauses: [{ id: "shenhe.c6.icy-quill-charge-exemption", summary: "普攻和重击伤害触发冰翎时不消耗冰翎生效次数。",
      status: "implemented", evidence: [`${source}#c6`, "2026-10-29用户批准每次指标按长按7次完整额度准备，仅当前单目标命中扣除；C6普/重免扣但不恢复耗尽的冰翎。"],
      execution: { references: [{ kind: "effect_hit_quota_exemption",
        effectId: "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase" }] } }]
  }
]
