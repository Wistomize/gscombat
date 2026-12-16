import { fileURLToPath } from "node:url"
import { getCharacterCombatDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateCombatRegistryIntegrity } from "../../../src/audit/registry-integrity.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { EquipmentComparisonSession } from "../../../src/analysis/equipment-session.js"
import { analyzeWeaponComparison, evaluateScenarioAnalysis } from "../../../src/analysis/analyze.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(fileURLToPath(new URL("../../../../game-data/snapshots/7.3/game-data.sqlite", import.meta.url)))
afterAll(() => db.close())
const crown = "anastasya.skill.crown"
const spear = "anastasya.normal.glory"
const dawn = "anastasya.burst.dawn"
const destruction = "anastasya.skill.destruction"
const sweep = "danica.skill.sweep"
const guard = "danica.skill.guard"
const anchor = "danica.skill.anchor"
const rite = "danica.burst.rite"
const stored = "stellar-conduct-stored-elemental-applications"

function build(characterId: string, constellation = 0, weaponId = characterId === "Anastasya" ? "HuntersBow"
  : characterId === "Danica" ? "WasterGreatsword" : "ApprenticesNotes"): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), gameDataVersion: "7.3", characterId, buildId: `test.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, gameDataVersion: "7.3", primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, ...conditions } }
}

function run(...args: Parameters<typeof scenario>) {
  return evaluateScenario(scenario(...args), db)
}

function support(source: CharacterBuild, actor: CharacterBuild, id: string) {
  const result = evaluateCombatMetric({ build: source, metricId: id, gameData: db, context: {
    onFieldBuildId: actor.buildId, teammates: [actor],
    recipient: { buildId: actor.buildId, currentHpFraction: 1, incomingHealingBonus: 0, isWithinSourceArea: true }
  } })
  if (result.kind !== "scalar") throw new Error("Expected a scalar metric")
  return result
}

describe("7.3 stellar blessings", () => {
  const anna = build("Anastasya")
  const danica = build("Danica")
  const wind = build("YumemizukiMizuki")
  it("resolves all 13 metrics from the candidate and checks C6 at entry", () => {
    for (const [actor, other, count] of [[anna, danica, 7], [danica, anna, 6]] as const) {
      const metrics = getCharacterCombatDefinition(actor.characterId)!.metrics!
      expect(metrics).toHaveLength(count)
      for (const metric of metrics) {
        const source = { ...actor, constellation: 6 }
        if (metric.kind === "scalar") expect(support(source, other, metric.id).value).toBeGreaterThan(0)
        else {
          const off = [anchor, crown, "anastasya.skill.special_triumph"].includes(metric.id)
          expect(run(source, metric.id, [other], off ? { onFieldBuildId: other.buildId } : {}).actionExpectedDamage).toBeGreaterThan(0)
          if (metric.minimumSourceConstellation) expect(() => run(actor, metric.id, [other])).toThrow(/constellation 6/)
        }
      }
    }
  })

  it("replaces only the last hit per stage, with a single priority branch", () => {
    for (const team of [[], [wind], [wind, danica], [danica]]) {
      for (const [id, count, stars] of [[crown, 3, 2], [spear, 10, 5], [destruction, 8, 3]] as const) {
        const hits = run(anna, id, team).rotation.events
        expect(hits.reduce((n, hit) => n + hit.hitCount, 0)).toBe(count)
        const special = hits.filter(hit => hit.trace.some(t => "formula" in t && t.formula?.kind === "special_reaction_base_damage"))
        expect(special).toHaveLength(team.length || id === destruction ? stars : id === crown ? 1 : 0)
      }
    }
  })
})

it("keeps the holder, true recipient, reaction eligibility and weapon comparison paths distinct", () => {
  const anna = build("Anastasya", 0, "Silverdawn")
  const hero = build("Danica", 0, "TorrentsOfSpring")
  const diluc = build("Diluc", 0, "TorrentsOfSpring")
  const beidou = build("Beidou", 0, "TorrentsOfSpring")
  const first = "weapon.torrents-of-spring."
  expect(sum(run(diluc, "diluc.skill.searing_onslaught.first_hit", [build("Danica")]), first, "attackPercent")).toBeCloseTo(0.16)
  expect(sum(run(beidou, "beidou.skill.tidecaller.full_counter"), first, "attackPercent")).toBeCloseTo(0.16)
  expect(sum(run(anna, dawn, [beidou]), first, "specialReactionDamageBonus")).toBeCloseTo(0.4)
  expect(sum(run(anna, crown, [hero], { onFieldBuildId: hero.buildId }), first)).toBe(0)
  const lion = build("Danica", 0, "BlazingLionfang")
  expect(sum(run(lion, anchor, [anna], { onFieldBuildId: anna.buildId }), "weapon.blazing-lionfang.attack")).toBeCloseTo(0.2)
  const input = scenario(anna, crown, [hero], { onFieldBuildId: hero.buildId })
  const samples: boolean[] = []
  evaluateScenario(input, db, { transformCriticalStats: sample => {
    samples.push(sample.appliedEffectIds.includes("weapon.silverdawn.critical"))
    return sample
  } })
  expect(samples).toEqual([false, true, true])
  const session = new EquipmentComparisonSession(input, db)
  const row = session.weapon("Silverdawn", 5)
  const full = evaluateScenarioAnalysis(input, db, { weaponComparisonRefinements: { Silverdawn: 5 } })
  expect(row).toEqual(full.analysis.weapons.find(weapon => weapon.weaponId === "Silverdawn"))
})

it("caps each blessing independently at 2000 and leaves unrelated branches out", () => {
  for (const [character, id] of [["Anastasya", dawn], ["Danica", guard]] as const) {
    const actor = build(character)
    actor.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts)
    const flat = actor.artifacts.flatMap(piece => piece.substats).find(s => s.stat === "atk")!
    for (const attack of [1999, 2000, 2001]) {
      flat.value += attack - run(actor, id).stats.effectiveAttack
      const hit = run(actor, id)
      expect(hit.stats.effectiveAttack).toBeCloseTo(attack, 6)
      expect(sum(hit, character.toLowerCase() + ".blessing")).toBeCloseTo(Math.min(attack * 0.00007, 0.14), 8)
    }
  }
  const danica = build("Danica", 1)
  danica.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts)
  const ice = build("Anastasya")
  danica.artifacts.flatMap(piece => piece.substats).find(s => s.stat === "atk")!.value +=
    4500 - run(danica, rite, [ice]).stats.effectiveAttack
  expect(support(danica, ice, "danica.burst.guard_share").value).toBeCloseTo(800)
  expect(run(danica, guard, [ice]).stats.effectiveAttack).toBeCloseTo(5300)
})

it("requires a real anchor trigger and gates the enhanced opening", () => {
  const ally = build("Anastasya")
  const actor = build("Danica", 2)
  const other = build("Sucrose")
  const params = { actionParameters: { opening: 1 } }
  const result = run(actor, sweep, [ally], params)
  expect(formulas(result, "special_reaction_base_damage")[0])
    .toMatchObject({ value: expect.closeTo(result.stats.effectiveAttack * 1.436544 * 1.5, 6) })
  expect(() => run(build("Danica", 1), sweep, [ally], params)).toThrow()
  expect(run(actor, anchor, [ally, other], { onFieldBuildId: ally.buildId }).actionExpectedDamage).toBeGreaterThan(0)
  expect(run(actor, anchor, [ally, other], { onFieldBuildId: other.buildId }).actionExpectedDamage).toBe(0)
  expect(run(actor, anchor, [ally]).actionExpectedDamage).toBe(0)
})

it("uses pre-share ATK, caps guard bonuses and respects the real foreground and form", () => {
  const actor = build("Anastasya")
  for (const rank of [0, 1, 2, 3, 4, 5, 6]) {
    const source = build("Danica", rank)
    const team = [actor]
    const q = run(source, rite, team)
    const guarded = run(source, guard, team)
    const before = q.stats.effectiveAttack
    const ratio = db.getCharacterSkillParameter("Danica", "burst", 5, rank >= 3 ? 13 : 10)!
    const amount = before * ratio * (rank ? 2 : 1)
    expect(guarded.stats.effectiveAttack - before).toBeCloseTo(amount, 6)
    expect(support(source, actor, "danica.burst.guard_share").value).toBeCloseTo(amount, 6)
    expect(sum(run(actor, dawn, [source]), "danica.", "flatAttack")).toBeCloseTo(amount, 6)
    expect(sum(guarded, "danica.a1", "enemyResistanceReduction")).toBeCloseTo(0.3)
    if (rank === 0) {
      expect(support(source, actor, "danica.skill.shield").value).toBeCloseTo(guarded.stats.effectiveAttack * 4.202496 + 3220.4138, 5)
    }
    const clean = run(source, sweep, team)
    expect(sum(clean, "danica.", "flatAttack")).toBe(0)
    expect(sum(clean, "danica.c2.", "specialReactionFlatDamageAddition")).toBeCloseTo(
      rank < 2 ? 0 : clean.stats.effectiveAttack * 5)
    expect(sum(guarded, "danica.c2.", "specialReactionFlatDamageAddition")).toBeCloseTo(
      rank < 2 ? 0 : guarded.stats.effectiveAttack * 0.8)
    const more = db.getCharacterSkillParameter("Danica", "burst", 7, rank >= 3 ? 13 : 10)!
    expect(sum(clean, "danica.burst.sweep")).toBeCloseTo(more * (rank > 0 ? 2.2 : 1), 6)
    if (rank === 6) {
      expect(sum(clean, "danica.c6.critRate")).toBeCloseTo(Math.min(0.1, clean.stats.effectiveAttack * 0.00005))
      expect(sum(clean, "danica.c6.critDamage")).toBeCloseTo(Math.min(1, clean.stats.effectiveAttack * 0.0005))
      expect(sum(guarded, "danica.c6.guard")).toBeGreaterThan(0)
      expect(sum(run(actor, crown, [source]), "danica.c6.guard")).toBe(0)
    }
    for (const actionId of [guard, sweep]) {
      const providers = findCapabilityProviders({ sourceBuildId: source.buildId, recipientBuildId: source.buildId,
        requirement: { kind: "shield", provider: "source", recipient: "source" }, builds: [source], activeEffectIds: [],
        fieldContext: { actionId, actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId } })
      expect(providers).toHaveLength(actionId === sweep && rank < 4 ? 0 : 1)
    }
  }
})

it("audits the candidate catalog against 7.3 before cutover", () => {
  const report = validateCombatRegistryIntegrity({ gameData: db })
  expect(report.issues.slice(0, 6)).toEqual([])
})

it("shares actual honours, not absent slots, including retention and the pre-transfer burst", () => {
  const other = build("Danica")
  for (const rank of [0, 1, 4]) {
    const anna = build("Anastasya", rank)
    const multiplier = rank >= 4 ? 1.3 : 1
    for (const others of [[], [other], [other, build("Sucrose"), build("Mitya")]]) {
      const crit = (result: ReturnType<typeof run>) => sum(result, "anastasya.honour.", "critDamage")
      expect(crit(run(anna, spear, others))).toBeCloseTo(0.12 * multiplier * (1 + others.length))
      expect(crit(run(anna, dawn, others))).toBeCloseTo(0.12 * multiplier)
      expect(crit(run(anna, crown, others))).toBeCloseTo(others.length && !rank ? 0 : 0.12 * multiplier)
      if (others.length) {
        const ally = run(other, guard, [anna, ...others.slice(1)])
        const shares = 1 + (rank ? 3 : 1) / others.length
        expect(crit(ally)).toBeCloseTo(0.12 * multiplier * shares)
        expect(sum(ally, "anastasya.honour.", "elementalMastery")).toBeCloseTo(rank ? 60 * multiplier * shares : 0)
      }
    }
  }
})

it("uses burst levels for unsealed attacks and never multiplies other party members' charges", () => {
  for (const rank of [0, 2, 3, 5, 6]) {
    const anna = build("Anastasya", rank)
    const team = [build("Danica", 2)]
    const cut = run(anna, destruction, team)
    const base = cut.stats.effectiveAttack
    const coefficient = db.getCharacterSkillParameter("Anastasya", "burst", 13, rank >= 3 ? 13 : 10)!
    const third = base * coefficient * (rank >= 2 ? 1.3 : 1)
    expect(formulas(cut, "special_reaction_base_damage").at(-1)).toMatchObject({ value: expect.closeTo(third, 5) })
    const thrust = run(anna, spear, team)
    const ratio = db.getCharacterSkillParameter("Anastasya", "skill", 10, rank >= 5 ? 13 : 10)!
    expect(formulas(thrust, "special_reaction_base_damage")[0]).toMatchObject({
      value: expect.closeTo(thrust.stats.effectiveAttack * ratio * (rank >= 2 ? 1.3 : 1), 5)
    })
    if (rank === 6) {
      const follow = run(anna, "anastasya.skill.special_destruction", team)
      expect(formulas(follow, "special_reaction_base_damage")).toEqual([
        expect.objectContaining({ value: expect.closeTo(third * 2.5, 5) })
      ])
      expect(formulas(follow, "special_reaction_flat_damage_addition")[0])
        .toEqual(formulas(cut, "special_reaction_flat_damage_addition").at(-1))
    }
  }
})

function sum(result: ReturnType<typeof run>, prefix: string, target?: string) {
  return result.appliedEffects.filter(e => e.id.startsWith(prefix) && (!target || e.target === target))
    .reduce((value, effect) => value + effect.value, 0)
}

function formulas(result: ReturnType<typeof run>, kind: string) {
  return result.rotation.events.flatMap(event => event.trace.flatMap(entry =>
    "formula" in entry && entry.formula?.kind === kind ? [entry.formula] : []))
}

it("uses the effective field count once, only with an actual field, without changing user input", () => {
  for (const count of [0, 1, 11, 12]) {
    for (const ascension of [3, 4]) {
      const anna = { ...build("Anastasya"), ascension, level: ascension === 3 ? 60 : 70 }
      const conditions = { actionParameters: { [stored]: count } }
      const result = run(build("Danica"), rite, [anna], conditions)
      const expected = Math.min(12, count + Number(ascension === 4))
      expect(formulas(result, "special_reaction_coefficient")).toEqual(Array(2).fill(expect.objectContaining({
        storedElementalApplications: expected, multiplier: expected ? 1.4 + 0.05 * expected : 1
      })))
      expect(conditions.actionParameters[stored]).toBe(count)
    }
    expect(formulas(run(build("Anastasya"), dawn, [], { actionParameters: { [stored]: count } }),
      "special_reaction_coefficient")[0]).toMatchObject({ multiplier: 1, storedElementalApplications: 0 })
  }
  expect(formulas(run(build("Danica"), rite), "special_reaction_coefficient")).toHaveLength(0)
  const beacon = run(build("Danica"), rite, [build("Mitya")])
  expect(formulas(beacon, "special_reaction_coefficient")).toHaveLength(2)
  expect(beacon.rotation.events.reduce((total, event) => total + event.hitCount, 0)).toBe(7)
})

it("keeps direct, wind and ice coefficients independent; raises only unprepared vortex stacks", () => {
  const mizuki = build("YumemizukiMizuki")
  const wind = "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl"
  for (const ascension of [3, 4]) {
    const anna = { ...build("Anastasya"), ascension, level: ascension === 3 ? 60 : 70 }
    const team = [anna, build("Sucrose"), build("Diona", 0, "HuntersBow")]
    for (const level of [0, 1, 2, 3, 4, 5, 6]) {
      const result = level === 0 ? run(mizuki, wind, team) :
        run(mizuki, wind + "_vortex", team, { actionParameters: { vortex_level: level } })
      const trace = result.rotation.events[0]!.trace.find(entry => entry.kind === "stellar_swirl_participant_aggregation")
      if (trace?.kind !== "stellar_swirl_participant_aggregation") throw new Error("Missing participants")
      const effective = ascension >= 4 ? Math.max(level, 3) : level
      if (level !== 0) expect(trace.vortexLevel).toBe(effective)
      expect(trace.reactionCoefficient).toBe(level === 0 ? 0.75 : effective >= 3 ? 3 : 2)
      expect(trace.participants).toHaveLength(4)
    }
    expect(formulas(run(anna, dawn, [mizuki]), "special_reaction_coefficient")[0])
      .toMatchObject({ reactionKind: "stellar_swirl", multiplier: 1 })
  }
})

it("isolates the two artifact sets per event, including the extra overcap in comparisons", () => {
  const primary = build("Anastasya")
  primary.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts)
  primary.artifacts[0]!.substats.find(stat => stat.stat === "crit_rate")!.value += 1
  const session = new EquipmentComparisonSession(scenario(primary, crown, [build("Danica")]), db)
  const before = JSON.stringify(primary)
  const ice = session.artifact("four:EpochalAdvent")
  expect(ice.critConversions.map(c => +c.critRateConverted.toFixed(3)).sort()).toEqual([0.2, 0.4, 0.4])
  expect(ice.critConversions.map(c => +c.critDamageAdded.toFixed(3)).sort()).toEqual([0.4, 0.8, 0.8])
  expect(session.artifact("four:EmpyreanSojourn").critConversions).toHaveLength(0)
  expect(JSON.stringify(primary)).toBe(before)
  const other = build("Danica")
  other.artifacts = primary.artifacts
  expect(new EquipmentComparisonSession(scenario(other, rite, [build("Anastasya")]), db)
    .artifact("four:EpochalAdvent").critConversions).toHaveLength(0)
  for (const row of session.artifactCandidates.filter(r => r.kind === "two_plus_two")) {
    expect(row.combinations).toHaveLength(1)
  }
})

describe("7.3 equipment", () => {
  it("applies real refinements once and reproduces the equipped row", () => {
    for (const refinement of [1, 2, 3, 4, 5]) {
      const factor = 1 + (refinement - 1) / 4
      for (const weapon of ["Silverdawn", "BlazingLionfang", "TorrentsOfSpring"]) {
        const bow = weapon === "Silverdawn"
        const primary = build(bow ? "Anastasya" : "Danica", 0, weapon)
        primary.weapon.refinement = refinement
        const team = [build(bow ? "Danica" : "Anastasya")]
        const input = scenario(primary, bow ? spear : guard, team)
        const result = evaluateScenario(input, db)
        const value = (id: string) => result.appliedEffects.find(effect => effect.id === "weapon." + id)?.value ?? 0
        if (bow) {
          expect(value("silverdawn.attack")).toBeCloseTo(0.4 + 0.12 * (refinement - 1))
          expect(value("silverdawn.critical")).toBeCloseTo(value("silverdawn.attack"))
        } else if (weapon === "TorrentsOfSpring") {
          expect(value("torrents-of-spring.attack")).toBeCloseTo(0.16 * factor)
          expect(value("torrents-of-spring.extra")).toBeCloseTo(0.16 * factor)
          expect(value("torrents-of-spring.first")).toBeCloseTo(0.2 * factor)
          expect(value("torrents-of-spring.second")).toBeCloseTo(0.2 * factor)
        } else expect(value("blazing-lionfang.attack")).toBeCloseTo(0.2 * factor)
        const compared = analyzeWeaponComparison(input, db, weapon, refinement)
        expect(compared.weapon.expectedDamage).toBeCloseTo(result.actionExpectedDamage, 8)
        expect(compared.weapon.gainRatio).toBe(0)
      }
    }
  })
})
