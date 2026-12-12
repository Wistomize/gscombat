import { declareHitCapability, type CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"

import { citlaliAfterFrozenOrMelt } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/citlali.json"
const teamEffectsTest = "packages/analyzer/test/integration/effects/citlali-team-effects.test.ts"

const preparedOnFieldBuff: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "施放霜昼黑星后伊兹帕帕存在；茜特菈莉退场不移除效果，但只作用于其他当前场上角色"
}

/** Reviewed six-rank inventory; projection preserves the existing single-action calculation conventions. */
export const citlaliConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Citlali", rank: 1 },
    clauses: [
      {
        id: "citlali.c1.stellar-blade.base-damage",
        summary: "白星之裙期间，其他当前场上角色的普攻、重击、下落攻击、战技或爆发消耗星刃，基础伤害增加茜特菈莉最终精通的200%；当前单目标指标从10层起算。",
        evidence: [`${source}#c1`, teamEffectsTest,
          "2026-10-29复用用户批准的完整初始额度及单指标内扣除口径；不预支冻结/融化补充的星刃。"],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          hitQuota: { count: 10 },
          id: "citlali.constellation.1.blade_of_the_four_hundred_stars.base_damage",
          label: "四百星的芒刃 · C1 消耗星之刃，其他前台角色基础伤害增加茜特菈莉元素精通的200%",
          lifecycle: preparedOnFieldBuff,
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 1 },
          target: "baseDamageFlat",
          targetFilter: { recipientSourceRelation: "not_source", talentSlots: ["normal", "skill", "burst"] },
          value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 2 } }
        }] }
      },
      {
        id: "citlali.c1.stellar-blade.charges",
        summary: "施放战技获得并刷新10层星刃；冻结或融化补充3层，每8秒至多一次；白星之裙随伊兹帕帕退场结束。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前单目标指标从10层起算并逐次扣除，已由星刃加值声明实现；不预支冻结/融化补层，也不模拟跨动作消耗、8秒补充冷却、重施与退场时序。"
      },
      {
        id: "citlali.c1.phlogiston-consumption",
        summary: "腾跃或空中瞄准、重击消耗的燃素降低45%。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "探索移动与燃素消耗不属于当前单次伤害或辅助指标。"
      }
    ]
  },
  {
    source: { characterId: "Citlali", rank: 2 },
    clauses: [
      {
        id: "citlali.c2.self-elemental-mastery",
        summary: "茜特菈莉自身元素精通提高125点，前后台均生效，也参与护盾与C1的最终精通取值。",
        evidence: [`${source}#c2`, teamEffectsTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          id: "citlali.constellation.2.heart_devourers_travail.self_elemental_mastery",
          label: "吞心者的巡行 · C2 茜特菈莉自身元素精通提高125",
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 2 },
          target: "elementalMastery",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 125 }
        }] }
      },
      {
        id: "citlali.c2.protected-recipient-elemental-mastery",
        summary: "白曜护盾庇护或伊兹帕帕跟随的其他角色获得250精通；当前单人队伍按受保护或跟随的前台角色生效，不给自身或后台成员。",
        evidence: [`${source}#c2`, teamEffectsTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          id: "citlali.constellation.2.heart_devourers_travail.on_field_elemental_mastery",
          label: "吞心者的巡行 · C2 白曜护盾庇护或伊兹帕帕跟随的其他前台角色元素精通提高250",
          lifecycle: preparedOnFieldBuff,
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 2 },
          target: "elementalMastery",
          targetFilter: { recipientSourceRelation: "not_source" },
          value: { kind: "fixed", value: 250 }
        }] }
      },
      {
        id: "citlali.c2.enhanced-resistance-reduction",
        summary: "伊兹帕帕存在且队伍触发冻结或融化后，额外降低受影响敌人火、水抗性20%，持续12秒，要求解锁五重天的寒雨；敌人减抗也作用于后台伤害。",
        evidence: [`${source}#c2`, teamEffectsTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          id: "citlali.constellation.2.heart_devourers_travail.pyro_hydro_resistance_reduction",
          label: "吞心者的巡行 · C2 五重天的寒雨额外降低火元素与水元素抗性20%",
          lifecycle: citlaliAfterFrozenOrMelt,
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 2, minimumSourceAscension: 1 },
          target: "enemyResistanceReduction",
          targetFilter: { elements: ["pyro", "hydro"] },
          value: { kind: "fixed", value: 0.2 }
        }] }
      },
      {
        id: "citlali.c2.nearby-player-shields",
        summary: "施放霜昼黑星时也为附近的当前场上角色赋予白曜护盾。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "当前为单人队伍快照，已使用基础护盾保护当前场上角色；不模拟联机多名玩家同时在场的额外护盾分发。"
      }
    ]
  },
  {
    source: { characterId: "Citlali", rank: 3 },
    clauses: [{
      id: "citlali.c3.skill-level",
      summary: "霜昼黑星技能等级提高3级，至多15级。",
      evidence: [`${source}#c3`, teamEffectsTest],
      status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Citlali", rank: 4 },
    clauses: [
      {
        id: "citlali.c4.additional-spiritvessel-skull-damage",
        summary: "霜陨风暴命中后额外宿灵之髑爆炸，造成1800%精通的夜魂冰元素范围伤害，非爆发伤害，每8秒至多触发一次。",
        evidence: [`${source}#c4`, "用户于2026-10-22确认：C4独立冰伤不纳入计算，不新增指标。"],
        status: "out_of_scope",
        reason: "用户于2026-10-22明确确认该独立冰伤不纳入；不添加独立指标，也不合并至白曜护盾或现有伤害。"
      },
      {
        id: "citlali.c4.resource-restoration",
        summary: "额外宿灵之髑爆炸为茜特菈莉恢复16点夜魂值和8点元素能量，每8秒至多触发一次。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "当前单次快照不模拟夜魂、能量恢复或冷却循环；不据此创造额外伤害或资源指标。"
      }
    ]
  },
  {
    source: { characterId: "Citlali", rank: 5 },
    clauses: [{
      id: "citlali.c5.burst-level",
      summary: "诸曜饬令技能等级提高3级，至多15级。",
      evidence: [`${source}#c5`],
      status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Citlali", rank: 6 },
    clauses: [
      {
        id: "citlali.c6.secret-law.party-damage-bonus",
        summary: "每点秘律之数提供全队1.5%火、水伤害加成，40点上限按满额60%计算。",
        evidence: [`${source}#c6`, teamEffectsTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "maximum_reachable",
          id: "citlali.constellation.6.teoiztac_secret_pact.maximum_secret_law.pyro_hydro_damage_bonus",
          label: "原动天的密契 · C6 秘律之数40点时全队火元素与水元素伤害加成60%",
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          targetFilter: { elements: ["pyro", "hydro"] },
          value: { kind: "fixed", value: 0.6 }
        }] }
      },
      {
        id: "citlali.c6.secret-law.self-damage-bonus",
        summary: "每点秘律之数使茜特菈莉造成的伤害提高2.5%，40点上限按满额100%计算。",
        evidence: [`${source}#c6`, teamEffectsTest],
        status: "implemented",
        execution: { actionEffects: [{
          activation: "maximum_reachable",
          id: "citlali.constellation.6.teoiztac_secret_pact.maximum_secret_law.self_damage_bonus",
          label: "原动天的密契 · C6 秘律之数40点时茜特菈莉造成的伤害提升100%",
          source: { characterId: "Citlali", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 1 }
        }] }
      },
      {
        id: "citlali.c6.permanent-opal-fire",
        summary: "伊兹帕帕始终处于白燧状态，夜魂值耗尽也不结束。",
        evidence: [`${source}#c6`, teamEffectsTest,
          "沿用原持续战技命中的7秒内至少2次证明；C6始终白燧不再要求队伍触发冻结或融化。"],
        status: "implemented",
        execution: { capabilities: [{
          ...declareHitCapability("citlali.constellation.6.permanent_opal_fire.sustained_skill_hits",
            "原动天的密契 · C6 始终白燧，可持续造成战技命中", ["skill"], ["cryo"], true, "any"),
          minimumSourceConstellation: 6,
          skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 }
        }] }
      },
      {
        id: "citlali.c6.secret-law.resource-timeline",
        summary: "战技施放时消耗全部夜魂，伊兹帕帕存在期间继续消耗，每点转为1点秘律之数，最多40点；退场或重新施放清除。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "已有单次指标按可达满层计算，不模拟夜魂消耗、叠层时间或重置过程。"
      }
    ]
  }
]
