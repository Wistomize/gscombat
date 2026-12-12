import {
  auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition, getCombatActionEffectDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `support-field.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[],
  activeEffectIds: string[] = [], onFieldBuildId?: string): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { enemyCount: 1, equipmentEffectMode: "maximum_reachable", activeEffectIds,
      ...(onFieldBuildId ? { onFieldBuildId } : {}) } }
}

const c1Defense = "albedo.constellation.1.flower_of_eden.defense_percent"
const c4Plunge = "albedo.constellation.4.descent_of_divinity.plunge_damage_bonus"
const c4Impact = "albedo.constellation.4.descent_of_divinity.quicksilver_plunge_impact_damage_bonus"
const c6Damage = "albedo.constellation.6.dust_of_purification.solar_isotoma.protected_active_character.damage_bonus"
const transientBlossom = "albedo.skill.transient_blossom"
const albedoBurst = "albedo.burst.rite_of_progeniture_tectonic_tide.initial_hit"
const albedoC2Base = "albedo.constellation.2.fatal_reckoning.burst_initial.base_damage"
const dionaSwirl = "diona.constellation.6.cat_tail_closing_time.stellar_swirl_damage_bonus"
const fischlPrefix = "fischl.locked_passive.nocturnal_world_fantasia."
const fischlBase = [`${fischlPrefix}after_overload.attack_percent`, `${fischlPrefix}after_electro_charged.elemental_mastery`]
const fischlExtra = [`${fischlPrefix}c6.after_overload.extra_attack_percent`, `${fischlPrefix}c6.after_electro_charged.extra_elemental_mastery`]

describe("reviewed support constellations share the actual foreground context", () => {
  it("shares Albedo A4's single ascension-gated EM effect with himself, teammates and the support metric", () => {
    const front = build("Diluc", "WasterGreatsword")
    const effectId = "albedo.passive.homuncular_nature.elemental_mastery_buff"
    for (const [constellation, ascension] of [[0, 3], [0, 6], [2, 6], [6, 6]] as const) {
      const source = { ...build("Albedo", "DullBlade", constellation), ascension,
        level: ascension === 3 ? 60 : 90,
        talents: { normal: ascension === 3 ? 4 : 10, skill: ascension === 3 ? 4 : 10, burst: ascension === 3 ? 4 : 10 } }
      const expected = ascension >= 4 ? 125 : 0
      for (const recipient of [source, front]) {
        for (const onFieldBuildId of [source.buildId, front.buildId, undefined]) {
          const support = evaluateCombatMetric({ build: source, metricId: effectId, gameData: db,
            context: { teammates: [front], recipient: { buildId: recipient.buildId },
              ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) } })
          expect(support.value).toBe(expected)
        }
        const damage = evaluateScenario(recipient.buildId === source.buildId
          ? scenario(source, transientBlossom, [front], [], front.buildId)
          : scenario(front, "diluc.skill.searing_onslaught.first_hit", [source]), db)
        const effects = damage.appliedEffects.filter(effect => effect.id === effectId)
        expect(effects).toHaveLength(expected ? 1 : 0)
        expect(effects.reduce((total, effect) => total + effect.value, 0)).toBe(expected)
      }
    }
  })

  it("limits Albedo and Sucrose's Hexerei bonuses to normal/charged/plunge/E/Q damage, not independent procs", () => {
    const klee = build("Klee", "ApprenticesNotes", 6)
    const xiao = build("Xiao", "BeginnersProtector")
    const venti = build("Venti", "HuntersBow")
    for (const [source, effectIds] of [
      [build("Albedo", "DullBlade", 6), ["albedo.locked_passive.white_radiance_book.solar_isotoma.party_damage_bonus",
        "albedo.locked_passive.white_radiance_book.quicksilver.hexerei_damage_bonus"]],
      [build("Sucrose", "ApprenticesNotes", 6), ["sucrose.locked_passive.seven_cycle_theory.small_spirit.party_damage_bonus",
        "sucrose.locked_passive.seven_cycle_theory.large_spirit.hexerei_damage_bonus"]]
    ] as const) {
      const independent = evaluateScenario(scenario(klee, "klee.constellation.4.sparkly_explosion", [source]), db)
      expect(independent.appliedEffects.filter(effect => effectIds.some(id => id === effect.id))).toEqual([])
      for (const action of ["klee.normal.auto.first_hit", "klee.normal.charged_attack.single_hit",
        "klee.skill.jumpy_dumpty.single_bounce"]) {
        const result = evaluateScenario(scenario(klee, action, [source]), db)
        expect(result.appliedEffects.filter(effect => effectIds.some(id => id === effect.id))).toHaveLength(2)
      }
      const burst = evaluateScenario(scenario(venti, "venti.burst.winds_grand_ode.stormeye.single_tick",
        [source, klee], [], klee.buildId), db)
      expect(burst.appliedEffects.filter(effect => effectIds.some(id => id === effect.id))).toHaveLength(2)
      const plunge = evaluateScenario(scenario(xiao, "xiao.burst.bane_of_all_evil.high_plunge", [source, klee]), db)
      expect(plunge.appliedEffects.filter(effect => effectIds.some(id => id === effect.id)).map(effect => effect.id))
        .toEqual([effectIds[0]])
      const noHexerei = evaluateScenario(scenario(xiao, "xiao.burst.bane_of_all_evil.high_plunge", [source]), db)
      expect(noHexerei.appliedEffects.filter(effect => effectIds.some(id => id === effect.id))).toEqual([])
    }
  })

  it("adds Albedo C2 full foreground counters to the existing Q base only, using cumulative final DEF", () => {
    const source = build("Albedo", "DullBlade", 1)
    const front = build("Diluc", "WasterGreatsword")
    const baseline = evaluateScenario(scenario(source, albedoBurst, [front]), db)
    const baseCoefficient = db.getCharacterSkillParameter("Albedo", "burst", 0, 10)!
    for (const constellation of [0, 1, 2, 3, 5, 6]) {
      const primary = { ...source, constellation }
      const result = evaluateScenario(scenario(primary, albedoBurst, [front]), db)
      const addition = result.appliedEffects.find(effect => effect.id === albedoC2Base)
      expect(Boolean(addition)).toBe(constellation >= 2)
      if (constellation >= 2) {
        const defenseFlat = result.stats.effectiveDefense * 1.2
        expect(addition!.value).toBeCloseTo(defenseFlat)
        expect(addition!.target).toBe("baseDamageFlat")
        const coefficient = db.getCharacterSkillParameter("Albedo", "burst", 0, constellation >= 5 ? 13 : 10)!
        expect(result.actionExpectedDamage / baseline.actionExpectedDamage).toBeCloseTo(
          (result.stats.effectiveAttack * coefficient + defenseFlat) /
          (baseline.stats.effectiveAttack * baseCoefficient))
      }
      const blossom = evaluateScenario(scenario(primary, transientBlossom, [front], [], front.buildId), db)
      expect(blossom.appliedEffects.some(effect => effect.id === albedoC2Base)).toBe(false)
      const skill = evaluateScenario(scenario(primary, "albedo.skill.abiogenesis_solar_isotoma.initial_hit", [front]), db)
      expect(skill.appliedEffects.some(effect => effect.id === albedoC2Base)).toBe(false)
    }
    const c6 = { ...source, constellation: 6 }
    const gorou = build("Gorou", "HuntersBow")
    const sharedDefense = evaluateScenario(scenario(c6, albedoBurst, [gorou],
      ["gorou.skill.field.defense_buff"], c6.buildId), db)
    expect(sharedDefense.appliedEffects.find(effect => effect.id === albedoC2Base)!.value)
      .toBeCloseTo(sharedDefense.stats.effectiveDefense * 1.2)
    for (const onFieldBuildId of [front.buildId, null]) {
      const resolved = resolveCombatActionEffects({ action: getCombatActionDefinition(albedoBurst)!,
        primary: c6, primaryElement: "geo", teammates: [front], activeEffectIds: [],
        baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
        fieldContext: { actionOwnerBuildId: c6.buildId, onFieldBuildId } })
      expect(resolved.appliedEffects.some(effect => effect.id === albedoC2Base)).toBe(false)
    }
    const teammate = evaluateScenario(scenario(front, "diluc.skill.searing_onslaught.first_hit", [c6]), db)
    expect(teammate.appliedEffects.some(effect => effect.id === albedoC2Base)).toBe(false)
    const coverage = getCharacterCombatDefinition("Albedo")!
    expect(coverage.metrics?.filter(metric => metric.kind === "damage").map(metric => metric.id)).toEqual([transientBlossom])
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(audit.errors).toEqual([])
    expect(audit.pending.map(clause => clause.clauseId)).toEqual([
      "albedo.c2.fatal-reckoning.fatal-blossoms", "albedo.c2.off-field.fatal-blossoms", "albedo.c6.quicksilver.fatal-blossoms"
    ])
  })

  it("retains Albedo C1 DEF off-field, accumulates C3, and never grants his own background blossom C6", () => {
    const front = build("Diluc", "WasterGreatsword")
    const source = build("Albedo", "DullBlade")
    const baseline = evaluateScenario(scenario(source, transientBlossom, [front]), db)
    const baseDefense = resolveCoreCombatStats(source, db).defense
    expect(getCombatActionDefinition(transientBlossom)?.fieldPresence).toBe("off_field")
    for (const constellation of [1, 3, 6]) {
      const current = { ...source, constellation }
      for (const onFieldBuildId of [undefined, front.buildId]) {
        const result = evaluateScenario(scenario(current, transientBlossom, [front],
          constellation === 6 ? [c6Damage] : [], onFieldBuildId), db)
        expect(result.stats.effectiveDefense - baseline.stats.effectiveDefense).toBeCloseTo(baseDefense * 0.5)
        expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: c1Defense, value: 0.5 }))
        expect(result.appliedEffects.some((effect) => effect.id === c6Damage)).toBe(false)
        const multiplier = constellation >= 3
          ? db.getCharacterSkillParameter("Albedo", "skill", 1, 13)! / db.getCharacterSkillParameter("Albedo", "skill", 1, 10)!
          : 1
        expect(result.actionExpectedDamage / baseline.actionExpectedDamage).toBeCloseTo(1.5 * multiplier)
      }
    }
    const teammate = evaluateScenario(scenario(front, "diluc.skill.searing_onslaught.first_hit",
      [{ ...source, constellation: 6 }], [c6Damage]), db)
    expect(teammate.appliedEffects).toContainEqual(expect.objectContaining({ id: c6Damage, value: 0.17 }))
    expect(teammate.appliedEffects.some((effect) => effect.id === c1Defense)).toBe(false)
    const fischl = build("Fischl", "HuntersBow")
    const converted = [0, 1, 6].map((constellation) => evaluateScenario(scenario(front,
      "diluc.skill.searing_onslaught.first_hit", [{ ...source, constellation }, fischl]), db)
      .appliedEffects.find((effect) => effect.id === "albedo.locked_passive.white_radiance_book.solar_isotoma.party_damage_bonus")!.value)
    expect(converted[1]! - converted[0]!).toBeCloseTo(baseDefense * 0.5 * 0.00004)
    expect(converted[2]).toBeCloseTo(converted[1]!)
    const withGorou = evaluateScenario(scenario(front, "diluc.skill.searing_onslaught.first_hit",
      [{ ...source, constellation: 6 }, fischl, build("Gorou", "HuntersBow")],
      ["gorou.skill.field.defense_buff"], front.buildId), db)
    const convertedWithGorou = withGorou.appliedEffects.find((effect) =>
      effect.id === "albedo.locked_passive.white_radiance_book.solar_isotoma.party_damage_bonus")!.value
    // The source snapshot receives Gorou's team DEF%, never the flat DEF owned by the actual foreground recipient.
    expect(withGorou.appliedEffects.some((effect) => effect.id === "gorou.skill.field.defense_buff")).toBe(true)
    expect(convertedWithGorou - converted[2]!).toBeCloseTo(baseDefense * 0.25 * 0.00004)
  })

  it("prepares Albedo plunge automatically and adds Quicksilver only to qualified landing impacts", () => {
    const xiao = build("Xiao", "BeginnersProtector")
    const albedo = build("Albedo", "DullBlade", 4)
    const fischl = build("Fischl", "HuntersBow")
    const actionId = "xiao.burst.bane_of_all_evil.high_plunge"
    for (const hexerei of [false, true]) {
      const teammates = hexerei ? [albedo, fischl] : [albedo]
      const result = evaluateScenario(scenario(xiao, actionId, teammates), db)
      const additions = result.appliedEffects.filter((effect) => [c4Plunge, c4Impact].includes(effect.id))
      expect(additions.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(hexerei ? 0.6 : 0.3)
      const explicitlySelected = evaluateScenario(scenario(xiao, actionId, teammates, [c4Plunge]), db)
      expect(explicitlySelected.actionExpectedDamage).toBe(result.actionExpectedDamage)
    }
    expect(getCombatActionEffectDefinition(c4Impact)?.targetFilter?.plungeImpactOnly).toBe(true)
    const nonPlunge = evaluateScenario(scenario(xiao, "xiao.skill.lemniscatic_wind_cycling", [albedo, fischl]), db)
    expect(nonPlunge.appliedEffects.some((effect) => [c4Plunge, c4Impact].includes(effect.id))).toBe(false)
  })

  it("grants Diona's stellar buff to only the foreground contributor, not all four weighted participants", () => {
    const mizuki = build("YumemizukiMizuki", "ApprenticesNotes", 6)
    const teammates = [build("Odette", "DullBlade", 6), build("Faruzan", "HuntersBow"), build("Diona", "HuntersBow", 6)]
    const result = evaluateScenario(scenario(mizuki,
      "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl", teammates, [dionaSwirl]), db)
    const aggregate = result.rotation.events[0]!.trace.find((step) => step.kind === "stellar_swirl_participant_aggregation")
    if (aggregate?.kind !== "stellar_swirl_participant_aggregation") throw new Error("Missing four-member reaction trace")
    expect(aggregate.participants).toHaveLength(4)
    for (const participant of aggregate.participants) {
      expect(participant.appliedEffectIds.includes(dionaSwirl)).toBe(participant.participantId === mizuki.buildId)
    }
    const background = evaluateScenario(scenario(teammates[0]!,
      "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_swirl",
      [mizuki, ...teammates.slice(1)], [dionaSwirl], mizuki.buildId), db)
    expect(background.appliedEffects.some((effect) => effect.id === dionaSwirl)).toBe(false)
  })

  it("requires both the actual foreground and Diona's matching Radiance branch", () => {
    const owner = build("Odette", "DullBlade", 6)
    const diona = build("Diona", "HuntersBow", 6)
    const mizuki = build("YumemizukiMizuki", "ApprenticesNotes")
    const fischl = build("Fischl", "HuntersBow")
    const ids = ["superconduct_damage_bonus", "cryo_swirl_damage_bonus", "stellar_superconduct_damage_bonus", "stellar_swirl_damage_bonus"]
      .map((suffix) => `diona.constellation.6.cat_tail_closing_time.${suffix}`)
    const cases = [
      { teammates: [diona], expected: [] },
      { teammates: [diona, fischl], expected: [ids[0], ids[2]] },
      { teammates: [diona, mizuki], expected: [ids[1], ids[3]] },
      { teammates: [diona, fischl, mizuki], expected: [ids[0], ids[2]] }
    ]
    // Explicit event families do not prove the source's team can prepare either Radiance branch.
    for (const current of cases) {
      for (const onFieldBuildId of [owner.buildId, diona.buildId, null]) {
        const action = getCombatActionDefinition(onFieldBuildId === owner.buildId
          ? "odette.skill.adagio_coda_at_dawn.final_hit.stellar_swirl"
          : "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_swirl")!
        const result = resolveCombatActionEffects({ action, primary: owner, teammates: current.teammates, activeEffectIds: ids,
          gameData: db, baseEnergyRecharge: 1, enemyCount: 1, effectiveElements: ["cryo"],
          candidateReactionKinds: ["superconduct", "swirl"], candidateSpecialReactionKinds: ["stellar_superconduct", "stellar_swirl"],
          fieldContext: { actionOwnerBuildId: owner.buildId, onFieldBuildId } })
        for (const id of ids) {
          expect(result.appliedEffects.some((effect) => effect.id === id))
            .toBe(onFieldBuildId === owner.buildId && current.expected.includes(id))
        }
      }
    }
  })

  it("does not let a saved Diona swirl selection bypass Superconduct-priority Radiance", () => {
    const mizuki = build("YumemizukiMizuki", "ApprenticesNotes")
    const diona = build("Diona", "HuntersBow", 6)
    const odette = build("Odette", "DullBlade")
    const fischl = build("Fischl", "HuntersBow")
    const actionId = "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_stellar_swirl"
    for (const teammates of [[diona, odette], [diona, odette, fischl]]) {
      const baseline = evaluateScenario(scenario(mizuki, actionId, teammates), db)
      const selected = evaluateScenario(scenario(mizuki, actionId, teammates, [dionaSwirl]), db)
      const swirlPrepared = teammates.length === 2
      expect(selected.appliedEffects.some((effect) => effect.id === dionaSwirl)).toBe(swirlPrepared)
      if (swirlPrepared) expect(selected.actionExpectedDamage).toBeGreaterThan(baseline.actionExpectedDamage)
      else expect(selected.actionExpectedDamage).toBe(baseline.actionExpectedDamage)
    }
  })

  it("retains Fischl's own base/C6 buffs off-field but excludes unrelated background teammates", () => {
    const diluc = build("Diluc", "WasterGreatsword")
    const mona = build("Mona", "ApprenticesNotes")
    const yelan = build("Yelan", "HuntersBow")
    for (const constellation of [0, 6]) {
      const fischl = build("Fischl", "HuntersBow", constellation)
      const selections = constellation === 6 ? [...fischlBase, ...fischlExtra] : fischlBase
      const cases = [
        { primary: fischl, action: "fischl.skill.nightrider.oz.level_one_bolt", teammates: [diluc, mona], front: diluc.buildId, expected: true },
        { primary: fischl, action: "fischl.skill.nightrider.oz.level_one_bolt", teammates: [diluc, mona], front: undefined, expected: true },
        { primary: diluc, action: "diluc.skill.searing_onslaught.first_hit", teammates: [fischl, mona], front: diluc.buildId, expected: true },
        { primary: yelan, action: "yelan.burst.exquisite_throw.single_wave", teammates: [diluc, fischl, mona], front: diluc.buildId, expected: false }
      ]
      for (const current of cases) {
        const result = evaluateScenario(scenario(current.primary, current.action, current.teammates, selections, current.front), db)
        const applied = result.appliedEffects.filter((effect) => selections.includes(effect.id))
        expect(applied).toHaveLength(current.expected ? selections.length : 0)
        expect(applied.filter((effect) => effect.target === "attackPercent").reduce((sum, effect) => sum + effect.value, 0))
          .toBeCloseTo(current.expected ? (constellation === 6 ? 0.45 : 0.225) : 0)
        expect(applied.filter((effect) => effect.target === "elementalMastery").reduce((sum, effect) => sum + effect.value, 0))
          .toBe(current.expected ? (constellation === 6 ? 180 : 90) : 0)
      }
    }
  })
})
