import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kaedeharakazuha.json"
const c6Actions = [
  { actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit", parameterId: "c6-crimson-momiji-normal-attack-current", eventIds: ["c6-crimson-momiji-normal-attack-first-hit"] },
  { actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_charged_attack", parameterId: "c6-crimson-momiji-charged-attack-current", eventIds: ["c6-crimson-momiji-charged-attack-first-hit", "c6-crimson-momiji-charged-attack-second-hit"] },
  { actionId: "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_high_plunge", parameterId: "c6-crimson-momiji-high-plunge-current", eventIds: ["c6-crimson-momiji-high-plunge"] }
]

/** Owns cumulative ranks; preparation opportunities never add extra damage events. */
export const kaedeharaKazuhaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "KaedeharaKazuha", rank: 1 }, clauses: [{
    id: "kaedehara-kazuha.c1.skill-cooldown-reset", summary: "千早振振冷却缩短10%；施放万叶之一刀重置千早振振冷却。",
    status: "implemented", evidence: [`${source}#c1`, "用户确认默认 E→Q→E 已准备，只用于装备施放机会。"],
    execution: { capabilities: [
      { ...declareSkillCastCapability("kaedehara-kazuha.c1", 1, { cooldownMultiplier: 0.9 }), minimumSourceConstellation: 1 },
      { id: "kaedehara-kazuha.c1.skill-reset", label: "赤红山峦 · 已准备E→Q→E", kind: "skill_reset",
        minimumSourceConstellation: 1, recipient: "self", sourceFieldPresence: "any", sustained: false }
    ] }
  }] },
  { source: { characterId: "KaedeharaKazuha", rank: 2 }, clauses: [{
    id: "kaedehara-kazuha.c2.field-elemental-mastery", summary: "流风秋野期间，万叶自身与领域内当前场上角色元素精通提高200；不叠加。",
    status: "implemented", evidence: [`${source}#c2`, "领域仍由已有选择启用；共享真实前台身份，本人退场保留。"],
    execution: { actionEffects: [{
      activation: "active", id: "kaedehara_kazuha.constellation.2.yamaarashi_tailwind.field.elemental_mastery",
      label: "山岚残芯 · C2 流风秋野（万叶本人或领域内实际前台，元素精通提高200点）",
      source: { characterId: "KaedeharaKazuha", kind: "character", minimumSourceConstellation: 2 },
      target: "elementalMastery", value: { kind: "fixed", value: 200 },
      lifecycle: { kind: "any_of", alternatives: [
        { kind: "conditional", preparation: "qualified", retention: "while_applicable",
          trigger: { event: "none", sourceFieldPresence: "any" }, applicability: { recipientSourceRelation: "source" },
          explanation: "已选领域期间，万叶本人前后台均获得200精通" },
        { kind: "conditional", preparation: "qualified", retention: "while_applicable",
          trigger: { event: "none", sourceFieldPresence: "any" },
          applicability: { recipientSourceRelation: "not_source", recipientFieldPresence: "on_field" },
          explanation: "已选领域只给实际前台的其他角色200精通，不给后台队友" }
      ] }
    }] }
  }] },
  { source: { characterId: "KaedeharaKazuha", rank: 3 }, clauses: [{
    id: "kaedehara-kazuha.c3.skill-level", summary: "千早振振等级提高3级，最高15级。", status: "implemented",
    evidence: [`${source}#c3`], execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "KaedeharaKazuha", rank: 4 }, clauses: [{
    id: "kaedehara-kazuha.c4.energy-restoration", summary: "元素能量低于45时，点按/长按E回复3/4点能量；滑翔每秒回复2点。",
    status: "out_of_scope", evidence: [`${source}#c4`], reason: "直接回能不等于充能效率；不模拟能量循环或滑翔时长。"
  }] },
  { source: { characterId: "KaedeharaKazuha", rank: 5 }, clauses: [{
    id: "kaedehara-kazuha.c5.burst-level", summary: "万叶之一刀等级提高3级，最高15级。", status: "implemented",
    evidence: [`${source}#c5`], execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "KaedeharaKazuha", rank: 6 }, clauses: [
    { id: "kaedehara-kazuha.c6.infused-metrics", summary: "E或Q后5秒风附魔；保留普攻首段、重击两段、高空下落三个指标。",
      status: "implemented", evidence: [`${source}#c6`, "保留已维护的专用风附魔动作，不把多次攻击拼成循环。"],
      execution: { references: c6Actions.flatMap(({ actionId, parameterId, eventIds }) => [
        { kind: "metric" as const, metricId: actionId },
        { kind: "scenario_parameter" as const, actionId, parameterId, field: "rangeBySourceConstellation" as const, index: 0 },
        ...eventIds.map(eventId => ({ kind: "event" as const, actionId, eventId }))
      ]) } },
    { id: "kaedehara-kazuha.c6.elemental-mastery-damage-bonus", summary: "每点元素精通使普攻、重击、下落攻击伤害提高0.2%。",
      status: "implemented", evidence: [`${source}#c6`], execution: { actionEffects: [{
        activation: "automatic", id: "kaedehara_kazuha.constellation.6.crimson_momiji.normal_charged_plunge.damage_bonus",
        label: "血赤叶红 · C6 每点元素精通使普通攻击、重击与下落攻击伤害提高0.2%",
        source: { characterId: "KaedeharaKazuha", kind: "character", minimumSourceConstellation: 6 }, target: "damageBonus",
        targetFilter: { actionIds: c6Actions.map(action => action.actionId), attackKinds: ["normal", "charged", "plunge"], recipientSourceRelation: "source" },
        value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 0.002 } }
      }] } },
    { id: "kaedehara-kazuha.c6.competing-infusions", summary: "风附魔可能被其他角色提供的附魔覆盖。",
      status: "unimplemented", evidence: ["https://library.keqingmains.com/characters/anemo/kaedehara-kazuha#constellation-mechanics"],
      reason: "现有三个指标明确限定风附魔，不处理与班尼特等外部附魔竞争时的元素替换。" }
  ] }
]

export const kaedeharaKazuhaConstellationProjection = projectCombatConstellations(kaedeharaKazuhaConstellations)
