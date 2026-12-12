import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { moonsignCharacterIds } from "../../rules/moonsign.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/jahoda.json"

const fullFlaskPreparation = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "any", capability: {
    kind: "damage_hit", provider: "party", recipient: "source", elements: ["pyro", "hydro", "electro", "cryo"]
  } }, explanation: "队伍具有火/水/雷/冰附着能力时默认秘藏瓶装满，增益窗口已准备"
} as const satisfies CombatEffectLifecycle

/** Owns cumulative ranks, the qualified full-flask window and explicit uncounted effects. */
export const jahodaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Jahoda", rank: 1 }, clauses: [{ id: "jahoda.c1.fluffy-catball-bounce",
    summary: "猫猫球命中有50%概率弹跳，对附近敌人造成对应元素伤害。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "用户确认暂不新增猫猫球弹跳指标，明确未计入；不混入机器人治疗或无关伤害。" }] },
  { source: { characterId: "Jahoda", rank: 2 }, clauses: [{ id: "jahoda.c2.second-element-record",
    summary: "满辉且已解锁A1时，按火水雷冰人数及同数火→水→雷→冰优先级取前两种；水元素第二时也使机器人单跳治疗变为原本120%。",
    status: "implemented", evidence: [`${source}#c2`, source.replace("constellations/jahoda.json", "talents/jahoda.json") + "#passive1",
      "用户确认自动按队伍排序，水入选后治疗独立乘1.2；第一名与第二名互斥，不重复治疗。"],
    execution: { references: [{ kind: "metric_term", metricId: "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick",
      field: "sourceHealingMultipliers", index: 1 }] } },
    { id: "jahoda.c2.non-healing-element-records", summary: "同样允许第二种元素提供火伤害强化、雷额外机器人或冰攻击间隔强化。",
      status: "out_of_scope", evidence: [`${source}#c2`],
      reason: "现有指标仅单个机器人单跳治疗；其他元素的伤害、机器人数量及攻击间隔不改变这一单跳，不虚构治疗次数或循环总量。" }] },
  { source: { characterId: "Jahoda", rank: 3 }, clauses: [{ id: "jahoda.c3.burst-level",
    summary: "秘器·猎人的七道具等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Jahoda", rank: 4 }, clauses: [{ id: "jahoda.c4.robot-conversion-energy",
    summary: "机器人发生元素转化时，为雅珂达恢复4点元素能量。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "回能不等价于充能效率，不改变单跳治疗数值，不模拟能量循环。" }] },
  { source: { characterId: "Jahoda", rank: 5 }, clauses: [{ id: "jahoda.c5.skill-level",
    summary: "奇策·财富分配方案等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Jahoda", rank: 6 }, clauses: [{ id: "jahoda.c6.full-flask-moonsign-critical-bonus",
    summary: "满辉秘藏瓶装满后20秒，附近月兆角色暴击率提高5%、暴击伤害提高40%。", status: "implemented",
    evidence: [`${source}#c6`, "用户确认队伍具备火/水/雷/冰附着能力时自动准备装满；仍要求满辉且受益者为月兆角色。"],
    execution: { actionEffects: [
      { activation: "automatic", condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
        lifecycle: fullFlaskPreparation,
        id: "jahoda.constellation.6.full_flask.moonsign_recipient.crit_rate",
        label: "最渺小的幸运 · C6满辉且秘藏瓶装满后（月兆角色暴击率提高5%）",
        source: { characterId: "Jahoda", kind: "character", minimumSourceConstellation: 6 }, target: "critRate",
        targetFilter: { recipientCharacterIds: [...moonsignCharacterIds] }, value: { kind: "fixed", value: 0.05 } },
      { activation: "automatic", condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
        lifecycle: fullFlaskPreparation,
        id: "jahoda.constellation.6.full_flask.moonsign_recipient.crit_damage",
        label: "最渺小的幸运 · C6满辉且秘藏瓶装满后（月兆角色暴击伤害提高40%）",
        source: { characterId: "Jahoda", kind: "character", minimumSourceConstellation: 6 }, target: "critDamage",
        targetFilter: { recipientCharacterIds: [...moonsignCharacterIds] }, value: { kind: "fixed", value: 0.4 } }
    ] } }] }
]

export const jahodaConstellationProjection = projectCombatConstellations(jahodaConstellations)
