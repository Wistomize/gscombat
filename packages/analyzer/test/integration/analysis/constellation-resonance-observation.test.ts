import { bennettNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, expect, it, vi } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { getConsumedResonanceBuffStats } from "../../../src/scenario/buffs.js"
import { EquipmentComparisonSession } from "../../../src/analysis/equipment-session.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"
import * as capabilities from "../../../src/scenario/capabilities.js"
import * as sourceStats from "../../../src/evaluators/source-stats.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const shieldId = "beidou.kit.retained-shield"

function character(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(bennettNationalBuiltinBuild), buildId: `resonance-observation.${characterId}`,
    characterId, constellation, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(constellation = 1): EvaluationScenario {
  const primary = character("Beidou", "WasterGreatsword", constellation)
  return { ...raidenNationalBuiltinScenario, primary,
    teammates: [character("Ningguang", "ApprenticesNotes"), character("Albedo", "DullBlade"), character("Bennett", "DullBlade")],
    targetActionId: "beidou.skill.tidecaller.full_counter", externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId } }
}

/** Uses the same real SQLite and evaluator in both modes, including all original result fields. */
function observed(input: EvaluationScenario) {
  const calls = [vi.spyOn(db, "getCharacterSkillParameter"), vi.spyOn(db, "getCharacter"), vi.spyOn(db, "getWeapon"),
    vi.spyOn(capabilities, "findCapabilityProviders"), vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps")]
  try {
    const plain = evaluateScenario(input, db)
    const counts = calls.map(call => call.mock.calls.length)
    calls.forEach(call => call.mockClear())
    const { constellationExplanation, ...result } = evaluateScenario(input, db, { collectConstellationExplanation: true })
    expect(result).toEqual(plain)
    expect(calls.map(call => call.mock.calls.length)).toEqual(counts)
    return { result, references: constellationExplanation!.clauses.flatMap(clause => clause.references) }
  } finally { calls.forEach(call => call.mockRestore()) }
}

it("attributes the original Geo damage buff to the adopted C1 shield proof with cumulative unlocks", () => {
  for (const constellation of [0, 1, 6]) {
    const { result, references } = observed(scenario(constellation))
    expect(result.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(constellation > 0)
    expect(references.find(ref => ref.kind === "capability" && ref.id.includes(shieldId))).toMatchObject({
      status: constellation > 0 ? "applied" : "locked"
    })
    if (constellation > 0) expect(references.find(ref => ref.id.includes(shieldId))?.reason).toContain("坚定之岩已进入当前伤害的增伤区")
  }
})

it("does not credit an unused shield branch, off-field recipient or another character's proof", () => {
  const explicitShield = scenario()
  explicitShield.conditions.primaryShielded = true
  const explicit = observed(explicitShield)
  expect(explicit.result.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(true)
  expect(explicit.references.find(ref => ref.id.includes(shieldId))?.status).not.toBe("applied")

  const offField = scenario()
  offField.targetActionId = "beidou.burst.stormbreaker.lightning_arc"
  offField.conditions.onFieldBuildId = offField.teammates[2]!.buildId
  const background = observed(offField)
  expect(background.result.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(false)
  expect(background.references.find(ref => ref.id.includes(shieldId))?.status).not.toBe("applied")

  const borrowed = scenario()
  const beidou = borrowed.primary
  borrowed.primary = borrowed.teammates[0]!
  borrowed.teammates = [beidou, ...borrowed.teammates.slice(1)]
  borrowed.conditions.onFieldBuildId = borrowed.primary.buildId
  borrowed.targetActionId = "ningguang.burst.starshatter.full"
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "resonanceCapabilities")
  try {
    const { result, references } = observed(borrowed)
    expect(getConsumedResonanceBuffStats(result.rotation.events)).toEqual(["damage_bonus", "enemy_resistance_reduction"])
    expect(reads.mock.calls.find(([stat]) => stat === "enemy_resistance_reduction")?.[2]).toContainEqual({
      capabilityId: shieldId, sourceBuildId: beidou.buildId
    })
    expect(references.some(ref => ref.id.includes(shieldId))).toBe(false)
    expect(references.every(ref => ref.status !== "applied")).toBe(true)
  } finally { reads.mockRestore() }
})

it("does not turn unused ordinary damage bonuses or the Mooncage alternative into shield application", () => {
  const primary = character("Columbina", "ApprenticesNotes", 1)
  const input: EvaluationScenario = { ...scenario(), primary,
    teammates: [character("Ningguang", "ApprenticesNotes"), character("Zibai", "DullBlade"), character("Fischl", "HuntersBow")],
    targetActionId: "columbina.skill.eternal_tides.gravity_interference.lunar_charged",
    conditions: { activeEffectIds: ["columbina.constellation.1.gravity_branch.lunar_crystallize"],
      enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId } }
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "resonanceCapabilities")
  try {
    for (const reaction of ["lunar_charged", "lunar_crystallize"]) {
      reads.mockClear()
      input.targetActionId = `columbina.skill.eternal_tides.gravity_interference.${reaction}`
      const { result, references } = observed(input)
      expect(result.appliedBuffs.some(buff => buff.sourceId === "resonance.geo")).toBe(true)
      expect(getConsumedResonanceBuffStats(result.rotation.events)).toEqual(["enemy_resistance_reduction"])
      expect(reads.mock.calls.length).toBe(reaction === "lunar_charged" ? 1 : 0)
      expect(references.find(ref => ref.kind === "capability" && ref.id.includes("rain_sea_shield.prepared"))?.status)
        .not.toBe("applied")
    }
  } finally { reads.mockRestore() }
})

it("retains only the first sufficient shield proof when the resonance has multiple eligible providers", () => {
  const input = scenario()
  const beidou = input.primary
  const noelle = character("Noelle", "WasterGreatsword")
  input.primary = input.teammates[0]!
  input.conditions.onFieldBuildId = input.primary.buildId
  input.targetActionId = "ningguang.burst.starshatter.full"
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "resonanceCapabilities")
  try {
    for (const shields of [[beidou, noelle], [noelle, beidou]]) {
      reads.mockClear()
      input.teammates = [...shields, character("Albedo", "DullBlade")]
      observed(input)
      const proof = reads.mock.calls.find(([stat]) => stat === "damage_bonus")?.[2]
      expect(proof).toEqual([{ sourceBuildId: shields[0]!.buildId,
        capabilityId: shields[0]!.characterId === "Beidou" ? shieldId : "noelle.kit.retained-shield" }])
    }
  } finally { reads.mockRestore() }
})

it("keeps empty hits and equipment candidates from consuming the primary resonance proof", () => {
  const input = scenario()
  const result = evaluateScenario(input, db)
  const observer = new ConstellationExplanationCollector(input.primary, input.targetActionId)
  observer.resonanceCapabilities("damage_bonus", "坚定之岩", [{ capabilityId: shieldId, sourceBuildId: input.primary.buildId }])
  const noHits = result.rotation.events.map(event => ({ ...event, hitCount: 0 }))
  const explanation = observer.finishDamage(result.appliedEffects, input.targetActionId, [input.targetActionId], true,
    [], getConsumedResonanceBuffStats(noHits))
  expect(explanation.clauses.flatMap(clause => clause.references).find(ref => ref.id.includes(shieldId))?.status).not.toBe("applied")
  expect(getConsumedResonanceBuffStats([])).toEqual([])
  const impossible = result.rotation.events.map(event => ({ ...event, trace: [...event.trace,
    { kind: "trigger_probability" as const, before: event.expectedDamage, after: 0, probability: 0 }] }))
  expect(getConsumedResonanceBuffStats(impossible)).toEqual([])

  const session = new EquipmentComparisonSession(input, db)
  const baseline = structuredClone(session.evaluation.constellationExplanation)
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "resonanceCapabilities")
  try {
    const weapon = session.weaponCandidates()[0]!
    session.weapon(weapon.weaponId, weapon.refinement)
    session.artifact(session.artifactCandidates[0]!.id)
    expect(reads).not.toHaveBeenCalled()
    expect(session.evaluation.constellationExplanation).toEqual(baseline)
  } finally { reads.mockRestore() }
})
