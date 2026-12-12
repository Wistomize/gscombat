import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/aino.json"

function c1PreparedLifecycle(recipient: "source" | "other_on_field"): CombatEffectLifecycle {
  return {
    kind: "any_of",
    alternatives: (["skill_cast", "burst_cast"] as const).map((event) => ({
      kind: "conditional",
      preparation: "qualified",
      retention: "retain_on_exit",
      trigger: { event, sourceFieldPresence: "on_field" },
      applicability: recipient === "source"
        ? { recipientSourceRelation: "source" }
        : { recipientFieldPresence: "on_field", recipientSourceRelation: "not_source" },
      explanation: recipient === "source"
        ? "按单次准备假设，爱诺已施放妙思捕手或精密水冷仪；自身的80点元素精通在当前求值中生效"
        : "按单次准备假设，爱诺已施放妙思捕手或精密水冷仪；额外80点元素精通只给予本次实际前台的其他角色"
    }))
  }
}

const c1ElementalMasteryEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: "aino.constellation.1.balance_of_ash_and_field.self.elemental_mastery",
    label: "灰与力场的平衡理论 · C1 已施放元素战技或元素爆发（爱诺元素精通提高80）",
    lifecycle: c1PreparedLifecycle("source"),
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 1 },
    target: "elementalMastery",
    targetFilter: { recipientSourceRelation: "source" },
    value: { kind: "fixed", value: 80 }
  },
  {
    activation: "automatic",
    id: "aino.constellation.1.balance_of_ash_and_field.nearby_on_field_teammate.elemental_mastery",
    label: "灰与力场的平衡理论 · C1 已施放元素战技或元素爆发（实际前台其他角色元素精通提高80）",
    lifecycle: c1PreparedLifecycle("other_on_field"),
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 1 },
    target: "elementalMastery",
    targetFilter: { recipientSourceRelation: "not_source" },
    value: { kind: "fixed", value: 80 }
  }
]

const c6ReactionWindow: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "默认按爱诺已施放精密水冷仪、15秒反应增伤窗口仍有效求值；爱诺退场后保留，但只作用于实际当前场上角色"
}

const c6ReactionEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: "aino.constellation.6.bursts_and_bonds.reaction_window.electro_charged_bloom_damage_bonus",
    label: "天才之为构造之责任 · C6 元素爆发后的15秒（感电、绽放伤害提高15%）",
    lifecycle: c6ReactionWindow,
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 6 },
    target: "reactionDamageBonus",
    targetFilter: { reactionKinds: ["electro_charged", "bloom"] },
    value: { kind: "fixed", value: 0.15 }
  },
  {
    activation: "automatic",
    id: "aino.constellation.6.bursts_and_bonds.reaction_window.lunar_charged_lunar_bloom_damage_bonus",
    label: "天才之为构造之责任 · C6 元素爆发后的15秒（月感电、月绽放、月结晶伤害提高15%）",
    lifecycle: c6ReactionWindow,
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionDamageBonus",
    targetFilter: { specialReactionKinds: ["lunar_charged", "lunar_bloom", "lunar_crystallize"] },
    value: { kind: "fixed", value: 0.15 }
  },
  {
    activation: "automatic",
    condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
    id: "aino.constellation.6.bursts_and_bonds.ascendant_gleam.electro_charged_bloom_damage_bonus",
    label: "天才之为构造之责任 · C6 满辉（感电、绽放伤害额外提高20%）",
    lifecycle: c6ReactionWindow,
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 6 },
    target: "reactionDamageBonus",
    targetFilter: { reactionKinds: ["electro_charged", "bloom"] },
    value: { kind: "fixed", value: 0.2 }
  },
  {
    activation: "automatic",
    condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
    id: "aino.constellation.6.bursts_and_bonds.ascendant_gleam.lunar_charged_lunar_bloom_damage_bonus",
    label: "天才之为构造之责任 · C6 满辉（月感电、月绽放、月结晶伤害额外提高20%）",
    lifecycle: c6ReactionWindow,
    source: { characterId: "Aino", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionDamageBonus",
    targetFilter: { specialReactionKinds: ["lunar_charged", "lunar_bloom", "lunar_crystallize"] },
    value: { kind: "fixed", value: 0.2 }
  }
]

/** Owns Aino's six constellation ranks without converting cooldowns or field duration into rotation totals. */
export const ainoConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Aino", rank: 1 },
    clauses: [{
      id: "aino.c1.post-skill-or-burst-elemental-mastery",
      summary: "施放妙思捕手或精密水冷仪后，爱诺自身与施放时附近的当前场上其他角色各提高80点元素精通，持续15秒且不可叠加。",
      evidence: [`${source}#c1`,
        "按用户批准的单次准备口径，默认常规E/Q已施放：爱诺自身自动生效，另一份只给本次真实前台且非爱诺的角色；不追踪施放时角色离场后的历史保留。",
        "保留既有两个效果ID；旧工作空间即使仍显式选择，也只解析同一自动效果一次。"],
      status: "implemented",
      execution: { actionEffects: c1ElementalMasteryEffects }
    }]
  },
  {
    source: { characterId: "Aino", rank: 2 },
    clauses: [{
      id: "aino.c2.extra-hybrid-water-bullet",
      summary: "对点水冷域期间，爱诺在后台且己方当前场上角色攻击命中时，额外水弹造成25%爱诺攻击力加100%爱诺元素精通的水元素爆发伤害，每5秒至多一次。",
      evidence: [`${source}#c2`, "用户确认不新增独立输出指标。"],
      status: "out_of_scope",
      reason: "额外水弹不并入精密水冷仪单颗基础水球；当前也不把5秒间隔换算成领域总伤害。"
    }]
  },
  {
    source: { characterId: "Aino", rank: 3 },
    clauses: [{
      id: "aino.c3.burst-level",
      summary: "精密水冷仪的技能等级提高3级，最高15级。",
      evidence: [`${source}#c3`, "共享爆发天赋等级修正；单颗水球读取累计等级。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Aino", rank: 4 },
    clauses: [{
      id: "aino.c4.skill-hit-energy-restoration",
      summary: "妙思捕手命中敌人时为爱诺恢复10点元素能量，每10秒至多触发一次。",
      evidence: [`${source}#c4`],
      status: "out_of_scope",
      reason: "固定回能影响循环资源，不等同于元素充能效率、扣能或当前单次伤害倍率。"
    }]
  },
  {
    source: { characterId: "Aino", rank: 5 },
    clauses: [{
      id: "aino.c5.skill-level",
      summary: "妙思捕手的技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`, "共享战技天赋等级修正；已维护E初段动作读取累计等级。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Aino", rank: 6 },
    clauses: [
      {
        id: "aino.c6.foreground-five-reaction-damage-bonus",
        summary: "施放精密水冷仪后15秒内，实际当前场上角色触发的感电、绽放、月感电、月绽放与月结晶伤害提高15%。",
        evidence: [`${source}#c6`, "按批准口径默认Q后窗口已准备；真实前台资格由共享生命周期校验。"],
        status: "implemented",
        execution: { actionEffects: c6ReactionEffects.slice(0, 2) }
      },
      {
        id: "aino.c6.ascendant-gleam-additional-reaction-damage-bonus",
        summary: "月兆·满辉时，上述五类反应伤害额外提高20%，与基础15%合计35%。",
        evidence: [`${source}#c6`, "满辉仍读取实际队伍月兆状态，不由命座单独假定。"],
        status: "implemented",
        execution: { actionEffects: c6ReactionEffects.slice(2) }
      }
    ]
  }
]

export const ainoConstellationProjection = projectCombatConstellations(ainoConstellations)
