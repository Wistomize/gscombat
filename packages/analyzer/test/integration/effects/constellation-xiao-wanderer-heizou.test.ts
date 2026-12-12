import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario, supportedCharacters } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const plunge = "xiao.burst.bane_of_all_evil.high_plunge"
const freeE = "xiao.constellation.6.conqueror_of_evil.guardian_yaksha.free_lemniscatic_wind_cycling"
const xiaoC2 = "xiao.constellation.2.off_field.energy_recharge"
const xiaoC4 = "xiao.constellation.4.low_hp.defense"
const normal = "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit"
const burst = "wanderer.burst.kyougen_five_ceremonial_plays.five_hits"
const wandererC2 = "wanderer.constellation.2.max_consumed_kuugoryoku.burst_damage"
const c4 = (element: string) => `wanderer.constellation.4.absorption.${element}`
const heizouE = "shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction"
const heizouA4 = "shikanoin_heizou.passive.penetrative_reasoning.party_mastery"
const barbaraAction = getCharacterCombatCoverage("Barbara")!.actions.find(action => action.kind === "damage")!.id

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch24.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string | null,
  onFieldCurrentHpFraction = 1) {
  const action = getCombatActionDefinition(actionId)!
  const fieldContext = { actionOwnerBuildId: primary.buildId, onFieldBuildId, onFieldCurrentHpFraction,
    ...(onFieldBuildId === null ? { actionOwnerFieldPresence: "unknown" as const } : {}) }
  const input = { action, primary, teammates, fieldContext, activeEffectIds: [],
    baseEnergyRecharge: 1, enemyCount: 1, gameData: db }
  const snapshots = resolveScenarioSourceStatMaps({ ...input, buffs: [] })
  return resolveCombatActionEffects({ ...input, ...snapshots })
}

describe("batch 24 reviewed preparation through the formal shared pipeline", () => {
  it("owns six cumulative ranks and exposes only the maintained metrics", () => {
    for (const [id, count] of [["Xiao", 2], ["Wanderer", 2], ["ShikanoinHeizou", 1]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const audit = auditCombatConstellations(coverage, coverage.constellations!)
      expect(audit.errors).toEqual([])
      expect(audit.pending).toEqual([])
      expect(coverage.metrics).toHaveLength(count)
    }
    expect(supportedCharacters.find(entry => entry.characterId === "Xiao")!.primaryActions
      .every(action => action.usesOnFieldHpFraction)).toBe(true)
  })

  it("prepares full Xiao A1 without losing the editable lower stages or ascension gate", () => {
    const xiao = build("Xiao", "BeginnersProtector")
    const base = evaluateScenario(scenario(xiao, plunge, [], { actionParameters: { "a1-bane-extra-stage-count": 0 } }), db)
    const full = evaluateScenario(scenario(xiao, plunge), db)
    expect(full.stats.actionParameters?.["a1-bane-extra-stage-count"]).toBe(4)
    expect(full.stats.damageBonus - base.stats.damageBonus).toBeCloseTo(0.2)
    expect(full.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Xiao", "auto", 12, 10)!)
    const locked = { ...xiao, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const a = evaluateScenario(scenario(locked, plunge), db)
    const b = evaluateScenario(scenario(locked, plunge, [], { actionParameters: { "a1-bane-extra-stage-count": 0 } }), db)
    expect(a.actionExpectedDamage).toBe(b.actionExpectedDamage)
  })

  it("distinguishes off-field Xiao ER from strict own-foreground low-HP defense", () => {
    const xiao = build("Xiao", "BeginnersProtector", 6)
    const ally = build("Barbara", "ApprenticesNotes")
    for (const [hp, expected] of [[0.499, 1], [0.5, 0], [1, 0]] as const) {
      const result = evaluateScenario(scenario(xiao, plunge, [ally], { onFieldCurrentHpFraction: hp }), db)
      expect(result.appliedEffects.find(effect => effect.id === xiaoC4)?.value ?? 0).toBe(expected)
      expect(result.appliedEffects.some(effect => effect.id === xiaoC2)).toBe(false)
    }
    const background = scoped(xiao, plunge, [ally], ally.buildId, 0.1)
    expect(background.appliedEffects.find(effect => effect.id === xiaoC2)?.value).toBe(0.25)
    expect(background.appliedEffects.some(effect => effect.id === xiaoC4)).toBe(false)
    for (const field of [null, xiao.buildId]) expect(scoped(xiao, plunge, [ally], field).appliedEffects
      .some(effect => effect.id === xiaoC2)).toBe(false)
    expect(scoped({ ...xiao, constellation: 1 }, plunge, [ally], ally.buildId).appliedEffects
      .some(effect => effect.id === xiaoC2)).toBe(false)
    expect(evaluateScenario(scenario({ ...xiao, constellation: 3 }, plunge, [], { onFieldCurrentHpFraction: 0.1 }), db)
      .appliedEffects.some(effect => effect.id === xiaoC4)).toBe(false)
    expect(evaluateScenario(scenario(ally, barbaraAction, [xiao], { onFieldCurrentHpFraction: 0.1 }), db)
      .appliedEffects.some(effect => effect.id === xiaoC2 || effect.id === xiaoC4)).toBe(false)
  })

  it("requires two enemies for the single C6 free E, without multiplying by enemy count", () => {
    const xiao = build("Xiao", "BeginnersProtector", 6)
    const missing = evaluateScenario(scenario(xiao, freeE), db)
    expect(missing.rotation.events).toHaveLength(0)
    expect(missing.actionExpectedDamage).toBe(0)
    const ready = evaluateScenario(scenario(xiao, freeE, [], { enemyCount: 2 }), db)
    expect(ready.rotation.events).toHaveLength(1)
    expect(ready.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Xiao", "skill", 0, 13)!)
    expect(evaluateScenario(scenario(xiao, freeE, [], { enemyCount: 4 }), db).actionExpectedDamage)
      .toBeCloseTo(ready.actionExpectedDamage)
    expect(() => evaluateScenario(scenario({ ...xiao, constellation: 5 }, freeE, [], { enemyCount: 2 }), db)).toThrow()
    const ally = build("Barbara", "ApprenticesNotes")
    expect(() => evaluateScenario(scenario(xiao, freeE, [ally], { enemyCount: 2, onFieldBuildId: ally.buildId }), db))
      .toThrow(/on.field|foreground|前台/i)
  })

  it("uses team elemental capability priority and never leaks absorption into raw E or ground attacks", () => {
    const wanderer = build("Wanderer", "ApprenticesNotes")
    const pyro = build("Bennett", "DullBlade")
    const hydro = build("Barbara", "ApprenticesNotes")
    const electro = build("Lisa", "ApprenticesNotes")
    const cryo = build("Qiqi", "DullBlade")
    for (const [party, expected] of [
      [[pyro, hydro, cryo], ["pyro", "hydro"]],
      [[hydro, electro, cryo], ["hydro", "electro"]],
      [[pyro, cryo], ["pyro", "cryo"]], [[cryo], ["cryo"]], [[], []]
    ] as const) {
      const result = evaluateScenario(scenario(wanderer, normal, [...party]), db)
      const absorbed = result.appliedEffects.filter(effect => effect.id.startsWith("wanderer.passive.jade_claimed_flower.absorption"))
      expect(absorbed.map(effect => effect.id.split(".").at(-1))).toEqual(expected)
      for (const effect of absorbed) expect(effect.value).toBe(effect.target === "attackPercent" ? 0.3 : effect.target === "critRate" ? 0.2 : 0)
    }
    for (const raw of ["wanderer.normal.auto.first_hit", "wanderer.skill.hanega_song_of_the_wind.initial_hit"]) {
      expect(evaluateScenario(scenario({ ...wanderer, constellation: 6 }, raw, [pyro, cryo]), db)
        .appliedEffects.some(effect => effect.id.includes("absorption") || effect.id === wandererC2)).toBe(false)
    }
    const locked = { ...wanderer, constellation: 4, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluateScenario(scenario(locked, normal, [pyro, cryo]), db).appliedEffects
      .some(effect => effect.id.includes("absorption"))).toBe(false)
    expect(scoped(wanderer, normal, [pyro, cryo], pyro.buildId).appliedEffects
      .some(effect => effect.id.includes("absorption"))).toBe(false)
    expect(scoped(wanderer, normal, [pyro, cryo], null).appliedEffects
      .some(effect => effect.id.includes("absorption"))).toBe(false)
  })

  it("keeps C4 optional and rejects duplicate, ineligible or multiple extra elements", () => {
    const wanderer = build("Wanderer", "ApprenticesNotes", 4)
    const pyro = build("Bennett", "DullBlade")
    const hydro = build("Barbara", "ApprenticesNotes")
    const defaults = evaluateScenario(scenario(wanderer, normal, [pyro, hydro]), db)
    expect(defaults.appliedEffects.some(effect => effect.id.startsWith("wanderer.constellation.4"))).toBe(false)
    const selected = evaluateScenario(scenario(wanderer, normal, [pyro, hydro], { activeEffectIds: [c4("cryo")] }), db)
    expect(selected.appliedEffects.find(effect => effect.id === c4("cryo"))?.value).toBe(0.2)
    const hydroOnly = evaluateScenario(scenario(wanderer, burst, [hydro]), db)
    const extraPyro = evaluateScenario(scenario(wanderer, burst, [hydro], { activeEffectIds: [c4("pyro")] }), db)
    expect(extraPyro.stats.effectiveAttack).toBeCloseTo(hydroOnly.stats.effectiveAttack * 1.3)
    const noDamage = evaluateScenario(scenario(wanderer, normal, [pyro, hydro], { activeEffectIds: [c4("electro")] }), db)
    expect(noDamage.actionExpectedDamage).toBeCloseTo(defaults.actionExpectedDamage)
    for (const ids of [[c4("pyro")], [c4("hydro")], [c4("cryo"), c4("electro")]]) {
      expect(() => evaluateScenario(scenario(wanderer, normal, [pyro, hydro], { activeEffectIds: ids }), db)).toThrow()
    }
    expect(() => evaluateScenario(scenario(wanderer, normal, [], { activeEffectIds: [c4("pyro")] }), db)).toThrow()
    expect(() => evaluateScenario(scenario({ ...wanderer, constellation: 3 }, normal, [hydro], {
      activeEffectIds: [c4("pyro")]
    }), db)).toThrow()
  })

  it("calculates five burst hits with C2 and cumulative Q levels, without borrowing C6 normal hits", () => {
    const pyro = build("Bennett", "DullBlade")
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) {
      const wanderer = build("Wanderer", "ApprenticesNotes", constellation)
      const result = evaluateScenario(scenario(wanderer, burst, [pyro]), db)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.rotation.events[0]!.hitCount).toBe(5)
      expect(result.stats.talentMultiplier).toBeCloseTo(db.getCharacterSkillParameter("Wanderer", "burst", 0,
        constellation >= 3 ? 13 : 10)!)
      expect(result.appliedEffects.find(effect => effect.id === wandererC2)?.value ?? 0).toBe(constellation >= 2 ? 2 : 0)
      expect(result.appliedEffects.find(effect => effect.id === "wanderer.passive.jade_claimed_flower.absorption.pyro")?.value).toBe(0.3)
      const na = evaluateScenario(scenario(wanderer, normal, [pyro]), db)
      expect(na.appliedEffects.some(effect => effect.id === wandererC2)).toBe(false)
      expect(na.rotation.events).toHaveLength(constellation === 6 ? 2 : 1)
    }
  })

  it("shares Heizou A4 only with other teammates while keeping full-stack C6 tied to the exact E", () => {
    const heizou = build("ShikanoinHeizou", "ApprenticesNotes", 6)
    const ally = build("Barbara", "ApprenticesNotes")
    const own = evaluateScenario(scenario(heizou, heizouE, [ally]), db)
    expect(own.appliedEffects.some(effect => effect.id === heizouA4)).toBe(false)
    const c6 = own.appliedEffects.filter(effect => effect.id.startsWith("shikanoin_heizou.constellation.6"))
    expect(c6.map(effect => effect.value)).toEqual([0.16, 0.32])
    expect(own.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling_terms",
      after: expect.closeTo(own.stats.effectiveAttack * [0, 1, 2].reduce((sum, index) =>
        sum + db.getCharacterSkillParameter("ShikanoinHeizou", "skill", index, 13)! * (index === 1 ? 4 : 1), 0)) })
    for (const field of [ally.buildId, heizou.buildId, null]) {
      expect(scoped(ally, barbaraAction, [heizou], field).appliedEffects.find(effect => effect.id === heizouA4)?.value).toBe(80)
    }
    expect(evaluateScenario(scenario(ally, barbaraAction, [heizou]), db).appliedEffects
      .find(effect => effect.id === heizouA4)?.value).toBe(80)
    const low = { ...heizou, level: 60, ascension: 3 }
    expect(evaluateScenario(scenario(ally, barbaraAction, [low]), db).appliedEffects.some(effect => effect.id === heizouA4)).toBe(false)
    expect(evaluateScenario(scenario(heizou, "shikanoin_heizou.skill.heartstopper_strike.tap"), db).appliedEffects
      .some(effect => effect.id.startsWith("shikanoin_heizou.constellation.6"))).toBe(false)
  })
})
