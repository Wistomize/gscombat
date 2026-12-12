import type { ConstellationEffectObserver, ObservedEffectCapabilityRead, ObservedEffectParameterRead,
  ObservedEffectTalentRead, ObservedSourceStatSnapshot } from "./constellation-observation.js"

// Non-enumerable, request-owned metadata. Numeric Maps, serialization and preparation caches stay unchanged.
const observations = Symbol("sourceStatObservations")
type SnapshotMap = ReadonlyMap<string, number> & {
  readonly [observations]?: ReadonlyMap<string, ObservedSourceStatSnapshot>
}
type AppliedEffect = { readonly id: string; readonly sourceId: string; readonly target: string }
const effectKey = (id: string, sourceId: string) => JSON.stringify([id, sourceId])

/** Reads evidence only, never another numeric value or a database query. */
export function getSourceStatObservation(map: ReadonlyMap<string, number> | undefined,
  buildId: string): ObservedSourceStatSnapshot | undefined {
  return (map as SnapshotMap | undefined)?.[observations]?.get(buildId)
}

/** Called at an existing source-stat read; consumption is decided later by the formal result. */
export function observeSourceStatRead(observer: ConstellationEffectObserver | undefined, effectId: string,
  sourceId: string, map: ReadonlyMap<string, number> | undefined, snapshotBuildId = sourceId): void {
  if (!observer?.sourceStat) return
  const snapshot = getSourceStatObservation(map, snapshotBuildId)
  if (snapshot) observer.sourceStat(effectId, sourceId, snapshot)
}

/** Buffers one original attribute pass; only applied effects carry their read dependencies forward. */
class SourceStatPass {
  private readonly effects = new Map<string, ObservedSourceStatSnapshot["effects"][number]>()
  private readonly reads = new Map<string, Set<ObservedSourceStatSnapshot>>()
  private readonly bonuses: ObservedSourceStatSnapshot["valueBonuses"][number][] = []
  private readonly parents = new Set<ObservedSourceStatSnapshot>()
  private readonly talents = new Map<string, ObservedEffectTalentRead>()
  private readonly capabilities = new Map<string, ObservedEffectCapabilityRead>()
  private readonly parameters = new Map<string, ObservedEffectParameterRead>()

  constructor(private readonly buildId: string, private readonly label: string) {}

  readonly evaluator: ConstellationEffectObserver = {
    effect: (id, recipientId, status, reason) => {
      if (recipientId === this.buildId) this.effects.set(effectKey(id, this.buildId),
        { id, sourceId: this.buildId, status, reason })
    },
    effectValueBonus: (buildId, effectId, index, status, reason) => {
      this.bonuses.push({ buildId, effectId, index, status, reason })
    },
    sourceStat: (effectId, sourceId, snapshot) => {
      const key = effectKey(effectId, sourceId)
      let dependencies = this.reads.get(key)
      if (!dependencies) { dependencies = new Set(); this.reads.set(key, dependencies) }
      dependencies.add(snapshot)
    },
    effectTalent: (effectId, sourceBuildId, slot, resolution) => {
      this.talents.set(JSON.stringify([effectId, sourceBuildId, slot]), { effectId, sourceBuildId, slot, resolution })
    },
    effectCapabilities: (effectId, sourceBuildId, capabilities) => {
      this.capabilities.set(effectKey(effectId, sourceBuildId), { effectId, sourceBuildId, capabilities })
    },
    parameterUse: (buildId, actionId, parameterId, consumer) => {
      if (consumer.kind !== "effect") return
      const read = { buildId, actionId, parameterId, effectId: consumer.id, sourceBuildId: consumer.sourceBuildId }
      this.parameters.set(JSON.stringify(read), read)
    },
    // Unattributed preparation reads still cannot prove which attribute consumed a talent.
    talent: () => {}
  }

  applied(effects: readonly AppliedEffect[]): void {
    for (const effect of effects) {
      if (effect.target === "talentLevel") continue
      this.effects.set(effectKey(effect.id, effect.sourceId), { id: effect.id, sourceId: effect.sourceId,
        status: "applied", reason: `正式结果实际使用的来源${this.label}快照包含此效果；零值或封顶不表示未参与。` })
    }
  }

  inherit(map: ReadonlyMap<string, number>, buildId: string): void {
    const snapshot = getSourceStatObservation(map, buildId)
    if (snapshot) this.parents.add(snapshot)
  }

  finish(): ObservedSourceStatSnapshot {
    const effects = [...this.effects.values()]
    const used = new Set(effects.filter(effect => effect.status === "applied")
      .map(effect => effectKey(effect.id, effect.sourceId)))
    return { buildId: this.buildId, label: this.label, effects,
      valueBonuses: this.bonuses.filter(bonus => used.has(effectKey(bonus.effectId, bonus.buildId))),
      talents: [...this.talents.values()].filter(read => used.has(effectKey(read.effectId, read.sourceBuildId))),
      capabilities: [...this.capabilities.values()].filter(read => used.has(effectKey(read.effectId, read.sourceBuildId))),
      parameters: [...this.parameters.values()].filter(read => used.has(effectKey(read.effectId, read.sourceBuildId))),
      dependencies: [...new Set([...this.parents, ...[...used].flatMap(key => [...(this.reads.get(key) ?? [])])])] }
  }
}

/** Runs the original map callback once per build, optionally retaining its already-made decisions. */
export function mapSourceStatSnapshots<T extends { readonly buildId: string }>(
  builds: readonly T[], enabled: boolean, label: string,
  evaluate: (build: T, observation: SourceStatPass | undefined) => number
): ReadonlyMap<string, number> {
  const evidence = enabled ? new Map<string, ObservedSourceStatSnapshot>() : undefined
  const values = new Map(builds.map(build => {
    const pass = enabled ? new SourceStatPass(build.buildId, label) : undefined
    const value = evaluate(build, pass)
    if (pass) evidence!.set(build.buildId, pass.finish())
    return [build.buildId, value] as const
  }))
  if (evidence) Object.defineProperty(values, observations, { value: evidence })
  return values
}
