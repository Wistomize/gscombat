import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveScenarioEffectOptionsForAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { analyzeWeaponComparison } from "../../../src/analysis/analyze.js"
import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { resolveScenarioSourceStatMaps } from "../../../src/evaluators/source-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const pyronado = "xiangling.burst.pyronado.reverse_vaporize"
const guoba = "xiangling.skill.guoba.single_flame_breath"
const pyroShred = "xiangling.guoba.c1.pyro_resistance_shred"
const pyroBonus = "xiangling.pyronado.c6.pyro_damage_bonus"
const razorNormal = "razor.burst.lightning_fang.normal.fourth_hit"
const razorSkill = "razor.skill.claw_and_thunder.point_press"
const razorBurst = "razor.burst.lightning_fang.initial_hit"
const pickup = "razor.constellation.1.wolf_instinct.elemental_orb_or_particle.damage_bonus"
const lowEnemyHp = "razor.constellation.2.suppression.low_hp_target.crit_rate"
const defenseShred = "razor.constellation.4.claw_and_thunder_press.enemy_defense_reduction"
const sigilCritRate = "razor.constellation.6.upgraded.consumed_electro_sigil.crit_rate"
const sigilCritDamage = "razor.constellation.6.upgraded.consumed_electro_sigil.crit_damage"
const cryoTarget = "kaeya.constellation.1.excellent_blood.affected_by_cryo.normal_charged.crit_rate"
const icicle = "kaeya.constellation.6.glacial_whirlwind.additional_glacial_waltz_icicle"
const chili = "xiangling.guoba.chili.attack"
const hunger = "razor.passive.hunger.low_energy.energy_recharge"

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch14.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }
}

describe("batch 14 cumulative ownership, snapshot exclusions and prepared effects", () => {
  it("owns six ranks while keeping omitted outputs and existing metric gates explicit", () => {
    for (const id of ["Xiangling", "Kaeya", "Razor"]) {
      const coverage = getCharacterCombatCoverage(id)!
      expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    }
    const kaeya = getCharacterCombatCoverage("Kaeya")!
    expect(kaeya.metrics).toHaveLength(2)
    expect(kaeya.metrics!.every(metric => metric.kind === "damage")).toBe(true)
    expect(auditCombatConstellations(kaeya, kaeya.constellations!).pending)
      .toContainEqual(expect.objectContaining({ clauseId: "kaeya.c4.low-health-shield", status: "unimplemented" }))
    expect(kaeya.metrics!.find(metric => metric.id === icicle)?.label).toContain("轮旋的冰凌")
    expect(() => evaluateCombatMetric({ build: build("Kaeya", "DullBlade", 5), metricId: icicle, gameData: db })).toThrow()
    expect(getCharacterCombatCoverage("Xiangling")!.constellations!.flatMap(entry => entry.clauses))
      .toContainEqual(expect.objectContaining({ id: "xiangling.c2.implode-damage", status: "out_of_scope" }))
  })

  it("prepares Xiangling C1/C6 cumulatively without retroactively applying C6 to either Pyronado variant", () => {
    const xiangling = build("Xiangling", "BeginnersProtector", 6)
    for (const actionId of [pyronado, "xiangling.burst.pyronado.no_reaction"]) {
      const result = evaluateScenario(scenario(xiangling, actionId), db)
      expect(result.appliedEffects.filter(effect => effect.id === pyroShred)).toEqual([expect.objectContaining({ value: 0.15 })])
      expect(result.appliedEffects.some(effect => effect.id === pyroBonus)).toBe(false)
      expect(result.actionExpectedDamage).toBeCloseTo(evaluateScenario(scenario({ ...xiangling, constellation: 5 }, actionId), db).actionExpectedDamage)
      const legacy = evaluateScenario(scenario(xiangling, actionId, [], { activeEffectIds: [pyroShred, pyroBonus] }), db)
      expect(legacy.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
    }
    expect(evaluateScenario(scenario({ ...xiangling, constellation: 0 }, pyronado), db).appliedEffects
      .some(effect => effect.id === pyroShred)).toBe(false)
    const firstBreath = evaluateScenario(scenario(xiangling, guoba), db)
    expect(firstBreath.appliedEffects.some(effect => effect.id === pyroShred)).toBe(false)
    expect(firstBreath.appliedEffects.filter(effect => effect.id === pyroBonus)).toEqual([expect.objectContaining({ value: 0.15 })])
    const options = listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(pyronado)!, "polearm")
    expect(options.some(option => [pyroShred, pyroBonus].includes(option.id))).toBe(false)
    const comparable = { ...xiangling, weapon: { ...xiangling.weapon, weaponId: "BlackTassel" } }
    expect(analyzeWeaponComparison(scenario(comparable, pyronado), db, "BlackTassel", 1).weapon.expectedDamage)
      .toBeCloseTo(evaluateScenario(scenario(comparable, pyronado), db).actionExpectedDamage)
  })

  it("keeps enemy debuffs and team Pyro bonus available off field without sharing Razor's self buffs", () => {
    const xiangling = build("Xiangling", "BeginnersProtector", 6)
    const razor = build("Razor", "WasterGreatsword", 6)
    const amber = build("Amber", "HuntersBow")
    const action = getCombatActionDefinition("amber.skill.explosive_puppet.baron_bunny.explosion")!
    for (const onFieldBuildId of [amber.buildId, xiangling.buildId, razor.buildId, undefined]) {
      const effects = resolveCombatActionEffects({ action, primary: amber, teammates: [xiangling, razor], activeEffectIds: [],
        baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
        fieldContext: { actionOwnerBuildId: amber.buildId, onFieldBuildId: onFieldBuildId ?? null } })
      for (const id of [pyroShred, pyroBonus, defenseShred]) {
        expect(effects.appliedEffects.filter(effect => effect.id === id)).toEqual([expect.objectContaining({ value: 0.15 })])
      }
      expect(effects.appliedEffects.some(effect => [pickup, sigilCritRate, sigilCritDamage].includes(effect.id))).toBe(false)
    }
    const kaeya = build("Kaeya", "DullBlade")
    const cryo = evaluateScenario(scenario(kaeya, "kaeya.skill.frostgnaw", [xiangling, razor]), db)
    expect(cryo.appliedEffects.some(effect => [pyroShred, pyroBonus].includes(effect.id))).toBe(false)
    expect(cryo.appliedEffects.some(effect => effect.id === defenseShred)).toBe(true)
  })

  it("automatically prepares Razor self bonuses with only his own homework and keeps optional lightning independent", () => {
    const razor = build("Razor", "WasterGreatsword", 6)
    const baseline = evaluateScenario(scenario(razor, razorNormal), db)
    const c5 = evaluateScenario(scenario({ ...razor, constellation: 5 }, razorNormal), db)
    expect(baseline.stats.critRate - c5.stats.critRate).toBeCloseTo(0.1)
    expect(baseline.stats.critDamage - c5.stats.critDamage).toBeCloseTo(0.5)
    expect(baseline.rotation.events).toHaveLength(1)
    for (const [id, value] of [[pickup, 0.1], [defenseShred, 0.15], [sigilCritRate, 0.1], [sigilCritDamage, 0.5]] as const) {
      expect(baseline.appliedEffects.filter(effect => effect.id === id)).toEqual([expect.objectContaining({ value })])
    }
    const legacy = evaluateScenario(scenario(razor, razorNormal, [], { activeEffectIds: [pickup, defenseShred] }), db)
    expect(legacy.actionExpectedDamage).toBeCloseTo(baseline.actionExpectedDamage)
    const lightningId = "razor.constellation.6.lupus_fulguris.charged_claymore.lightning_strike"
    const selected = evaluateScenario(scenario(razor, razorNormal, [], { activeEffectIds: [lightningId] }), db)
    expect(selected.rotation.events).toHaveLength(2)
    const kaeya = build("Kaeya", "DullBlade")
    const effects = resolveCombatActionEffects({ action: getCombatActionDefinition(razorNormal)!, primary: razor,
      teammates: [kaeya], activeEffectIds: [], baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
      fieldContext: { actionOwnerBuildId: razor.buildId, onFieldBuildId: kaeya.buildId } })
    expect(effects.appliedEffects.some(effect => effect.id === sigilCritRate)).toBe(true)
    expect(effects.appliedEffects.some(effect => effect.id === sigilCritDamage)).toBe(true)
  })

  it("separates target-conditioned crit from source panel crit while retaining upgraded C6 panel bonuses", () => {
    const rosaria = build("Rosaria", "BeginnersProtector")
    for (const [source, actionId, effectId, increment, panelBonus] of [
      [build("Kaeya", "DullBlade", 6), "kaeya.normal.auto.first_hit", cryoTarget, 0.15, 0],
      [build("Razor", "WasterGreatsword", 6), razorNormal, lowEnemyHp, 0.1, 0.1]
    ] as const) {
      const plain = evaluateScenario(scenario(source, actionId, [rosaria]), db)
      const selected = evaluateScenario(scenario(source, actionId, [rosaria], { activeEffectIds: [effectId] }), db)
      expect(selected.stats.critRate - plain.stats.critRate).toBeCloseTo(increment)
      const snapshots = resolveScenarioSourceStatMaps({ action: getCombatActionDefinition(actionId)!, primary: source,
        teammates: [rosaria], activeEffectIds: [effectId], buffs: [], enemyCount: 1, gameData: db,
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId } })
      expect(snapshots.sourcePanelCritRateByBuildId.get(source.buildId)).toBeCloseTo(resolveCoreCombatStats(source, db).critRate + panelBonus)
    }
    const kaeyaSkill = evaluateScenario(scenario(build("Kaeya", "DullBlade", 6), "kaeya.skill.frostgnaw", [],
      { activeEffectIds: [cryoTarget] }), db)
    expect(kaeyaSkill.appliedEffects.some(effect => effect.id === cryoTarget)).toBe(false)
  })

  it("uses cumulative talent upgrades and A1's real cooldown/reset only for bounded equipment opportunities", () => {
    const razor = build("Razor", "WasterGreatsword")
    const canCast = (source: CharacterBuild, seconds: number, count: number) => findCapabilityProviders({
      builds: [source], sourceBuildId: source.buildId, recipientBuildId: source.buildId, gameData: db, activeEffectIds: [],
      fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { measure: "casts", seconds, minimum: count, maximum: count } }
    }).length > 0
    expect(canCast(razor, 4.9, 2)).toBe(true)
    expect(canCast(razor, 4.9, 3)).toBe(false)
    expect(canCast(razor, 5, 3)).toBe(true)
    expect(canCast({ ...razor, level: 20, ascension: 0 }, 5, 1)).toBe(true)
    for (const constellation of [0, 1, 3, 5, 6]) {
      for (const [actionId, slot, upgraded] of [[razorSkill, "skill", constellation >= 5], [razorBurst, "burst", constellation >= 3]] as const) {
        const result = evaluateScenario(scenario({ ...razor, constellation }, actionId), db)
        expect(result.rotation.events[0]!.trace).toContainEqual(expect.objectContaining({ kind: "scaling", stat: "attack",
          coefficient: db.getCharacterSkillParameter("Razor", slot, 0, upgraded ? 13 : 10) }))
        expect(result.rotation.events).toHaveLength(1)
      }
    }
  })

  it("gives selected chili only to the actual foreground, never to a promoted snapshot or every source", () => {
    const xiangling = build("Xiangling", "BlackTassel", 6)
    const kaeya = build("Kaeya", "DullBlade")
    const shenhe = build("Shenhe", "BeginnersProtector")
    const party = [xiangling, kaeya, shenhe]
    for (const onFieldBuildId of [xiangling.buildId, kaeya.buildId, shenhe.buildId, null]) {
      const fieldContext = { actionOwnerBuildId: xiangling.buildId, onFieldBuildId,
        actionOwnerStatCaptureFieldPresence: "on_field" as const }
      for (const recipient of party) {
        const effects = resolveCombatActionEffects({ action: getCombatActionDefinition(pyronado)!, primary: recipient,
          teammates: party.filter(member => member.buildId !== recipient.buildId), activeEffectIds: [chili],
          baseEnergyRecharge: 1, enemyCount: 1, gameData: db, fieldContext })
        expect(effects.appliedEffects.filter(effect => effect.id === chili))
          .toEqual(recipient.buildId === onFieldBuildId ? [expect.objectContaining({ value: 0.1 })] : [])
      }
      const sourceInput = { action: getCombatActionDefinition(pyronado)!, primary: xiangling,
        teammates: [kaeya, shenhe], buffs: [], enemyCount: 1, gameData: db, fieldContext }
      const before = resolveScenarioSourceStatMaps({ ...sourceInput, activeEffectIds: [] })
      const after = resolveScenarioSourceStatMaps({ ...sourceInput, activeEffectIds: [chili] })
      for (const member of party) {
        expect(after.sourceFinalAttackByBuildId.get(member.buildId)! - before.sourceFinalAttackByBuildId.get(member.buildId)!)
          .toBeCloseTo(member.buildId === onFieldBuildId ? resolveCoreCombatStats(member, db).baseAttack * 0.1 : 0)
      }
    }
    const low = { ...xiangling, level: 60, ascension: 3 }
    expect(evaluateScenario(scenario(kaeya, "kaeya.skill.frostgnaw", [low], { activeEffectIds: [chili] }), db)
      .appliedEffects.some(effect => effect.id === chili)).toBe(false)
    // This public Pyronado metric currently requires its owner on field; raw source contexts above cover off-field snapshots.
    const selectedScenario = scenario(xiangling, pyronado, [kaeya], { activeEffectIds: [chili] })
    const selected = evaluateScenario(selectedScenario, db)
    const plain = evaluateScenario(scenario(xiangling, pyronado, [kaeya]), db)
    expect(selected.stats.effectiveAttack - plain.stats.effectiveAttack).toBeCloseTo(plain.stats.baseAttack * 0.1)
    expect(analyzeWeaponComparison(selectedScenario, db, "BlackTassel", 1).weapon.expectedDamage)
      .toBeCloseTo(selected.actionExpectedDamage)
  })

  it("keeps Razor A4 default-off, ascension-gated and self-only while feeding ER-based equipment", () => {
    const razor = { ...build("Razor", "DebateClub", 6), artifacts: structuredClone(raidenNationalBuiltinBuild.artifacts) }
    const kaeya = build("Kaeya", "DullBlade")
    const plain = evaluateScenario(scenario(razor, razorBurst), db)
    const selectedScenario = scenario(razor, razorBurst, [], { activeEffectIds: [hunger] })
    const selected = evaluateScenario(selectedScenario, db)
    expect(plain.appliedEffects.some(effect => effect.id === hunger)).toBe(false)
    expect(selected.stats.energyRecharge - plain.stats.energyRecharge).toBeCloseTo(0.3)
    expect(selected.stats.damageBonus - plain.stats.damageBonus).toBeCloseTo(0.3 * 0.25)
    expect(analyzeWeaponComparison(selectedScenario, db, "DebateClub", 1).weapon.expectedDamage)
      .toBeCloseTo(selected.actionExpectedDamage)
    expect(listActiveScenarioEffectOptionsForAction(getCombatActionDefinition(razorBurst)!, "claymore"))
      .toContainEqual(expect.objectContaining({ id: hunger }))
    for (const onFieldBuildId of [razor.buildId, kaeya.buildId, null]) {
      for (const primary of [razor, kaeya]) {
        const effects = resolveCombatActionEffects({ action: getCombatActionDefinition(razorBurst)!, primary,
          teammates: [primary === razor ? kaeya : razor], activeEffectIds: [hunger],
          baseEnergyRecharge: 1, enemyCount: 1, gameData: db,
          fieldContext: { actionOwnerBuildId: razor.buildId, onFieldBuildId } })
        expect(effects.appliedEffects.filter(effect => effect.id === hunger))
          .toEqual(primary === razor ? [expect.objectContaining({ value: 0.3 })] : [])
      }
    }
    expect(evaluateScenario(scenario({ ...razor, level: 60, ascension: 3 }, razorBurst, [], { activeEffectIds: [hunger] }), db)
      .appliedEffects.some(effect => effect.id === hunger)).toBe(false)
  })
})
