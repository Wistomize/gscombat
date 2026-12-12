import type { ConstellationEffectObserver, ConstellationObserver } from "../core/constellation-observation.js"
import type { AppliedCombatActionEffect } from "../effects/types.js"

/** Observes a consumed support-effect pass without changing its recipient or evaluating anything again. */
export function createSupportEffectObservation(
  observer: ConstellationObserver | undefined, sourceBuildId: string, metricId: string
): { readonly evaluator: ConstellationEffectObserver; readonly applied: (effects: readonly AppliedCombatActionEffect[]) => void } | undefined {
  if (!observer) return undefined
  return {
    evaluator: {
      sourceStat: (effectId, buildId, snapshot) => observer.sourceStat?.(effectId, buildId, snapshot),
      effect: (effectId, _recipientBuildId, status, reason) =>
        observer.supportEffect(sourceBuildId, metricId, effectId, status, reason),
      effectValueBonus: (buildId, effectId, index, status, reason) =>
        observer.effectValueBonus(buildId, effectId, index, status, reason),
      effectTalent: (effectId, buildId, slot, resolution) => observer.effectTalent?.(effectId, buildId, slot, resolution),
      effectCapabilities: (effectId, buildId, capabilities) => observer.effectCapabilities?.(effectId, buildId, capabilities),
      talent: (buildId, slot, resolution) => observer.talent(buildId, slot, resolution)
    },
    applied: effects => {
      for (const effect of effects) observer.supportEffect(effect.sourceId, metricId, effect.id, "applied",
        "正式辅助公式已引用此来源效果；受益者与来源保持各自身份，零值或封顶不表示未参与。")
    }
  }
}
