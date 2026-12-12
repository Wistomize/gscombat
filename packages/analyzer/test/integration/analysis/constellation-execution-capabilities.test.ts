import { bennettNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, expect, it, vi } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"
import { getSourceStatObservation, mapSourceStatSnapshots } from "../../../src/core/source-stat-observation.js"
import { EquipmentComparisonSession } from "../../../src/analysis/equipment-session.js"
import * as capabilities from "../../../src/scenario/capabilities.js"
import * as sourceStats from "../../../src/evaluators/source-stats.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const collector = ConstellationExplanationCollector.prototype
const xiaoAction = "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling"
const xiaoCapability = "xiao.constellation.6.qualifying_burst_plunge"

function character(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(bennettNationalBuiltinBuild), buildId: `execution-proof.${characterId}`, characterId,
    constellation, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, targetActionId, teammates, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId } }
}

/** Both modes use real SQLite and the formal entry, with every old field and lookup count compared. */
function unchanged<T extends { constellationExplanation?: unknown }>(evaluate: (observe: boolean) => T): T {
  const calls = [vi.spyOn(db, "getCharacterSkillParameter"), vi.spyOn(db, "getCharacter"), vi.spyOn(db, "getWeapon"),
    vi.spyOn(capabilities, "findCapabilityProviders"), vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps")]
  try {
    const plain = evaluate(false)
    const counts = calls.map(call => call.mock.calls.length)
    calls.forEach(call => call.mockClear())
    const result = evaluate(true)
    const { constellationExplanation, ...numbers } = result
    expect(constellationExplanation).toBeDefined()
    expect(numbers).toEqual(plain)
    expect(calls.map(call => call.mock.calls.length)).toEqual(counts)
    return result
  } finally { calls.forEach(call => call.mockRestore()) }
}

const damage = (input: EvaluationScenario) => unchanged(observe => evaluateScenario(input, db,
  observe ? { collectConstellationExplanation: true } : {}))

it("attributes the original event trigger only after its real hit, preserving the C6 and enemy gates", () => {
  const input = scenario(character("Xiao", "BeginnersProtector", 6), xiaoAction)
  for (const enemyCount of [1, 2]) {
    input.conditions.enemyCount = enemyCount
    const result = damage(input)
    const reference = result.constellationExplanation!.clauses.flatMap(c => c.references)
      .find(ref => ref.kind === "capability" && ref.id.includes(xiaoCapability))!
    if (enemyCount === 2) {
      expect(result.actionExpectedDamage).toBeGreaterThan(0)
      expect(reference).toMatchObject({ status: "applied", reason: expect.stringContaining("原伤害段资格查询") })
    } else {
      expect(result.rotation.events).toHaveLength(0)
      expect(reference.status).not.toBe("applied")
    }
  }
  input.primary.constellation = 5
  expect(() => evaluateScenario(input, db, { collectConstellationExplanation: true })).toThrow(/constellation 6/)
})

it("retains the character effect's adopted proof without crediting an unnecessary infusion or a foreign owner", () => {
  const primary = character("Lynette", "DullBlade", 6)
  const input = scenario(primary, "lynette.normal.auto.first_hit",
    [character("Venti", "HuntersBow"), character("Fischl", "HuntersBow"), character("Bennett", "DullBlade")])
  const reads = vi.spyOn(collector, "effectCapabilities")
  const effectId = "venti.locked_passive.ode_to_time_winds.after_swirl.current_character_damage_bonus"
  try {
    const result = damage(input)
    expect(result.appliedEffects.find(effect => effect.id === effectId)).toMatchObject({ value: 0.5 })
    const proof = reads.mock.calls.filter(([id]) => id === effectId).flatMap(([, , proof]) => proof)
    expect(proof).toContainEqual({ sourceBuildId: primary.buildId, capabilityId: "lynette.kit.skill_burst_hits" })
    expect(proof.some(read => read.capabilityId === "lynette.constellation.6.normal-infusion")).toBe(false)
    expect(result.constellationExplanation!.clauses.every(c => c.id.startsWith("lynette."))).toBe(true)
    expect(result.constellationExplanation!.clauses.flatMap(c => c.references)
      .find(ref => ref.kind === "capability" && ref.id.includes("normal-infusion"))?.status).not.toBe("applied")
  } finally { reads.mockRestore() }
})

it("links actual prepared-parameter reads to the selected Venti event and Skirk scaling part without new queries", () => {
  const venti = character("Venti", "HuntersBow", 6), lynette = character("Lynette", "DullBlade", 6)
  const input = scenario(venti, "venti.burst.winds_grand_ode.stormeye.single_tick", [lynette, character("Fischl", "HuntersBow")])
  input.conditions.onFieldBuildId = lynette.buildId
  const reads = vi.spyOn(collector, "parameterCapabilities"), uses = vi.spyOn(collector, "parameterUse")
  try {
    damage(input)
    expect(reads.mock.calls.find(([, , id]) => id === "hexerei-stormeye-strengthened")?.[3])
      .toContainEqual({ sourceBuildId: lynette.buildId, capabilityId: "lynette.kit.skill_burst_hits" })
    expect(uses.mock.calls).toContainEqual([venti.buildId, input.targetActionId, "hexerei-stormeye-strengthened",
      { kind: "event", id: "stormeye-continuous-damage" }])
    uses.mockClear()
    const skirk = character("Skirk", "DullBlade", 6)
    damage(scenario(skirk, "skirk.burst.havoc_ruin.slash",
      [character("Furina", "DullBlade"), character("Escoffier", "BeginnersProtector")]))
    expect(uses.mock.calls.some(([id, , , consumer]) => id === skirk.buildId && consumer.kind === "damage_part")).toBe(true)
  } finally { reads.mockRestore(); uses.mockRestore() }
})

it("uses the exact C2 healing capability, includes its original trigger and respects the whole support gate", () => {
  const build = character("Baizhu", "ApprenticesNotes", 2), teammate = character("Yelan", "HuntersBow")
  const id = "baizhu.constellation.2.incisive-discernment.gossamer-sprite-splice.party-healing"
  const reads = vi.spyOn(collector, "supportConditionCapabilities")
  try {
    for (const isWithinSourceArea of [true, false]) {
      reads.mockClear()
      const result = unchanged(observe => evaluateCombatMetric({ build, gameData: db,
        metricId: "baizhu.constellation.2.incisive_discernment.gossamer_sprite_splice.returning_heal",
        context: { teammates: [teammate], onFieldBuildId: teammate.buildId,
          recipient: { buildId: teammate.buildId, isWithinSourceArea } },
        ...(observe ? { collectConstellationExplanation: true } : {}) }))
      const proof = reads.mock.calls.flatMap(([, , proof]) => proof)
      expect(proof).toContainEqual({ sourceBuildId: build.buildId, capabilityId: id })
      expect(proof.some(read => read.sourceBuildId === teammate.buildId)).toBe(true)
      expect(proof.some(read => read.capabilityId === "baizhu.kit.healing")).toBe(false)
      const reference = result.constellationExplanation!.clauses.flatMap(c => c.references)
        .find(ref => ref.kind === "capability" && ref.id.includes(id))!
      expect(reference.status).toBe(isWithinSourceArea ? "applied" : "condition_unmet")
      expect(result.value > 0).toBe(isWithinSourceArea)
    }
  } finally { reads.mockRestore() }
})

it("carries the selected shield's nested conversion proof without bypassing the lunar branch", () => {
  const build = character("Columbina", "ApprenticesNotes", 1), geo = character("Zibai", "DullBlade")
  const reads = vi.spyOn(collector, "supportConditionCapabilities")
  try {
    for (const branch of ["lunar_crystallize", "lunar_bloom"]) {
      reads.mockClear()
      const result = unchanged(observe => evaluateCombatMetric({ build, gameData: db,
        metricId: "columbina.constellation.1.rain_sea_shield",
        context: { teammates: [geo, character("Nahida", "ApprenticesNotes")], onFieldBuildId: geo.buildId,
          activeEffectIds: [`columbina.constellation.1.gravity_branch.${branch}`], recipient: { buildId: geo.buildId } },
        ...(observe ? { collectConstellationExplanation: true } : {}) }))
      const proof = reads.mock.calls.flatMap(([, , proof]) => proof)
      if (branch === "lunar_crystallize") {
        expect(proof).toContainEqual({ sourceBuildId: build.buildId, capabilityId: "columbina.passive.reaction-conversion" })
        expect(result.value).toBeGreaterThan(0)
      } else { expect(proof).toEqual([]); expect(result.value).toBe(0) }
    }
  } finally { reads.mockRestore() }
})

it("does not consume overwritten parameters, unused reads or preflight events, and excludes comparison candidates", () => {
  const input = scenario(character("Xiao", "BeginnersProtector", 6), xiaoAction)
  input.conditions.enemyCount = 2
  const result = damage(input)
  const proof = [{ sourceBuildId: input.primary.buildId, capabilityId: xiaoCapability }]
  const status = (observer: ConstellationExplanationCollector) => observer.finishDamage([], xiaoAction, [xiaoAction], true)
    .clauses.flatMap(c => c.references).find(ref => ref.kind === "capability" && ref.id.includes(xiaoCapability))!.status
  for (const consumption of ["unused", "overwritten", "event", "damage_part"] as const) {
    const observer = new ConstellationExplanationCollector(input.primary, xiaoAction)
    observer.parameterCapabilities(input.primary.buildId, xiaoAction, "prepared", proof)
    if (consumption === "overwritten") observer.parameterCapabilities(input.primary.buildId, xiaoAction, "prepared", [])
    observer.parameterUse(input.primary.buildId, xiaoAction, "prepared", { kind: "event", id: "hit" })
    if (consumption === "event" || consumption === "overwritten") observer.damageConsumption(input.primary.buildId, xiaoAction, "hit")
    if (consumption === "damage_part") {
      observer.parameterUse(input.primary.buildId, xiaoAction, "prepared", { kind: "damage_part", id: "part" })
      observer.damageConsumption(input.primary.buildId, xiaoAction, undefined, "part")
    }
    expect(status(observer) === "applied").toBe(consumption === "event" || consumption === "damage_part")
  }
  for (const consumed of [false, true]) {
    const observer = new ConstellationExplanationCollector(input.primary, xiaoAction)
    observer.parameterCapabilities(input.primary.buildId, xiaoAction, "prepared", proof)
    const stats = mapSourceStatSnapshots([input.primary], true, "精通", (build, pass) => {
      pass!.evaluator.parameterUse?.(build.buildId, xiaoAction, "prepared",
        { kind: "effect", id: "source-em", sourceBuildId: build.buildId })
      pass!.applied([{ id: "source-em", sourceId: build.buildId, target: "elementalMastery" }])
      return 100
    })
    observer.sourceStat("used-conversion", input.primary.buildId, getSourceStatObservation(stats, input.primary.buildId)!)
    const explanation = observer.finishDamage(consumed ? [{ id: "used-conversion", sourceId: input.primary.buildId }] : [],
      xiaoAction, [xiaoAction], true)
    const reference = explanation.clauses.flatMap(c => c.references)
      .find(ref => ref.kind === "capability" && ref.id.includes(xiaoCapability))!
    expect(reference.status === "applied").toBe(consumed)
  }
  for (const consumer of [undefined, "other-metric", xiaoAction]) for (const satisfied of [false, true]) {
    const observer = new ConstellationExplanationCollector(input.primary, xiaoAction)
    observer.parameterCapabilities(input.primary.buildId, xiaoAction, "prepared", proof)
    if (consumer) observer.parameterUse(input.primary.buildId, xiaoAction, "prepared", { kind: "support_metric", id: consumer })
    observer.supportMetric(input.primary.buildId, xiaoAction, [{ satisfied, label: "whole-formula gate" }])
    const reference = observer.finishSupport().clauses.flatMap(c => c.references)
      .find(ref => ref.kind === "capability" && ref.id.includes(xiaoCapability))!
    expect(reference.status === "applied").toBe(consumer === xiaoAction && satisfied)
  }
  expect(result.actionExpectedDamage).toBeGreaterThan(0)
  const session = new EquipmentComparisonSession(input, db)
  const baseline = structuredClone(session.evaluation.constellationExplanation)
  const methods = [vi.spyOn(collector, "eventCapabilities"), vi.spyOn(collector, "parameterCapabilities"),
    vi.spyOn(collector, "parameterUse"), vi.spyOn(collector, "supportConditionCapabilities")]
  try {
    const weapon = session.weaponCandidates()[0]!
    session.weapon(weapon.weaponId, weapon.refinement)
    session.artifact(session.artifactCandidates[0]!.id)
    methods.forEach(method => expect(method).not.toHaveBeenCalled())
    expect(session.evaluation.constellationExplanation).toEqual(baseline)
  } finally { methods.forEach(method => method.mockRestore()) }
})
