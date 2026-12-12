import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/collei.json"
const c6Action = "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread"

/** Keeps off-field recharge, party sharing and the independent C6 hit under cumulative ownership. */
export const colleiConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Collei", rank: 1 }, clauses: [{ id: "collei.c1.off-field-recharge",
    summary: "柯莱处于队伍后台时，元素充能效率提高20%。", status: "implemented",
    evidence: [`${source}#c1`, "https://library.keqingmains.com/evidence/equipment/artifacts#eosf-interactions-with-er-buffs"],
    execution: { actionEffects: [{ activation: "automatic", id: "collei.constellation.1.deepwood_patrol.energy_recharge",
      label: "巡护深林 · C1 后台元素充能效率提高20%",
      source: { characterId: "Collei", kind: "character", minimumSourceConstellation: 1 },
      lifecycle: { kind: "conditional", applicability: { sourceFieldPresence: "off_field" },
        trigger: { event: "none", sourceFieldPresence: "any" }, retention: "while_applicable", preparation: "qualified",
        explanation: "只读取柯莱本人的实际后台身份；回到前台后不保留。" },
      target: "energyRecharge", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.2 }
    }] } }] },
  { source: { characterId: "Collei", rank: 2 }, clauses: [{ id: "collei.c2.sprout-preparation-and-duration",
    summary: "已解锁A1时飞叶轮返回必定产生40%攻击的新叶战技伤害；指定草反应可延长3秒一次，重获时替换原状态。",
    status: "out_of_scope", evidence: [`${source}#c2`, "用户确认本批不新增A1/C2新叶指标，明确记录未计入。"],
    reason: "新叶是独立伤害，不合入飞叶轮/猫猫秘宝；不把延长时间换成当前单次伤害倍率。" }] },
  { source: { characterId: "Collei", rank: 3 }, clauses: [{ id: "collei.c3.skill-level",
    summary: "拂花偈叶等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Collei", rank: 4 }, clauses: [{ id: "collei.c4.party-elemental-mastery",
    summary: "施放猫猫秘宝后12秒内，附近其他队友元素精通提高60，不包括柯莱。", status: "implemented",
    evidence: [`${source}#c4`, "用户确认默认已施放Q、增益窗口已准备，全队前后台受益但排除柯莱。"],
    execution: { actionEffects: [{ activation: "automatic",
      id: "collei.constellation.4.gift_of_the_woods.party_elemental_mastery",
      label: "骞林馈遗 · C4 猫猫秘宝施放后附近队友元素精通（不包括柯莱）",
      source: { characterId: "Collei", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: { kind: "conditional", applicability: {}, trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        retention: "retain_on_exit", preparation: "qualified", explanation: "默认Q后12秒增益已准备；退场保留，其他队友前后台均可受益。" },
      target: "elementalMastery", targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 60 }
    }] } }] },
  { source: { characterId: "Collei", rank: 5 }, clauses: [{ id: "collei.c5.burst-level",
    summary: "猫猫秘宝等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Collei", rank: 6 }, clauses: [{ id: "collei.c6.mini-cuilein-anbar",
    summary: "飞叶轮命中生成一次200%攻击的迷你柯里安巴草伤；每次E最多一次，并非战技或爆发伤害。",
    status: "implemented", evidence: [`${source}#c6`,
      "https://library.keqingmains.com/evidence/characters/dendro/collei#collei-c6-is-not-skill-or-burst-dmg"],
    execution: { references: [
      { kind: "scaling_term", actionId: c6Action, damagePartId: "c6-mini-cuilein-anbar", index: 0 },
      { kind: "event", actionId: c6Action, eventId: "c6-mini-cuilein-anbar" },
      { kind: "scenario_parameter", actionId: c6Action, parameterId: "c6-mini-cuilein-anbar-ready", field: "rangeBySourceConstellation", index: 0 },
      { kind: "metric", metricId: c6Action }
    ] } }] }
]

export const colleiConstellationProjection = projectCombatConstellations(colleiConstellations)
