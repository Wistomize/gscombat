import { getCombatAction, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario, type CombatActionEffect } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { evaluateScenario } from "../../src/scenario/evaluate.js"
import { resolveCombatActionEffectsForCandidates } from "../../src/effects/action-effects.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())
const weapons: Record<string, string> = {
  Wanderer: "ApprenticesNotes", Escoffier: "BeginnersProtector", YunJin: "BeginnersProtector",
  Shenhe: "BeginnersProtector", KamisatoAyato: "DullBlade", Skirk: "DullBlade", Ifa: "ApprenticesNotes",
  Kinich: "WasterGreatsword", Yoimiya: "HuntersBow", Kachina: "BeginnersProtector", Xilonen: "DullBlade",
  Illuga: "BeginnersProtector", Yanfei: "ApprenticesNotes", Zhongli: "BeginnersProtector", Barbara: "ApprenticesNotes"
}
function build(characterId: string, constellation = 6): CharacterBuild {
  return { ...raidenNationalBuiltinBuild, artifacts: [], buildId: `event-audit.${characterId}`, characterId,
    constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weapons[characterId]! } }
}
function run(characterId: string, action: string, support?: string, constellation = 6) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary: build(characterId, constellation),
    // Skirk's independent C6 hits require reachable rifts; Hydro supplies Freeze without adding external flat damage.
    teammates: [...(support ? [build(support, 0)] : []), ...(characterId === "Skirk" ? [build("Barbara", 0)] : [])],
    targetActionId: action, externalBuffs: [],
    conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1 } }, gameData)
}

describe("real event base-damage eligibility", () => {
  it("keeps Kachina C6 as one passive hit and reserves Illuga's categorized base addition for real skill hits", () => {
    const action = "kachina.constellation.6.this_time_ive_gotta_win.shield_destroyed.geo_damage"
    const s = { ...raidenNationalBuiltinScenario, primary: build("Kachina"),
      teammates: [{ ...build("Illuga", 0), weapon: {
        weaponId: "DragonsBane", level: 90, ascension: 6, refinement: 1
      } }, build("Zhongli", 0)], targetActionId: action, externalBuffs: [],
      conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable" as const, enemyCount: 1 } }
    const result = evaluateScenario(s, gameData)
    expect(result.rotation.events.map((event) => ({ id: event.id, damage: event.expectedDamage }))).toHaveLength(1)
    const hit = result.rotation.events[0]!
    const base = hit.trace.find((entry) => entry.kind === "scaling")
    expect(base).toMatchObject({ kind: "scaling", coefficient: 2 })
    // Illuga only enhances normal/charged/plunging/skill/burst damage, not independent passive damage.
    expect(base && "flatDamage" in base ? base.flatDamage ?? 0 : 0).toBe(0)
    expect(hit.appliedEffectIds).not.toContain("illuga.burst.song_of_the_nightbird.single_geo_damage_bonus")
    const baseDefense = gameData.getCharacterStat("Kachina", "def", 90, 6)!
    expect(base?.kind === "scaling" ? base.value : undefined).toBeCloseTo(baseDefense * 1.08)
    expect(hit.appliedEffectIds).toContain("kachina.constellation.4.more_foes_more_caution.one_enemy.defense_percent")
    expect(result.actionExpectedDamage).toBeCloseTo(hit.expectedDamage)
    const skill = evaluateScenario({ ...s, targetActionId: "kachina.skill.go_go_turbo_twirly.independent_attack" }, gameData)
    const skillBase = skill.rotation.events[0]!.trace.find(entry => entry.kind === "scaling_terms")
    expect(skillBase?.kind === "scaling_terms" ? skillBase.flatDamage : 0).toBeGreaterThan(0)
    expect(() => evaluateScenario({ ...s, primary: build("Kachina", 5) }, gameData)).toThrow(/requires source constellation 6/)
  })

  it.each([[false, false, 3.2], [true, false, 6.4], [true, true, 3.2]] as const)(
    "keeps one real Kinich bounce and the qualified stack: triple=%s manualOne=%s", (triple, manualOne, coefficient) => {
      const result = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: build("Kinich"),
        teammates: triple ? [build("Kachina", 0), build("Xilonen", 0)] : [],
        targetActionId: "kinich.skill.scalespiker_cannon.single_hit", externalBuffs: [],
        conditions: { equipmentEffectMode: "maximum_reachable", enemyCount: 1, activeEffectIds: [
          `kinich.passive.flame_spirit_pact.hunters_experience.${manualOne ? "one_stack" : "two_stacks"}.attack_additive_damage`
        ] } }, gameData)
      expect(result.rotation.events).toHaveLength(2)
      const crit = result.rotation.events.map((event) => event.trace.find((entry) => entry.kind === "expected_crit"))
      expect(crit[1]).toMatchObject({ critDamage: crit[0]?.kind === "expected_crit" ? crit[0].critDamage : NaN })
      for (const event of result.rotation.events) {
        const scaling = event.trace.find((entry) => entry.kind === "scaling_terms")
        expect(scaling?.kind === "scaling_terms" ? scaling.terms.at(-1)?.coefficient : undefined).toBe(coefficient)
      }
    })

  it.each(["valid", "condition", "constellation", "source", "cycle"])("checks dependency qualification: %s", (mode) => {
    const primary = build("Kinich", 0)
    const parent: CombatActionEffect = {
      activation: "active", id: "test.parent", label: "parent", target: "attackPercent", value: { kind: "fixed", value: 0.1 },
      source: { kind: "character", characterId: mode === "source" ? "Skirk" : "Kinich",
        ...(mode === "constellation" ? { minimumSourceConstellation: 6 } : {}) },
      ...(mode === "condition" ? { condition: { kind: "team_element_count", elements: ["pyro"], minimum: 2 } } : {}),
      ...(mode === "cycle" ? { requiredActiveEffectIds: ["test.child"] } : {})
    }
    const child: CombatActionEffect = { activation: "active", id: "test.child", label: "child", target: "damageBonus",
      source: { kind: "character", characterId: "Kinich" }, requiredActiveEffectIds: [parent.id], value: { kind: "fixed", value: 0.5 } }
    const evaluate = () => resolveCombatActionEffectsForCandidates({ action: getCombatAction("kinich.skill.scalespiker_cannon.single_hit")!,
      activeEffectIds: [parent.id, child.id], baseEnergyRecharge: 1, primary, teammates: [], teamElements: ["dendro"] }, [parent, child])
    if (mode === "source" || mode === "constellation") expect(evaluate).toThrow()
    else expect(evaluate().damageBonus).toBe(mode === "valid" ? 0.5 : 0)
  })

  it("inherits only reviewed parent-state effects for character additions", () => {
    const result = run("Skirk", "skirk.skill.seven_phase_flash.normal.fifth_hit")
    const attacks = result.rotation.events.map((event) => {
      const scaling = event.trace.find((entry) => entry.kind === "scaling_terms")
      return scaling?.kind === "scaling_terms" ? scaling.terms.find(term => term.stat === "attack")?.value : undefined
    })
    expect(attacks).toHaveLength(4)
    expect(attacks[0]).toBeGreaterThan(0)
    expect(attacks.slice(1)).toEqual([attacks[0], attacks[0], attacks[0]])
  })

  it("weights Ifa and Yoimiya per-hit additions by their 50% trigger probability", () => {
    const ifaAction = "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet"
    const plain = run("Ifa", ifaAction), buffed = run("Ifa", ifaAction, "YunJin")
    const mainDelta = buffed.rotation.events[0]!.expectedDamage - plain.rotation.events[0]!.expectedDamage
    const extraDelta = buffed.rotation.events[1]!.expectedDamage - plain.rotation.events[1]!.expectedDamage
    expect(extraDelta).toBeCloseTo(mainDelta * 0.5, 8)
    const yoimiya = run("Yoimiya", "yoimiya.constellation.6.naganohara_meteor_swarm.fifth_hit.expected_blazing_arrow.no_reaction", "YunJin")
    expect(yoimiya.rotation.events[0]!.trace.at(-1)).toMatchObject({ kind: "trigger_probability", probability: 0.5 })
  })

  it.each([
    ["zero", -10, 0],
    ["ordinary", 0, null],
    ["over-cap", 10, 1]
  ] as const)("uses Yanfei's %s final charged-attack Crit Rate for Blazing Eye", (_label, critRateBuff, expected) => {
    const primary = {
      ...build("Yanfei", 2),
      artifacts: raidenNationalBuiltinBuild.artifacts.map((artifact) => ({
        ...artifact,
        setId: "WanderersTroupe"
      }))
    }
    const result = evaluateScenario({
      ...raidenNationalBuiltinScenario,
      conditions: {
        activeEffectIds: ["yanfei.constellation.2.final_interpretation.low_hp_target.charged_attack.crit_rate"],
        equipmentEffectMode: "maximum_reachable",
        enemyCount: 1
      },
      externalBuffs: critRateBuff === 0 ? [] : [{
        label: "烟绯法兽灼眼触发概率测试",
        sourceId: "test.yanfei.final-crit-rate",
        stat: "crit_rate",
        value: critRateBuff
      }],
      primary,
      targetActionId: "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize",
      teammates: []
    }, gameData)
    const main = result.rotation.events.find((event) => !event.id.includes("blazing_eye"))
    const extra = result.rotation.events.find((event) => event.id.includes("blazing_eye"))
    expect(main?.trace.some((entry) => entry.kind === "amplifying_reaction")).toBe(true)
    expect(extra?.trace.some((entry) => entry.kind === "amplifying_reaction")).toBe(false)
    expect(extra?.appliedEffectIds).toEqual(expect.arrayContaining([
      "artifact.wanderers-troupe.4pc.bow-catalyst-charged-damage-bonus",
      "yanfei.passive.proviso.three_scarlet_seals.pyro_damage_bonus"
    ]))
    const mainScaling = main?.trace.find((entry) => entry.kind === "scaling")
    const scaling = extra?.trace.find((entry) => entry.kind === "scaling")
    expect(scaling).toMatchObject({
      coefficient: 0.8,
      kind: "scaling",
      value: mainScaling?.kind === "scaling" ? mainScaling.value : Number.NaN
    })
    const probability = extra?.trace.find((entry) => entry.kind === "trigger_probability")
    const finalCritRate = Math.min(Math.max(result.stats.critRate, 0), 1)
    expect(probability?.kind === "trigger_probability" ? probability.probability : 1).toBeCloseTo(
      expected ?? finalCritRate
    )
    expect(extra?.trace.some((entry) => entry.kind === "expected_crit")).toBe(true)
    const proviso = result.appliedEffects.find(
      (effect) => effect.id === "yanfei.passive.proviso.three_scarlet_seals.pyro_damage_bonus"
    )
    expect(proviso).toMatchObject({ target: "damageBonus" })
    expect(proviso?.value).toBeCloseTo(0.15)
  })

  it("does not manufacture a C6 hit for a low-constellation Wanderer with Yun Jin", () => {
    const result = run("Wanderer", "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit", "YunJin", 0)
    expect(result.rotation.events).toHaveLength(1)
    expect(result.rotation.events[0]!.expectedDamage).toBeGreaterThan(0)
  })

  it.each([
    ["KamisatoAyato", "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit", "YunJin", 3],
    ["Skirk", "skirk.skill.seven_phase_flash.normal.fifth_hit", "YunJin", 4],
    ["Skirk", "skirk.burst.havoc_ruin.slash", "Shenhe", 4],
    ["Escoffier", "escoffier.constellation.6.tea_parties_bursting_with_color.special_grade_frosty_parfait.maximum_six_hits", "Shenhe", 6],
    ["Ifa", "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet", "YunJin", 2]
  ] as const)("assembles qualified per-hit flat additions for %s %s", (character, action, support, eventCount) => {
    const result = run(character, action, support)
    expect(result.rotation.events).toHaveLength(eventCount)
    for (const event of result.rotation.events) {
      const flat = event.trace.find((entry) => entry.kind === "scaling" || entry.kind === "scaling_terms")
      expect(flat, event.id).toBeDefined()
      expect(flat && "flatDamage" in flat ? flat.flatDamage : 0, event.id).toBeGreaterThan(0)
    }
    expect(result.rotation.dpr).toBeCloseTo(
      result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0), 8)
  })
})
