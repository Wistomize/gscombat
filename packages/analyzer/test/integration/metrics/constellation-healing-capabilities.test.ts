import {
  getCharacterCombatDefinition,
  getCombatActionDefinition,
  getCombatMetricDefinition,
  raidenNationalBuiltinBuild,
  xianglingNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/declared-scenario.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const metricId = "gorou.constellation.4.general_glory.single_healing"

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponId = characterId === "Gorou" ? "FavoniusWarbow"
    : characterId === "Dori" ? "WasterGreatsword"
      : characterId === "SangonomiyaKokomi" ? "ApprenticesNotes"
        : characterId === "Yaoyao" ? "BeginnersProtector" : "DullBlade"
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `healing-capability.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

describe("source-owned constellation healing qualification", () => {
  it.each([
    { characterId: "Qiqi", constellation: 0,
      metricId: "qiqi.skill.adeptus_art_herald_of_frost.continuous_regeneration.heal_tick" },
    { characterId: "KukiShinobu", constellation: 0,
      metricId: "kuki_shinobu.skill.sanctifying_ring.grass_ring.heal_tick" },
    { characterId: "SangonomiyaKokomi", constellation: 0,
      metricId: "sangonomiya_kokomi.skill.kurages_oath.bake_kurage.heal_tick" },
    { characterId: "Yaoyao", constellation: 0,
      metricId: "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.heal_tick" },
    { characterId: "Yaoyao", constellation: 6,
      metricId: "yaoyao.constellation.6.bountiful.mega_radish.active_character.healing" }
  ])("gates $metricId to the real foreground recipient", ({ characterId, constellation, metricId }) => {
    const source = build(characterId, constellation)
    const recipient = build("Bennett")
    const evaluate = (onFieldBuildId?: string) => evaluateCombatMetric({
      build: source,
      context: {
        ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
        source: { currentHpFraction: 0.6 },
        teammates: [recipient]
      },
      gameData,
      metricId
    })
    const qualified = evaluate(recipient.buildId)
    expect(qualified.value).toBeGreaterThan(0)
    expect(qualified.conditions).toContainEqual(expect.objectContaining({
      kind: "source_healing_capability",
      satisfied: true
    }))
    for (const foreground of [source.buildId, undefined]) {
      const result = evaluate(foreground)
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions).toContainEqual(expect.objectContaining({
        kind: "source_healing_capability",
        satisfied: false
      }))
    }
  })

  it("gates Gorou's independent heal by cumulative rank, actual Geo count, foreground and area", () => {
    const albedo = build("Albedo")
    const source = build("Gorou", 4)
    const core = resolveCoreCombatStats(source, gameData)
    const evaluate = (constellation: number, teammates: CharacterBuild[], onFieldBuildId?: string, inArea = true) =>
      evaluateCombatMetric({ build: { ...source, constellation }, metricId, gameData,
        context: { teammates, ...(onFieldBuildId ? { onFieldBuildId } : {}),
          recipient: { buildId: albedo.buildId, isWithinSourceArea: inArea, incomingHealingBonus: 0.2 } } })
    expect(() => evaluate(3, [albedo], albedo.buildId)).toThrow(/requires source constellation 4/)
    const c4 = evaluate(4, [albedo], albedo.buildId)
    const c6 = evaluate(6, [albedo], albedo.buildId)
    // Burst preparation grants source 25% DEF, but not the foreground recipient's flat DEF.
    expect(c4).toMatchObject({ kind: "healing", scalingStat: "defense", percentage: 0.5 })
    expect(c4.value).toBeCloseTo((core.defense + core.baseDefense * 0.25) * 0.5 * 1.2)
    expect(c6.value).toBeCloseTo(c4.value)
    for (const [teammates, foreground, inArea] of [
      [[{ ...albedo, characterId: "Bennett" }], albedo.buildId, true],
      [[albedo], source.buildId, true],
      [[albedo], undefined, true],
      [[albedo], albedo.buildId, false]
    ] as const) {
      const result = evaluate(6, [...teammates], foreground, inArea)
      expect(result.value).toBe(0)
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.conditions.some((condition) => !condition.satisfied)).toBe(true)
    }
    expect(c4.conditions).toContainEqual(expect.objectContaining({ kind: "source_healing_capability",
      capabilityId: "gorou.c4.healing", satisfied: true }))
  })

  it("does not substitute a weapon's healing capability or heal an own-kit-only recipient", () => {
    const source = { ...build("Gorou", 6), weapon: { weaponId: "RecurveBow", refinement: 5, level: 90, ascension: 6 } }
    const albedo = build("Albedo")
    const arlecchino = { ...build("Arlecchino"), weapon: { weaponId: "BeginnersProtector", refinement: 1, level: 90, ascension: 6 } }
    const result = evaluateCombatMetric({ build: source, metricId, gameData, context: { teammates: [albedo, arlecchino],
      onFieldBuildId: arlecchino.buildId, recipient: { buildId: arlecchino.buildId, isWithinSourceArea: true } } })
    expect(result.value).toBe(0)
    expect(result.conditions).toContainEqual(expect.objectContaining({ kind: "source_healing_capability", satisfied: false }))
    // One Geo: another healer in the party cannot satisfy this particular source-owned C4 capability.
    const bennett = build("Bennett")
    const oneGeo = evaluateCombatMetric({ build: source, metricId, gameData, context: { teammates: [bennett],
      onFieldBuildId: bennett.buildId, recipient: { buildId: bennett.buildId, isWithinSourceArea: true } } })
    expect(oneGeo.value).toBe(0)
  })

  it("rejects foreign, non-healing and lower-rank capability references in the content audit", () => {
    const coverage = getCharacterCombatDefinition("Gorou")!
    const metric = getCombatMetricDefinition(metricId)!
    if (metric.kind !== "healing") throw new Error("Expected registered Gorou healing metric")
    for (const malformed of [
      { ...metric, sourceHealingCapabilityId: "bennett.kit.healing" },
      { ...metric, sourceHealingCapabilityId: "gorou.kit.particle-generation" },
      { ...metric, minimumSourceConstellation: 3 }
    ]) {
      const issues: CombatRegistryIntegrityIssue[] = []
      validateMetricDeclaration(coverage, malformed, gameData, new Set(), issues)
      expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression" }))
    }
  })

  it("keeps Dori's strict C4 thresholds and source-owned C6 heal on the selected foreground", () => {
    const burstMetricId = "dori.burst.alcazarzarays_exactitude.jinni.heal_tick"
    const c6MetricId = "dori.constellation.6.sprinkling_weight.normal_attack.nearby_party.healing"
    const c4EnergyEffectId = "dori.constellation.4.discretionary_supplement.low_energy.energy_recharge"
    const source = build("Dori", 6)
    const recipient = build("Bennett")
    const burstHeal = (currentHpFraction: number) => evaluateCombatMetric({ build: source, metricId: burstMetricId,
      gameData, context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, currentHpFraction, isWithinSourceArea: true } } })
    const belowHalf = burstHeal(0.499)
    const exactlyHalf = burstHeal(0.5)
    if (belowHalf.kind !== "healing" || exactlyHalf.kind !== "healing") throw new Error("Expected Dori healing metrics")
    expect(belowHalf.incomingHealingBonus - exactlyHalf.incomingHealingBonus).toBeCloseTo(0.5)
    expect(belowHalf.value).toBeCloseTo(exactlyHalf.value * 1.5)

    for (const foreground of [source.buildId, undefined]) {
      const unlinked = evaluateCombatMetric({ build: source, metricId: burstMetricId, gameData,
        context: { teammates: [recipient], ...(foreground === undefined ? {} : { onFieldBuildId: foreground }),
          recipient: { buildId: recipient.buildId, currentHpFraction: 0.499, isWithinSourceArea: true } } })
      expect(unlinked.value).toBe(0)
      expect(unlinked.potentialValue).toBeGreaterThan(0)
      expect(unlinked.conditions).toContainEqual(expect.objectContaining({
        capabilityId: "dori.kit.healing", satisfied: false
      }))
    }
    expect(belowHalf.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "dori.kit.healing", satisfied: true
    }))

    const c6 = evaluateCombatMetric({ build: source, metricId: c6MetricId, gameData,
      context: { teammates: [recipient], onFieldBuildId: source.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
    expect(c6).toMatchObject({ kind: "healing", percentage: 0.04 })
    expect(c6.conditions).toContainEqual(expect.objectContaining({ kind: "source_healing_capability",
      capabilityId: "dori.constellation.6.sprinkling-weight.nearby-party-healing", satisfied: true }))
    const wrongForeground = evaluateCombatMetric({ build: source, metricId: c6MetricId, gameData,
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
    expect(wrongForeground.value).toBe(0)
    expect(wrongForeground.conditions).toContainEqual(expect.objectContaining({
      capabilityId: "dori.constellation.6.sprinkling-weight.nearby-party-healing", satisfied: false
    }))

    const action = getCombatActionDefinition("xiangling.burst.pyronado.reverse_vaporize")!
    const xiangling = { ...structuredClone(xianglingNationalBuiltinBuild), buildId: "healing-capability.Xiangling",
      weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "EngulfingLightning" } }
    const enemy = { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 } as const
    const energySnapshot = (dori: CharacterBuild, selected: boolean, onFieldBuildId: string) =>
      evaluateDeclaredDirectScenarioAction({ action, build: xiangling, buffs: [], enemy, gameData, teammates: [dori],
        fieldContext: { actionOwnerBuildId: xiangling.buildId, onFieldBuildId },
        ...(selected ? { activeEffectIds: [c4EnergyEffectId],
          activeEffectSourceBuildIds: { [c4EnergyEffectId]: dori.buildId } } : {}) })
    const baseline = energySnapshot(source, false, xiangling.buildId)
    const selected = energySnapshot(source, true, xiangling.buildId)
    const wrongRecipient = energySnapshot(source, true, source.buildId)
    expect(selected.stats.energyRecharge - baseline.stats.energyRecharge).toBeCloseTo(0.3)
    expect(selected.appliedEffects).toContainEqual(expect.objectContaining({ id: c4EnergyEffectId,
      sourceId: source.buildId, target: "energyRecharge", value: 0.3 }))
    expect(selected.appliedEffects.find((effect) => effect.id === "artifact.emblem-of-severed-fate.4pc.burst-damage-bonus")!.value -
      baseline.appliedEffects.find((effect) => effect.id === "artifact.emblem-of-severed-fate.4pc.burst-damage-bonus")!.value)
      .toBeCloseTo(0.075)
    expect(selected.appliedEffects.find((effect) => effect.id === "weapon.engulfing-lightning.energy-recharge-to-attack")!.value -
      baseline.appliedEffects.find((effect) => effect.id === "weapon.engulfing-lightning.energy-recharge-to-attack")!.value)
      .toBeCloseTo(0.084)
    expect(wrongRecipient.stats.energyRecharge).toBeCloseTo(baseline.stats.energyRecharge)
    expect(wrongRecipient.appliedEffects.some((effect) => effect.id === c4EnergyEffectId)).toBe(false)
    expect(() => energySnapshot({ ...source, constellation: 3 }, true, xiangling.buildId))
      .toThrow(`Active effect ${c4EnergyEffectId} requires Dori constellation 4`)
  })
})
