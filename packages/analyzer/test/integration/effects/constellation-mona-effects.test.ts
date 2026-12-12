import {
  getCombatActionDefinition, listCharacterCombatCoverage,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveDependentActiveEffectIds } from "../../../src/effects/dependent-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())

const omen = "mona.burst.stellaris_phantasm.omen.damage_bonus"
const backgroundTrigger = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
const c2 = "mona.constellation.2.lunar_chain.charged_hit.party_elemental_mastery"
const c4 = "mona.constellation.4.prophecy_of_oblivion.omen_target.crit_rate"
const c4Damage = "mona.constellation.4.prophecy_of_oblivion.omen_target.hexerei_crit_damage"
const charged = "mona.normal.charged_attack.c6_illusory_torrent_movement"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `mona-cumulative.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[], activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

const mona = (constellation: number) => build("Mona", "ApprenticesNotes", constellation)
const diluc = build("Diluc", "WasterGreatsword")

describe("Mona cumulative constellation effects", () => {
  it("keeps one default-off historical-trigger option and never infers it from the recipient's field presence", () => {
    const coverage = listCharacterCombatCoverage().find((entry) => entry.characterId === "Mona")!
    expect(coverage.scenarioEffectOptions).toEqual([{ id: backgroundTrigger, label: "由后台角色触发", minimumSourceConstellation: 1 }])
    const xiangling = build("Xiangling", "BeginnersProtector")
    const flins = build("Flins", "BeginnersProtector")
    const zibai = build("Zibai", "DullBlade")
    for (const constellation of [0, 1, 2, 6]) for (const triggeredOffField of [false, true]) {
      if (constellation === 0 && triggeredOffField) continue
      const ids = triggeredOffField ? [backgroundTrigger] : []
      for (const [primary, actionId] of [[diluc, "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize"],
        [xiangling, "xiangling.burst.pyronado.reverse_vaporize"],
        [flins, "flins.burst.thunder_symphony.lunar_charged"],
        [zibai, "zibai.skill.spirit_steed_stride.second_hit.lunar_crystallize"]] as const) {
        const result = evaluateScenario(scenario(primary, actionId, [mona(constellation)], ids), db)
        const bonus = result.appliedEffects.filter((effect) => effect.id.startsWith("mona.constellation.1."))
          .reduce((sum, effect) => sum + effect.value, 0)
        expect(bonus).toBeCloseTo(constellation === 0 ? 0 : triggeredOffField ? 0.24 : 0.15)
      }
    }
  })

  it("shares the same C1 trigger state across five reaction families without boosting unrelated reactions", () => {
    const source = mona(1)
    const action = getCombatActionDefinition("diluc.skill.searing_onslaught.first_hit")!
    for (const selected of [[], [omen], [omen, backgroundTrigger]]) {
      const activeEffectIds = resolveDependentActiveEffectIds({ action, activeEffectIds: selected,
        primary: diluc, teammates: [source] })
      const effects = resolveCombatActionEffects({ action, activeEffectIds, primary: diluc, teammates: [source],
        gameData: db, baseEnergyRecharge: 1, enemyCount: 1, effectiveElements: ["hydro"],
        candidateReactionKinds: ["electro_charged", "swirl"],
        candidateAmplifyingReactionKinds: ["vaporize_forward", "vaporize_reverse"],
        candidateSpecialReactionKinds: ["lunar_charged", "lunar_crystallize"] })
      const expected = selected.length === 0 ? 0 : selected.length === 2 ? 0.24 : 0.15
      for (const family of ["electro_charged", "hydro_swirl", "vaporize", "lunar_charged_crystallize"]) {
        expect(effects.appliedEffects.filter((effect) => effect.id.startsWith(`mona.constellation.1.prophecy_of_submersion.${family}.`))
          .reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(expected)
      }
      const unrelated = resolveCombatActionEffects({ action, activeEffectIds, primary: diluc, teammates: [source],
        gameData: db, baseEnergyRecharge: 1, enemyCount: 1, effectiveElements: ["cryo"],
        candidateReactionKinds: ["swirl", "superconduct"], candidateSpecialReactionKinds: ["lunar_bloom", "stellar_swirl"] })
      expect(unrelated.appliedEffects.some((effect) => effect.id.startsWith("mona.constellation.1."))).toBe(false)
    }
  })

  it("shares C2's prepared 80 EM with Mona herself and background teammates without requiring two Hexerei", () => {
    const fischl = build("Fischl", "HuntersBow")
    for (const constellation of [1, 2, 6]) {
      const self = mona(constellation)
      for (const current of [scenario(self, charged, [diluc]),
        scenario(diluc, "diluc.skill.searing_onslaught.first_hit", [self]),
        scenario(fischl, "fischl.skill.nightrider.oz.level_one_bolt", [self, diluc])]) {
        const result = evaluateScenario(current, db)
        expect(result.appliedEffects.filter((effect) => effect.id === c2).map((effect) => effect.value))
          .toEqual(constellation >= 2 ? [80] : [])
        expect(result.stats.elementalMastery).toBe(constellation >= 2 ? 80 : 0)
      }
    }
  })

  it("retains the C4 Omen toggle and adds CD only to Hexerei recipients, including off-field Fischl", () => {
    const fischl = build("Fischl", "HuntersBow")
    for (const selected of [false, true]) for (const primary of [diluc, fischl, mona(4)]) {
      const actionId = primary.characterId === "Diluc" ? "diluc.skill.searing_onslaught.first_hit"
        : primary.characterId === "Fischl" ? "fischl.skill.nightrider.oz.level_one_bolt" : charged
      const teammates = primary.characterId === "Mona" ? [diluc] : [mona(4)]
      const result = evaluateScenario(scenario(primary, actionId, teammates, selected ? [c4] : []), db)
      expect(result.appliedEffects.some((effect) => effect.id === c4)).toBe(selected)
      expect(result.appliedEffects.some((effect) => effect.id === c4Damage)).toBe(selected && primary.characterId !== "Diluc")
    }
  })

  it("doubles only Mona's charged talent base against Omen, leaving external feather additions unchanged", () => {
    const c6 = "mona.constellation.6.rhetorics_of_calamitas.omen_target.charged_base_damage"
    const featherId = "citlali.constellation.1.blade_of_the_four_hundred_stars.base_damage"
    const citlali = build("Citlali", "SacrificialFragments", 1)
    const run = (constellation: number, omenSelected: boolean) => {
      const current = scenario(mona(constellation), charged, [citlali], omenSelected ? [omen] : [])
      const { equipmentEffectMode: _mode, ...conditions } = current.conditions
      return evaluateScenario({ ...current, conditions: { ...conditions,
        actionParameters: { "c6-illusory-torrent-movement-seconds": 0 } } }, db)
    }
    for (const omenSelected of [false, true]) {
      const c5 = run(5, omenSelected)
      const upgraded = run(6, omenSelected)
      const base = upgraded.stats.effectiveAttack * db.getCharacterSkillParameter("Mona", "auto", 4, 10)!
      const feather = c5.appliedEffects.find((effect) => effect.id === featherId)!.value
      expect(feather).toBeGreaterThan(0)
      expect(upgraded.appliedEffects.find((effect) => effect.id === featherId)?.value).toBe(feather)
      expect(upgraded.appliedEffects.find((effect) => effect.id === c6)?.value ?? 0).toBeCloseTo(omenSelected ? base : 0)
      expect(upgraded.stats.damageBonus).toBe(c5.stats.damageBonus)
      expect(upgraded.actionExpectedDamage / c5.actionExpectedDamage)
        .toBeCloseTo(omenSelected ? (2 * base + feather) / (base + feather) : 1)
      if (omenSelected) expect(upgraded.actionExpectedDamage).toBeLessThan(2 * c5.actionExpectedDamage)
    }
    const normal = evaluateScenario(scenario(mona(6), "mona.normal.auto.first_hit", [citlali]), db)
    expect(normal.appliedEffects.some((effect) => effect.id === c6)).toBe(false)
  })

  it("uses the same final ATK for C6's extra base and the charged hit with Fischl's selected foreground buffs", () => {
    const c6 = "mona.constellation.6.rhetorics_of_calamitas.omen_target.charged_base_damage"
    const fischlAttack = "fischl.locked_passive.nocturnal_world_fantasia.after_overload.attack_percent"
    const fischlC6Attack = "fischl.locked_passive.nocturnal_world_fantasia.c6.after_overload.extra_attack_percent"
    for (const constellation of [0, 6]) {
      const fischl = build("Fischl", "HuntersBow", constellation)
      // C6 also exercises automatic two-piece ATK and prepared weapon ATK: each must enter the source snapshot once.
      const primary = constellation === 0 ? mona(6) : {
        ...mona(6), weapon: { weaponId: "DodocoTales", refinement: 5, level: 90, ascension: 6 },
        artifacts: raidenNationalBuiltinBuild.artifacts.map((piece) => ({ ...piece, setId: "GladiatorsFinale" }))
      }
      const result = evaluateScenario(scenario(primary, charged, [fischl],
        [omen, fischlAttack, ...(constellation === 6 ? [fischlC6Attack] : [])]), db)
      const scaling = result.rotation.events[0]!.trace.find((step) => step.kind === "scaling" && step.stat === "attack")
      if (scaling?.kind !== "scaling") throw new Error("Missing charged attack ATK scaling trace")
      expect(result.appliedEffects.find((effect) => effect.id === fischlAttack)?.value).toBe(0.225)
      expect(result.appliedEffects.find((effect) => effect.id === fischlC6Attack)?.value ?? 0)
        .toBe(constellation === 6 ? 0.225 : 0)
      expect(scaling.value).toBeCloseTo(result.stats.effectiveAttack)
      expect(result.appliedEffects.find((effect) => effect.id === c6)?.value)
        .toBeCloseTo(scaling.value * scaling.coefficient)
    }
  })

  it("keeps source ATK snapshots on the real field: Fischl retains her own buff, other background sources do not", () => {
    const source = build("Fischl", "HuntersBow", 6)
    const recipient = mona(6)
    const party = [recipient, source, diluc]
    const ids = ["fischl.locked_passive.nocturnal_world_fantasia.after_overload.attack_percent",
      "fischl.locked_passive.nocturnal_world_fantasia.c6.after_overload.extra_attack_percent"]
    for (const primary of [recipient, diluc]) {
      const action = getCombatActionDefinition(primary.characterId === "Mona"
        ? charged : "diluc.skill.searing_onslaught.first_hit")!
      const input = { action, primary, teammates: party.filter((build) => build.buildId !== primary.buildId),
        gameData: db, buffs: [], enemyCount: 1 }
      const baseline = resolveScenarioSourceStatMaps({ ...input, activeEffectIds: [] }).sourceFinalAttackByBuildId
      const selected = resolveScenarioSourceStatMaps({ ...input, activeEffectIds: ids }).sourceFinalAttackByBuildId
      for (const build of party) {
        const eligible = build.buildId === primary.buildId || build.buildId === source.buildId
        const expected = eligible ? resolveCoreCombatStats(build, db).baseAttack * 0.45 : 0
        expect(selected.get(build.buildId)! - baseline.get(build.buildId)!).toBeCloseTo(expected)
      }
    }
  })
})
