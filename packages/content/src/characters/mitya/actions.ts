import type { CombatActionMetadata, CombatDamageMetricDefinition } from "../../combat/types.js"

export const overload = "mitya.normal.overload.stellar_superconduct"
export const overflow = "mitya.skill.steady.overflow"
export const detonation = "mitya.skill.steady.detonation"
export const discharge = "mitya.constellation.4.discharge"
const applications = {
  id: "stellar-conduct-stored-elemental-applications", label: "极星辉域已存储元素附着次数",
  defaultValue: 12, minimumValue: 0, maximumValue: 12
} as const
const specialReaction = {
  kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: applications.id
} as const

const descriptions = [
  { id: overload, label: "过载重击·递变聚爆 / 消耗一枚信标的星超导伤害", slot: "normal", index: 9, lv1: 2.24, lv10: 4.032 },
  { id: overflow, label: "稳态炉心 / 溢出一枚信标的星超导伤害（后台）", slot: "skill", index: 3, lv1: 0.8, lv10: 1.44 },
  { id: detonation, label: "稳态炉心 / 结束时满信标引爆星超导合计（后台）", slot: "skill", index: 4, lv1: 0.92, lv10: 1.656 },
  { id: discharge, label: "侦测炉心 / 累计消耗五枚信标追加星超导伤害", slot: "passive" }
] as const

export const mityaActions = descriptions.map((row): CombatActionMetadata => ({
  characterId: "Mitya", id: row.id, kind: "damage", status: "verified", damageKind: "direct",
  element: "electro", talentSlot: row.slot, evaluator: "declared_direct",
  ...(row.slot === "normal" ? { attackKind: "charged", fieldPresence: "on_field" }
    : row.slot === "skill" ? { fieldPresence: "off_field" } : {}),
  scenarioParameters: [applications],
  parameterReferences: row.slot === "passive" ? [] : [{
    id: "beacon", source: "talent", talentSlot: row.slot, groupId: row.slot === "normal" ? "auto" : "skill",
    parameterIndex: row.index
  }],
  damageParts: [{ id: "beacon", scalingTerms: [row.slot === "passive"
    ? { stat: "elementalMastery", fixedCoefficient: 3, minimumSourceConstellation: 4 }
    : { stat: "elementalMastery", coefficientParameterId: "beacon",
      snapshotChecks: [{ talentLevel: 1, expectedCoefficient: row.lv1 }, { talentLevel: 10, expectedCoefficient: row.lv10 }] }] }],
  ...(row.id === detonation ? { preparedParameters: [{
    kind: "gated", id: "beacons", label: "引爆前持有满额递变信标", defaultValue: 4,
    cases: [{ minimumSourceConstellation: 1, value: 5 }]
  }] } : {}),
  timeline: { duration: 1, damageEvents: [{
    at: 0, id: "beacon", damagePartId: "beacon", snapshot: "hit", specialReaction,
    ...(row.id === discharge ? { minimumSourceConstellation: 4, damageCategory: "independent" } : {}),
    // One explosion. Only its own scaling uses the total number of beacons.
    ...(row.id === detonation ? { coefficientMultiplier: {
      kind: "scenario_parameter_lookup" as const, parameterId: "beacons",
      values: [{ parameterValue: 4, multiplier: 4 }, { parameterValue: 5, multiplier: 5 }]
    } } : {})
  }] }
}))

export const mityaMetrics = descriptions.map(({ id, label }): CombatDamageMetricDefinition => ({
  id, label, sourceActionId: id, actionId: id, characterId: "Mitya", kind: "damage", status: "verified", target: "enemy",
  ...(id === discharge ? { minimumSourceConstellation: 4 } : {})
}))
