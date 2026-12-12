import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const huTaoArrow = "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack"
const huTaoA1 = "hu_tao.passive.flutter_by.after_paramita_papilio.party_crit_rate"
const huTaoC4 = "hu_tao.constellation.4.garden_of_eternal_rest.blood_blossom_defeated.party_crit_rate"
const yoimiyaArrow = "yoimiya.normal.niwabi_fire_dance.fifth_hit"
const yoimiyaC6 = "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction"
const yoimiyaA1 = "yoimiya.passive.tricks_of_the_trouble_maker.full_stacks.pyro_damage_bonus"
const yoimiyaA4 = "yoimiya.passive.summernights_dawn.full_stacks.party_attack_percent"
const yoimiyaC2 = "yoimiya.constellation.2.a_procession_of_jewels.pyro_critical_hit.pyro_damage_bonus"
const lyneyArrow = "lyney.normal.card_force_translocation.second_charge.prop_arrow"
const lyneyC6 = "lyney.constellation.6.guarded_smile.pyrotechnic_strike.reprised"
const lyneyC2 = "lyney.constellation.2.conclusive_ovation.full_stacks.crit_damage"
const lyneyC4 = "lyney.constellation.4.well_versed_well_rehearsed.pyro_charged_attack.pyro_resistance_reduction"
const lyneyA4Prefix = "lyney.passive.conclusive_ovation."

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch16.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

function scoped(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[],
  onFieldBuildId: string | null, activeEffectIds: string[] = []) {
  const action = getCombatActionDefinition(actionId)!
  const fieldContext = { actionOwnerBuildId: primary.buildId, onFieldBuildId }
  const maps = resolveScenarioSourceStatMaps({ action, primary, teammates, activeEffectIds,
    buffs: [], enemyCount: 1, gameData: db, fieldContext })
  const effects = resolveCombatActionEffects({ action, primary, teammates, activeEffectIds,
    baseEnergyRecharge: 1, enemyCount: 1, gameData: db, fieldContext, ...maps })
  return { maps, effects }
}

describe("batch 16 cumulative ownership, prepared windows and real field scope", () => {
  it("owns six ranks without adding excluded damage and preserves explicit missing cooldown coverage", () => {
    for (const [id, count] of [["HuTao", 2], ["Yoimiya", 3], ["Lyney", 3]] as const) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
      expect(coverage.metrics).toHaveLength(count)
    }
    expect(getCharacterCombatCoverage("HuTao")!.constellations![1]!.clauses.every(c => c.status === "out_of_scope")).toBe(true)
    expect(getCharacterCombatCoverage("Lyney")!.constellations![0]!.clauses[0]!.status).toBe("out_of_scope")
    expect(getCharacterCombatCoverage("Yoimiya")!.constellations![3]!.clauses[0]!.status).toBe("unimplemented")
  })

  it("uses Hu Tao's charged row in all reaction alternatives and cumulatively upgrades the HP conversion", () => {
    const huTao = build("HuTao", "BeginnersProtector")
    for (const [normal, multiplier] of [[1, 1.3596], [10, 2.42565]] as const) {
      for (const suffix of ["no_reaction", "hydro_aura_vaporize", "cryo_aura_melt"]) {
        const result = evaluateScenario(scenario({ ...huTao, talents: { ...huTao.talents, normal } }, `${huTaoArrow}.${suffix}`), db)
        expect(result.stats.talentMultiplier).toBeCloseTo(multiplier!)
        expect(result.stats.damageBonus).toBeCloseTo(0.33)
        expect(result.rotation.events).toHaveLength(1)
      }
    }
    const c2 = evaluateScenario(scenario({ ...huTao, constellation: 2 }, `${huTaoArrow}.no_reaction`), db)
    const c3 = evaluateScenario(scenario({ ...huTao, constellation: 3 }, `${huTaoArrow}.no_reaction`), db)
    const c6 = evaluateScenario(scenario({ ...huTao, constellation: 6 }, `${huTaoArrow}.no_reaction`), db)
    expect(c3.stats.effectiveAttack).toBeGreaterThan(c2.stats.effectiveAttack)
    expect(c6.actionExpectedDamage).toBeCloseTo(c3.actionExpectedDamage)
  })

  it("shares Hu Tao A1 only after actual exit, to foreground and background allies but never herself", () => {
    const huTao = build("HuTao", "BeginnersProtector", 6)
    const kaeya = build("Kaeya", "DullBlade")
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const onField of [kaeya.buildId, lisa.buildId, huTao.buildId, null]) {
      const { effects } = scoped(kaeya, "kaeya.skill.frostgnaw", [huTao, lisa], onField)
      const bonus = onField && onField !== huTao.buildId ? 0.12 : 0
      for (const recipient of [kaeya, lisa]) {
        const others = [huTao, kaeya, lisa].filter(member => member.buildId !== recipient.buildId)
        const actionId = getCharacterCombatCoverage(recipient.characterId)!.actions[0]!.id
        expect(scoped(recipient, actionId, others, onField).effects.appliedEffects.filter(effect => effect.id === huTaoA1))
          .toEqual(bonus > 0 ? [expect.objectContaining({ value: 0.12 })] : [])
      }
      expect(scoped(huTao, `${huTaoArrow}.no_reaction`, [kaeya, lisa], onField).effects.appliedEffects
        .some(effect => effect.id === huTaoA1)).toBe(false)
      expect(effects.appliedEffects.some(effect => effect.id === huTaoA1)).toBe(bonus > 0)
    }
    const selected = scoped(kaeya, "kaeya.skill.frostgnaw", [huTao], kaeya.buildId, [huTaoC4])
    expect(selected.effects.critRate).toBeCloseTo(0.24)
    // Panel CR snapshots are demand-driven: Rosaria is the actual panel-share consumer.
    const rosaria = build("Rosaria", "BeginnersProtector")
    for (const onField of [kaeya.buildId, huTao.buildId, null]) {
      const result = scoped(kaeya, "kaeya.skill.frostgnaw", [huTao, rosaria], onField)
      expect(result.maps.sourcePanelCritRateByBuildId.get(rosaria.buildId))
        .toBeCloseTo(resolveCoreCombatStats(rosaria, db).critRate + (onField === kaeya.buildId ? 0.12 : 0))
    }
    const young = { ...huTao, level: 20, ascension: 0 }
    expect(scoped(kaeya, "kaeya.skill.frostgnaw", [young], kaeya.buildId).effects.appliedEffects
      .some(effect => effect.id === huTaoA1)).toBe(false)
  })

  it("prepares Yoimiya self fire bonuses without giving her the party ATK snapshot", () => {
    for (const constellation of [0, 1, 2, 6]) {
      const yoimiya = build("Yoimiya", "HuntersBow", constellation)
      const result = evaluateScenario(scenario(yoimiya, `${yoimiyaArrow}.no_reaction`), db)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: yoimiyaA1, value: 0.2 }))
      expect(result.appliedEffects.some(effect => effect.id === yoimiyaC2)).toBe(constellation >= 2)
      expect(result.appliedEffects.some(effect => effect.id === yoimiyaA4)).toBe(false)
      expect(result.stats.damageBonus).toBeCloseTo(constellation >= 2 ? 0.45 : 0.2)
      expect(evaluateScenario(scenario(yoimiya, `${yoimiyaArrow}.no_reaction`, [], [yoimiyaC2]), db).actionExpectedDamage)
        .toBeCloseTo(result.actionExpectedDamage)
      const physical = evaluateScenario(scenario(yoimiya, "yoimiya.normal.auto.first_hit"), db)
      expect(physical.appliedEffects.some(effect => [yoimiyaA1, yoimiyaC2].includes(effect.id))).toBe(false)
    }
  })

  it("keeps Yoimiya C2 available in background and snapshots A4 ATK for every other ally", () => {
    const yoimiya = build("Yoimiya", "HuntersBow", 2)
    const kaeya = build("Kaeya", "DullBlade")
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const onField of [yoimiya.buildId, kaeya.buildId, null]) {
      const { maps, effects } = scoped(yoimiya, "yoimiya.burst.ryukin_saxifrage.initial_arrow", [kaeya, lisa], onField)
      expect(effects.appliedEffects).toContainEqual(expect.objectContaining({ id: yoimiyaC2, value: 0.25 }))
      for (const recipient of [kaeya, lisa]) {
        const base = resolveCoreCombatStats(recipient, db)
        expect(maps.sourceFinalAttackByBuildId.get(recipient.buildId)).toBeCloseTo(base.attack + base.baseAttack * 0.2)
      }
      expect(maps.sourceFinalAttackByBuildId.get(yoimiya.buildId)).toBeCloseTo(resolveCoreCombatStats(yoimiya, db).attack)
    }
    const young = { ...yoimiya, level: 20, ascension: 0 }
    expect(scoped(young, `${yoimiyaArrow}.no_reaction`, [kaeya], young.buildId).effects.appliedEffects
      .some(effect => effect.id === yoimiyaA1)).toBe(false)
    expect(scoped(kaeya, "kaeya.skill.frostgnaw", [young], kaeya.buildId).effects.appliedEffects
      .some(effect => effect.id === yoimiyaA4)).toBe(false)
  })

  it("clears Lyney C2 off field while preserving the prepared enemy resistance debuff", () => {
    const lyney = build("Lyney", "HuntersBow", 6)
    const kaeya = build("Kaeya", "DullBlade")
    for (const onField of [lyney.buildId, kaeya.buildId, null]) {
      const { effects } = scoped(lyney, `${lyneyArrow}.no_reaction`, [kaeya], onField, [lyneyC2, lyneyC4])
      expect(effects.appliedEffects.filter(effect => effect.id === lyneyC2))
        .toEqual(onField === lyney.buildId ? [expect.objectContaining({ value: 0.6 })] : [])
      expect(effects.appliedEffects.filter(effect => effect.id === lyneyC4)).toEqual([expect.objectContaining({ value: 0.2 })])
    }
    const huTao = build("HuTao", "BeginnersProtector")
    const ally = scoped(huTao, `${huTaoArrow}.no_reaction`, [lyney, kaeya], kaeya.buildId)
    expect(ally.effects.appliedEffects).toContainEqual(expect.objectContaining({ id: lyneyC4, value: 0.2 }))
    expect(ally.effects.appliedEffects.some(effect => effect.id === lyneyC2 || effect.id.startsWith(lyneyA4Prefix))).toBe(false)
  })

  it("applies Lyney fire-aura A4 to no-reaction arrows, never Vaporize or Melt, with ascension and party caps", () => {
    const lyney = build("Lyney", "HuntersBow", 6)
    const pyro = [build("Amber", "HuntersBow"), build("Diluc", "WasterGreatsword"), build("Xiangling", "BeginnersProtector")]
    for (const count of [0, 1, 2, 3]) {
      for (const id of [`${lyneyArrow}.no_reaction`, lyneyC6, `${lyneyArrow}.hydro_aura_vaporize`, `${lyneyArrow}.cryo_aura_melt`]) {
        const result = evaluateScenario(scenario(lyney, id, pyro.slice(0, count)), db)
        const bonus = result.appliedEffects.filter(e => e.id.startsWith(lyneyA4Prefix)).reduce((sum, e) => sum + e.value, 0)
        expect(bonus).toBeCloseTo(id === lyneyC6 || id.endsWith("no_reaction") ? 0.6 + Math.min(count, 2) * 0.2 : 0)
      }
    }
    const young = evaluateScenario(scenario({ ...lyney, level: 60, ascension: 3 }, `${lyneyArrow}.no_reaction`, pyro), db)
    expect(young.appliedEffects.some(e => e.id.startsWith(lyneyA4Prefix))).toBe(false)
  })

  it("retains independent C6 formulas, cumulative talent levels and minimum-rank rejection", () => {
    const yoimiya = build("Yoimiya", "HuntersBow", 6)
    const fifth = evaluateScenario(scenario(yoimiya, `${yoimiyaArrow}.no_reaction`), db)
    const extra = evaluateScenario(scenario(yoimiya, yoimiyaC6), db)
    expect(extra.actionExpectedDamage).toBeCloseTo(fifth.actionExpectedDamage * 0.3)
    const lyney = build("Lyney", "HuntersBow", 6)
    const reprised = evaluateScenario(scenario(lyney, lyneyC6), db)
    expect(reprised.rotation.events).toHaveLength(1)
    expect(reprised.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ kind: "scaling", coefficient: 4.505 * 0.8 }))
    for (const [owner, id] of [[yoimiya, yoimiyaC6], [lyney, lyneyC6]] as const) {
      expect(() => evaluateScenario(scenario({ ...owner, constellation: 5 }, id), db)).toThrow("requires source constellation 6")
    }
  })
})
