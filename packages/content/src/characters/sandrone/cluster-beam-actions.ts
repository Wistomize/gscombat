import type { CombatActionMetadata } from "../../combat/types.js"
import { sandroneC6ClusterBeamActionIds, sandronePreparedHitCount } from "./preparation.js"

/** Independent C6 damage uses fixed own coefficients, never a zeroed E placeholder plus external injection. */
export const sandroneClusterBeamActions: readonly CombatActionMetadata[] = ([
  { branch: "ordinary", id: sandroneC6ClusterBeamActionIds.ordinary, coefficient: 1,
    legacyEffect: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.ordinary_damage" },
  { branch: "stellar_superconduct", id: sandroneC6ClusterBeamActionIds.stellarSuperconduct, coefficient: 0.8,
    legacyEffect: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.stellar_superconduct_damage" },
  { branch: "stellar_swirl", id: sandroneC6ClusterBeamActionIds.stellarSwirl, coefficient: 1.2,
    legacyEffect: "sandrone.constellation.6.narcissus_awaking.condensed_cluster_beam.stellar_swirl_damage" }
] as const).map((entry): CombatActionMetadata => {
  const suffix = entry.branch.replaceAll("_", "-")
  const partId = `condensed-cluster-beam-${suffix}`
  const hits = sandronePreparedHitCount(entry.branch, 4)
  return {
    characterId: "Sandrone", id: entry.id, kind: "damage", damageKind: "direct", element: "cryo",
    evaluator: "declared_direct", talentSlot: "passive", status: "verified", fieldPresence: "on_field",
    damageParts: [{ id: partId, scalingTerms: [{ stat: "attack", fixedCoefficient: entry.coefficient }] }],
    parameterReferences: [], preparedParameters: [hits], legacyAutomaticEffectIds: [entry.legacyEffect],
    scenarioParameters: [
      { id: "c6-condensed-cluster-beam-ready", label: "旧版兼容参数（按第三次射线已准备，不参与取值）",
        allowedValues: [0, 1], defaultValue: 0, minimumValue: 0, maximumValue: 0,
        rangeBySourceConstellation: [{ minimumSourceConstellation: 6, defaultValue: 1, minimumValue: 1, maximumValue: 1 }] },
      ...(entry.branch === "stellar_superconduct" ? [{
        defaultValue: 0, id: "stored-elemental-applications", label: "手填：当前极星辉域已储存元素附着次数（0–12次）",
        minimumValue: 0, maximumValue: 12
      }] : [])
    ],
    timeline: { duration: 1, damageEvents: [{
      at: 0, id: `${partId}-four-hits`, damagePartId: partId, snapshot: "hit", minimumSourceConstellation: 6,
      hitCount: { kind: "scenario_parameter", parameterId: hits.id },
      ...(entry.branch === "ordinary" ? {} : { specialReaction: {
        kind: entry.branch,
        ...(entry.branch === "stellar_superconduct"
          ? { stellarStoredElementalApplicationsParameterId: "stored-elemental-applications" } : {})
      } })
    }] }
  }
})
