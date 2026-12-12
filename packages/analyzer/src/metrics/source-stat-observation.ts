import { getCombatActionEffectDefinition, type CombatActionEffect, type CombatMetricScalingStat } from "@gscombat/content"
import type { ConstellationEffectObserver, ConstellationObserver } from "../core/constellation-observation.js"
import type { AppliedCombatActionEffect, ResolvedCombatActionEffects } from "../effects/types.js"

type SourceStat = CombatMetricScalingStat | "healingBonus" | "critRate"
type EffectTarget = CombatActionEffect["target"]

const targetsByStat: Readonly<Record<SourceStat, readonly EffectTarget[]>> = {
  base_attack: ["baseAttackFlat"],
  attack: ["baseAttackFlat", "attackPercent", "flatAttack", "finalHpToFlatAttack"],
  hp: ["hpFlat", "hpPercent"],
  defense: ["defenseFlat", "defensePercent"],
  elementalMastery: ["elementalMastery", "finalHpToElementalMastery"],
  healingBonus: ["healingBonus"],
  critRate: ["critRate"]
}

/** Only attributes actually identified by the formula can rule out another attribute. */
export function supportStatTargets(stats: readonly SourceStat[]): Set<EffectTarget> {
  return new Set(stats.flatMap(stat => targetsByStat[stat]))
}

/** Buffers the existing local source-panel pass until its actual consumer identifies the used attributes. */
export interface SupportSourceStatObservation {
  readonly evaluator: ConstellationEffectObserver
  readonly resolved: (effects: Pick<ResolvedCombatActionEffects, "appliedEffects">) => void
  readonly finish: (stats: readonly SourceStat[]) => void
}

/** Records local consumption and forwards shared snapshot reads without evaluating either source again. */
export function createSupportSourceStatObservation(
  observer: ConstellationObserver | undefined, sourceBuildId: string, metricId: string
): SupportSourceStatObservation | undefined {
  if (!observer) return undefined
  const rejected = new Map<string, {
    status: "condition_unmet" | "metric_irrelevant"; reason: string; target?: EffectTarget
  }>()
  let applied: readonly AppliedCombatActionEffect[] = []
  return {
    evaluator: {
      sourceStat: (effectId, buildId, snapshot) => observer.sourceStat?.(effectId, buildId, snapshot),
      effect: (effectId, recipientBuildId, status, reason, target) => {
        if (recipientBuildId === sourceBuildId) rejected.set(effectId, {
          status, reason, ...(target === undefined ? {} : { target })
        })
      },
      effectValueBonus: (buildId, effectId, index, status, reason) =>
        observer.effectValueBonus(buildId, effectId, index, status, reason),
      effectTalent: (effectId, buildId, slot, resolution) => observer.effectTalent?.(effectId, buildId, slot, resolution),
      effectCapabilities: (effectId, buildId, capabilities) => observer.effectCapabilities?.(effectId, buildId, capabilities),
      parameterUse: (buildId, actionId, parameterId, consumer) => observer.parameterUse?.(buildId, actionId, parameterId, consumer),
      // Effects are consumed only by finish; bare preparation reads still carry no attribution.
      talent: () => {}
    },
    resolved: effects => { applied = [...applied, ...effects.appliedEffects] },
    finish: stats => {
      const targets = supportStatTargets(stats)
      // These are the only deferred conversions actually performed by resolveMetricSourceCombatStats.
      // Follow HP only when the corresponding conversion participated, never merely because it was a candidate.
      if (applied.some(effect => effect.sourceId === sourceBuildId &&
        ((stats.includes("attack") && effect.target === "finalHpToFlatAttack") ||
          (stats.includes("elementalMastery") && effect.target === "finalHpToElementalMastery")))) {
        targets.add("hpFlat")
        targets.add("hpPercent")
      }
      observer.supportStatTargets?.(sourceBuildId, metricId, targets)
      const unusedReason = "此效果对应的来源属性未被本次辅助公式使用；预备面板不代表已应用。"
      for (const [id, decision] of rejected) {
        if (targets.size === 0) {
          // The completed formula used no local attribute, so its exclusion needs no declaration lookup.
          observer.supportEffect(sourceBuildId, metricId, id, "metric_irrelevant", unusedReason)
          continue
        }
        const target = decision.target ?? getCombatActionEffectDefinition(id)?.target
        if (target === undefined) continue
        const used = targets.has(target)
        observer.supportEffect(sourceBuildId, metricId, id, used ? decision.status : "metric_irrelevant",
          used ? decision.reason : unusedReason)
      }
      for (const effect of applied) {
        if (effect.target === "talentLevel") continue
        const used = targets.has(effect.target)
        observer.supportEffect(effect.sourceId, metricId, effect.id, used ? "applied" : "metric_irrelevant",
          used ? "正式辅助公式使用了此效果参与的来源属性；封顶、零值和实际恢复量为0不改变参与事实。" : unusedReason)
      }
    }
  }
}
