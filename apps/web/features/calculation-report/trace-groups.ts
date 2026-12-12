import type { RotationEvent, RotationTraceEntry } from "./trace-shared"

// Ignore event IDs and hit times, but retain fixed snapshots, sources and every unrounded formula operand.
function settlementKey({ id: _id, time, statSnapshotTime, ...settlement }: RotationEvent): string {
  return JSON.stringify([statSnapshotTime === time ? "hit" : statSnapshotTime, settlement])
}

function repeatedTrace(event: RotationEvent, repeats: number): readonly RotationTraceEntry[] {
  if (repeats === 1) return event.trace
  const last = event.trace.at(-1)
  const after = event.expectedDamage * repeats
  if (last?.kind === "hit_count") {
    return [...event.trace.slice(0, -1), { ...last, hitCount: last.hitCount * repeats, after }]
  }
  return [...event.trace, { kind: "hit_count", before: event.expectedDamage, hitCount: repeats, after }]
}

/** Collapse consecutive equivalent hits for display only, after the action's trace selection. */
export function groupTraceEvents(events: readonly RotationEvent[]) {
  const groups = []
  let startHit = 1
  const keys = events.length > 1 ? events.map(settlementKey) : []
  for (let start = 0; start < events.length;) {
    const event = events[start]!
    let end = start + 1
    while (end < events.length && keys[start] === keys[end]) end++
    const repeats = end - start
    const hitCount = event.hitCount * repeats
    const endHit = startHit + hitCount - 1
    const trace = repeatedTrace(event, repeats)
    groups.push({ event, trace, startHit, endHit, endTime: events[end - 1]!.time })
    startHit = endHit + 1
    start = end
  }
  return groups
}
