import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kachina.json"
const c6Action = "kachina.constellation.6.this_time_ive_gotta_win.shield_destroyed.geo_damage"

/** Owns cumulative ranks without folding summon timing into a single hit. */
export const kachinaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Kachina", rank: 1 }, clauses: [
    { id: "kachina.c1.crystallize-shard-pickup", summary: "搭乘或脱离冲天转转时获取附近结晶晶片。",
      status: "out_of_scope", evidence: [`${source}#c1`], reason: "拾取操作不改变已选晶片的加成，不自动选择晶片元素或把月结晶当普通晶片。" },
    { id: "kachina.c1.shard-or-lunar-crystallize-energy", summary: "队伍拾取晶片或触发月结晶为本人恢复3能量，每5秒一次。",
      status: "out_of_scope", evidence: [`${source}#c1`], reason: "回能不等价于充能效率，不改变单次命中，不模拟能量循环。" }
  ] },
  { source: { characterId: "Kachina", rank: 2 }, clauses: [
    { id: "kachina.c2.nightsoul-refund", summary: "施放Q恢复20点夜魂值。", status: "out_of_scope", evidence: [`${source}#c2`],
      reason: "当前夜魂使用显式场景快照，不模拟恢复/消耗，也不把20点强加到用户填写的当前总值。" },
    { id: "kachina.c2.burst-summons-twirly", summary: "施放Q时若场上没有自己的冲天转转，进入夜魂加持并召唤它。",
      status: "out_of_scope", evidence: [`${source}#c2`, "2026-12-12 用户确认按单次快照，不模拟召唤时序。"],
      reason: "Q命中和冲天转转命中分别结算。召唤不是额外施放一次E，不给Q追加转转伤害，不从召唤时点推算夜魂状态。" }
  ] },
  { source: { characterId: "Kachina", rank: 3 }, clauses: [{ id: "kachina.c3.skill-level",
    summary: "出击，冲天转转！等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Kachina", rank: 4 }, clauses: [{ id: "kachina.c4.field-foreground-defense",
    summary: "Q领域内1/2/3/4名以上敌人时，领域内真实前台角色防御提高8%/12%/16%/20%。",
    status: "implemented", evidence: [`${source}#c4`, "用户确认Q领域自动准备，默认1敌，仅真实前台受益。"],
    execution: { actionEffects: [
      { count: 1, value: 0.08, id: "one_enemy" },
      { count: 2, value: 0.12, id: "two_enemies" },
      { count: 3, value: 0.16, id: "three_enemies" },
      { count: 4, value: 0.2, id: "four_enemies" }
    ].map(({ count, value, id }) => ({
      activation: "automatic", requiresRecipientOnField: true,
      condition: { kind: "enemy_count", minimum: count, ...(count < 4 ? { maximum: count } : {}) },
      id: `kachina.constellation.4.more_foes_more_caution.${id}.defense_percent`,
      label: `敌人越多，越要小心 · C4 领域已准备，${count}${count === 4 ? "名以上" : "名"}敌人（前台防御提高${value * 100}%）`,
      source: { characterId: "Kachina", kind: "character", minimumSourceConstellation: 4 },
      target: "defensePercent", value: { kind: "fixed", value }
    })) } }] },
  { source: { characterId: "Kachina", rank: 5 }, clauses: [{ id: "kachina.c5.burst-level",
    summary: "现在，认真时间！等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Kachina", rank: 6 }, clauses: [{ id: "kachina.c6.shield-replacement-hit",
    summary: "真实前台角色护盾被替换或摧毁时造成200%本人防御的独立岩伤，每5秒至多一次。",
    status: "implemented", evidence: [`${source}#c6`, "用户确认按队伍保护真实前台的护盾能力自动准备；独立200%防御岩伤，不属于战技。"],
    execution: { actionEffects: [{
      activation: "automatic", id: c6Action,
      label: "这一次，我一定要赢 · C6 护盾替换或摧毁已准备（独立200%防御岩伤）",
      source: { characterId: "Kachina", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent", targetFilter: { actionIds: [c6Action], recipientSourceRelation: "source" },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "while_applicable",
        trigger: { event: "capability", sourceFieldPresence: "any", capability: {
          kind: "shield", provider: "party", recipient: "on_field"
        } }, explanation: "队伍可为真实前台提供护盾时默认护盾替换或破碎触发已准备" },
      value: { canCrit: true, coefficient: { kind: "fixed", value: 2 }, element: "geo", expectedTriggerProbability: 1,
        kind: "additional_damage_event", reactionPolicy: "none", scalingStat: "defense", talentSlot: "passive" }
    }], references: [
      { kind: "scenario_parameter", actionId: c6Action, parameterId: "c6-shield-destroyed-geo-damage-ready", field: "rangeBySourceConstellation", index: 0 },
      { kind: "metric", metricId: c6Action }
    ] } }] }
]

export const kachinaConstellationProjection = projectCombatConstellations(kachinaConstellations)
