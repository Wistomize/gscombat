import { getCombatActionDefinition, raidenNationalBuiltinBuild, type CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, expect, it } from "vitest"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const build = (characterId: string, weaponId: string, constellation = 0): CharacterBuild => ({
  ...structuredClone(raidenNationalBuiltinBuild), buildId: `impact.${characterId}`, characterId,
  artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
  weapon: { weaponId, level: 90, ascension: 6, refinement: 1 }
})

it("filters landing-only bonuses per part in both ordinary and mixed pipelines without inferring unknown parts", () => {
  const source = getCombatActionDefinition("xiao.burst.bane_of_all_evil.high_plunge")!
  const part = source.damageParts![0]!
  const impactEffect = "albedo.constellation.4.descent_of_divinity.quicksilver_plunge_impact_damage_bonus"
  const sharedEffect = "albedo.constellation.4.descent_of_divinity.plunge_damage_bonus"
  // Synthetic composite fixture reuses pinned talent coefficients to exercise routing, not a real Xiao rotation.
  for (const mixed of [false, true]) {
    const action: CombatActionMetadata = {
      ...source, id: "test.plunge-part-routing", plungeImpactDamagePartIds: ["impact"],
      damageParts: [{ ...part, id: "collision" }, { ...part, id: "impact" }],
      timeline: { duration: 1, damageEvents: [
        { id: "collision", damagePartId: "collision", at: 0, snapshot: "hit" },
        { id: "impact", damagePartId: "impact", at: 0.1, snapshot: "hit" },
        ...(mixed ? [{ id: "special", damagePartId: "collision", at: 0.2, snapshot: "hit" as const,
          specialReaction: { kind: "lunar_bloom" as const } }] : [])
      ] }
    }
    const result = evaluateDeclaredDirectScenarioAction({ action, build: build("Xiao", "BeginnersProtector"),
      teammates: [build("Albedo", "DullBlade", 4), build("Fischl", "HuntersBow")], buffs: [],
      enemy: { level: 100, name: "Test", defenseReduction: 0, resistance: 0.1 }, gameData: db })
    const collision = result.rotation.events.find((event) => event.id.endsWith("collision"))!
    const impact = result.rotation.events.find((event) => event.id.endsWith("impact"))!
    expect(collision.appliedEffectIds).toContain(sharedEffect)
    expect(collision.appliedEffectIds).not.toContain(impactEffect)
    expect(impact.appliedEffectIds).toContain(sharedEffect)
    expect(impact.appliedEffectIds).toContain(impactEffect)
    expect(impact.expectedDamage).toBeGreaterThan(collision.expectedDamage)
    const unknown = evaluateDeclaredDirectScenarioAction({ action: { ...action, plungeImpactDamagePartIds: [] },
      build: build("Xiao", "BeginnersProtector"),
      teammates: [build("Albedo", "DullBlade", 4), build("Fischl", "HuntersBow")], buffs: [],
      enemy: { level: 100, name: "Test", defenseReduction: 0, resistance: 0.1 }, gameData: db })
    expect(unknown.rotation.events.every((event) => !event.appliedEffectIds?.includes(impactEffect))).toBe(true)
  }
})

it("restricts Xianyun's base and C2 replacement to a known foreground landing, not airborne collisions", () => {
  const source = getCombatActionDefinition("xiao.burst.bane_of_all_evil.high_plunge")!
  const part = source.damageParts![0]!
  const primary = build("Xiao", "BeginnersProtector")
  // A typed two-part fixture checks routing without adding a collision to the maintained single-impact metric.
  const action: CombatActionMetadata = { ...source, id: "test.xianyun-plunge-impact", fieldPresence: "any",
    plungeImpactDamagePartIds: ["impact"],
    damageParts: [{ ...part, id: "collision" }, { ...part, id: "impact" }],
    timeline: { duration: 1, damageEvents: [
      { id: "collision", damagePartId: "collision", at: 0, snapshot: "hit" },
      { id: "impact", damagePartId: "impact", at: 0.1, snapshot: "hit" }
    ] } }
  for (const constellation of [0, 2]) {
    const xianyun = build("Xianyun", "ApprenticesNotes", constellation)
    const effect = constellation === 0
      ? "xianyun.passive.consider_the_adeptus_in_her_realm.plunge_base_damage"
      : "xianyun.constellation.2.consider_the_adeptus_in_her_realm.plunge_base_damage"
    for (const onFieldBuildId of [primary.buildId, xianyun.buildId, null]) {
      const result = evaluateDeclaredDirectScenarioAction({ action, build: primary, teammates: [xianyun],
        activeEffectIds: [effect], fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
        buffs: [], enemy: { level: 100, name: "Test", defenseReduction: 0, resistance: 0.1 }, gameData: db })
      const collision = result.rotation.events.find(event => event.id.endsWith("collision"))!
      const impact = result.rotation.events.find(event => event.id.endsWith("impact"))!
      expect(collision.appliedEffectIds).not.toContain(effect)
      expect(impact.appliedEffectIds.includes(effect)).toBe(onFieldBuildId === primary.buildId)
      if (onFieldBuildId === primary.buildId) expect(impact.expectedDamage).toBeGreaterThan(collision.expectedDamage)
      else expect(impact.expectedDamage).toBeCloseTo(collision.expectedDamage, 8)
    }
  }
})
