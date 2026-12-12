import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition, listActiveScenarioEffectOptionsForAction,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const ittoNormal = "arataki_itto.normal.auto.first_hit"
const ittoCharged = "arataki_itto.burst.royal_descent.arataki_kesagiri_chain_and_final"
const tamoto = "chiori.skill.fluttering_hasode.tamoto_attack"
const coordinated = "chiori.skill.fluttering_hasode.coordinated_tamoto_attack"
const kinu = "chiori.constellation.2.kinu.single_attack"
const chioriNormal = "chiori.normal.auto.first_hit"
const c6Normal = "chiori.constellation.6.sole_principle_pursuit.tailor_made.normal_attack.first_hit"
const naviaE = "navia.skill.ceremonial_crystalshot"
const naviaQ = "navia.burst.as_the_sunlit_skys_singing_salute.initial_aoe"
const cannon = "navia.constellation.2.support_cannonfire"
const shrapnel = "crystal-shrapnel-count"
const hits = "rosula-shard-hit-count"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch25.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null) {
  const input = { action: getCombatActionDefinition(actionId)!, primary, teammates,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId,
      ...(onFieldBuildId === null ? { actionOwnerFieldPresence: "unknown" as const } : {}) },
    activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db }
  return resolveCombatActionEffects({ ...input, ...resolveScenarioSourceStatMaps({ ...input, buffs: [] }) })
}

describe("batch 25 character-owned cumulative constellations", () => {
  it("owns six ranks with approved exclusions and no pending shared qualifications", () => {
    for (const [id, metrics] of [["AratakiItto", 2], ["Chiori", 5], ["Navia", 3]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(coverage.metrics).toHaveLength(metrics)
    }
  })

  it("prepares Itto C4 only after source exit, for himself and both on/off-field teammates", () => {
    const itto = build("AratakiItto", "WasterGreatsword", 6)
    const navia = build("Navia", "WasterGreatsword")
    const other = build("Qiqi", "DullBlade")
    for (const primary of [itto, navia]) for (const foreground of [itto.buildId, navia.buildId, other.buildId, null]) {
      const party = [itto, navia, other].filter(member => member.buildId !== primary.buildId)
      const effects = scoped(primary, primary === itto ? ittoNormal : naviaE, party, foreground).appliedEffects
        .filter(effect => effect.id.startsWith("arataki_itto.constellation.4"))
      expect(effects.map(effect => effect.value)).toEqual(foreground !== null && foreground !== itto.buildId ? [0.2, 0.2] : [])
    }
    expect(scoped(navia, naviaE, [{ ...itto, constellation: 3 }], navia.buildId).appliedEffects
      .some(effect => effect.id.startsWith("arataki_itto.constellation.4"))).toBe(false)
    const result = evaluateScenario(scenario(itto, ittoCharged), db)
    expect(result.appliedEffects.some(effect => effect.id.startsWith("arataki_itto.constellation.4"))).toBe(false)
    expect(result.appliedEffects.find(effect => effect.id === "arataki_itto.constellation.6.arataki_kesagiri.crit_damage")?.value).toBe(0.7)
    expect(result.stats.actionParameters?.["arataki-kesagiri-chain-hit-count"]).toBe(4)
  })

  it("uses upward-sweep coefficients and a genuine foreground trigger for the coordinated attack", () => {
    const source = build("Chiori", "DullBlade", 3)
    const ally = build("Bennett", "DullBlade")
    const ready = evaluateScenario(scenario(source, coordinated, [ally], { onFieldBuildId: ally.buildId }), db)
    expect(ready.rotation.events).toHaveLength(1)
    expect(ready.rotation.events[0]!.trace[0]).toMatchObject({ terms: [
      { stat: "attack", coefficient: db.getCharacterSkillParameter("Chiori", "skill", 4, 13) },
      { stat: "defense", coefficient: db.getCharacterSkillParameter("Chiori", "skill", 5, 13) }
    ] })
    expect(evaluateScenario(scenario(source, coordinated, [ally]), db).actionExpectedDamage).toBe(0)
    const locked = { ...source, ascension: 0, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(locked, coordinated, [ally], { onFieldBuildId: ally.buildId }), db).rotation.events).toHaveLength(0)
    expect(() => evaluateScenario(scenario(source, coordinated, [ally], { onFieldBuildId: source.buildId }), db)).toThrow(/前后台/)
  })

  it("unlocks one Kinu at C2, scales only its own coefficients, and preserves C3 at higher ranks", () => {
    const ally = build("Bennett", "DullBlade")
    for (const constellation of [2, 3, 4, 6]) {
      const source = build("Chiori", "CinnabarSpindle", constellation)
      const result = evaluateScenario(scenario(source, kinu, [ally], { onFieldBuildId: ally.buildId }), db)
      const level = constellation >= 3 ? 13 : 10
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.trace[0]).toMatchObject({ terms: [
        { stat: "attack", coefficient: expect.closeTo(db.getCharacterSkillParameter("Chiori", "skill", 0, level)! * 1.7) },
        { stat: "defense", coefficient: expect.closeTo(db.getCharacterSkillParameter("Chiori", "skill", 1, level)! * 1.7) },
        { stat: "defense", coefficient: 0.4 }
      ] })
      expect(result.appliedEffects.some(effect => effect.id.includes("normal_attack.defense_additive_damage"))).toBe(false)
    }
    expect(() => evaluateScenario(scenario(build("Chiori", "DullBlade", 1), kinu), db)).toThrow(/constellation/)
  })

  it("separates unconditional C6 normal DEF addition from A1 infusion and cooldown eligibility", () => {
    const source = build("Chiori", "DullBlade", 6)
    for (const action of [chioriNormal, c6Normal]) {
      const result = evaluateScenario(scenario(source, action), db)
      expect(result.rotation.events[0]!.trace[0]).toMatchObject({ terms: expect.arrayContaining([
        expect.objectContaining({ stat: "defense", coefficient: 2.35 })
      ]) })
    }
    const locked = { ...source, ascension: 0, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(locked, c6Normal), db).rotation.events).toHaveLength(0)
    expect(evaluateScenario(scenario(locked, chioriNormal), db).appliedEffects
      .some(effect => effect.id.includes("normal_attack.defense_additive_damage"))).toBe(true)
    for (const [owner, count] of [[source, 3], [{ ...source, constellation: 5 }, 1], [locked, 1]] as const) {
      const providers = findCapabilityProviders({ builds: [owner], gameData: db, activeEffectIds: [],
        fieldContext: { actionOwnerBuildId: owner.buildId, onFieldBuildId: owner.buildId },
        sourceBuildId: owner.buildId, recipientBuildId: owner.buildId,
        requirement: { kind: "skill_cast", provider: "source", recipient: "source",
          opportunityWindow: { seconds: 10, minimum: count, maximum: count, measure: "casts" } } })
      expect(providers.length).toBeGreaterThan(0)
    }
  })

  it("qualifies Chiori A4 by actual construct capability or C1's other Geo teammate, never stacking both", () => {
    const source = build("Chiori", "DullBlade")
    const traveler = { ...build("Traveler", "DullBlade"),
      variant: { kind: "traveler", element: "geo", gender: "male" } as const }
    const providers = [build("Albedo", "DullBlade"), build("Zhongli", "BeginnersProtector"),
      build("Ningguang", "ApprenticesNotes"), build("AratakiItto", "WasterGreatsword"), traveler]
    const nonProviders = [build("Gorou", "HuntersBow"), build("Navia", "WasterGreatsword"),
      { ...traveler, variant: { ...traveler.variant, element: "anemo" as const } }]
    const bonuses = (owner: CharacterBuild, party: CharacterBuild[]) =>
      evaluateScenario(scenario(owner, tamoto, party), db).appliedEffects
        .filter(effect => effect.id.includes("brocaded_collar"))
    expect(bonuses(source, [])).toEqual([])
    for (const provider of providers) {
      expect(bonuses(source, [provider]).map(effect => effect.value)).toEqual([0.2])
      expect(bonuses({ ...source, constellation: 1 }, [provider]).map(effect => effect.value)).toEqual([0.2])
    }
    for (const provider of nonProviders) expect(bonuses(source, [provider])).toEqual([])
    expect(bonuses({ ...source, constellation: 1 }, [nonProviders[0]!]).map(effect => effect.value)).toEqual([0.2])
    expect(bonuses({ ...source, constellation: 1 }, [])).toEqual([])
    const lowAsc = { ...source, constellation: 6, ascension: 3, level: 60, talents: { normal: 4, skill: 4, burst: 4 } }
    expect(bonuses(lowAsc, [providers[0]!])).toEqual([])
    const recipient = build("Navia", "WasterGreatsword")
    expect(scoped(recipient, naviaE, [{ ...source, constellation: 6 }, providers[0]!], recipient.buildId).appliedEffects
      .some(effect => effect.id.includes("brocaded_collar"))).toBe(false)
  })

  it("uses one validated Navia shrapnel count for E damage and hit-scoped crit without legacy toggle overrides", () => {
    for (const constellation of [0, 2, 6]) for (const count of [0, 1, 2, 3, 4, 5, 6]) {
      const source = build("Navia", "WasterGreatsword", constellation)
      const expectedHits = Math.min(11, 5 + count * 2)
      const result = evaluateScenario(scenario(source, naviaE, [],
        { actionParameters: { [shrapnel]: count, [hits]: expectedHits } }), db)
      const main = result.rotation.events[0]!
      expect(result.stats.actionParameters).toEqual({ [shrapnel]: count, [hits]: expectedHits })
      expect(main.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: expect.closeTo(Math.max(0, count - 3) * 0.15) })
      expect(main.trace.find(step => step.kind === "expected_crit")).toMatchObject({
        critRate: expect.closeTo(0.05 + (constellation >= 2 ? Math.min(3, count) * 0.12 : 0)),
        critDamage: expect.closeTo(0.884 + (constellation >= 6 ? Math.max(0, count - 3) * 0.45 : 0))
      })
      if (constellation >= 2) expect(result.rotation.events[1]!.trace.find(step => step.kind === "expected_crit"))
        .toMatchObject({ critRate: 0.05, critDamage: 0.884 })
    }
    const source = build("Navia", "WasterGreatsword", 6)
    const automatic = evaluateScenario(scenario(source, naviaE, [], { actionParameters: { [shrapnel]: 4 } }), db)
    const legacy = evaluateScenario(scenario(source, naviaE, [], { actionParameters: { [shrapnel]: 4 }, activeEffectIds: [
      "navia.constellation.2.the_presidents_pursuit_of_victory.three_shrapnel.crit_rate",
      "navia.constellation.6.flexible_finesse.three_excess_crystal_shrapnel.crit_damage"
    ] }), db)
    expect(legacy.actionExpectedDamage).toBe(automatic.actionExpectedDamage)
    expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(naviaE)!, "claymore")
      .some(option => option.id.startsWith("navia.constellation."))).toBe(false)
    for (const count of [-1, 7, 1.5]) expect(() => evaluateScenario(scenario(source, naviaE, [],
      { actionParameters: { [shrapnel]: count } }), db)).toThrow(/allowed integer/)
    expect(() => evaluateScenario(scenario(source, naviaE, [],
      { actionParameters: { [shrapnel]: 0, [hits]: 11 } }), db)).toThrow(/must not exceed/)
  })

  it("keeps Navia's C2 cannon on Q levels and excludes E-only bonuses from its event", () => {
    for (const constellation of [0, 2, 3, 5, 6]) {
      const source = build("Navia", "WasterGreatsword", constellation)
      const result = evaluateScenario(scenario(source, naviaE), db)
      expect(result.stats.actionParameters).toEqual({ [shrapnel]: 6, [hits]: 11 })
      expect(result.rotation.events).toHaveLength(constellation >= 2 ? 2 : 1)
      if (constellation < 2) continue
      const event = result.rotation.events.find(entry => entry.id.endsWith(cannon))!
      expect(event.trace[0]).toMatchObject({ kind: "scaling", stat: "attack",
        coefficient: db.getCharacterSkillParameter("Navia", "burst", 1, constellation >= 5 ? 13 : 10) })
      expect(event.trace.find(step => step.kind === "expected_crit"))
        .toMatchObject({ critRate: 0.05, critDamage: 0.884 })
      expect(event.trace.find(step => step.kind === "damage_bonus")).toMatchObject({ bonus: 0 })
      expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.events.reduce((total, entry) => total + entry.expectedDamage, 0))
    }
  })

  it("routes real artifact skill and burst bonuses to Navia's separate E and C2 cannon events", () => {
    const source = build("Navia", "WasterGreatsword", 6)
    for (const setId of ["GoldenTroupe", "EmblemOfSeveredFate"]) {
      const equipped = { ...source, artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts.slice(0, 4))
        .map(piece => ({ ...piece, setId, substats: [] })) }
      const result = evaluateScenario(scenario(equipped, naviaE), db)
      const main = result.rotation.events[0]!
      const extra = result.rotation.events.find(event => event.id.endsWith(cannon))!
      expect(main.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: expect.closeTo(0.45 + (setId === "GoldenTroupe" ? 0.45 : 0)) })
      expect(extra.trace.find(step => step.kind === "damage_bonus"))
        .toMatchObject({ bonus: expect.closeTo(setId === "EmblemOfSeveredFate" ? result.stats.energyRecharge * 0.25 : 0) })
    }
  })

  it("counts same-element teammates for Navia A4, and retains the C4 enemy debuff for other damage owners", () => {
    const source = build("Navia", "WasterGreatsword", 6)
    const bennett = build("Bennett", "DullBlade")
    const amber = build("Amber", "HuntersBow")
    const ally = build("Chiori", "DullBlade")
    for (const [party, amount] of [[[], 0], [[bennett], 0.2], [[bennett, amber], 0.4], [[bennett, amber, ally], 0.4]] as const) {
      const result = evaluateScenario(scenario(source, naviaE, [...party]), db)
      expect(result.appliedEffects.filter(effect => effect.id.startsWith("navia.passive.mutual_assistance_network"))
        .reduce((total, entry) => total + entry.value, 0)).toBeCloseTo(amount)
    }
    const result = evaluateScenario(scenario(ally, tamoto, [source], { onFieldBuildId: source.buildId }), db)
    expect(result.appliedEffects.find(effect => effect.id === "navia.burst.c4.geo_resistance_shred")?.value).toBe(0.2)
    expect(result.appliedEffects.some(effect => effect.id.startsWith("navia.passive.mutual_assistance_network"))).toBe(false)
    expect(evaluateScenario(scenario(source, naviaQ), db).appliedEffects
      .find(effect => effect.id === "navia.burst.c4.geo_resistance_shred")?.value).toBe(0.2)
  })
})
