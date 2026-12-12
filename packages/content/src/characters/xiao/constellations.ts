import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/xiao.json"
const freeSkill = "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling"

/** Owns Xiao's cumulative ranks and reviewed field/trigger preparation. */
export const xiaoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Xiao", rank: 1 }, clauses: [{
    id: "xiao.c1.extra-skill-charge", status: "implemented", summary: "风轮两立可使用次数增加1次。",
    evidence: [source + "#c1"],
    execution: { capabilities: [
      { ...declareSkillCastCapability("xiao", 1, { initialUses: 3 }), id: "xiao.kit.extra-skill-charge", minimumSourceConstellation: 1 }
    ] }
  }] },
  { source: { characterId: "Xiao", rank: 2 }, clauses: [{
    id: "xiao.c2.off-field-energy-recharge", status: "implemented", summary: "本人处于后台时，元素充能效率提高25%。",
    evidence: [source + "#c2"], execution: { actionEffects: [{
      id: "xiao.constellation.2.off_field.energy_recharge", activation: "automatic",
      label: "坏劫·三界摧坏 · C2 本人后台充能提高25%",
      source: { kind: "character", characterId: "Xiao", minimumSourceConstellation: 2 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "while_applicable",
        trigger: { event: "none", sourceFieldPresence: "any" },
        applicability: { sourceFieldPresence: "off_field" },
        explanation: "只读取本人真实后台身份；前台或前台未知时不准备，不分享给队友。" },
      target: "energyRecharge", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.25 }
    }] }
  }] },
  { source: { characterId: "Xiao", rank: 3 }, clauses: [{
    id: "xiao.c3.skill-level", status: "implemented", summary: "风轮两立等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Xiao", rank: 4 }, clauses: [{
    id: "xiao.c4.low-health-defense", status: "implemented", summary: "本人生命值低于50%时，防御力提高100%。",
    evidence: [source + "#c4", "用户确认只读取本人真实前台生命，后台生命未知不推断；严格低于50%，恰好50%不生效。"],
    execution: { actionEffects: [{
      id: "xiao.constellation.4.low_hp.defense", activation: "automatic",
      label: "神通·诸苦灭尽 · C4 本人生命低于50%时防御力提高100%",
      source: { kind: "character", characterId: "Xiao", minimumSourceConstellation: 4 },
      condition: { kind: "on_field_hp_fraction", comparison: "less_than", threshold: 0.5 },
      requiresSourceOnField: true, target: "defensePercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 1 }
    }] }
  }] },
  { source: { characterId: "Xiao", rank: 5 }, clauses: [{
    id: "xiao.c5.burst-level", status: "implemented", summary: "靖妖傩舞等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Xiao", rank: 6 }, clauses: [
    { id: "xiao.c6.free-skill-hit", status: "implemented",
      summary: "靖妖傩舞期间下落命中至少2名敌人后，风轮两立获得1次使用次数，之后1秒可无视冷却施放。",
      evidence: [source + "#c6", "用户确认真实前台且敌人数至少2，默认此前靖妖傩舞下落命中已准备，只计算一次免费E。"],
      execution: { capabilities: [{
        id: "xiao.constellation.6.qualifying_burst_plunge", label: "C6 靖妖傩舞下落命中至少两名敌人的准备",
        kind: "damage_hit", recipient: "self", sourceFieldPresence: "on_field", sustained: false,
        hitKinds: ["plunge"], elements: ["anemo"], minimumSourceConstellation: 6, minimumEnemyCount: 2
      }], references: [
        { kind: "metric", metricId: freeSkill },
        { kind: "event", actionId: freeSkill, eventId: "c6-free-lemniscatic-wind-cycling" },
        { kind: "scenario_parameter", actionId: freeSkill, parameterId: "c6-free-lemniscatic-wind-cycling-current",
          field: "rangeBySourceConstellation", index: 0 }
      ] } },
    { id: "xiao.c6.free-skill-frequency", status: "out_of_scope", summary: "下落命中后1秒可无视冷却连续施放E。",
      evidence: [source + "#c6"], reason: "用户确认不推算一秒内连放几次；只保留单次免费E指标，不将命中频率折算成装备叠层或循环伤害。" }
  ] }
]

export const xiaoConstellationProjection = projectCombatConstellations(xiaoConstellations)
