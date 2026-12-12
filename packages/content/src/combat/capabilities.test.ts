import { expect, it } from "vitest"
import { assertCombatEffectLifecycles, type CombatEffectLifecycle } from "./capabilities.js"
import type { CombatActionEffect } from "./types.js"

it("accepts bounded ordinary base-damage quotas and rejects invalid targets, counts and exemptions", () => {
  const valid: CombatActionEffect = { activation: "automatic", id: "test.flat-quota", label: "flat quota",
    source: { kind: "character", characterId: "Shenhe" }, target: "baseDamageFlat",
    value: { kind: "fixed", value: 100 }, hitQuota: { count: 7,
      nonConsuming: { minimumSourceConstellation: 6, attackKinds: ["normal", "charged"] } } }
  expect(() => assertCombatEffectLifecycles([valid])).not.toThrow()
  for (const invalid of [
    { ...valid, target: "damageBonus" },
    ...[0, -1, 1.5, Infinity, NaN].map(count => ({ ...valid, hitQuota: { count } })),
    { ...valid, hitQuota: { count: 7, groupId: " " } },
    { ...valid, hitQuota: { count: 7, nonConsuming: { minimumSourceConstellation: 0, attackKinds: ["normal"] } } },
    { ...valid, hitQuota: { count: 7, nonConsuming: { minimumSourceConstellation: 6, attackKinds: [] } } },
    { ...valid, hitQuota: { count: 7, nonConsuming: { minimumSourceConstellation: 6, attackKinds: ["normal", "normal"] } } },
    { ...valid, source: { kind: "weapon", weaponId: "DullBlade" } }
  ]) expect(() => assertCombatEffectLifecycles([invalid as CombatActionEffect])).toThrow("Invalid ordinary base-damage hit quota")
  expect(() => assertCombatEffectLifecycles([
    { ...valid, hitQuota: { count: 7, groupId: "shared" } },
    { ...valid, id: "test.other-category", hitQuota: { count: 8, groupId: "shared" } }
  ])).toThrow("Inconsistent ordinary base-damage quota group")
})

it("limits unknown-foreground defaults to explicitly reviewed retained off-field preparations", () => {
  const lifecycle: Extract<CombatEffectLifecycle, { kind: "conditional" }> = {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
    applicability: { sourceFieldPresence: "off_field", allowUnknownSourceFieldPresence: true },
    explanation: "Reviewed background preparation; the actual foreground remains unknown"
  }
  const effect = (value: CombatEffectLifecycle): CombatActionEffect => ({
    id: "test.reviewed-preparation", label: "Reviewed preparation", activation: "automatic",
    source: { kind: "character", characterId: "Test" },
    target: "enemyDefenseReduction", value: { kind: "fixed", value: 0.2 }, lifecycle: value
  })
  expect(() => assertCombatEffectLifecycles([effect(lifecycle)])).not.toThrow()
  for (const invalid of [
    { ...lifecycle, retention: "while_applicable" as const },
    { ...lifecycle, applicability: { ...lifecycle.applicability, sourceFieldPresence: "on_field" as const } }
  ]) {
    expect(() => assertCombatEffectLifecycles([effect({ kind: "any_of", alternatives: [invalid] })]))
      .toThrow("Unknown source presence requires retained off-field preparation")
  }
})
