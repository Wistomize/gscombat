import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/ororon.json"
const hypersense = "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt"
const burst = "ororon.burst.dark_voices_echo.activation_hit"
const c1Bonus = "ororon.constellation.1.trails_amidst_forest_fog.nighttide.hypersense.damage_bonus"

/** Owns prepared constellation effects; only the actual foreground receives the C6 attack share. */
export const ororonConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Ororon", rank: 1 }, clauses: [
    { id: "ororon.c1.extra-bounces", summary: "宿灵球额外弹跳两次。", status: "out_of_scope", evidence: [`${source}#c1`],
      reason: "每名敌人仍只作为一次目标，多目标弹跳不乘入当前单次命中。" },
    { id: "ororon.c1.hypersense-damage", summary: "宿灵球命中施加夜暝12秒；解锁A1后，显象超感对该目标增伤50%。",
      status: "implemented", evidence: [`${source}#c1`, "用户确认目标标记默认已准备；不把天赋伤害限定传给Q自身。"],
      execution: { actionEffects: [{
        activation: "automatic", id: c1Bonus,
        label: "林雾间的行迹 · C1 夜暝已准备，显象超感伤害提高50%",
        source: { characterId: "Ororon", kind: "character", minimumSourceConstellation: 1, minimumSourceAscension: 1 },
        target: "damageBonus",
        targetFilter: { actionIds: [hypersense, burst], recipientSourceRelation: "source", talentSlots: ["passive"] },
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
          explanation: "用户确认宿灵球已命中目标、夜暝窗口已准备；退场保留，只提高显象超感。" },
        value: { kind: "fixed", value: 0.5 }
      }] } }
  ] },
  { source: { characterId: "Ororon", rank: 2 }, clauses: [{ id: "ororon.c2.prepared-electro-bonus",
    summary: "Q后9秒基础8%雷伤；每命中一名敌人另加8%，此额外项最多32%。", status: "implemented",
    evidence: [`${source}#c2`, "用户确认继续按共享敌人数自动准备，合计16%至40%。"],
    execution: { actionEffects: [
      {
        activation: "automatic", id: "ororon.constellation.2.king_bee.spiritual_supersense.base.electro_damage_bonus",
        label: "藏蜜酒的王蜂 · C2 黯声回响后灵式超感已准备（雷伤8%，9秒）",
        source: { characterId: "Ororon", kind: "character", minimumSourceConstellation: 2 },
        target: "damageBonus", targetFilter: { elements: ["electro"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.08 }
      },
      ...([1, 2, 3, 4] as const).map((enemyCount) => ({
        activation: "automatic" as const,
        condition: { kind: "enemy_count" as const, minimum: enemyCount },
        id: `ororon.constellation.2.king_bee.spiritual_supersense.enemy_${enemyCount}.electro_damage_bonus`,
        label: `藏蜜酒的王蜂 · C2 灵式超感已命中第${enemyCount}名敌人（雷伤8%）`,
        source: { characterId: "Ororon", kind: "character" as const, minimumSourceConstellation: 2 },
        target: "damageBonus" as const,
        targetFilter: { elements: ["electro"] as const, recipientSourceRelation: "source" as const },
        value: { kind: "fixed" as const, value: 0.08 }
      }))
    ] } }] },
  { source: { characterId: "Ororon", rank: 3 }, clauses: [{ id: "ororon.c3.burst-level",
    summary: "黯声回响等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Ororon", rank: 4 }, clauses: [
    { id: "ororon.c4.rotation-speed", summary: "超音灵眼旋转速度提高25%。", status: "out_of_scope",
      evidence: [`${source}#c4`], reason: "不把旋转频率换成单次秘仪或显象超感伤害；不模拟完整循环。" },
    { id: "ororon.c4.energy-refund", summary: "施放Q后自身回复8元素能量。", status: "out_of_scope",
      evidence: [`${source}#c4`], reason: "回能不等价于充能效率，不改变单次伤害。" }
  ] },
  { source: { characterId: "Ororon", rank: 5 }, clauses: [{ id: "ororon.c5.skill-level",
    summary: "暝色缒索等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Ororon", rank: 6 }, clauses: [
    { id: "ororon.c6.burst-hypersense", summary: "已解锁A1时，施放Q触发一次原本200%的显象超感。", status: "implemented",
      evidence: [`${source}#c6`, "160%攻击×2为320%攻击；仍是独立天赋伤害，不享受爆发专属增伤。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "ororon.constellation.6.deepest_depths.praise.burst_super_sensory_thunderbolt",
        label: "致深泉的颂赞 · C6 施放黯声回响时触发一次200%显象超感伤害",
        source: { characterId: "Ororon", kind: "character", minimumSourceConstellation: 6, minimumSourceAscension: 1 },
        target: "additionalDamageEvent", targetFilter: { actionIds: [burst], recipientSourceRelation: "source" },
        value: { canCrit: true, coefficient: { kind: "fixed", value: 3.2 }, element: "electro",
          expectedTriggerProbability: 1, kind: "additional_damage_event", reactionPolicy: "none", scalingStat: "attack",
          talentSlot: "passive", inheritedActionEffectIds: [c1Bonus] }
      }] } },
    { id: "ororon.c6.foreground-attack", summary: "显象超感后当前场上角色攻击提高10%，9秒独立计时，最多三层。",
      status: "implemented", evidence: [`${source}#c6`, "用户确认默认满三层，仅真实前台30%攻击；未知前台不分配。"],
      execution: { actionEffects: [
        // Keep old scene IDs recognizable without preserving obsolete manual-stack semantics.
        ...(["one_stack", "two_stacks"] as const).map((variant) => ({
          activation: "automatic" as const,
          id: `ororon.constellation.6.deepest_depths.praise.${variant}.attack_percent`,
          label: "致深泉的颂赞 · 已停用旧手选层数（统一自动满三层）",
          source: { characterId: "Ororon", kind: "character" as const, minimumSourceConstellation: 6 },
          lifecycle: { kind: "excluded" as const, reason: "用户确认真实前台自动满三层，旧一层/两层选择不再改变结果。" },
          target: "attackPercent" as const, value: { kind: "fixed" as const, value: 0 }
        })),
        {
          activation: "automatic", requiresRecipientOnField: true,
          id: "ororon.constellation.6.deepest_depths.praise.three_stacks.attack_percent",
          label: "致深泉的颂赞 · C6 满3层已准备，真实前台攻击力提高30%",
          source: { characterId: "Ororon", kind: "character", minimumSourceConstellation: 6, minimumSourceAscension: 1 },
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "none", sourceFieldPresence: "any" },
            explanation: "用户确认显象超感三层增益窗口已准备；仅真实前台受益，不根据求值对象改变前台身份。" },
          target: "attackPercent", value: { kind: "fixed", value: 0.3 }
        }
      ] } }
  ] }
]

export const ororonConstellationProjection = projectCombatConstellations(ororonConstellations)
