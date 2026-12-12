import {
  bennettNationalBuiltinBuild,
  getCombatActionDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario,
  type CombatActionMetadata
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveActiveElementOverrideWindows } from "../../../src/effects/active-element-overrides.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

function requireAction(actionId: string): CombatActionMetadata {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Expected action ${actionId}`)
  return action
}

function createChongyunBuild(): CharacterBuild {
  return {
    ...raidenNationalBuiltinBuild,
    buildId: "test.chongyun.source",
    characterId: "Chongyun",
    talents: { ...raidenNationalBuiltinBuild.talents, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 5, weaponId: "FavoniusGreatsword" }
  }
}

describe("active elemental override effects", () => {
  it("infuses the existing Xinyan charged hit only with the selected C6 field and rejects competing fields", () => {
    const xinyan = { ...createChongyunBuild(), characterId: "Xinyan", buildId: "test.xinyan", constellation: 6 }
    const bennett = { ...bennettNationalBuiltinBuild, constellation: 6 }
    const targetActionId = "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit"
    const scenario = { ...raidenNationalBuiltinScenario, primary: xinyan, teammates: [bennett], targetActionId,
      externalBuffs: [], conditions: { activeEffectIds: ["bennett.burst.field"], enemyCount: 1 } }
    const infused = evaluateScenario(scenario, gameData)
    expect(infused.rotation.events[0]?.element).toBe("pyro")
    expect(infused.appliedEffects.some(effect => effect.id === "bennett.constellation.6.pyro_infusion")).toBe(true)
    for (const lower of [0, 5]) {
      const result = evaluateScenario({ ...scenario, teammates: [{ ...bennett, constellation: lower }] }, gameData)
      expect(result.rotation.events[0]?.element).toBe("physical")
    }
    expect(evaluateScenario({ ...scenario, conditions: { activeEffectIds: [], enemyCount: 1 } }, gameData)
      .rotation.events[0]?.element).toBe("physical")
    expect(() => evaluateScenario({ ...scenario, teammates: [bennett, createChongyunBuild()], conditions: {
      activeEffectIds: ["bennett.burst.field", "chongyun.skill.chonghuas_frost_field"], enemyCount: 1
    } }, gameData)).toThrow("overlap on charged_attack")
  })

  it("uses the same evaluator for an explicitly infusible plunge without granting background or unknown presence", () => {
    const primary = { ...bennettNationalBuiltinBuild, constellation: 6 }
    const base = requireAction("bennett.normal.auto.first_hit")
    const event = base.timeline!.damageEvents[0]
    if (event.damagePartId === undefined) throw new Error("Expected a direct physical fixture event")
    const action: CombatActionMetadata = { ...base, attackKind: "plunge", fieldPresence: "any", timeline: {
      ...base.timeline!, damageEvents: [{ ...event, elementOverrideTarget: "plunging_attack" }]
    } }
    const input = { activeEffectIds: ["bennett.burst.field"], gameData, primary, targetAction: action, teammates: [] }
    const collector = new ConstellationExplanationCollector(primary, action.id)
    const windows = resolveActiveElementOverrideWindows({ ...input,
      constellationObserver: collector,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId } })
    expect(windows).toHaveLength(1)
    expect(windows[0]?.target).toBe("plunging_attack")
    const result = evaluateDeclaredDirectScenarioAction({ action, build: primary, buffs: [], gameData,
      enemy: raidenNationalBuiltinScenario.enemy, rotationElementOverrides: windows })
    expect(result.rotation.events[0]?.element).toBe("pyro")
    const explain = (observer: ConstellationExplanationCollector, evaluation: typeof result) => observer.finishDamage(
      evaluation.appliedEffects, action.id, [], evaluation.rotation.events.length > 0,
      evaluation.rotation.events.flatMap(hit => hit.hitCount > 0 && hit.elementOverride ? [hit.elementOverride.id] : [])
    ).clauses.flatMap(clause => clause.references).find(reference => reference.kind === "element_override" &&
      reference.id === "bennett.constellation.6.pyro_infusion.plunging_attack")
    expect(explain(collector, result)?.status).toBe("applied")
    for (const onFieldBuildId of [null, "different.foreground"]) {
      const observer = new ConstellationExplanationCollector(primary, action.id)
      expect(resolveActiveElementOverrideWindows({ ...input,
        constellationObserver: observer,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })).toEqual([])
      const physical = evaluateDeclaredDirectScenarioAction({ action, build: primary, buffs: [], gameData,
        enemy: raidenNationalBuiltinScenario.enemy, rotationElementOverrides: [],
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } })
      expect(explain(observer, physical)).toMatchObject({ status: "condition_unmet", reason: expect.stringContaining("真实前台") })
    }
    const emptyAction: CombatActionMetadata = { ...action, timeline: { ...action.timeline!,
      damageEvents: [{ ...action.timeline!.damageEvents[0]!, hitCount: 0 }] } }
    const observer = new ConstellationExplanationCollector(primary, action.id)
    const emptyWindows = resolveActiveElementOverrideWindows({ ...input, targetAction: emptyAction,
      constellationObserver: observer, fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId } })
    expect(emptyWindows).toHaveLength(1)
    const empty = evaluateDeclaredDirectScenarioAction({ action: emptyAction, build: primary, buffs: [], gameData,
      enemy: raidenNationalBuiltinScenario.enemy, rotationElementOverrides: emptyWindows })
    expect(empty.rotation.events).toHaveLength(0)
    expect(explain(observer, empty)).toMatchObject({ status: "condition_unmet", reason: expect.stringContaining("没有命中实际使用") })
    expect(resolveActiveElementOverrideWindows({ ...input,
      targetAction: requireAction("bennett.burst.initial_hit") })).toEqual([])
  })
  it("derives a primary build's Cryo normal-attack window from an active Chongyun field", () => {
    const chongyun = createChongyunBuild()
    const windows = resolveActiveElementOverrideWindows({
      activeEffectIds: ["chongyun.skill.chonghuas_frost_field"],
      gameData,
      primary: chongyun,
      targetAction: requireAction("chongyun.normal.auto.first_hit"),
      teammates: []
    })

    expect(windows).toEqual([
      {
        element: "cryo",
        end: 1,
        id: "chongyun.skill.chonghuas_frost_field",
        ownerId: chongyun.buildId,
        start: 0,
        target: "normal_attack"
      }
    ])
  })

  it("rejects an active field whose source character is absent from the configured team", () => {
    expect(() =>
      resolveActiveElementOverrideWindows({
        activeEffectIds: ["chongyun.skill.chonghuas_frost_field"],
        gameData,
        primary: raidenNationalBuiltinBuild,
        targetAction: requireAction("raiden.burst.initial_slash"),
        teammates: []
      })
    ).toThrow("requires Chongyun to be present")
  })

  it("does not construct a melee infusion window for an ineligible bow user", () => {
    const amber: CharacterBuild = {
      ...raidenNationalBuiltinBuild,
      buildId: "test.amber.primary",
      characterId: "Amber",
      talents: { ...raidenNationalBuiltinBuild.talents, normal: 10 },
      weapon: { ascension: 6, level: 90, refinement: 5, weaponId: "FavoniusWarbow" }
    }
    const windows = resolveActiveElementOverrideWindows({
      activeEffectIds: ["chongyun.skill.chonghuas_frost_field"],
      gameData,
      primary: amber,
      targetAction: requireAction("amber.normal.auto.first_hit"),
      teammates: [createChongyunBuild()]
    })

    expect(windows).toEqual([])
  })

  it("requires Bennett C6 before creating its field-gated Pyro normal-attack window", () => {
    const c5Bennett = { ...bennettNationalBuiltinBuild, buildId: "test.bennett.c5", constellation: 5 }
    const c6Bennett = { ...c5Bennett, buildId: "test.bennett.c6", constellation: 6 }
    const input = {
      activeEffectIds: ["bennett.burst.field", "bennett.constellation.6.pyro_infusion"],
      gameData,
      primary: c5Bennett,
      targetAction: requireAction("bennett.normal.auto.first_hit"),
      teammates: []
    }

    expect(() => resolveActiveElementOverrideWindows(input)).toThrow(
      "Active effect bennett.constellation.6.pyro_infusion requires Bennett constellation 6"
    )

    expect(
      resolveActiveElementOverrideWindows({
        ...input,
        activeEffectIds: ["bennett.constellation.6.pyro_infusion"],
        primary: c6Bennett
      })
    ).toEqual([])

    expect(resolveActiveElementOverrideWindows({ ...input, primary: c6Bennett })).toEqual([
      {
        element: "pyro",
        end: 1,
        id: "bennett.constellation.6.pyro_infusion",
        ownerId: c6Bennett.buildId,
        start: 0,
        target: "normal_attack"
      }
    ])
  })
})
