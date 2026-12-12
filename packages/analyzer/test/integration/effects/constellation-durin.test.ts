import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listActiveCombatActionEffectOptionsForAction, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const white = "durin.burst.form.white_flame_dragon"
const dark = "durin.burst.form.dark_decay_dragon"
const c1 = "durin.constellation.1.white_flame.foreground_flat_damage"
const c6 = "durin.constellation.6.dual_birth.white_flame.enemy_defense_reduction"
const skill = "durin.skill.binary_formula.purity_transformation"
const normal = "durin.normal.auto.first_hit"
const oz = "fischl.skill.nightrider.oz.level_one_bolt"
const bolt = "raiden.burst.initial_slash"

function build(characterId: string, constellation = 0): CharacterBuild {
  const weaponId = { polearm: "BeginnersProtector", catalyst: "ApprenticesNotes", sword: "DullBlade",
    claymore: "WasterGreatsword", bow: "HuntersBow" }[db.getCharacter(characterId)!.weaponType]
  if (!weaponId) throw new Error(`Missing test weapon for ${characterId}`)
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `durin-review.${characterId}`, characterId,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [white], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }, db)
}

function value(output: ReturnType<typeof evaluate>, id: string) {
  return output.appliedEffects.find(effect => effect.id === id)?.value
}

describe("Durin reviewed party effects and explicit form", () => {
  it("owns all six cumulative ranks and keeps saved talent levels unchanged", () => {
    const coverage = getCharacterCombatCoverage("Durin")!
    const audit = auditCombatConstellations(coverage, coverage.constellations!)
    expect(audit.errors).toEqual([])
    expect(audit.complete).toBe(true)
    expect(audit.pending).toEqual([])
    const recipient = build("RaidenShogun")
    for (let constellation = 0; constellation <= 6; constellation++) {
      const source = build("Durin", constellation)
      const output = evaluate(recipient, bolt, [source])
      expect(value(output, c1)).toEqual(constellation >= 1 ? expect.any(Number) : undefined)
      expect(value(output, "durin.constellation.2.pyro_reaction.electro_damage_bonus")).toBe(constellation >= 2 ? 0.5 : undefined)
      expect(value(output, c6)).toBe(constellation >= 6 ? 0.3 : undefined)
      expect(resolveEffectiveTalentLevel({ build: source, talentSlot: "burst" }).talentLevel).toBe(constellation >= 3 ? 13 : 10)
      const own = evaluate(source, skill, [recipient])
      expect(own.rotation.events[0]!.trace[0]).toMatchObject({ kind: "scaling",
        coefficient: db.getCharacterSkillParameter("Durin", "skill", 0, constellation >= 5 ? 13 : 10) })
      expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
    }
  })

  it("adds source final attack only to another actual foreground's eligible hit", () => {
    const recipient = build("RaidenShogun"), fischl = build("Fischl")
    const additions: number[] = []
    for (const attack of [0, 500]) {
      const source = { ...build("Durin", 1), artifacts: attack === 0 ? [] : [{
        id: "durin-test.feather", slot: "plume" as const, rarity: 5 as const, level: 20,
        setId: "GladiatorsFinale", mainStat: { stat: "atk" as const, value: attack }, substats: []
      }] }
      const own = evaluate(source, normal, [recipient])
      const output = evaluate(recipient, bolt, [source])
      expect(value(output, c1)).toBeCloseTo(own.stats.effectiveAttack * 0.6)
      additions.push(value(output, c1)!)
      expect(output.appliedEffects.filter(effect => effect.id === c1)).toHaveLength(1)
      const base = output.rotation.events[0]!.trace.find(entry => entry.kind === "scaling" || entry.kind === "scaling_terms")!
      expect(base.flatDamage).toBeCloseTo(own.stats.effectiveAttack * 0.6)
      expect(value(own, c1)).toBeUndefined()
      expect(value(evaluate(fischl, oz, [source, recipient], { onFieldBuildId: recipient.buildId }), c1)).toBeUndefined()
      expect(value(evaluate(fischl, oz, [source, recipient]), c1)).toBeUndefined()
      const arlecchino = build("Arlecchino", 2)
      expect(value(evaluate(arlecchino, "arlecchino.constellation.2.balemoon_bloodfire", [source]), c1)).toBeUndefined()
    }
    expect(additions[1]! - additions[0]!).toBeCloseTo(500 * 0.6)
  })

  it("prepares C2 from actual Pyro reaction pairs in either form and retains background recipients", () => {
    const source = build("Durin", 2)
    const samples = [
      ["Barbara", "barbara.normal.auto.first_hit", "hydro"],
      ["Kaeya", "kaeya.skill.frostgnaw", "cryo"],
      ["Nahida", "nahida.normal.auto.first_hit", "dendro"],
      ["RaidenShogun", bolt, "electro"],
      ["Sucrose", "sucrose.skill.astable_anemohypostasis_creation_6308", "anemo"],
      ["Ningguang", "ningguang.skill.jade_screen.skill_damage", "geo"]
    ] as const
    for (const [characterId, actionId, element] of samples) for (const form of [white, dark]) {
      const output = evaluate(build(characterId), actionId, [source], { activeEffectIds: [form] })
      expect(value(output, `durin.constellation.2.pyro_reaction.${element}_damage_bonus`)).toBe(0.5)
    }
    const noReaction = evaluate(source, skill, [build("Diluc")])
    expect(noReaction.appliedEffects.some(effect => effect.id.startsWith("durin.constellation.2."))).toBe(false)
    const multiple = evaluate(source, skill, [build("Nahida"), build("RaidenShogun")])
    expect(multiple.appliedEffects.filter(effect => effect.id === "durin.constellation.2.pyro_reaction.pyro_damage_bonus")).toHaveLength(1)
    const fischl = build("Fischl"), foreground = build("RaidenShogun")
    expect(value(evaluate(fischl, oz, [source, foreground], { onFieldBuildId: foreground.buildId }),
      "durin.constellation.2.pyro_reaction.electro_damage_bonus")).toBe(0.5)
    expect(value(evaluate(build("Ningguang"), "ningguang.skill.jade_screen.skill_damage", [source]),
      "durin.constellation.2.pyro_reaction.hydro_damage_bonus")).toBeUndefined()
  })

  it("does not confuse C2 Vaporize/Melt eligibility with A1 White-form resistance eligibility", () => {
    const source = build("Durin", 6), resistance = "durin.passive.light_spirit.white_flame_dragon.pyro_resistance_reduction"
    for (const characterId of ["Barbara", "Kaeya"]) {
      const output = evaluate(source, skill, [build(characterId)])
      expect(value(output, resistance)).toBeUndefined()
      expect(value(output, "durin.constellation.2.pyro_reaction.pyro_damage_bonus")).toBe(0.5)
    }
    for (const characterId of ["Nahida", "RaidenShogun", "Ningguang", "Sucrose"]) {
      const output = evaluate(source, skill, [build(characterId)])
      expect(value(output, resistance)).toBe(0.2)
      const extra = value(output, "durin.locked_passive.sublimation_hymn.white_flame_dragon.pyro_extra_resistance_reduction")
      expect(extra).toBe(characterId === "Sucrose" ? 0.15 : undefined)
    }
    const low = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const output = evaluate(low, skill, [build("Sucrose")])
    expect(value(output, resistance)).toBeUndefined()
    expect(value(output, "durin.locked_passive.sublimation_hymn.white_flame_dragon.pyro_extra_resistance_reduction")).toBeUndefined()
  })

  it("keeps white C1/C6 tied to the same manual form and rejects simultaneous forms", () => {
    const source = build("Durin", 6), recipient = build("RaidenShogun"), fischl = build("Fischl")
    const choices = listActiveCombatActionEffectOptionsForAction(getCombatActionDefinition(bolt)!)
      .filter(option => option.source.kind === "character" && option.source.characterId === "Durin")
    expect(choices.map(option => option.id)).toEqual([white, dark])
    for (const activeEffectIds of [[], [dark]]) {
      const output = evaluate(recipient, bolt, [source], { activeEffectIds })
      expect(value(output, c1)).toBeUndefined()
      expect(value(output, c6)).toBeUndefined()
    }
    expect(value(evaluate(fischl, oz, [source, recipient], { onFieldBuildId: recipient.buildId }), c6)).toBe(0.3)
    expect(() => evaluate(recipient, bolt, [source], { activeEffectIds: [white, dark] })).toThrow(/cannot stack/)
    const black = evaluate(source, skill, [build("Barbara")], { activeEffectIds: [dark] })
    expect(value(black, "durin.passive.light_spirit.dark_decay_dragon.vaporize_melt_bonus")).toBeUndefined()
    expect(value(black, c6)).toBeUndefined()
  })

  it("uses final source attack for capped A4, then adds C1 without multiplying it again", () => {
    const foreground = build("RaidenShogun")
    for (const constellation of [0, 1, 2, 3, 4, 5, 6]) for (const form of ["white", "dark"] as const) {
      for (const addedAttack of [0, 3000]) {
        const source = { ...build("Durin", constellation), artifacts: addedAttack === 0 ? [] : [{
          id: "durin.attack-fixture", slot: "plume" as const, rarity: 5 as const, level: 20,
          setId: "GladiatorsFinale", mainStat: { stat: "atk" as const, value: addedAttack }, substats: []
        }] }
        const output = evaluate(source, `durin.burst.${form === "white" ? "white_flame" : "dark_decay"}_dragon.single_hit`,
          [foreground], { activeEffectIds: [form === "white" ? white : dark], onFieldBuildId: foreground.buildId })
        const attack = output.stats.effectiveAttack
        const coefficient = db.getCharacterSkillParameter("Durin", "burst", form === "white" ? 6 : 7, constellation >= 3 ? 13 : 10)!
        expect(output.rotation.events).toHaveLength(1)
        const scaling = output.rotation.events[0]!.trace.find(entry => entry.kind === "scaling")!
        expect(scaling.kind).toBe("scaling")
        if (scaling.kind !== "scaling") throw new Error("Expected one authored dragon scaling term")
        expect(scaling.value).toBeCloseTo(attack)
        expect(scaling.coefficient).toBeCloseTo(coefficient * (1 + Math.min(attack * 0.0003, 0.75)))
        expect(scaling.flatDamage ?? 0).toBeCloseTo(form === "dark" && constellation >= 1 ? attack * 1.5 : 0)
        expect(value(output, "durin.constellation.4.burst_damage_bonus")).toBe(constellation >= 4 ? 0.4 : undefined)
        expect(value(output, "durin.constellation.6.burst_defense_ignore")).toBe(constellation >= 6 ? 0.3 : undefined)
        expect(value(output, "durin.constellation.6.dark_decay.extra_burst_defense_ignore")).toBe(
          constellation >= 6 && form === "dark" ? 0.4 : undefined)
        expect(value(output, c6)).toBe(constellation >= 6 && form === "white" ? 0.3 : undefined)
        expect(output.stats.talentMultiplier).toBeCloseTo(scaling.coefficient)
        expect(output.actionExpectedDamage).toBeCloseTo(output.rotation.events[0]!.expectedDamage)
      }
    }
    const low = { ...build("Durin", 1), level: 60, ascension: 3, talents: { normal: 4, skill: 4, burst: 4 } }
    const output = evaluate(low, "durin.burst.dark_decay_dragon.single_hit", [foreground],
      { activeEffectIds: [dark], onFieldBuildId: foreground.buildId })
    expect(output.rotation.events[0]!.trace.find(entry => entry.kind === "scaling")).toMatchObject({
      coefficient: db.getCharacterSkillParameter("Durin", "burst", 7, 4), flatDamage: output.stats.effectiveAttack * 1.5
    })
  })

  it("keeps manual forms on all reaction metrics and never leaves a flat-damage ghost hit", () => {
    const source = build("Durin", 6), foreground = build("Sucrose")
    for (const form of ["white", "dark"] as const) for (const suffix of ["", ".hydro_aura_vaporize", ".cryo_aura_melt"]) {
      const actionId = `durin.burst.${form === "white" ? "white_flame" : "dark_decay"}_dragon.single_hit${suffix}`
      const conditions = { activeEffectIds: [form === "white" ? white : dark], onFieldBuildId: foreground.buildId }
      const output = evaluate(source, actionId, [foreground], conditions)
      expect(output.actionExpectedDamage).toBeGreaterThan(0)
      expect(value(output, "durin.passive.light_spirit.dark_decay_dragon.vaporize_melt_bonus")).toBe(
        form === "dark" && suffix !== "" ? 0.4 : undefined)
      expect(value(output, "durin.locked_passive.sublimation_hymn.dark_decay_dragon.extra_vaporize_melt_bonus")).toBe(
        form === "dark" && suffix !== "" ? 0.3 : undefined)
      for (const activeEffectIds of [[], [form === "white" ? dark : white]]) {
        const rejected = evaluate(source, actionId, [foreground], { ...conditions, activeEffectIds })
        expect(rejected.rotation.events).toEqual([])
        expect(rejected.actionExpectedDamage).toBe(0)
        expect(rejected.stats.talentMultiplier).toBe(0)
      }
    }
  })
})
