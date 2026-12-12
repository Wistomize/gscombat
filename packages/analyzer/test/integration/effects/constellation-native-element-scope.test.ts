import {
  auditCombatConstellations, getCharacterCombatDefinition, getCombatActionDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `support-scope.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, refinement: 1, level: 90, ascension: 6 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, targetActionId, teammates, externalBuffs: [],
    conditions: { activeEffectIds, enemyCount: 1, equipmentEffectMode: "maximum_reachable" } }
}

function requireAction(id: string) {
  const action = getCombatActionDefinition(id)
  if (!action) throw new Error(`Missing action ${id}`)
  return action
}

const bennett = build("Bennett", "DullBlade")
const lisa = build("Lisa", "ApprenticesNotes")
const c2Effects = [
  "xilonen.constellation.2.geo.damage_bonus", "xilonen.constellation.2.pyro.attack_percent",
  "xilonen.constellation.2.hydro.hp_percent", "xilonen.constellation.2.cryo.crit_damage"
]

describe("reviewed support constellation ownership and recipient scope", () => {
  it("owns every existing gate once while preserving explicit incomplete clauses", () => {
    for (const characterId of ["Shenhe", "Gorou", "Xilonen"]) {
      const coverage = getCharacterCombatDefinition(characterId)!
      const definitions = coverage.constellations!
      const audit = auditCombatConstellations(coverage, definitions)
      expect(definitions.map((entry) => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(audit.errors).toEqual([])
      if (characterId !== "Xilonen") {
        // Gorou's C4 healing and Shenhe's C6 hit-quota exemption are both implemented.
        expect(audit.pending).toEqual([])
        expect(audit.complete).toBe(true)
        if (characterId === "Gorou") {
          expect(coverage.metrics?.some((metric) => metric.id === "gorou.constellation.4.general_glory.single_healing"))
            .toBe(true)
        }
      } else {
        expect(audit.pending.length).toBeGreaterThan(0)
        expect(audit.complete).toBe(false)
      }
      expect(coverage.talentLevelConstellationBonuses).toEqual([
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ])
      const sourceRows = gameData.getCharacterConstellations(characterId)
      expect(sourceRows.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5, 6])
    }
  })

  it("applies every Xilonen C2 branch by native element even on physical hits, including C6", () => {
    const cases = [
      { characterId: "Noelle", weapon: "WasterGreatsword", action: "noelle.normal.auto.first_hit",
        effect: c2Effects[0]!, target: "damageBonus", value: 0.5 },
      { characterId: "Xiangling", weapon: "BeginnersProtector", action: "xiangling.normal.auto.first_hit",
        effect: c2Effects[1]!, target: "attackPercent", value: 0.45 },
      { characterId: "Xingqiu", weapon: "DullBlade", action: "xingqiu.normal.auto.first_hit",
        effect: c2Effects[2]!, target: "hpPercent", value: 0.45 },
      { characterId: "Kaeya", weapon: "DullBlade", action: "kaeya.normal.auto.first_hit",
        effect: c2Effects[3]!, target: "critDamage", value: 0.6 }
    ]
    for (const row of cases) for (const constellation of [1, 2, 6]) {
      const source = build("Xilonen", "DullBlade", constellation)
      const primary = build(row.characterId, row.weapon)
      const result = evaluateScenario(scenario(primary, row.action, [source, bennett, lisa]), gameData)
      const effects = result.appliedEffects.filter((effect) => c2Effects.includes(effect.id))
      if (constellation < 2) expect(effects).toEqual([])
      else expect(effects).toEqual([expect.objectContaining({ id: row.effect, target: row.target,
        sourceId: source.buildId, value: row.value })])
    }
  })

  it("does not turn a Pyro recipient into a Cryo recipient when the hit element is overridden", () => {
    const primary = build("Xiangling", "BeginnersProtector")
    const source = build("Xilonen", "DullBlade", 6)
    // Exercise the same effective-element input used by declared infusion events, without fabricating another kit.
    const result = resolveCombatActionEffects({
      action: requireAction("xiangling.normal.auto.first_hit"), primary, teammates: [source, bennett, lisa],
      effectiveElements: ["cryo"], primaryElement: "pyro", activeEffectIds: c2Effects,
      baseEnergyRecharge: 1, enemyCount: 1, gameData,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId }
    })
    expect(result.appliedEffects.filter((effect) => c2Effects.includes(effect.id))).toEqual([
      expect.objectContaining({ id: c2Effects[1], target: "attackPercent", value: 0.45, sourceId: source.buildId })
    ])
  })

  it("retains Xilonen C2 party stats for a background recipient without changing the active character", () => {
    const primary = build("Yelan", "HuntersBow")
    const source = build("Xilonen", "DullBlade", 6)
    const current = scenario(primary, "yelan.burst.exquisite_throw.single_wave", [source, bennett])
    for (const onFieldBuildId of [undefined, source.buildId, bennett.buildId]) {
      const result = evaluateScenario({ ...current, conditions: { ...current.conditions,
        ...(onFieldBuildId ? { onFieldBuildId } : {}) } }, gameData)
      expect(result.appliedEffects.filter((effect) => c2Effects.includes(effect.id))).toEqual([
        expect.objectContaining({ id: c2Effects[2], target: "hpPercent", value: 0.45, sourceId: source.buildId })
      ])
    }
  })

  it("counts Gorou's Geo party members for a Hydro character's Geo reaction, selecting only one tier", () => {
    const primary = build("Columbina", "ApprenticesNotes")
    const source = build("Gorou", "HuntersBow", 6)
    const additional = [build("Noelle", "WasterGreatsword"), build("Zhongli", "BeginnersProtector")]
    const tiers = [
      "gorou.constellation.6.valorous_hound.one_geo.crit_damage",
      "gorou.constellation.6.valorous_hound.two_geo.crit_damage",
      "gorou.constellation.6.valorous_hound.three_or_more_geo.crit_damage"
    ]
    for (const [index, value] of [0.1, 0.2, 0.4].entries()) {
      const current = scenario(primary, "columbina.skill.eternal_tides.gravity_interference.lunar_crystallize",
        [source, ...additional.slice(0, index)], [tiers[index]!])
      const result = evaluateScenario(current, gameData)
      expect(result.appliedEffects.filter((effect) => tiers.includes(effect.id))).toEqual([
        expect.objectContaining({ id: tiers[index], target: "critDamage", sourceId: source.buildId, value })
      ])
      const unselected = evaluateScenario({ ...current, conditions: { ...current.conditions, activeEffectIds: [] } }, gameData)
      expect(unselected.appliedEffects.some((effect) => tiers.includes(effect.id))).toBe(false)
    }
  })

  it("retains Gorou C6 for background Geo damage but excludes the field's foreground-only flat DEF", () => {
    const primary = build("Albedo", "DullBlade")
    const source = build("Gorou", "HuntersBow", 6)
    const c6 = "gorou.constellation.6.valorous_hound.two_geo.crit_damage"
    const current = scenario(primary, "albedo.skill.transient_blossom", [source, bennett], [c6])
    const result = evaluateScenario({ ...current, conditions: { ...current.conditions, onFieldBuildId: bennett.buildId } }, gameData)
    expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: c6, value: 0.2 }))
    expect(result.appliedEffects.some((effect) => effect.id === "gorou.skill.field.defense_buff")).toBe(false)
  })
})
