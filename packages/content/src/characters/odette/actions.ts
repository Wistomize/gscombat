import type { CombatActionMetadata, CombatDamageMetricDefinition } from "../../combat/types.js"
import { odetteDefinition } from "./definition.js"
import { odetteDamageActionIds } from "./ids.js"
import { odettePreparedHitCount, type OdetteStellarReactionKind } from "./preparation.js"

const stellarConductApplicationsParameter = {
  defaultValue: 12,
  id: "stellar-conduct-stored-elemental-applications",
  label: "极星辉域已存储元素附着次数",
  maximumValue: 12,
  minimumValue: 0
} as const

const preparedHitCount = { kind: "scenario_parameter", parameterId: "prepared-radiance-hit-count" } as const

function getSpecialReactionConfig(kind: OdetteStellarReactionKind) {
  return kind === "stellar_superconduct"
    ? { kind, stellarStoredElementalApplicationsParameterId: stellarConductApplicationsParameter.id }
    : { kind }
}

function createCodaDamageAction(input: {
  readonly c1Coefficient: number
  readonly coefficientParameterId: string
  readonly id: string
  readonly kind: OdetteStellarReactionKind
  readonly parameterIndex: number
  readonly snapshots: readonly [number, number]
}): CombatActionMetadata {
  const finalHitPartId = "coda-final-hit"
  const c1AdditionalPartId = "c1-additional-hit"
  const specialReaction = getSpecialReactionConfig(input.kind)
  const reactionLabel = input.kind === "stellar_superconduct" ? "星超导" : "星扩散"

  return {
    characterId: "Odette", fieldPresence: "on_field", damageKind: "direct",
    damageParts: [
      {
        id: finalHitPartId,
        scalingTerms: [{
          coefficientParameterId: input.coefficientParameterId, stat: "attack",
          snapshotChecks: [
            { expectedCoefficient: input.snapshots[0], talentLevel: 1 },
            { expectedCoefficient: input.snapshots[1], talentLevel: 10 }
          ]
        }]
      },
      {
        id: c1AdditionalPartId,
        scalingTerms: [{ fixedCoefficient: input.c1Coefficient, minimumSourceConstellation: 1, stat: "attack" }]
      }
    ],
    element: odetteDefinition.element, evaluator: "declared_direct", id: input.id, kind: "damage",
    parameterReferences: [{
      groupId: "skill", id: input.coefficientParameterId, parameterIndex: input.parameterIndex,
      source: "talent", talentSlot: "skill"
    }],
    preparedParameters: [odettePreparedHitCount(input.kind)],
    ...(input.kind === "stellar_superconduct" ? { scenarioParameters: [stellarConductApplicationsParameter] } : {}),
    status: "verified", talentSlot: "skill",
    timeline: {
      damageEvents: [
        { at: 0, damagePartId: finalHitPartId, id: finalHitPartId, hitCount: preparedHitCount,
          snapshot: "hit", specialReaction },
        { at: 0.1, damagePartId: c1AdditionalPartId, id: c1AdditionalPartId, hitCount: preparedHitCount,
          damageCategory: "independent", minimumSourceConstellation: 1, snapshot: "hit", specialReaction }
      ],
      duration: 0.2
    },
    tracePresentation: {
      focusEventId: finalHitPartId,
      focusLabel: `破晓终奏·共舞结束${reactionLabel}伤害`,
      totalLabel: `破晓终奏${reactionLabel}伤害合计`
    }
  }
}

function createC4CoordinatedDamageAction(input: {
  readonly coefficient: number
  readonly id: string
  readonly kind: OdetteStellarReactionKind
}): CombatActionMetadata {
  const partId = `${input.id}.coordinated-hit`
  return {
    characterId: "Odette", fieldPresence: "off_field", damageKind: "direct",
    damageParts: [{ id: partId,
      scalingTerms: [{ fixedCoefficient: input.coefficient, minimumSourceConstellation: 4, stat: "attack" }] }],
    element: odetteDefinition.element, evaluator: "declared_direct", id: input.id, kind: "damage",
    preparedParameters: [odettePreparedHitCount(input.kind)],
    ...(input.kind === "stellar_superconduct" ? { scenarioParameters: [stellarConductApplicationsParameter] } : {}),
    status: "verified", talentSlot: "passive",
    timeline: {
      damageEvents: [{
        at: 0, damagePartId: partId, id: "coordinated-hit", hitCount: preparedHitCount,
        minimumSourceConstellation: 4, snapshot: "hit", specialReaction: getSpecialReactionConfig(input.kind),
        triggerCapability: { kind: "special_reaction_damage", provider: "party", recipient: "source",
          specialReactions: ["stellar_superconduct", "stellar_swirl"] }
      }],
      duration: 0.1
    }
  }
}

export const odetteDamageActions: readonly CombatActionMetadata[] = [
  createCodaDamageAction({
    c1Coefficient: 3, coefficientParameterId: "coda-at-dawn-final-stellar-superconduct-damage",
    id: odetteDamageActionIds.codaStellarSuperconduct, kind: "stellar_superconduct",
    parameterIndex: 2, snapshots: [3.0576, 5.50368]
  }),
  createCodaDamageAction({
    c1Coefficient: 4.5, coefficientParameterId: "coda-at-dawn-final-stellar-swirl-damage",
    id: odetteDamageActionIds.codaStellarSwirl, kind: "stellar_swirl",
    parameterIndex: 3, snapshots: [4.5864, 8.25552]
  }),
  createC4CoordinatedDamageAction({
    coefficient: 0.66, id: odetteDamageActionIds.c4CoordinatedStellarSuperconduct, kind: "stellar_superconduct"
  }),
  createC4CoordinatedDamageAction({
    coefficient: 0.99, id: odetteDamageActionIds.c4CoordinatedStellarSwirl, kind: "stellar_swirl"
  })
]

const metricLabels: Readonly<Record<string, string>> = {
  [odetteDamageActionIds.codaStellarSuperconduct]: "柔板·破晓终奏 / 共舞结束星超导伤害",
  [odetteDamageActionIds.codaStellarSwirl]: "柔板·破晓终奏 / 共舞结束星扩散伤害",
  [odetteDamageActionIds.c4CoordinatedStellarSuperconduct]: "向上，坠往恍惚、燃烧的蓝空 / C4单次星超导协同攻击（后台）",
  [odetteDamageActionIds.c4CoordinatedStellarSwirl]: "向上，坠往恍惚、燃烧的蓝空 / C4单次星扩散协同攻击（后台）"
}

const c4ActionIds: readonly string[] = [
  odetteDamageActionIds.c4CoordinatedStellarSuperconduct, odetteDamageActionIds.c4CoordinatedStellarSwirl
]

export const odetteDamageMetrics: readonly CombatDamageMetricDefinition[] = odetteDamageActions.map((action) => {
  const label = metricLabels[action.id]
  if (!label) throw new Error(`Missing Odette metric label for ${action.id}`)
  return {
    actionId: action.id, characterId: "Odette", id: action.id, kind: "damage", label,
    ...(c4ActionIds.includes(action.id) ? { minimumSourceConstellation: 4 } : {}),
    sourceActionId: action.id, status: "verified", target: "enemy"
  }
})
