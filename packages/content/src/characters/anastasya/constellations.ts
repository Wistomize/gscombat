import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { actions, glory, specialDestruction, specialTriumph } from "./actions.js"
import { honours } from "./honours.js"

const source = "https://github.com/DimbreathBot/AnimeGameData/blob/663f2f3ea151be236d223b7fc3860df101edfac4/ExcelBinOutput/AvatarTalentExcelConfigData.json"
const character = { characterId: "Anastasya", kind: "character" } as const
export const stellar = { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] } as const

export const constellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Anastasya", rank: 1 }, clauses: [{
    id: "anastasya.c1.honours", summary: "分享后保留荣勋，自封分享三倍，冰角色加攻，其他角色加精通。",
    evidence: [source + "#1491"], status: "implemented", execution: { actionEffects: honours(1) }
  }] },
  { source: { characterId: "Anastasya", rank: 2 }, clauses: [{
    id: "anastasya.c2.blessing", summary: "慈爱全队星伤暴伤50%，荣耀本体130%；全队星伤擢升5%。",
    evidence: [source + "#1492"], status: "implemented", execution: {
      references: glory.map(actionId => ({ kind: "prepared_parameter", actionId, parameterId: "glory", index: 0 })),
      actionEffects: [
        { id: "anastasya.c2.mercy", label: "慈爱 · C2 星伤暴击伤害", activation: "automatic",
          source: { ...character, minimumSourceConstellation: 2 }, target: "critDamage",
          targetFilter: { ...stellar, excludedActionIds: glory }, value: { kind: "fixed", value: 0.5 } },
        { id: "anastasya.c2.elevation", label: "安娜丝塔夏 · C2 全队星伤擢升", activation: "automatic",
          source: { ...character, minimumSourceConstellation: 2 }, target: "specialReactionElevation",
          targetFilter: stellar, value: { kind: "fixed", value: 0.05 } }
      ]
    }
  }] },
  { source: { characterId: "Anastasya", rank: 3 }, clauses: [{
    id: "anastasya.c3.burst", summary: "元素爆发等级提高3级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Anastasya", rank: 4 }, clauses: [{
    id: "anastasya.c4.honours", summary: "荣勋各项数值提高30%。", status: "implemented",
    evidence: [source + "#1494"], execution: { actionEffects: honours(4) }
  }] },
  { source: { characterId: "Anastasya", rank: 5 }, clauses: [{
    id: "anastasya.c5.skill", summary: "元素战技等级提高3级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Anastasya", rank: 6 }, clauses: [{
    id: "anastasya.c6.followup", summary: "慈爱特殊凯旋200%与全队擢升10%；荣耀特殊裁灭250%与本人擢升20%。",
    status: "implemented", evidence: [source + "#1496"], execution: {
      references: [specialTriumph, specialDestruction].flatMap(actionId => [
        { kind: "metric" as const, metricId: actionId },
        ...actions.find(action => action.id === actionId)!.timeline!.damageEvents.map(event => ({
          kind: "event" as const, actionId, eventId: event.id
        }))
      ]),
      actionEffects: [
        { id: "anastasya.c6.mercy", label: "慈爱 · C6 全队星伤擢升", activation: "automatic",
          source: { ...character, minimumSourceConstellation: 6 }, target: "specialReactionElevation",
          targetFilter: { ...stellar, excludedActionIds: glory }, value: { kind: "fixed", value: 0.1 } },
        { id: "anastasya.c6.glory", label: "荣耀 · C6 本人星伤擢升", activation: "automatic",
          source: { ...character, minimumSourceConstellation: 6 }, target: "specialReactionElevation",
          targetFilter: { ...stellar, actionIds: glory, recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.2 } }
      ]
    }
  }] }
]

export const projection = projectCombatConstellations(constellations)
