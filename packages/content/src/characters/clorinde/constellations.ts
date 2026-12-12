import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { clorindeDarkShatteringFlameEffect } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/clorinde.json"
export const clorindeNightVigilActionId = "clorinde.skill.hunter_vigil.night_vigil.normal_attack"
export const clorindePactActionId = "clorinde.skill.hunter_vigil.impale_the_night.pact"
export const clorindeC6PursuitActionId = "clorinde.constellation.6.glimbright_shade.single_hit"

/** Owns cumulative ranks, typed event identities and replacement of A1 rather than adding it twice. */
export const clorindeConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Clorinde", rank: 1 }, clauses: [{ id: "clorinde.c1.nightvigil-shade-hits",
    summary: "夜巡期间雷普攻命中后，两次夜巡之影各造成30%攻击雷普攻伤害，1.2秒至多触发一次。",
    status: "implemented", evidence: [`${source}#c1`, "用户确认1.2秒冷却已就绪的单次快照，两次协同并入强化驰猎和强化突进；一次突进只触发一组，不递归触发。"],
    execution: { references: [
      { kind: "event", actionId: clorindeNightVigilActionId, eventId: "c1-nightvigil-shade-first" },
      { kind: "event", actionId: clorindeNightVigilActionId, eventId: "c1-nightvigil-shade-second" },
      { kind: "event", actionId: clorindePactActionId, eventId: "c1-nightvigil-shade-first" },
      { kind: "event", actionId: clorindePactActionId, eventId: "c1-nightvigil-shade-second" }
    ] }
  }] },
  { source: { characterId: "Clorinde", rank: 2 }, clauses: [
    { id: "clorinde.c2.dark-shattering-flame", summary: "突破一后，破夜的明焰每层改为30%攻击，三层上限2700；替换而非叠加A1。",
      status: "implemented", evidence: [`${source}#c2`, "用户确认雷元素相关反应可达时满三层，含C1/C6雷普攻及Q。"],
      execution: { actionEffects: [clorindeDarkShatteringFlameEffect(2)] } },
    { id: "clorinde.c2.interruption-resistance", summary: "破夜的明焰三层时提高抗打断。", status: "out_of_scope",
      evidence: [`${source}#c2`], reason: "抗打断不改当前单次伤害，不折算操作或循环收益。" }
  ] },
  { source: { characterId: "Clorinde", rank: 3 }, clauses: [{ id: "clorinde.c3.skill-level",
    summary: "狩夜之巡等级提高3级，最高15级；不提高固定倍率的命座追加段。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Clorinde", rank: 4 }, clauses: [{ id: "clorinde.c4.bond-of-life-burst-bonus",
    summary: "Q命中时每1%当前生命之契给予2%爆发增伤，上限200%。", status: "implemented",
    evidence: [`${source}#c4`, "用户确认仅按本次Q有效等级授予的生命之契取值，不默认额外预存；允许最小天赋参数上限扩展。"],
    execution: { actionEffects: [{
      id: "clorinde.constellation.4.bond_of_life.burst_damage_bonus", activation: "automatic",
      label: "C4 · 本次残光将终赋予生命之契的两倍转爆发增伤（最高200%）",
      source: { kind: "character", characterId: "Clorinde", minimumSourceConstellation: 4 }, target: "damageBonus",
      targetFilter: { actionIds: ["clorinde.burst.last_lightfall.single_hit"], talentSlots: ["burst"], recipientSourceRelation: "source" },
      value: { kind: "talent_parameter", multiplier: 2, maximumValue: 2,
        parameter: { id: "last-lightfall-bond-of-life", groupId: "burst", parameterIndex: 1, source: "talent", talentSlot: "burst" } }
    }] }
  }] },
  { source: { characterId: "Clorinde", rank: 5 }, clauses: [{ id: "clorinde.c5.burst-level",
    summary: "残光将终等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Clorinde", rank: 6 }, clauses: [
    { id: "clorinde.c6.post-skill-crit", summary: "施放狩夜之巡后12秒内，本人暴击率提高10%、暴伤提高70%。",
      status: "implemented", evidence: [`${source}#c6`, "强化驰猎、贯夜·契令与其后的追击均明确在施放E后的窗口。"],
      execution: { actionEffects: (["critRate", "critDamage"] as const).map(target => ({
        activation: "automatic" as const,
        id: `clorinde.constellation.6.hence_never_shall_hope_perish.after_hunter_vigil.${target === "critRate" ? "crit_rate" : "crit_damage"}`,
        label: `「为此，勿将希望弃扬」· C6 施放狩夜之巡后12秒内${target === "critRate" ? "暴击率提升10%" : "暴击伤害提升70%"}`,
        source: { characterId: "Clorinde", kind: "character" as const, minimumSourceConstellation: 6 }, target,
        targetFilter: { actionIds: [clorindeNightVigilActionId, clorindePactActionId, clorindeC6PursuitActionId], recipientSourceRelation: "source" as const },
        value: { kind: "fixed" as const, value: target === "critRate" ? 0.1 : 0.7 }
      })) } },
    { id: "clorinde.c6.glimbright-shade", summary: "夜巡期间即将受击或使用贯夜·契令时，明烛之影造成200%攻击的雷普攻伤害，每秒至多一次、每次夜巡至多六次。",
      status: "implemented", evidence: [`${source}#c6`, "用户确认独立单次指标，按贯夜·契令触发且1秒冷却就绪，不并入普通射击、不乘6。"],
      execution: { references: [
        { kind: "event", actionId: clorindeC6PursuitActionId, eventId: "c6-glimbright-shade" },
        { kind: "metric", metricId: clorindeC6PursuitActionId }
      ] } },
    { id: "clorinde.c6.defensive-window", summary: "夜巡期间减伤80%且提高抗打断，夜巡结束或唤出六次明烛之影后1秒移除。",
      status: "out_of_scope", evidence: [`${source}#c6`], reason: "防御性减伤、抗打断和持续窗口不折算单次输出，也不按六次合计追击。" }
  ] }
]

export const clorindeConstellationProjection = projectCombatConstellations(clorindeConstellations)
