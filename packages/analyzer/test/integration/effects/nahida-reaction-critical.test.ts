import { getCombatActionDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateDeclaredTransformativeScenarioAction } from "../../../src/evaluators/transformative.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const prefix = "nahida.constellation.2.seed_of_stored_knowledge."
const hyperbloom = "kuki_shinobu.skill.sanctifying_ring.grass_ring.single_hyperbloom"
const lunarNormal = "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.normal_attack_conversion.lunar_bloom"
const lunarSkill = "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.frostgrove_sanctuary.lunar_bloom"

function build(characterId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), artifacts: [], characterId, constellation,
    buildId: `nahida-crit.${characterId}`, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: ["Nahida", "Lauma"].includes(characterId) ? "ApprenticesNotes" : "DullBlade",
      level: 90, ascension: 6, refinement: 1 } }
}

function scene(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[],
  onFieldBuildId = primary.buildId): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, targetActionId, teammates, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId } }
}

describe("Nahida C2 marked-target reaction critical effects", () => {
  it("gives the real Hyperbloom metric fixed reaction crit, independent of ordinary build crit", () => {
    const primary = build("KukiShinobu")
    for (const constellation of [1, 2, 6]) {
      const source = build("Nahida", constellation)
      const request = scene(primary, hyperbloom, [source])
      const result = evaluateScenario(request, db)
      const crit = result.rotation.events[0]!.trace.find(entry => entry.kind === "expected_crit")
      if (constellation >= 2) {
        expect(crit).toMatchObject({ critRate: 0.2, critDamage: 1, multiplier: 1.2 })
        expect(result.appliedEffects.filter(effect => effect.id.startsWith(prefix))).toHaveLength(2)
      } else {
        expect(result.appliedEffects.filter(effect => effect.id.startsWith(prefix))).toEqual([])
      }
      const ordinaryCrit = evaluateScenario(request, db, { artifactStatDeltas: { crit_rate: 1, crit_damage: 5 } })
      expect(ordinaryCrit.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage, 8)
      expect(ordinaryCrit.rotation.events[0]!.trace.find(entry => entry.kind === "expected_crit")).toEqual(crit)
    }
  })

  it("limits fixed critical effects to the four declared reaction kinds", () => {
    const primary = build("KukiShinobu"), source = build("Nahida", 2)
    const original = getCombatActionDefinition(hyperbloom)!
    // Reaction variants exercise the existing typed evaluator, not new character metrics.
    for (const kind of ["burning", "bloom", "hyperbloom", "burgeon", "overload", "electro_charged", "swirl"] as const) {
      for (const onFieldBuildId of [primary.buildId, source.buildId]) {
        const action: CombatActionMetadata = { ...original, fieldPresence: "any", transformativeReaction: {
          kind, ...(kind === "swirl" ? { damageElement: "pyro" as const } : {})
        } }
        const result = evaluateDeclaredTransformativeScenarioAction({ action, build: primary, teammates: [source],
          gameData: db, buffs: [], enemy: raidenNationalBuiltinScenario.enemy,
          fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })
        const qualifies = ["burning", "bloom", "hyperbloom", "burgeon"].includes(kind)
        const effects = result.appliedEffects.filter(effect => effect.id.startsWith(prefix))
        expect(effects).toHaveLength(qualifies ? 2 : 0)
        if (qualifies) expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({
          kind: "expected_crit", critRate: 0.2, critDamage: 1, multiplier: 1.2
        }))
      }
    }
  })

  it("adds lunar-only crit for both foreground and background damage without leaking into ordinary damage", () => {
    const primary = build("Lauma", 6)
    for (const actionId of [lunarNormal, lunarSkill]) {
      const foreground = actionId === lunarNormal ? primary.buildId : "nahida-crit.Nahida"
      const baseline = evaluateScenario(scene(primary, actionId, [build("Nahida", 1)], foreground), db)
      for (const constellation of [2, 6]) {
        const result = evaluateScenario(scene(primary, actionId, [build("Nahida", constellation)], foreground), db)
        const effects = result.appliedEffects.filter(effect => effect.id.startsWith(prefix))
        expect(effects.map(effect => [effect.target, effect.value])).toEqual([["critRate", 0.1], ["critDamage", 0.2]])
        expect(result.stats.critRate - baseline.stats.critRate).toBeCloseTo(0.1)
        expect(result.stats.critDamage - baseline.stats.critDamage).toBeCloseTo(0.2)
        expect(result.rotation.events.length).toBeGreaterThan(0)
      }
    }
    const nahida = build("Nahida", 6)
    const ordinary = evaluateScenario(scene(nahida, "nahida.normal.auto.first_hit", [primary]), db)
    expect(ordinary.appliedEffects.some(effect => effect.id.startsWith(prefix))).toBe(false)
    const ownMoonless = evaluateScenario(scene(primary, "lauma.skill.runo_dawnless_rest_of_karsikko.press", [nahida]), db)
    expect(ownMoonless.appliedEffects.some(effect => effect.id.startsWith(prefix))).toBe(false)
  })
})
