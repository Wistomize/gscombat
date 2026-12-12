import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario, MetricEvaluationContext } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const mounted = "kachina.skill.go_go_turbo_twirly.mounted_attack"
const independent = "kachina.skill.go_go_turbo_twirly.independent_attack"
const thrust = "lynette.skill.enigmatic_feint.enigma_thrust"
const normal = "lynette.normal.auto.first_hit"
const robotHeal = "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick"
const c4Prefix = "kachina.constellation.4.more_foes_more_caution."
const a1Prefix = "lynette.passive.sophisticated_synergy."
const mastery = "jahoda.passive.robot_healing.foreground.elemental_mastery"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `batch11.${characterId}`, characterId,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

function support(source: CharacterBuild, metricId: string, context: MetricEvaluationContext) {
  return evaluateCombatMetric({ build: source, metricId, context, gameData: db })
}

describe("reviewed batch 11 preparations through the shared runtime", () => {
  it("retains cumulative ownership and the deferred competing infusion", () => {
    for (const id of ["Jahoda", "Kachina", "Lynette"]) {
      const content = getCharacterCombatCoverage(id)!
      expect(content.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(content, content.constellations!)
      expect(audit.errors).toEqual([])
      if (id === "Lynette") expect(audit.pending.length).toBeGreaterThan(0)
      else expect(audit.pending).toEqual([])
    }
  })

  it("does not add a C2 summon, a second cast or a Nightsoul refund to a single Kachina hit", () => {
    const c2 = getCharacterCombatCoverage("Kachina")!.constellations!.find(entry => entry.source.rank === 2)!
    expect(c2.clauses.map(clause => clause.status)).toEqual(["out_of_scope", "out_of_scope"])
    for (const id of [mounted, independent, "kachina.burst.time_spirit_impact"]) {
      const results = [1, 2].map(rank => {
        const input = scenario(build("Kachina", "BeginnersProtector", rank), id, [], { partyCurrentNightsoulPoints: 75 })
        const result = evaluateScenario(input, db)
        expect(input.conditions.partyCurrentNightsoulPoints).toBe(75)
        expect(result.rotation.events).toHaveLength(1)
        expect(result.actionExpectedDamage).toBeGreaterThan(0)
        return result.actionExpectedDamage
      })
      expect(results[1]).toBe(results[0])
    }
  })

  it("ranks actual party elements for A1/C2 and multiplies one whole heal without entering either bonus pool", () => {
    const source = build("Jahoda", "HuntersBow")
    const pyro = build("Amber", "HuntersBow")
    const hydro = build("Barbara", "ApprenticesNotes")
    const moonHydro = build("Aino", "WasterGreatsword")
    const electro = build("Lisa", "ApprenticesNotes")
    const cryo = build("Kaeya", "DullBlade")
    // The pinned ascension-6 record grants 18.46% healing bonus independently of A1/C2.
    const ascensionHealingBonus = 0.1846
    const cases = [
      { constellation: 0, team: [], multiplier: 1, rank: null },
      { constellation: 0, team: [electro, cryo], multiplier: 1, rank: null },
      { constellation: 0, team: [pyro, hydro], multiplier: 1, rank: 2 },
      { constellation: 0, team: [electro, hydro, cryo], multiplier: 1.2, rank: 1 },
      { constellation: 0, team: [pyro, hydro, moonHydro], multiplier: 1.2, rank: 1 },
      { constellation: 1, team: [pyro, moonHydro], multiplier: 1, rank: 2 },
      { constellation: 2, team: [pyro, hydro], multiplier: 1, rank: 2 },
      { constellation: 2, team: [pyro, moonHydro], multiplier: 1.2, rank: 2 },
      { constellation: 2, team: [moonHydro], multiplier: 1.2, rank: 1 },
      { constellation: 6, team: [pyro, moonHydro], multiplier: 1.2, rank: 2 },
      { constellation: 6, team: [hydro, moonHydro], multiplier: 1.2, rank: 1 }
    ]
    for (const entry of cases) {
      const actor = { ...source, constellation: entry.constellation }
      const context = { teammates: entry.team, onFieldBuildId: actor.buildId,
        recipient: { buildId: actor.buildId, incomingHealingBonus: 0.3 } }
      const result = support(actor, robotHeal, context)
      if (result.kind !== "healing") throw new Error("Expected healing")
      const base = result.scalingValue * result.percentage + result.flatAmount
      expect(result.healingBonus).toBe(ascensionHealingBonus)
      expect(result.incomingHealingBonus).toBe(0.3)
      expect(result.sourceValue).toBeCloseTo(base * (1 + ascensionHealingBonus) * entry.multiplier)
      expect(result.value).toBeCloseTo(base * (1 + ascensionHealingBonus + 0.3) * entry.multiplier)
      expect(result.talentLevel).toBe(entry.constellation >= 3 ? 13 : 10)
      expect(result.conditions.filter(condition => condition.kind === "party_element_rank"))
        .toEqual(expect.arrayContaining([expect.objectContaining({ actualRank: entry.rank })]))
      const reversed = support(actor, robotHeal, { ...context, teammates: [...entry.team].reverse() })
      expect(reversed.value).toBeCloseTo(result.value)
    }
    const unascended = { ...source, level: 20, ascension: 0, constellation: 2 }
    const locked = support(unascended, robotHeal, { teammates: [pyro, moonHydro],
      onFieldBuildId: source.buildId, recipient: { buildId: source.buildId } })
    if (locked.kind !== "healing") throw new Error("Expected healing")
    expect(locked.value).toBeCloseTo(locked.scalingValue * locked.percentage + locked.flatAmount)
    const equipped = { ...source, constellation: 6, artifacts: raidenNationalBuiltinBuild.artifacts.slice(0, 2)
      .map(artifact => ({ ...artifact, setId: "MaidenBeloved" })) }
    const healed = support(equipped, robotHeal, { teammates: [moonHydro], onFieldBuildId: moonHydro.buildId,
      recipient: { buildId: moonHydro.buildId, incomingHealingBonus: 0.3, missingHp: 50 } })
    if (healed.kind !== "healing") throw new Error("Expected healing")
    const base = healed.scalingValue * healed.percentage + healed.flatAmount
    expect(healed.healingBonus).toBeCloseTo(ascensionHealingBonus + 0.15)
    expect(healed.sourceValue).toBeCloseTo(base * (1 + ascensionHealingBonus + 0.15) * 1.2)
    expect(healed.value).toBeCloseTo(base * (1 + ascensionHealingBonus + 0.15 + 0.3) * 1.2)
    expect(healed.actualRestoredValue).toBe(50)
  })

  it("applies C4's actual enemy tier once to the true foreground, including support source DEF", () => {
    const kachina = build("Kachina", "BeginnersProtector", 4)
    const noelle = build("Noelle", "WasterGreatsword")
    const base = evaluateScenario(scenario({ ...kachina, constellation: 3 }, mounted), db)
    for (const [enemyCount, bonus] of [[1, 0.08], [2, 0.12], [3, 0.16], [4, 0.2], [9, 0.2]] as const) {
      const own = evaluateScenario(scenario(kachina, mounted, [], { enemyCount }), db)
      expect(own.stats.effectiveDefense - base.stats.effectiveDefense).toBeCloseTo(base.stats.baseDefense * bonus)
      expect(own.appliedEffects.filter(effect => effect.id.startsWith(c4Prefix))).toHaveLength(1)
      const off = evaluateScenario(scenario(kachina, independent, [noelle], { enemyCount, onFieldBuildId: noelle.buildId }), db)
      expect(off.appliedEffects.some(effect => effect.id.startsWith(c4Prefix))).toBe(false)
      const context = { teammates: [kachina], recipient: { buildId: noelle.buildId },
        onFieldBuildId: noelle.buildId, source: { enemyCount } }
      const shield = support(noelle, "noelle.skill.breastplate.initial_absorption", context)
      const damage = evaluateScenario(scenario(noelle, "noelle.normal.auto.first_hit", [kachina], { enemyCount }), db)
      expect(shield.kind === "scalar" && shield.scalingValue).toBeCloseTo(damage.stats.effectiveDefense)
      const background = support(noelle, "noelle.skill.breastplate.initial_absorption", { ...context,
        onFieldBuildId: kachina.buildId })
      expect(background.kind === "scalar" && background.scalingValue)
        .toBeCloseTo(damage.stats.effectiveDefense - damage.stats.baseDefense * bonus)
    }
    const defaulted = support(noelle, "noelle.skill.breastplate.initial_absorption", {
      teammates: [kachina], recipient: { buildId: noelle.buildId }, onFieldBuildId: noelle.buildId })
    const explicit = support(noelle, "noelle.skill.breastplate.initial_absorption", {
      teammates: [kachina], recipient: { buildId: noelle.buildId }, onFieldBuildId: noelle.buildId, source: { enemyCount: 1 } })
    expect(defaulted.value).toBeCloseTo(explicit.value)
  })

  it("gates A4 strictly above 70%, shares Diona's HP snapshot, and does not promote a support source", () => {
    const jahoda = build("Jahoda", "HuntersBow")
    const kachina = build("Kachina", "BeginnersProtector")
    const diona = build("Diona", "HuntersBow", 6)
    for (const [hp, total] of [[0.5, 0], [0.6, 200], [0.7, 200], [0.701, 300], [1, 300]] as const) {
      const result = evaluateScenario(scenario(kachina, mounted, [jahoda, diona], { onFieldCurrentHpFraction: hp }), db)
      expect(result.stats.elementalMastery).toBeCloseTo(total)
    }
    const off = evaluateScenario(scenario(kachina, independent, [jahoda, diona], {
      onFieldBuildId: jahoda.buildId, onFieldCurrentHpFraction: 1 }), db)
    expect(off.appliedEffects.some(effect => effect.id === mastery)).toBe(false)
    const lowAsc = evaluateScenario(scenario(kachina, mounted, [{ ...jahoda, ascension: 3, level: 60 }]), db)
    expect(lowAsc.appliedEffects.some(effect => effect.id === mastery)).toBe(false)
    const sayu = build("Sayu", "WasterGreatsword", 6)
    const context = { teammates: [jahoda], onFieldBuildId: sayu.buildId, onFieldCurrentHpFraction: 0.7,
      recipient: { buildId: sayu.buildId, isWithinSourceArea: true, currentHpFraction: 0.7 } }
    const metricId = "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick"
    const low = support(sayu, metricId, context)
    const high = support(sayu, metricId, { ...context, recipient: { ...context.recipient, currentHpFraction: 0.71 } })
    expect(high.value - low.value).toBeCloseTo(300)
    const background = support(sayu, metricId, { ...context, onFieldBuildId: jahoda.buildId,
      onFieldCurrentHpFraction: 1, recipient: { ...context.recipient, buildId: jahoda.buildId, currentHpFraction: 1 } })
    expect(background.value).toBeCloseTo(low.value)
  })

  it("shares Lynette A1's actual composition ATK with damage, healing and retained background sources", () => {
    const lynette = build("Lynette", "DullBlade")
    const fillers = [build("Barbara", "ApprenticesNotes"), build("Kaeya", "DullBlade"), build("Lisa", "ApprenticesNotes")]
    for (let count = 1; count <= 4; count++) {
      const result = evaluateScenario(scenario(lynette, thrust, fillers.slice(0, count - 1)), db)
      expect(result.appliedEffects.filter(effect => effect.id.startsWith(a1Prefix)).reduce((sum, effect) => sum + effect.value, 0))
        .toBeCloseTo(0.04 + 0.04 * count)
    }
    const jahoda = build("Jahoda", "HuntersBow")
    const party = [lynette, fillers[0]!]
    const damage = evaluateScenario(scenario(jahoda, "jahoda.normal.auto.first_hit", party), db)
    const heal = support(jahoda, robotHeal, { teammates: party, onFieldBuildId: lynette.buildId,
      recipient: { buildId: lynette.buildId } })
    expect(heal.kind === "healing" && heal.scalingValue).toBeCloseTo(damage.stats.effectiveAttack)
    const unascended = evaluateScenario(scenario({ ...lynette, ascension: 0, level: 20 }, thrust), db)
    expect(unascended.appliedEffects.some(effect => effect.id.startsWith(a1Prefix))).toBe(false)
  })

  it("automatically infuses only C6 Lynette and keeps weapons, talent levels and manual fields consistent", () => {
    const lynette = build("Lynette", "FavoniusSword", 6)
    const before = evaluateScenario(scenario({ ...lynette, constellation: 5 }, normal), db)
    const after = evaluateScenario(scenario(lynette, normal), db)
    expect(before.rotation.events[0]!.element).toBe("physical")
    expect(after.rotation.events[0]!.element).toBe("anemo")
    const c5 = evaluateScenario(scenario({ ...lynette, constellation: 5 }, thrust), db)
    const c6 = evaluateScenario(scenario(lynette, thrust), db)
    expect(c6.stats.effectiveAttack).toBeCloseTo(c5.stats.effectiveAttack)
    expect(c6.stats.damageBonus - c5.stats.damageBonus).toBeCloseTo(0.2)
    expect(c6.actionExpectedDamage / c5.actionExpectedDamage).toBeCloseTo((1 + c5.stats.damageBonus + 0.2) / (1 + c5.stats.damageBonus))
    const kaeya = build("Kaeya", "DullBlade")
    expect(evaluateScenario(scenario(kaeya, "kaeya.normal.auto.first_hit", [lynette]), db).rotation.events[0]!.element).toBe("physical")
    const providers = (actor: CharacterBuild, onFieldBuildId: string) => findCapabilityProviders({
      builds: [lynette, kaeya], sourceBuildId: actor.buildId, recipientBuildId: actor.buildId,
      fieldContext: { actionOwnerBuildId: actor.buildId, onFieldBuildId }, activeEffectIds: [], gameData: db,
      requirement: { kind: "elemental_normal_hit", provider: "source", recipient: "source" } })
    expect(providers(lynette, lynette.buildId).some(entry => entry.sourceBuildId === lynette.buildId)).toBe(true)
    expect(providers(kaeya, kaeya.buildId)).toEqual([])
    expect(providers(lynette, kaeya.buildId)).toEqual([])
    expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(normal)!, "sword")
      .some(option => option.id.startsWith("lynette.constellation.6"))).toBe(false)
    const compared = analyzeWeaponComparison(scenario(lynette, thrust), db, "FavoniusSword", 1)
    expect(compared.weapon.expectedDamage).toBeCloseTo(c6.actionExpectedDamage)
    expect(compared.baselineExpectedDamage).toBeCloseTo(c6.actionExpectedDamage)
    const chongyun = build("Chongyun", "WasterGreatsword")
    expect(() => evaluateScenario(scenario(lynette, normal, [chongyun], {
      activeEffectIds: ["chongyun.skill.chonghuas_frost_field"] }), db)).toThrow("overlap")
  })

  it("requires both full-flask capability and Ascendant Gleam for C6 Moonsign recipients", () => {
    const jahoda = build("Jahoda", "HuntersBow", 6)
    const linnea = build("Linnea", "HuntersBow")
    const barbara = build("Barbara", "ApprenticesNotes")
    const ownAction = "jahoda.normal.auto.first_hit"
    const c6 = (result: ReturnType<typeof evaluateScenario>) =>
      result.appliedEffects.filter(effect => effect.id.startsWith("jahoda.constellation.6.full_flask"))
    expect(c6(evaluateScenario(scenario(jahoda, ownAction, [linnea]), db))).toEqual([])
    expect(c6(evaluateScenario(scenario(jahoda, ownAction, [barbara]), db))).toEqual([])
    expect(c6(evaluateScenario(scenario({ ...jahoda, constellation: 5 }, ownAction, [linnea, barbara]), db))).toEqual([])
    const prepared = evaluateScenario(scenario(jahoda, ownAction, [linnea, barbara]), db)
    expect(c6(prepared).map(effect => [effect.target, effect.value])).toEqual([["critRate", 0.05], ["critDamage", 0.4]])
    const teammate = evaluateScenario(scenario(linnea, "linnea.normal.auto.first_hit", [jahoda, barbara]), db)
    expect(c6(teammate)).toHaveLength(2)
    const offFieldAction = getCharacterCombatCoverage("Linnea")!.actions.find(action => action.fieldPresence === "off_field")!
    const background = evaluateScenario(scenario(linnea, offFieldAction.id, [jahoda, barbara], {
      onFieldBuildId: barbara.buildId }), db)
    expect(c6(background)).toHaveLength(2)
    const ordinary = evaluateScenario(scenario(barbara, "barbara.normal.auto.first_hit", [jahoda, linnea]), db)
    expect(c6(ordinary)).toEqual([])
  })

  it("qualifies Kachina C6 on the actual foreground's shield and keeps its damage independent of E", () => {
    const kachina = build("Kachina", "BeginnersProtector", 6)
    const noelle = build("Noelle", "WasterGreatsword")
    const lynette = build("Lynette", "DullBlade")
    const c6 = "kachina.constellation.6.this_time_ive_gotta_win.shield_destroyed.geo_damage"
    expect(evaluateScenario(scenario(kachina, c6), db).actionExpectedDamage).toBe(0)
    const prepared = evaluateScenario(scenario(kachina, c6, [noelle]), db)
    expect(prepared.rotation.events).toHaveLength(1)
    expect(prepared.actionExpectedDamage).toBeGreaterThan(0)
    const off = evaluateScenario(scenario(kachina, c6, [noelle, lynette], { onFieldBuildId: lynette.buildId }), db)
    expect(off.rotation.events).toHaveLength(1)
    expect(off.appliedEffects.some(effect => effect.id.startsWith(c4Prefix))).toBe(false)
    const shieldQuery = (onFieldBuildId: string | null) => findCapabilityProviders({
      builds: [kachina, noelle, lynette], fieldContext: { actionOwnerBuildId: kachina.buildId, onFieldBuildId },
      activeEffectIds: [], sourceBuildId: kachina.buildId, recipientBuildId: kachina.buildId, gameData: db,
      requirement: { kind: "shield", provider: "party", recipient: "on_field" } })
    expect(shieldQuery(lynette.buildId)).toContainEqual(expect.objectContaining({
      sourceBuildId: noelle.buildId, recipientBuildId: lynette.buildId }))
    expect(shieldQuery(null)).toEqual([])
    const equipped = (setId: string) => ({ ...kachina, artifacts: raidenNationalBuiltinBuild.artifacts.map(artifact => ({ ...artifact, setId })) })
    const baseline = evaluateScenario(scenario(equipped("TestNoArtifactSet"), c6, [noelle]), db)
    const troupe = evaluateScenario(scenario(equipped("GoldenTroupe"), c6, [noelle]), db)
    expect(troupe.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
    expect(troupe.rotation.events[0]!.appliedEffectIds.some(id => id.startsWith("artifact.golden-troupe"))).toBe(false)
    const skill = evaluateScenario(scenario(equipped("GoldenTroupe"), mounted, [noelle]), db)
    const skillBase = evaluateScenario(scenario(equipped("TestNoArtifactSet"), mounted, [noelle]), db)
    expect(skill.actionExpectedDamage).toBeGreaterThan(skillBase.actionExpectedDamage)
    expect(evaluateScenario(scenario({ ...kachina, talents: { normal: 1, skill: 1, burst: 1 } }, c6, [noelle]), db)
      .actionExpectedDamage).toBeCloseTo(prepared.actionExpectedDamage)
  })
})
