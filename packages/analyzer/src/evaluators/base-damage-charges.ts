import type { RotationDamageEvent } from "@gscombat/calculator"
import type { ResolvedBaseDamageFlatHitQuota } from "../effects/types.js"
import type { ConstellationObserver } from "../core/constellation-observation.js"

/** Returns the authored event identity; quota fragments differ only in flat damage, never in critical stats. */
export function originalBaseDamageQuotaEventId(eventId: string): string {
  return eventId.replace(/\.after-flat-quota-\d+$/, "")
}

/** Allocates full quotas locally after ordinary parent/additional events merge; splits only at exhausted boundaries. */
export function applyBaseDamageFlatHitQuotas(
  events: readonly RotationDamageEvent[],
  quotasByEventId: ReadonlyMap<string, readonly ResolvedBaseDamageFlatHitQuota[]>,
  observer?: Pick<ConstellationObserver, "hitQuotaExemption">
): readonly RotationDamageEvent[] {
  const used = new Map<string, number>()
  return [...events].sort((left, right) => left.time - right.time).flatMap(event => {
    const hitCount = event.hitCount ?? 1
    const quotas = quotasByEventId.get(event.id) ?? []
    if (hitCount === 0) return []
    if (quotas.length === 0) return [event]
    if (event.expectedTriggerProbability === 0) {
      for (const quota of quotas) observer?.hitQuotaExemption(quota.effectId, quota.sourceId, event.ownerId,
        "condition_unmet", "本段触发概率为0，正式额度分配未执行命中或次数豁免。")
      return [event]
    }
    const limited = quotas.map(quota => ({ ...quota,
      key: JSON.stringify([quota.sourceId, quota.groupId, event.ownerId]) }))
    if (observer) for (const quota of limited) {
      const available = (used.get(quota.key) ?? 0) < quota.count
      observer.hitQuotaExemption(quota.effectId, quota.sourceId, event.ownerId,
        quota.consumes ? "metric_irrelevant" : available ? "applied" : "condition_unmet",
        quota.consumes ? "本段命中按原规则扣除次数，不属于此命座的免扣类别。" : available
          ? "正式额度分配对本段命中保留加值且不扣次数；不代表额度可在耗尽后恢复。"
          : "本段命中前额度已耗尽，次数豁免不能恢复固定加值。")
    }
    const boundaries = [...new Set([0, hitCount, ...limited.filter(quota => quota.consumes).map(quota =>
      Math.max(0, Math.min(hitCount, quota.count - (used.get(quota.key) ?? 0))))])].sort((a, b) => a - b)
    const segments = boundaries.slice(0, -1).map((start, index) => {
      const exhausted = limited.filter(quota => (used.get(quota.key) ?? 0) + (quota.consumes ? start : 0) >= quota.count)
      if (boundaries.length === 2 && exhausted.length === 0) return event
      const excludedIds = new Set(exhausted.map(quota => quota.effectId))
      return { ...event,
        id: start === 0 ? event.id : `${event.id}.after-flat-quota-${start}`,
        hitCount: boundaries[index + 1]! - start,
        ...(event.appliedEffectIds ? { appliedEffectIds: event.appliedEffectIds.filter(id => !excludedIds.has(id)) } : {}),
        scaling: { ...event.scaling,
          flatDamage: (event.scaling.flatDamage ?? 0) - exhausted.reduce((total, quota) => total + quota.value, 0) }
      }
    })
    // Category projections of one buff share a pool, so one hit never charges the same group twice.
    const pools = new Map(limited.filter(quota => quota.consumes).map(quota => [quota.key, quota]))
    for (const [key, quota] of pools) used.set(key, Math.min(quota.count, (used.get(key) ?? 0) + hitCount))
    return segments
  })
}
