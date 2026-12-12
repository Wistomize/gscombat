import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionStatEffect } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveEffectValue } from "../../../src/effects/value-resolution.js"
import { validateCombatRegistryIntegrity } from "../../../src/audit/registry-integrity.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const slash = "raiden.burst.initial_slash"
const raidenC4 = "raiden.constellation.4.pledge_of_propriety.attack_percent"
const sakura = "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt"
const yaeBurst = "yae_miko.burst.great_secret_art_tenko_kenshin.initial_lightning"
const yaeStar = "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct"
const yaeC1 = "yae_miko.constellation.1.electro_damage_bonus"
const yaeC2 = "yae_miko.constellation.2.active_character.elemental_mastery"
const yaeC4Burst = "yae_miko.constellation.4.sakura_channeling.burst_damage_bonus"
const shot = "clorinde.skill.hunter_vigil.night_vigil.normal_attack"
const pact = "clorinde.skill.hunter_vigil.impale_the_night.pact"
const shade = "clorinde.constellation.6.glimbright_shade.single_hit"
const clorindeBurst = "clorinde.burst.last_lightfall.single_hit"
const clorindeC4 = "clorinde.constellation.4.bond_of_life.burst_damage_bonus"
const flameA1 = "clorinde.passive.dark_shattering_flame.base_damage"
const flameC2 = "clorinde.constellation.2.dark_shattering_flame.base_damage"
type Result = ReturnType<typeof evaluateScenario>

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch20.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId, ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null,
  activeEffectIds: string[] = []) {
  return resolveCombatActionEffects({ action: getCombatActionDefinition(actionId)!, primary, teammates,
    activeEffectIds, baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } }).appliedEffects
}

function terms(result: Result, event = 0) {
  const trace = result.rotation.events[event]!.trace.find(entry => entry.kind === "scaling_terms")
  if (trace?.kind !== "scaling_terms") throw new Error("Missing explicit base scaling")
  return trace
}

describe("batch 20 cumulative ownership and source/foreground qualification", () => {
  it("owns six ranks and exposes the approved empowered metrics without leaving pending C4 assumptions", () => {
    for (const id of ["RaidenShogun", "YaeMiko", "Clorinde"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
    }
    expect(getCharacterCombatCoverage("YaeMiko")!.metrics).toHaveLength(3)
    expect(getCharacterCombatCoverage("Clorinde")!.metrics).toHaveLength(3)
    expect(getCharacterCombatCoverage("Clorinde")!.metrics!.map(metric => metric.id)).toEqual([shot, pact, shade])
    expect(getCharacterCombatCoverage("Clorinde")!.metrics![0]!.label).toContain("强化驰猎")
    for (const [actionId, weaponType] of [[slash, "polearm"], [sakura, "catalyst"], [shot, "sword"]] as const) {
      expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(actionId)!, weaponType)
        .some(option => [raidenC4, yaeC1, yaeC2, flameC2, clorindeC4].includes(option.id))).toBe(false)
    }
  })

  it("prepares Raiden C4 only for other members when her actual foreground identity proves exit", () => {
    const raiden = build("RaidenShogun", "BeginnersProtector", 6)
    const yae = build("YaeMiko", "ApprenticesNotes")
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const foreground of [raiden.buildId, yae.buildId, lisa.buildId, null]) {
      for (const selected of [[], [raidenC4]]) {
        const effects = scoped(yae, sakura, [raiden, lisa], foreground, selected)
        const eligible = foreground === yae.buildId || foreground === lisa.buildId
        expect(effects.filter(effect => effect.id === raidenC4))
          .toEqual(eligible ? [expect.objectContaining({ value: 0.3, sourceId: raiden.buildId })] : [])
        expect(scoped(raiden, slash, [yae, lisa], foreground, selected).some(effect => effect.id === raidenC4)).toBe(false)
      }
    }
    expect(scoped(yae, sakura, [{ ...raiden, constellation: 3 }], yae.buildId).some(e => e.id === raidenC4)).toBe(false)
    const high = evaluateScenario(scenario(yae, sakura, [raiden]), db)
    const low = evaluateScenario(scenario(yae, sakura, [{ ...raiden, constellation: 3 }]), db)
    expect(high.actionExpectedDamage).toBeGreaterThan(low.actionExpectedDamage)
  })

  it("keeps final Resolve input unchanged by C1 and C6, with cumulative Q/E levels and C2 defense", () => {
    const raiden = build("RaidenShogun", "BeginnersProtector")
    for (const constellation of [0, 1, 2, 3, 5, 6]) {
      const result = evaluateScenario(scenario({ ...raiden, constellation }, slash, [],
        { actionParameters: { "resolve-stack-count": 30 }, activeEffectIds: ["raiden.skill.eye"] }), db)
      const level = constellation >= 3 ? 13 : 10
      expect(terms(result).terms.map(term => term.coefficient)).toEqual([
        db.getCharacterSkillParameter("RaidenShogun", "burst", 0, level),
        db.getCharacterSkillParameter("RaidenShogun", "burst", 1, level)! * 30
      ])
      expect(result.appliedEffects.find(e => e.id.endsWith("burst_enemy_defense_ignore"))?.value ?? 0)
        .toBe(constellation >= 2 ? 0.6 : 0)
      expect(result.appliedEffects.find(e => e.id === "raiden.skill.eye.burst_damage_bonus")?.value)
        .toBeCloseTo(db.getCharacterSkillParameter("RaidenShogun", "skill", 3, constellation >= 5 ? 13 : 10)! * 90)
    }
  })

  it("requires Yae's own qualifying superconduct trigger and never lets old choices bypass it", () => {
    const yae = build("YaeMiko", "ApprenticesNotes", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const [teammate, eligible] of [[build("Barbara", "ApprenticesNotes"), false],
      [build("Kaeya", "DullBlade"), true], [build("Sandrone", "WasterGreatsword"), true]] as const) {
      for (const selected of [[], [yaeC1, "yae_miko.constellation.1.stellar_superconduct_damage_bonus"]]) {
        const effects = scoped(lisa, "lisa.skill.violet_arc.point_press", [yae, teammate], lisa.buildId, selected)
        expect(effects.find(e => e.id === yaeC1)?.value ?? 0).toBe(eligible ? 0.5 : 0)
      }
    }
    const low = scoped(lisa, "lisa.skill.violet_arc.point_press", [{ ...yae, constellation: 0 }, build("Kaeya", "DullBlade")], lisa.buildId)
    expect(low.some(e => e.id === yaeC1)).toBe(false)
  })

  it("gives Yae C2 to self and the real foreground exactly once, retaining C4 across field changes", () => {
    const yae = build("YaeMiko", "ApprenticesNotes", 6)
    const raiden = build("RaidenShogun", "BeginnersProtector")
    for (const foreground of [yae.buildId, raiden.buildId, null]) {
      const own = scoped(yae, sakura, [raiden], foreground)
      const other = scoped(raiden, slash, [yae], foreground)
      expect(own.filter(e => e.id.startsWith("yae_miko.constellation.2.")).map(e => e.value)).toEqual([200])
      expect(other.find(e => e.id === yaeC2)?.value ?? 0).toBe(foreground === raiden.buildId ? 200 : 0)
      expect(other.find(e => e.id.endsWith("after_sesshou_sakura_hit.electro_damage_bonus"))?.value).toBe(0.2)
      expect(other.some(e => e.id === yaeC4Burst)).toBe(false)
    }
    const q = evaluateScenario(scenario(yae, yaeBurst), db)
    expect(q.appliedEffects.find(e => e.id === yaeC4Burst)?.value).toBe(1)
    expect(evaluateScenario(scenario(yae, sakura), db).appliedEffects.some(e => e.id === yaeC4Burst)).toBe(false)
    expect(q.rotation.events[0]!.trace.find(t => t.kind === "scaling"))
      .toMatchObject({ coefficient: db.getCharacterSkillParameter("YaeMiko", "burst", 0, 13) })
    const star = scoped(yae, yaeStar, [build("Sandrone", "WasterGreatsword")], yae.buildId)
    expect(star.find(e => e.id.endsWith("self.stellar_superconduct.crit_damage"))?.value).toBe(2)
    expect(star.some(e => e.target === "enemyDefenseIgnore")).toBe(false)
  })

  it("allows sustained Sakura and its stellar follow-up off-field without borrowing foreground-only mastery", () => {
    const kaeya = build("Kaeya", "DullBlade")
    const traveler: CharacterBuild = { ...build("Traveler", "DullBlade"),
      variant: { kind: "traveler", element: "dendro", gender: "female" } }
    for (const constellation of [0, 2, 6]) {
      const yae = build("YaeMiko", "ApprenticesNotes", constellation)
      for (const actionId of [sakura, `${sakura}.aggravate`, yaeStar,
        "yae_miko.skill.yakan_evocation.sesshou_sakura.level_one_bolt"]) {
        const front = evaluateScenario(scenario(yae, actionId, [kaeya, traveler]), db)
        const back = evaluateScenario(scenario(yae, actionId, [kaeya, traveler],
          { onFieldBuildId: kaeya.buildId }), db)
        expect(back.stats.elementalMastery).toBe(constellation >= 2 ? 200 : 0)
        expect(front.stats.elementalMastery - back.stats.elementalMastery).toBe(60)
        expect(back.appliedEffects.some(effect => effect.id === yaeC2)).toBe(false)
        expect(back.appliedEffects.find(effect => effect.id === "yae_miko.constellation.2.self.elemental_mastery")?.value)
          .toBe(constellation >= 2 ? 200 : undefined)
        expect(back.appliedEffects.some(effect => effect.target === "enemyDefenseIgnore")).toBe(constellation === 6 && actionId !== yaeStar)
        if (actionId === yaeStar) expect(back.appliedEffects.find(effect => effect.id.endsWith("self.stellar_superconduct.crit_damage"))?.value)
          .toBe(constellation === 6 ? 2 : undefined)
        expect(back.actionExpectedDamage).toBeGreaterThan(0)
      }
      for (const actionId of [yaeBurst, "yae_miko.normal.auto.first_hit"]) {
        expect(() => evaluateScenario(scenario(yae, actionId, [kaeya], { onFieldBuildId: kaeya.buildId }), db)).toThrow()
      }
    }
  })

  it("evaluates C1 as two normal hits, replacing A1 with C2 and reading final attack after teammate buffs", () => {
    const base = build("Clorinde", "DullBlade")
    const barbara = build("Barbara", "ApprenticesNotes")
    for (const constellation of [0, 1, 2, 3, 6]) {
      const result = evaluateScenario(scenario({ ...base, constellation }, shot, [barbara]), db)
      expect(result.rotation.events).toHaveLength(constellation >= 1 ? 3 : 1)
      expect(terms(result).terms[0]!.coefficient)
        .toBeCloseTo(db.getCharacterSkillParameter("Clorinde", "skill", 1, constellation >= 3 ? 13 : 10)!)
      for (let i = 0; i < result.rotation.events.length; i++) {
        const t = terms(result, i)
        if (i > 0) expect(t.terms[0]!.coefficient).toBe(0.3)
        expect(t.flatDamage).toBeCloseTo(Math.min(t.terms[0]!.value * (constellation >= 2 ? 0.9 : 0.6), constellation >= 2 ? 2700 : 1800))
      }
      expect(result.appliedEffects.filter(e => [flameA1, flameC2].includes(e.id)).map(e => e.id))
        .toEqual([constellation >= 2 ? flameC2 : flameA1])
    }
    const bennett = build("Bennett", "DullBlade", 1)
    const supported = evaluateScenario(scenario({ ...base, constellation: 2 }, shot, [barbara, bennett],
      { activeEffectIds: ["bennett.burst.field"] }), db)
    expect(terms(supported).flatDamage).toBeCloseTo(Math.min(terms(supported).terms[0]!.value * 0.9, 2700))
    expect(terms(supported).terms[0]!.value).toBeGreaterThan(terms(evaluateScenario(scenario(base, shot, [barbara]), db)).terms[0]!.value)
  })

  it("resolves empowered Pact as three normal hits plus one C1 pair, with per-hit additive and cumulative E/crit", () => {
    const base = build("Clorinde", "DullBlade")
    const barbara = build("Barbara", "ApprenticesNotes")
    for (const constellation of [0, 1, 2, 3, 6]) {
      const result = evaluateScenario(scenario({ ...base, constellation }, pact, [barbara]), db)
      expect(result.rotation.events).toHaveLength(constellation >= 1 ? 5 : 3)
      for (let i = 0; i < result.rotation.events.length; i++) {
        const t = terms(result, i)
        expect(t.terms[0]!.coefficient).toBeCloseTo(i < 3
          ? db.getCharacterSkillParameter("Clorinde", "skill", 6, constellation >= 3 ? 13 : 10)! : 0.3)
        expect(t.flatDamage).toBeCloseTo(Math.min(t.terms[0]!.value * (constellation >= 2 ? 0.9 : 0.6), constellation >= 2 ? 2700 : 1800))
        expect(result.rotation.events[i]!.trace.find(t => t.kind === "expected_crit"))
          .toMatchObject({ critRate: constellation === 6 ? 0.542 : 0.442, critDamage: constellation === 6 ? 1.2 : 0.5 })
      }
      expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events.reduce((total, event) => total + event.expectedDamage, 0))
    }
    const normal = evaluateScenario(scenario(build("Clorinde", "TheBlackSword", 6), pact, [barbara]), db)
    expect(normal.appliedEffects).toContainEqual(expect.objectContaining({ target: "damageBonus", value: 0.2,
      id: expect.stringContaining("the-black-sword") }))
    const skill = evaluateScenario(scenario(build("Clorinde", "FesteringDesire", 6), pact, [barbara]), db)
    expect(skill.appliedEffects.some(e => e.id.startsWith("weapon.festering-desire."))).toBe(false)
    expect(() => evaluateScenario(scenario(base, pact, [barbara], { onFieldBuildId: barbara.buildId }), db)).toThrow()
    const unreactive = evaluateScenario(scenario(base, pact), db)
    expect(unreactive.appliedEffects.some(e => [flameA1, flameC2].includes(e.id))).toBe(false)
  })

  it("caps C4 using only this burst's effective-level Bond of Life, retaining C5 and excluding other damage", () => {
    const base = build("Clorinde", "DullBlade")
    for (const constellation of [3, 4, 5, 6]) {
      for (const level of [1, 6, 7, 10]) {
        const primary = { ...base, constellation, talents: { ...base.talents, burst: level } }
        const result = evaluateScenario(scenario(primary, clorindeBurst), db)
        const effectiveLevel = level + (constellation >= 5 ? 3 : 0)
        const bonus = result.appliedEffects.find(e => e.id === clorindeC4)?.value ?? 0
        expect(bonus).toBeCloseTo(constellation >= 4
          ? Math.min(2 * db.getCharacterSkillParameter("Clorinde", "burst", 1, effectiveLevel)!, 2) : 0)
        expect(result.rotation.events[0]!.trace.find(t => t.kind === "scaling"))
          .toMatchObject({ coefficient: db.getCharacterSkillParameter("Clorinde", "burst", 0, effectiveLevel) })
      }
    }
    const high = { ...base, constellation: 6 }
    for (const actionId of [shot, pact, shade, "clorinde.normal.auto.first_hit"]) {
      expect(evaluateScenario(scenario(high, actionId), db).appliedEffects.some(e => e.id === clorindeC4)).toBe(false)
    }
    const yae = build("YaeMiko", "ApprenticesNotes")
    expect(scoped(yae, yaeBurst, [high], yae.buildId).some(e => e.id === clorindeC4)).toBe(false)
  })

  it("audits and resolves optional talent-effect caps after multiplier bonuses while preserving uncapped values", () => {
    const coverage = getCharacterCombatCoverage("Clorinde")!
    const declaration = coverage.actionEffects!.find(e => e.id === clorindeC4)!
    if (declaration.target !== "damageBonus" || declaration.value.kind !== "talent_parameter") throw new Error("Missing C4 talent fixture")
    const primary = { ...build("Clorinde", "DullBlade", 4), talents: { normal: 1, skill: 1, burst: 1 } }
    const input = { action: getCombatActionDefinition(clorindeBurst)!, primary, teammates: [], activeEffectIds: [],
      baseEnergyRecharge: 1, gameData: db }
    const { maximumValue: _maximumValue, ...uncappedValue } = declaration.value
    const uncapped = { ...declaration, value: uncappedValue }
    expect(resolveEffectValue(uncapped, input, 1, primary)).toBeCloseTo(1.32)
    for (const maximumValue of [0, 1, 2, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const effect: CombatActionStatEffect = { ...declaration, value: { ...uncappedValue, maximumValue,
        multiplier: 1, constellationMultiplierBonuses: [{ minimumSourceConstellation: 4, value: 1 }] } }
      const constellations = coverage.constellations!.map(definition => {
        if (definition.source.rank !== 4) return definition
        const clause = definition.clauses[0]
        if (clause?.status !== "implemented") throw new Error("Missing C4 owner fixture")
        return { ...definition, clauses: [{ ...clause, execution: {
          actionEffects: [effect], references: [{ kind: "effect_value_bonus" as const, effectId: effect.id, index: 0 }]
        } }] }
      })
      const issues = validateCombatRegistryIntegrity({ gameData: db, registry: [{ ...coverage,
        constellations,
        actionEffects: coverage.actionEffects!.map(original => original.id === clorindeC4 ? effect : original)
      }] }).issues
      if (Number.isFinite(maximumValue) && maximumValue >= 0) {
        expect(issues).toEqual([])
        expect(resolveEffectValue(effect, input, 1, primary)).toBeCloseTo(Math.min(1.32, maximumValue))
      } else {
        expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-talent-parameter-maximum", effectId: clorindeC4 }))
        expect(() => resolveEffectValue(effect, input, 1, primary)).toThrow("finite non-negative maximum")
      }
    }
  })

  it("rejects absent reaction/ascension and caps the additive base without leaking into physical normals", () => {
    const base = build("Clorinde", "DullBlade", 6)
    const barbara = build("Barbara", "ApprenticesNotes")
    for (const [primary, teammates] of [[base, []], [{ ...base, level: 20, ascension: 0,
      talents: { normal: 1, skill: 1, burst: 1 } }, [barbara]]] as const) {
      const result = evaluateScenario(scenario(primary, shot, [...teammates]), db)
      expect(result.appliedEffects.some(e => [flameA1, flameC2].includes(e.id))).toBe(false)
    }
    const physical = evaluateScenario(scenario(base, "clorinde.normal.auto.first_hit", [barbara]), db)
    expect(physical.appliedEffects.some(e => [flameA1, flameC2].includes(e.id))).toBe(false)
    const high = { ...base, artifacts: [{ ...structuredClone(raidenNationalBuiltinBuild.artifacts[0]!),
      setId: "GladiatorsFinale", substats: [{ stat: "atk" as const, value: 5000 }] }] }
    for (const constellation of [1, 2]) {
      const result = evaluateScenario(scenario({ ...high, constellation }, shot, [barbara]), db)
      expect(terms(result).flatDamage).toBe(constellation >= 2 ? 2700 : 1800)
    }
  })

  it("keeps C6 pursuit independent, normal-coded and fixed at 200%, with cumulative crit and unlock gates", () => {
    const base = build("Clorinde", "DullBlade", 6)
    const barbara = build("Barbara", "ApprenticesNotes")
    const result = evaluateScenario(scenario(base, shade, [barbara]), db)
    expect(result.rotation.events).toHaveLength(1)
    expect(terms(result).terms[0]!.coefficient).toBe(2)
    expect(terms(result).flatDamage).toBeCloseTo(terms(result).terms[0]!.value * 0.9)
    expect(result.rotation.events[0]!.trace.find(t => t.kind === "expected_crit"))
      .toMatchObject({ critRate: 0.542, critDamage: 1.2 })
    const lowTalents = evaluateScenario(scenario({ ...base, talents: { normal: 1, skill: 1, burst: 1 } }, shade, [barbara]), db)
    expect(lowTalents.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
    expect(() => evaluateScenario(scenario({ ...base, constellation: 5 }, shade, [barbara]), db)).toThrow()
    expect(() => evaluateCombatMetric({ build: { ...base, constellation: 5 }, metricId: shade, gameData: db })).toThrow()
    expect(evaluateScenario(scenario(base, clorindeBurst, [barbara]), db).appliedEffects.some(e => e.id === flameC2)).toBe(true)
  })
})
