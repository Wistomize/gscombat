import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const pressure = "freminet.skill.pressurized_floe.level_4.physical_damage"
const upward = "freminet.skill.pressurized_floe.upward_attack"
const normal = "freminet.normal.auto.first_hit"
const c1 = "freminet.constellation.1.dream_of_the_sea_and_foam.pressurized_floe.level_4.crit_rate"
const c4 = "freminet.constellation.4.dance_of_the_snowy_moon_and_flute.reaction.full_stacks.attack_percent"
const c6 = "freminet.constellation.6.moment_of_waking_and_resolve.reaction.full_stacks.crit_damage"
const a4 = "freminet.passive.parallel_condensers.shatter.pressurized_floe.damage_bonus"
const qCasts = "freminet.burst.shadowhunters_ambush.skill-cast"
const qReset = "freminet.burst.shadowhunters_ambush.skill_reset"

function build(characterId = "Freminet", weaponId = "WasterGreatsword", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch18.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId = pressure, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], onFieldBuildId: string) {
  return resolveCombatActionEffects({ action: getCombatActionDefinition(actionId)!, primary, teammates,
    activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })
}

describe("batch 18 Freminet reaction preparation and foreground Pers Time opportunities", () => {
  it("owns all six ranks and keeps C1 hit-only, cumulative normal/E levels and the unmultiplied pressure coefficient", () => {
    const coverage = getCharacterCombatCoverage("Freminet")!
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect((coverage.metrics ?? []).map(metric => metric.id)).toEqual([pressure])
    expect(coverage.actionEffects?.find(effect => effect.id === c1)).toMatchObject({ critRateScope: "hit" })
    for (const constellation of [0, 1, 3, 5, 6]) {
      const primary = build("Freminet", "WasterGreatsword", constellation)
      for (const [id, group, index] of [[normal, "auto", 0], [upward, "skill", 0], [pressure, "skill", 10]] as const) {
        const result = evaluateScenario(scenario(primary, id), db)
        const level = group === "auto" ? (constellation >= 3 ? 13 : 10) : (constellation >= 5 ? 13 : 10)
        const step = result.rotation.events[0]!.trace.find(entry => entry.kind === "scaling")
        expect(result.rotation.events).toHaveLength(1)
        expect(step).toMatchObject({ kind: "scaling",
          coefficient: db.getCharacterSkillParameter("Freminet", group, index, level) })
        expect(result.appliedEffects.filter(effect => effect.id === c1)).toEqual(id === pressure && constellation >= 1
          ? [expect.objectContaining({ target: "critRate", value: 0.15 })] : [])
      }
    }
  })

  it("prepares cumulative C4/C6 only from his Cryo with Hydro/Electro teammates and deduplicates legacy C6 selection", () => {
    const primary = build("Freminet", "WasterGreatsword", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    const electro = build("Lisa", "ApprenticesNotes")
    const pyro = build("Diluc")
    const dendro = build("Collei", "HuntersBow")
    for (const [teammates, eligible] of [[[hydro], true], [[electro], true], [[], false], [[pyro], false],
      [[pyro, dendro], false]] as const) {
      const result = evaluateScenario(scenario(primary, pressure, [...teammates]), db)
      expect(result.appliedEffects.filter(effect => effect.id === c4)).toEqual(eligible
        ? [expect.objectContaining({ target: "attackPercent", value: 0.18 })] : [])
      expect(result.appliedEffects.filter(effect => effect.id === c6)).toEqual(eligible
        ? [expect.objectContaining({ target: "critDamage", value: 0.36 })] : [])
    }
    for (const constellation of [3, 4, 5]) {
      const result = evaluateScenario(scenario({ ...primary, constellation }, pressure, [hydro]), db)
      expect(result.appliedEffects.some(effect => effect.id === c4)).toBe(constellation >= 4)
      expect(result.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    }
    const baseline = evaluateScenario(scenario(primary, pressure, [hydro]), db)
    const legacy = evaluateScenario(scenario(primary, pressure, [hydro], { activeEffectIds: [c6] }), db)
    expect(legacy.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
    expect(legacy.appliedEffects.filter(effect => effect.id === c6)).toHaveLength(1)
    for (const teammates of [[], [pyro]]) {
      const ineligible = evaluateScenario(scenario(primary, pressure, teammates, { activeEffectIds: [c6] }), db)
      expect(ineligible.appliedEffects.some(effect => effect.id === c6)).toBe(false)
    }
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(pressure)!, "claymore")
    expect(options.some(option => [c1, c4, c6, a4].includes(option.id))).toBe(false)
  })

  it("retains prepared reaction stacks on the source after exit without sharing his attack or critical stats", () => {
    const source = build("Freminet", "WasterGreatsword", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    const recipient = build("Kaeya", "DullBlade")
    for (const foreground of [source.buildId, recipient.buildId]) {
      const own = scoped(source, pressure, [hydro, recipient], foreground)
      expect(own.appliedEffects.filter(effect => effect.id === c4))
        .toEqual([expect.objectContaining({ value: 0.18 })])
      expect(own.appliedEffects.filter(effect => effect.id === c6))
        .toEqual([expect.objectContaining({ value: 0.36 })])
      const ally = scoped(recipient, "kaeya.normal.auto.first_hit", [source, hydro], foreground)
      expect(ally.appliedEffects.some(effect => [c1, c4, c6, a4].includes(effect.id))).toBe(false)
    }
    const result = evaluateScenario(scenario(recipient, "kaeya.normal.auto.first_hit", [source, hydro]), db)
    expect(result.appliedEffects.some(effect => [c1, c4, c6, a4].includes(effect.id))).toBe(false)
  })

  it("prepares A4 from prior Shatter with Hydro, independently of current Frozen and only for ascended pressure damage", () => {
    const primary = build("Freminet", "WasterGreatsword", 6)
    const hydro = build("Barbara", "ApprenticesNotes")
    for (const targetFrozen of [false, true]) {
      for (const id of [pressure, upward, normal]) {
        const result = evaluateScenario(scenario(primary, id, [hydro], { targetFrozen }), db)
        expect(result.appliedEffects.filter(effect => effect.id === a4)).toEqual(id === pressure
          ? [expect.objectContaining({ target: "damageBonus", value: 0.4 })] : [])
      }
    }
    const noHydro = evaluateScenario(scenario(primary, pressure, [build("Lisa", "ApprenticesNotes")], { targetFrozen: true }), db)
    expect(noHydro.appliedEffects.some(effect => effect.id === a4)).toBe(false)
    const young = { ...primary, level: 60, ascension: 3, talents: { normal: 6, skill: 6, burst: 6 } }
    expect(evaluateScenario(scenario(young, pressure, [hydro]), db).appliedEffects.some(effect => effect.id === a4)).toBe(false)
    expect(evaluateScenario(scenario({ ...primary, constellation: 0 }, pressure, [hydro]), db).appliedEffects)
      .toContainEqual(expect.objectContaining({ id: a4, value: 0.4 }))
  })

  it("limits the Q cooldown and single reset to the true foreground, without borrowing A1's lower-pressure reduction", () => {
    const other = build("Barbara", "ApprenticesNotes")
    for (const ascension of [0, 6]) {
      const source = { ...build("Freminet", "WasterGreatsword", 6), ascension,
        level: ascension === 0 ? 20 : 90, talents: { normal: 1, skill: 1, burst: 1 } }
      for (const onFieldBuildId of [source.buildId, other.buildId, null]) {
        const input = { builds: [source, other], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
          activeEffectIds: [], gameData: db, fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId,
            ...(onFieldBuildId === null ? { actionOwnerFieldPresence: "unknown" as const } : {}) } }
        const foreground = onFieldBuildId === source.buildId
        const profiles = findCapabilityProviders({ ...input,
          requirement: { kind: "skill_cast", provider: "source", recipient: "source" } })
        const q = profiles.find(entry => entry.capability.id === qCasts)
        expect(q !== undefined).toBe(foreground)
        if (q) {
          const profile = q.capability.skillCast!
          expect(db.getCharacterSkillParameter("Freminet", "skill", profile.cooldownParameterIndex, 1)!
            * profile.cooldownMultiplier!).toBeCloseTo(3)
        }
        const reset = findCapabilityProviders({ ...input,
          requirement: { kind: "skill_reset", provider: "source", recipient: "source" } })
        expect(reset.map(entry => entry.capability.id)).toEqual(foreground ? [qReset] : [])
        const hasExactly = (count: number) => findCapabilityProviders({ ...input,
          requirement: { kind: "skill_cast", provider: "source", recipient: "source",
            opportunityWindow: { seconds: 10, measure: "casts", minimum: count, maximum: count } } }).length > 0
        expect(hasExactly(foreground ? 5 : 1)).toBe(true)
        expect(hasExactly(foreground ? 6 : 2)).toBe(false)
      }
    }
  })
})
