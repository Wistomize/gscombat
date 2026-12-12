import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { varkaC1OriginalDamagePercentParameterId, varkaC4AnemoDamageBonusEffectId, varkaC4DamageBonusEffectIds, varkaElementLabels,
  varkaPhecElements, varkaSpecialActionIdList, varkaSpecialActionIds, type VarkaPhecElement } from "./identities.js"
import { varkaAzureFangPreparation } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/varka.json"

/** Only Varka's own reachable reaction prepares the retained team buff; each element is independent. */
function c4ReactionPreparation(element?: VarkaPhecElement): CombatEffectLifecycle {
  const families = element === undefined || element === "cryo" ? ["swirl", "stellar_swirl"] as const : ["swirl"] as const
  return { kind: "any_of", alternatives: families.map(reactionFamily => ({
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
      kind: "reaction_trigger", provider: "source", recipient: "source", reactionFamily,
      ...(element === undefined || reactionFamily === "stellar_swirl" ? {} : { counterpartElements: [element] })
    } },
    explanation: "法尔伽本人可达扩散／星扩散时默认已触发，10秒全队增益窗口保留；对应元素分别判断，星扩散只准备风/冰。"
  })) }
}

/** Owns the reviewed six-rank effects, retaining explicitly deferred cast opportunities as gaps. */
export const varkaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Varka", rank: 1 }, clauses: [{
    id: "varka.c1.first-hit", status: "implemented", summary: "歌中的佳酿使下一次四风将起或苍噬造成原本200%伤害。",
    evidence: [source + "#c1", "用户确认默认首击200%，保留100%输入；只放大本体，不放大C2独立追加。"],
    execution: { references: varkaSpecialActionIdList.map(actionId => ({ kind: "scenario_parameter", actionId,
      parameterId: varkaC1OriginalDamagePercentParameterId, field: "rangeBySourceConstellation", index: 0 })) }
  }, {
    id: "varka.c1.skill-opportunity", status: "unimplemented", summary: "切换模式时额外获得一次四风将起可用次数。",
    evidence: [source + "#c1"], reason: "用户确认本批暂不计算新增施放机会；不猜普攻频率或初始冷却内的额外施放，不直接放大单次伤害。"
  }] },
  { source: { characterId: "Varka", rank: 2 }, clauses: [{
    id: "varka.c2.additional-strike", status: "implemented", summary: "特殊E/重击追加独立800%攻击风伤。",
    evidence: [source + "#c2", "用户确认双元素分列，独立800%攻击风伤仅合入风元素分支一次。"], execution: { actionEffects: [{
      activation: "automatic",
      condition: { elements: ["pyro", "hydro", "electro", "cryo"], kind: "team_element_count", minimum: 1 },
      id: "varka.constellation.2.journey_at_dawn.additional_anemo_strike.damage",
      label: "待天光破晓，我们便要踏上征途 · C2 追加攻击（800%攻击力风元素伤害）",
      source: { characterId: "Varka", kind: "character", minimumSourceConstellation: 2 },
      target: "additionalDamageEvent",
      targetFilter: {
        actionIds: [varkaSpecialActionIds.fourWindsAscension.anemo, varkaSpecialActionIds.azureDevour.anemo],
        recipientSourceRelation: "source"
      },
      value: { canCrit: true, coefficient: { kind: "fixed", value: 8 }, element: "anemo", expectedTriggerProbability: 1,
        kind: "additional_damage_event", reactionPolicy: "none", scalingStat: "attack" }
    }] }
  }] },
  { source: { characterId: "Varka", rank: 3 }, clauses: [{
    id: "varka.c3.skill-level", status: "implemented", summary: "烈风终坠等级提高3级，最高15级。",
    evidence: [source + "#c3", "共享累计有效天赋等级"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Varka", rank: 4 }, clauses: [{
    id: "varka.c4.party-elemental-bonus", status: "implemented", summary: "本人扩散/星扩散后全队获得20%风与对应元素增伤10秒。",
    evidence: [source + "#c4", "用户批准按本人实际反应资格自动准备，退场保留；多元素可共存，风伤仅一份，不增加手选。"],
    execution: { actionEffects: [{
      activation: "automatic", lifecycle: c4ReactionPreparation(), id: varkaC4AnemoDamageBonusEffectId,
      label: "因为无人能夺去我们歌唱的自由 · C4 本人扩散或星扩散后全队风元素伤害加成20%（10秒窗口）",
      source: { characterId: "Varka", kind: "character", minimumSourceConstellation: 4 }, target: "damageBonus",
      targetFilter: { elements: ["anemo"] }, value: { kind: "fixed", value: 0.2 }
    }, ...varkaPhecElements.map(element => ({
      activation: "automatic" as const, lifecycle: c4ReactionPreparation(element),
      id: varkaC4DamageBonusEffectIds[element],
      label: `因为无人能夺去我们歌唱的自由 · C4 ${varkaElementLabels[element]}对应反应已准备（全队${varkaElementLabels[element]}伤害加成20%）`,
      source: { characterId: "Varka", kind: "character" as const, minimumSourceConstellation: 4 }, target: "damageBonus" as const,
      targetFilter: { elements: [element] }, value: { kind: "fixed" as const, value: 0.2 }
    }))] }
  }] },
  { source: { characterId: "Varka", rank: 5 }, clauses: [{
    id: "varka.c5.burst-level", status: "implemented", summary: "我即朔风等级提高3级，最高15级。",
    evidence: [source + "#c5", "共享累计有效天赋等级"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Varka", rank: 6 }, clauses: [{
    id: "varka.c6.critical-damage", status: "implemented", summary: "每层苍牙之誓还提高本人20%暴伤，最多四层。",
    evidence: [source + "#c6", "用户确认与A4共用本人合格反应后的满四层准备，保留突破四及C6门槛。"], execution: { actionEffects: [{
      activation: "automatic", lifecycle: varkaAzureFangPreparation,
      id: "varka.constellation.6.mondstadt_steadfast.four_azure_fang_stacks.crit_damage",
      label: "我心爱的蒙德呀，依然屹立如初 · C6 苍牙之誓4层（暴击伤害提高80%）",
      source: { characterId: "Varka", kind: "character", minimumSourceAscension: 4, minimumSourceConstellation: 6 },
      target: "critDamage", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.8 }
    }] }
  }, {
    id: "varka.c6.free-alternation", status: "unimplemented", summary: "特殊E/重击后可免费进行一次另一种特殊动作，不可递归触发。",
    evidence: [source + "#c6"], reason: "用户确认额外操作不并入本次指标，新增施放机会暂记缺项；不猜普攻频率，不递归增加伤害事件。"
  }] }
]

export const varkaConstellationProjection = projectCombatConstellations(varkaConstellations)
// Keep the stable projected order for existing trace consumers.
export const varkaConstellationActionEffects = [4, 2, 6].flatMap(rank =>
  varkaConstellationProjection.actionEffects.filter(effect => effect.source.kind === "character" &&
    effect.source.minimumSourceConstellation === rank))
