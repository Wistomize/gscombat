import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  getCombatMetricDefinition, listCombatActionEffectsForSources, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffectsForCandidates } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const thomaShield = "thoma.skill.blazing_blessing.blazing_barrier.initial_absorption"
const dahliaShield = "dahlia.burst.radiant_psalter.favonian_favor.base_absorption"
const speed = "dahlia.constellation.6.may_all_rejoice.favonian_favor.attack_speed_bonus"
const held = "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet"
const heal = "ifa.skill.airborne_disease_prevention.remedy_bullet.heal_tick"
const lunar = "ineffa.passive.frequency_overlimit_circuit.additional_lunar_charged"
const rescuePrefix = "ifa.passive.rescue_essentials."

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `constellation-batch10.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 70, ascension: 4 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  onFieldBuildId = primary.buildId, partyCurrentNightsoulPoints?: number): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId,
      ...(partyCurrentNightsoulPoints === undefined ? {} : { partyCurrentNightsoulPoints }) } }
}

function support(source: CharacterBuild, metricId: string, teammates: CharacterBuild[], recipientBuildId: string,
  onFieldBuildId?: string) {
  return evaluateCombatMetric({ build: source, metricId, gameData: db, context: {
    teammates, ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }),
    recipient: { buildId: recipientBuildId, incomingHealingBonus: 0 }
  } })
}

describe("Thoma, Dahlia and Ifa cumulative support integration", () => {
  it("owns all six ranks and keeps unresolved mechanisms explicit", () => {
    for (const id of ["Thoma", "Dahlia", "Ifa"]) {
      const content = getCharacterCombatCoverage(id)!
      expect(content.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(content, content.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toHaveLength(id === "Thoma" ? 1 : 0)
    }
    const canonical = getCombatMetricDefinition(speed)!
    expect(canonical.id).toBe("dahlia.burst.radiant_psalter.favonian_favor.attack_speed_bonus")
    expect(canonical.minimumSourceConstellation).toBeUndefined()
    expect(getCharacterCombatCoverage("Dahlia")!.metrics!.some(metric => metric.id === speed)).toBe(false)
  })

  it("adds party and recipient equipment shield strength once, without adding regenerated shields", () => {
    const thoma = build("Thoma", "BeginnersProtector", 6)
    const dahlia = build("Dahlia", "DullBlade", 6)
    const recipient = build("Kaeya", "DullBlade")
    const base = support(thoma, thomaShield, [recipient], recipient.buildId, recipient.buildId)
    if (base.kind !== "scalar" || base.scalingValue === undefined) throw new Error("Expected HP shield")
    const raw = base.scalingValue * db.getCharacterSkillParameter("Thoma", "skill", 1, 13)! +
      db.getCharacterSkillParameter("Thoma", "skill", 2, 13)!
    expect(base.value).toBeCloseTo(raw * 1.25)
    const combined = support(thoma, thomaShield, [recipient, dahlia], recipient.buildId, recipient.buildId)
    expect(combined.value).toBeCloseTo(raw * 1.5)
    recipient.weapon = { ...recipient.weapon, weaponId: "SummitShaper" }
    expect(support(thoma, thomaShield, [recipient, dahlia], recipient.buildId, recipient.buildId).value)
      .toBeCloseTo(raw * 1.7)
    dahlia.weapon = { ...dahlia.weapon, weaponId: "SummitShaper" }
    expect(support(thoma, thomaShield, [recipient, dahlia], recipient.buildId, recipient.buildId).value)
      .toBeCloseTo(raw * 1.7)
    for (const foreground of [undefined, thoma.buildId]) {
      expect(support(thoma, thomaShield, [recipient, dahlia], recipient.buildId, foreground).value).toBe(0)
    }
    const own = support(dahlia, dahliaShield, [thoma, recipient], recipient.buildId, recipient.buildId)
    if (own.kind !== "scalar" || own.scalingValue === undefined) throw new Error("Expected HP shield")
    expect(own.value).toBeCloseTo((own.scalingValue * db.getCharacterSkillParameter("Dahlia", "burst", 2, 13)! +
      db.getCharacterSkillParameter("Dahlia", "burst", 1, 13)!) * 1.7)
    const c0 = support({ ...dahlia, constellation: 0 }, dahliaShield, [recipient], recipient.buildId, recipient.buildId)
    const c2 = support({ ...dahlia, constellation: 2 }, dahliaShield, [recipient], recipient.buildId, recipient.buildId)
    expect(c2.value / c0.value).toBeCloseTo(1.45 / 1.2)
  })

  it("uses Dahlia's final HP for capped A4, then adds C6, only for the actual foreground", () => {
    const source = build("Dahlia", "DullBlade")
    const recipient = build("Kaeya", "DullBlade")
    const hp = support(source, dahliaShield, [recipient], recipient.buildId, recipient.buildId)
    if (hp.kind !== "scalar" || hp.scalingValue === undefined) throw new Error("Expected HP snapshot")
    const base = support(source, speed, [recipient], recipient.buildId, recipient.buildId)
    expect(base.value).toBeCloseTo(Math.min(hp.scalingValue * 0.000005, 0.2))
    expect(support({ ...source, constellation: 6 }, speed, [recipient], recipient.buildId, recipient.buildId).value)
      .toBeCloseTo(base.value + 0.1)
    expect(support({ ...source, ascension: 3, level: 60 }, speed, [recipient], recipient.buildId, recipient.buildId).value).toBe(0)
    expect(support(source, speed, [recipient], recipient.buildId, source.buildId).value).toBe(0)
    expect(support(source, speed, [recipient], recipient.buildId).value).toBe(0)
    source.artifacts = [{ ...raidenNationalBuiltinBuild.artifacts[0]!, mainStat: { stat: "hp", value: 50000 }, substats: [] }]
    expect(support(source, speed, [recipient], recipient.buildId, recipient.buildId).value).toBeCloseTo(0.2)
    expect(support({ ...source, constellation: 6 }, speed, [recipient], recipient.buildId, recipient.buildId).value).toBeCloseTo(0.3)
  })

  it("shares Thoma C6 only with matching attacks and applies Ifa's cumulative C4/C6 without skill-only bonuses", () => {
    const source = build("Ifa", "ApprenticesNotes", 5)
    const thoma = build("Thoma", "BeginnersProtector", 6)
    const before = evaluateScenario(scenario(source, held), db)
    const after = evaluateScenario(scenario({ ...source, constellation: 6 }, held, [thoma]), db)
    expect(after.rotation.events).toHaveLength(2)
    const extra = after.rotation.events[1]!
    expect(extra.trace.find(step => step.kind === "scaling")!.coefficient).toBeCloseTo(1.2)
    expect(after.appliedEffects).toContainEqual(expect.objectContaining({ target: "damageBonus", value: 0.15,
      id: "thoma.constellation.6.burning_heart.normal_charged_plunge_damage_bonus" }))
    expect(extra.trace.find(step => step.kind === "trigger_probability")!.probability).toBe(0.5)
    expect(after.actionExpectedDamage).toBeCloseTo(after.rotation.events[0]!.expectedDamage + extra.expectedDamage)
    const burst = evaluateScenario(scenario(source, "ifa.burst.compound_field_of_refined_medicine.initial_hit", [thoma]), db)
    expect(burst.appliedEffects.some(effect => effect.id.startsWith("thoma.constellation.6"))).toBe(false)
    source.artifacts = raidenNationalBuiltinBuild.artifacts.slice(0, 2).map(piece => ({ ...piece, setId: "GoldenTroupe",
      mainStat: { stat: "hp", value: 0 }, substats: [] }))
    const golden = evaluateScenario(scenario({ ...source, constellation: 6 }, held, [thoma]), db)
    expect(golden.actionExpectedDamage).toBeCloseTo(after.actionExpectedDamage)
    const low = support({ ...source, constellation: 3 }, heal, [thoma], thoma.buildId, source.buildId)
    const high = support({ ...source, constellation: 4 }, heal, [thoma], thoma.buildId, source.buildId)
    expect(high.value - low.value).toBeCloseTo(db.getCharacterSkillParameter("Ifa", "skill", 1, 13)! * 100)
    expect(support(source, heal, [thoma], thoma.buildId, thoma.buildId).value).toBe(0)
    expect(before.stats.elementalMastery).toBeGreaterThanOrEqual(100)
  })

  it("uses one party Nightsoul snapshot for all reaction types, applies C2's threshold/cap, and never promotes its source", () => {
    const source = build("Ifa", "ApprenticesNotes", 2)
    const primary = build("Ineffa", "BeginnersProtector")
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const [points, c0Points, c2Points] of [[0, 0, 0], [60, 60, 60], [80, 80, 160], [88, 88, 200], [150, 150, 200]] as const) {
      for (const [constellation, expected] of [[0, c0Points], [2, c2Points]] as const) {
        const result = evaluateScenario(scenario(primary, lunar, [{ ...source, constellation }, hydro],
          source.buildId, points), db)
        expect(result.appliedEffects.find(effect => effect.id === `${rescuePrefix}lunar_charged`)?.value).toBeCloseTo(expected * 0.002)
      }
    }
    const defaulted = evaluateScenario(scenario(primary, lunar, [source, hydro], source.buildId), db)
    expect(defaulted.actionExpectedDamage).toBeCloseTo(evaluateScenario(scenario(primary, lunar, [source, hydro], source.buildId, 80), db).actionExpectedDamage)
    const off = evaluateScenario(scenario(primary, lunar, [source, hydro], primary.buildId, 88), db)
    expect(off.appliedEffects.some(effect => effect.id.startsWith(rescuePrefix))).toBe(false)
    const unascended = { ...source, level: 20, ascension: 0 }
    expect(evaluateScenario(scenario(primary, lunar, [unascended, hydro], source.buildId, 88), db)
      .appliedEffects.some(effect => effect.id.startsWith(rescuePrefix))).toBe(false)
    const candidates = listCombatActionEffectsForSources([{ characterId: "Ifa", weaponId: source.weapon.weaponId, artifactSetIds: [] }])
      .filter(effect => effect.id.startsWith(rescuePrefix))
    for (const [kind, expected] of [["swirl", 2.4], ["electro_charged", 2.4], ["stellar_swirl", 0.384]] as const) {
      const action = { ...getCombatActionDefinition(held)!, ...(kind === "stellar_swirl"
        ? { specialReaction: { kind } }
        : { transformativeReaction: { kind, damageElement: "pyro" as const } }) }
      const result = resolveCombatActionEffectsForCandidates({ action, primary: source, teammates: [], gameData: db,
        baseEnergyRecharge: 1, activeEffectIds: [], fieldContext: { actionOwnerBuildId: source.buildId,
          onFieldBuildId: source.buildId, partyCurrentNightsoulPoints: 80 } }, candidates)
      expect(result.appliedEffects).toHaveLength(1)
      expect(result.appliedEffects[0]!.value).toBeCloseTo(expected)
      const collector = new ConstellationExplanationCollector(source, action.id)
      const observed = resolveCombatActionEffectsForCandidates({ action, primary: source, teammates: [], gameData: db,
        baseEnergyRecharge: 1, activeEffectIds: [], constellationObserver: collector,
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId,
          partyCurrentNightsoulPoints: 80 } }, candidates)
      expect(observed).toEqual(result)
      const references = collector.finish(observed.appliedEffects).clauses
        .filter(clause => clause.rank === 2).flatMap(clause => clause.references)
      expect(references.filter(reference => reference.status === "applied").map(reference => reference.id))
        .toEqual([observed.appliedEffects[0]!.id])
      expect(references.filter(reference => reference.status === "metric_irrelevant")).toHaveLength(2)
      const zeroCollector = new ConstellationExplanationCollector(source, action.id)
      const zero = resolveCombatActionEffectsForCandidates({ action, primary: source, teammates: [], gameData: db,
        baseEnergyRecharge: 1, activeEffectIds: [], constellationObserver: zeroCollector,
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId,
          partyCurrentNightsoulPoints: 0 } }, candidates)
      expect(zero.appliedEffects[0]!.value).toBe(0)
      expect(zeroCollector.finish(zero.appliedEffects).clauses.filter(clause => clause.rank === 2)
        .flatMap(clause => clause.references)).toContainEqual(expect.objectContaining({
          kind: "effect_value_bonus", id: zero.appliedEffects[0]!.id, status: "applied"
        }))
    }
    expect(() => evaluateScenario(scenario(primary, lunar, [source, hydro], source.buildId, -1), db)).toThrow("全队当前夜魂值")
  })
})
