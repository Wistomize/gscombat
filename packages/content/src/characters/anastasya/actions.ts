import type { CombatActionMetadata, CombatDamageEventTemplate, CombatDamageMetricDefinition } from "../../combat/types.js"
import type { CombatActionPreparedParameter } from "../../combat/prepared-parameters.js"
import { scaling } from "./scaling.js"

export const crown = "anastasya.skill.crown"
export const triumph = "anastasya.skill.triumph"
export const spear = "anastasya.normal.glory"
export const dawn = "anastasya.burst.dawn"
export const destruction = "anastasya.skill.destruction"
export const specialTriumph = "anastasya.skill.special_triumph"
export const specialDestruction = "anastasya.skill.special_destruction"
export const glory = [spear, dawn, destruction, specialDestruction]

const applications = {
  id: "stellar-conduct-stored-elemental-applications", label: "极星辉域已存储元素附着次数",
  defaultValue: 12, minimumValue: 0, maximumValue: 12
} as const

const rows = [
  [crown, "苍星圣冕 / 一次攻击含致新世界追加（后台）", "skill"],
  [triumph, "苍星圣敕·凯旋 / 单次伤害", "skill"],
  [spear, "荣耀 / 圣佑之枪五段合计（10击）", "normal"],
  [dawn, "永夜将明 / 施放伤害", "burst"],
  [destruction, "苍星圣敕·裁灭 / 三段合计（8击）", "skill"],
  [specialTriumph, "C6 慈爱 / 特殊凯旋", "skill"],
  [specialDestruction, "C6 荣耀 / 特殊裁灭第三段", "skill"]
] as const

// Last satisfied case wins. A beacon can prepare the field even without a reaction.
const radiance: CombatActionPreparedParameter = {
  id: "radiance", kind: "gated", label: "辉映分支（无／星扩散／星超导）", defaultValue: 0,
  cases: [
    { triggerCapability: { kind: "reaction_trigger", reactionFamily: "stellar_swirl", provider: "party", recipient: "source" }, value: 1 },
    { triggerCapability: { kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source" }, value: 2 },
    { triggerCapability: { kind: "polar_star_field", provider: "party", recipient: "source" }, value: 2 }
  ]
}

function hits(none: number, swirl: number, conduct: number) {
  return { kind: "scenario_parameter_lookup" as const, parameterId: radiance.id,
    values: [none, swirl, conduct].map((hitCount, parameterValue) => ({ hitCount, parameterValue })) }
}

function action([id, , talentSlot]: typeof rows[number]): CombatActionMetadata {
  const enhanced = glory.includes(id)
  const c6 = id === specialTriumph || id === specialDestruction
  const extra = id === specialTriumph ? 2 : id === specialDestruction ? 2.5 : 1
  const parts = new Map<string, ReturnType<typeof scaling>>()
  const events: CombatDamageEventTemplate[] = []
  const preparedParameters: CombatActionPreparedParameter[] = [radiance]
  if (enhanced) preparedParameters.push({
    id: "glory", kind: "gated", label: "荣耀加护强化", defaultValue: 0,
    cases: [{ minimumSourceConstellation: 2, value: 1 }]
  })
  function hit(slot: "skill" | "burst", index: number, hitCount: number | ReturnType<typeof hits>,
    kind?: "stellar_swirl" | "stellar_superconduct") {
    const data = scaling(slot, index)
    parts.set(data.part.id, data)
    events.push({
      id: data.part.id, at: events.length / 20, snapshot: "hit", damagePartId: data.part.id, hitCount,
      ...(c6 ? { minimumSourceConstellation: 6 } : {}),
      ...(kind ? { specialReaction: kind === "stellar_swirl" ? { kind } :
        { kind, stellarStoredElementalApplicationsParameterId: applications.id } } : {}),
      ...(enhanced ? { coefficientMultiplier: {
        kind: "scenario_parameter_lookup" as const, parameterId: "glory",
        values: [{ parameterValue: 0, multiplier: extra }, { parameterValue: 1, multiplier: extra * 1.3 }]
      } } : c6 ? { coefficientMultiplier: { kind: "fixed" as const, multiplier: extra } } : {})
    })
  }

  function stellar(slot: "skill" | "burst", index: number, native: boolean) {
    hit(slot, index, hits(native ? 1 : 0, 0, 1), "stellar_superconduct")
    hit(slot, index + 1, hits(0, 1, 0), "stellar_swirl")
  }
  if (id === crown) {
    hit("skill", 3, hits(2, 1, 1))
    stellar("skill", 4, false)
    stellar("burst", 3, true)
  } else if (id === spear) {
    for (const [stage, count] of [1, 2, 1, 3, 3].entries()) {
      hit("skill", 6 + stage, hits(count, count - 1, count - 1))
      stellar("skill", 11 + stage * 2, false)
    }
  } else if (id === destruction) {
    hit("burst", 9, 5)
    for (const index of [10, 12, 14]) stellar("burst", index, true)
  } else {
    stellar("burst", id === dawn ? 7 : id === specialDestruction ? 14 : 5, true)
  }
  return { id, characterId: "Anastasya", element: "cryo", status: "verified", kind: "damage",
    damageKind: "direct", evaluator: "declared_direct", scalingStat: "attack", talentSlot,
    fieldPresence: id === crown || id === specialTriumph ? "off_field" : "on_field",
    ...(id === spear ? { attackKind: "normal" } : {}),
    requiresPolarStarField: true, scenarioParameters: [applications], preparedParameters, timeline: { duration: 1, damageEvents: [events[0]!, ...events.slice(1)] },
    parameterReferences: [...parts.values()].map(data => data.reference),
    damageParts: [...parts.values()].map(data => data.part) }
}

export const actions = rows.map(action)
export const metrics = rows.map(([id, label]): CombatDamageMetricDefinition => ({
  id, label, characterId: "Anastasya", sourceActionId: id, actionId: id, target: "enemy",
  kind: "damage", status: "verified", ...(id === specialTriumph || id === specialDestruction ? { minimumSourceConstellation: 6 } : {})
}))
