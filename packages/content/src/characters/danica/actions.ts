import type { CombatActionMetadata, CombatDamageEventTemplate, CombatDamageMetricDefinition, CombatTalentParameterReference } from "../../combat/types.js"

export const guard = "danica.skill.guard"
export const sweep = "danica.skill.sweep"
export const anchor = "danica.skill.anchor"
export const rite = "danica.burst.rite"
export const shield = "danica.skill.shield"
export const share = "danica.burst.guard_share"
const stored = {
  id: "stellar-conduct-stored-elemental-applications", label: "极星辉域已存储元素附着次数",
  defaultValue: 12, minimumValue: 0, maximumValue: 12
} as const
const star = { kind: "stellar_superconduct", stellarStoredElementalApplicationsParameterId: stored.id } as const
const rows = [
  [guard, "护持之志 / 星超导单次伤害"], [sweep, "荡除之志 / 星超导单次伤害"],
  [anchor, "准雷定锚 / 协同攻击单次伤害（后台）"], [rite, "净世卫仪 / 五段合计（辉映另加两击）"]
] as const

export function parameter(slot: "skill" | "burst", index: number): CombatTalentParameterReference {
  return { id: slot + "-" + index, groupId: slot, source: "talent", talentSlot: slot, parameterIndex: index - 1 }
}

function part(ref: CombatTalentParameterReference, lv1: number, lv10: number) {
  return { id: ref.id, coefficientParameterId: ref.id, snapshotChecks: [
    { talentLevel: 1, expectedCoefficient: lv1 }, { talentLevel: 10, expectedCoefficient: lv10 }
  ] }
}

const common = { characterId: "Danica", element: "electro", status: "verified" } as const
const damage = { ...common, kind: "damage", evaluator: "declared_direct", damageKind: "direct", scalingStat: "attack" } as const
const extra = { kind: "scenario_parameter", parameterId: "radiance" } as const
const burst = [[0.74784, 1.346112], [0.44216, 0.795888], [0.11808, 0.212544], [0.86592, 1.558656], [0.66296, 1.193328]] as const

function event(slot: "skill" | "burst", index: number, at: number, data: Partial<CombatDamageEventTemplate>): CombatDamageEventTemplate {
  const id = parameter(slot, index).id
  return { id, at, snapshot: "hit", damagePartId: id, ...data } as CombatDamageEventTemplate
}

export const actions: readonly CombatActionMetadata[] = [
  { ...common, id: shield, kind: "support", talentSlot: "skill", parameterReferences: [parameter("skill", 5), parameter("skill", 6)] },
  { ...common, id: share, kind: "support", talentSlot: "burst", parameterReferences: [] },
  ...([ [guard, 2, 0.6784, 1.22112], [sweep, 3, 0.79808, 1.436544], [anchor, 4, 0.3808, 0.68544] ] as const)
    .map(([id, index, lv1, lv10]): CombatActionMetadata => ({
      ...damage, id, requiresPolarStarField: true, talentSlot: "skill", fieldPresence: id === anchor ? "off_field" : "on_field",
      parameterReferences: [parameter("skill", index)], damageParts: [part(parameter("skill", index), lv1, lv10)],
      scenarioParameters: id === anchor ? [] : id === guard ? [stored] : [stored, {
        id: "opening", label: "C2 清扫御令特殊开场", allowedValues: [0, 1], defaultValue: 0, minimumValue: 0, maximumValue: 0,
        rangeBySourceConstellation: [{ minimumSourceConstellation: 2, maximumValue: 1 }]
      }],
      timeline: { duration: 1, damageEvents: [event("skill", index, 0, id === anchor ? {
        triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "on_field",
          excludeSourceProvider: true, elements: ["cryo", "electro"] }
      } : {
        specialReaction: star, ...(id === sweep ? { coefficientMultiplier: {
          kind: "scenario_parameter_lookup" as const, parameterId: "opening",
          values: [{ parameterValue: 0, multiplier: 1 }, { parameterValue: 1, multiplier: 1.5 }]
        } } : {})
      })] }
    })),
  { ...damage, id: rite, talentSlot: "burst", fieldPresence: "on_field", scenarioParameters: [stored],
    preparedParameters: [{ kind: "gated", id: "radiance", label: "辉映·星超导", defaultValue: 0, cases: [
      { triggerCapability: { kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "party", recipient: "source" }, value: 1 },
      { triggerCapability: { kind: "polar_star_field", provider: "party", recipient: "source" }, value: 1 }
    ] }],
    parameterReferences: burst.map((_, i) => parameter("burst", i + 1)),
    damageParts: burst.map(([one, ten], i) => part(parameter("burst", i + 1), one, ten)),
    timeline: { duration: 1, damageEvents: [
      event("burst", 1, 0, {}), event("burst", 2, 0.1, { specialReaction: star, hitCount: extra }),
      event("burst", 3, 0.2, { hitCount: 3 }), event("burst", 4, 0.6, {}),
      event("burst", 5, 0.7, { specialReaction: star, hitCount: extra })
    ] } }
]

export const metrics = rows.map(([id, label]): CombatDamageMetricDefinition => ({
  id, label, characterId: "Danica", sourceActionId: id, actionId: id, target: "enemy", kind: "damage", status: "verified"
}))
