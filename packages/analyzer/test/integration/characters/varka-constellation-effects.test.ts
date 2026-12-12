import {
  getCombatActionDefinition,
  listActiveCombatActionEffectOptionsForAction,
  xianglingNationalBuiltinBuild,
  type CombatActionMetadata
} from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const fourWindsAnemoActionId = "varka.skill.four_winds_ascension.anemo_damage"
const fourWindsHydroActionId = "varka.skill.four_winds_ascension.corresponding_hydro_damage"
const fourWindsPyroActionId = "varka.skill.four_winds_ascension.corresponding_pyro_damage"
const azureAnemoActionId = "varka.skill.azure_devour.anemo_damage"
const c2EffectId = "varka.constellation.2.journey_at_dawn.additional_anemo_strike.damage"
const c4TriggerEffectId = "varka.constellation.4.song_of_freedom.swirl_triggered.anemo_damage_bonus"
const c4HydroEffectId = "varka.constellation.4.song_of_freedom.hydro_swirl.anemo_and_hydro_damage_bonus"
const c4AnemoEffectId = "varka.constellation.4.song_of_freedom.prepared.anemo_damage_bonus"
const c6EffectId = "varka.constellation.6.mondstadt_steadfast.four_azure_fang_stacks.crit_damage"
const a4EffectId = "varka.passive.winds_vanguard.four_stacks.damage_bonus"
const c1ParameterId = "c1-lyrical-libation-original-damage-percent"
const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

function requireAction(actionId: string): CombatActionMetadata {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

function createBuild(
  characterId: CharacterBuild["characterId"],
  buildId: string,
  weaponId: string,
  constellation = 0,
  ascension = 6
): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({
      ...artifact,
      setId: "TestNoArtifactSet"
    })),
    ascension,
    buildId,
    characterId,
    constellation,
    label: `${characterId} 法尔伽集成测试配置`,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function createVarkaBuild(constellation: number, ascension = 6): CharacterBuild {
  return createBuild("Varka", `test.varka.c${constellation}.a${ascension}`, "FavoniusGreatsword", constellation, ascension)
}

function createTeammate(characterId: CharacterBuild["characterId"], index: number): CharacterBuild {
  const weaponId =
    characterId === "Venti" ? "FavoniusWarbow" : characterId === "Xiangling" ? "FavoniusLance" : "FavoniusSword"
  return createBuild(characterId, `test.varka.teammate.${characterId}.${index}`, weaponId)
}

function createScenario(
  constellation: number,
  actionId: string,
  teammates: CharacterBuild[],
  activeEffectIds: string[] = [],
  actionParameters?: Readonly<Record<string, number>>,
  ascension = 6,
  maximumReachable = true
): EvaluationScenario {
  return {
    conditions: {
      activeEffectIds,
      ...(actionParameters === undefined ? {} : { actionParameters }),
      enemyCount: 1,
      ...(maximumReachable ? { equipmentEffectMode: "maximum_reachable" as const } : {})
    },
    enemy: { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 },
    externalBuffs: [],
    gameDataVersion: gameData.getManifest().gameVersion,
    primary: createVarkaBuild(constellation, ascension),
    targetActionId: actionId,
    teammates
  }
}

function requireFirstScalingCoefficient(evaluation: ReturnType<typeof evaluateScenario>): number {
  const scaling = evaluation.rotation.events[0]?.trace.find((entry) => entry.kind === "scaling_terms")
  if (!scaling || scaling.kind !== "scaling_terms") throw new Error("Expected Varka's main hit scaling terms")
  const attackTerm = scaling.terms.find((term) => term.stat === "attack")
  if (!attackTerm) throw new Error("Expected Varka's main Attack scaling term")
  return attackTerm.coefficient
}

function requireAdditionalEvent(evaluation: ReturnType<typeof evaluateScenario>) {
  const event = evaluation.rotation.events.find((candidate) => candidate.id.endsWith(c2EffectId))
  if (!event) throw new Error("Expected Varka C2's independent additional Anemo hit")
  return event
}

function requireDamageBonus(evaluation: ReturnType<typeof evaluateScenario>, eventIndex: number): number {
  const damageBonus = evaluation.rotation.events[eventIndex]?.trace.find((entry) => entry.kind === "damage_bonus")
  if (!damageBonus || damageBonus.kind !== "damage_bonus") throw new Error("Expected a damage-bonus trace stage")
  return damageBonus.bonus
}

describe("Varka special actions and cumulative constellation effects", () => {
  it("prepares A4 and C6 together from Varka's reaction capability without equipment maximum mode", () => {
    const bennett = createTeammate("Bennett", 0)
    for (const [constellation, ascension, teammates, a4, c6] of [
      [0, 6, [bennett], true, false],
      [5, 6, [bennett], true, false],
      [6, 3, [bennett], false, false],
      [6, 4, [bennett], true, true],
      [6, 6, [createTeammate("Venti", 0)], false, false]
    ] as const) {
      const output = evaluateScenario(createScenario(constellation, fourWindsAnemoActionId,
        [...teammates], [], undefined, ascension, false), gameData)
      const applied = output.appliedEffects.map(effect => effect.id)
      expect(applied.includes(a4EffectId)).toBe(a4)
      expect(applied.includes(c6EffectId)).toBe(c6)
      if (a4) expect(output.appliedEffects.find(effect => effect.id === a4EffectId)?.value).toBeCloseTo(0.3)
      if (c6) expect(output.appliedEffects.find(effect => effect.id === c6EffectId)?.value).toBeCloseTo(0.8)
    }

    for (const [actionId, hasA4] of [
      ["varka.normal.auto.first_hit", true],
      ["varka.skill.windbound_execution.press", false]
    ] as const) {
      const output = evaluateScenario(createScenario(6, actionId, [bennett], [], undefined, 6, false), gameData)
      expect(output.appliedEffects.some(effect => effect.id === a4EffectId)).toBe(hasA4)
      expect(output.appliedEffects.filter(effect => effect.id === c6EffectId))
        .toEqual([expect.objectContaining({ value: 0.8 })])
    }
    const forced = evaluateScenario(createScenario(6, fourWindsAnemoActionId,
      [createTeammate("Venti", 0)], [a4EffectId, c6EffectId]), gameData)
    expect(forced.appliedEffects.some(effect => [a4EffectId, c6EffectId].includes(effect.id))).toBe(false)
  })

  it("keeps C1 on the main hit and includes C2 once only in the Anemo branch, without extra C6 operations", () => {
    const bennett = createTeammate("Bennett", 0)
    for (const actionId of [fourWindsAnemoActionId, azureAnemoActionId]) {
      for (const constellation of [1, 2, 6]) {
        const initial = evaluateScenario(createScenario(constellation, actionId, [bennett], [], undefined, 6, false), gameData)
        const consumed = evaluateScenario(createScenario(constellation, actionId, [bennett], [],
          { [c1ParameterId]: 100 }, 6, false), gameData)
        expect(requireFirstScalingCoefficient(initial)).toBeCloseTo(requireFirstScalingCoefficient(consumed) * 2)
        expect(initial.rotation.events).toHaveLength(constellation >= 2 ? 2 : 1)
        expect(initial.rotation.events[0]?.hitCount).toBe(actionId === azureAnemoActionId ? 2 : 1)
        if (constellation >= 2) {
          const extra = requireAdditionalEvent(initial)
          expect(extra.hitCount).toBe(1)
          expect(extra.trace[0]).toMatchObject({ kind: "scaling", coefficient: 8 })
          expect(extra.expectedDamage).toBeCloseTo(requireAdditionalEvent(consumed).expectedDamage)
          expect(requireDamageBonus(initial, 0) - requireDamageBonus(initial, 1)).toBeCloseTo(0.3)
        }
        const pyro = evaluateScenario(createScenario(constellation,
          actionId.replace(".anemo_damage", ".corresponding_pyro_damage"), [bennett], [], undefined, 6, false), gameData)
        expect(pyro.rotation.events).toHaveLength(1)
        expect(pyro.appliedEffects.some(effect => effect.id === c2EffectId)).toBe(false)
      }
    }
  })

  it("evaluates its party-derived special actions and cumulative constellation effects", () => {
    {
      const venti = createTeammate("Venti", 0)
      const bennett = createTeammate("Bennett", 1)
      const xiangling = createTeammate("Xiangling", 2)
      const furina = createTeammate("Furina", 3)
      const xingqiu = createTeammate("Xingqiu", 4)

      const noPhec = evaluateScenario(createScenario(0, fourWindsAnemoActionId, [venti]), gameData)
      const ascensionZeroOnePyro = evaluateScenario(
        createScenario(0, fourWindsAnemoActionId, [bennett], [], undefined, 0),
        gameData
      )
      const ascensionZeroTwoPyro = evaluateScenario(
        createScenario(0, fourWindsAnemoActionId, [bennett, xiangling], [], undefined, 0),
        gameData
      )
      const onePyro = evaluateScenario(createScenario(0, fourWindsAnemoActionId, [bennett]), gameData)
      const twoPyro = evaluateScenario(createScenario(0, fourWindsAnemoActionId, [bennett, xiangling]), gameData)
      const twoAnemo = evaluateScenario(createScenario(0, fourWindsAnemoActionId, [venti, bennett]), gameData)
      const bothFormations = evaluateScenario(
        createScenario(0, fourWindsAnemoActionId, [venti, bennett, xiangling]),
        gameData
      )

      expect(requireFirstScalingCoefficient(noPhec)).toBe(0)
      expect(requireFirstScalingCoefficient(ascensionZeroOnePyro)).toBeCloseTo(1.70352)
      expect(requireFirstScalingCoefficient(ascensionZeroTwoPyro)).toBeCloseTo(1.70352)
      expect(ascensionZeroOnePyro.appliedEffects.map((effect) => effect.id)).not.toContain(
        "varka.passive.dawn_winds_march.anemo_damage_bonus"
      )
      expect(requireFirstScalingCoefficient(onePyro)).toBeCloseTo(1.70352)
      expect(requireFirstScalingCoefficient(twoPyro)).toBeCloseTo(1.70352 * 1.4)
      expect(requireFirstScalingCoefficient(twoAnemo)).toBeCloseTo(1.70352 * 1.4)
      expect(requireFirstScalingCoefficient(bothFormations)).toBeCloseTo(1.70352 * 2.2)

      const pyroPriority = [bennett, furina, xingqiu]
      const pyroComponent = evaluateScenario(createScenario(0, fourWindsPyroActionId, pyroPriority), gameData)
      const impossibleHydroComponent = evaluateScenario(
        createScenario(0, fourWindsHydroActionId, pyroPriority),
        gameData
      )
      expect(requireFirstScalingCoefficient(pyroComponent)).toBeCloseTo(3.16368 * 1.4)
      expect(requireFirstScalingCoefficient(impossibleHydroComponent)).toBe(0)
      for (const teammates of [pyroPriority, [...pyroPriority].reverse()]) {
        expect(requireFirstScalingCoefficient(evaluateScenario(
          createScenario(0, fourWindsAnemoActionId, teammates), gameData
        ))).toBeCloseTo(1.70352 * 1.4)
      }
      expect(requireFirstScalingCoefficient(evaluateScenario(
        createScenario(0, fourWindsPyroActionId, pyroPriority, [], undefined, 0), gameData
      ))).toBeCloseTo(3.16368)

      expect(() =>
        evaluateScenario(
          createScenario(0, fourWindsAnemoActionId, [bennett], [], { "derived-phec-party-state": 1 }),
          gameData
        )
      ).toThrow("must be an allowed integer")
    }

    {
      const azure = requireAction(azureAnemoActionId)
      expect(azure.attackKind).toBe("charged")
      expect(azure.talentSlot).toBe("normal")
      expect(azure.parameterReferences).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ groupId: "skill", parameterIndex: 16, talentSlot: "skill" })
        ])
      )
    }

    {
      const bennett = createTeammate("Bennett", 0)
      const c0 = evaluateScenario(createScenario(0, fourWindsAnemoActionId, [bennett]), gameData)
      const c1 = evaluateScenario(createScenario(1, fourWindsAnemoActionId, [bennett]), gameData)
      const c2 = evaluateScenario(createScenario(2, fourWindsAnemoActionId, [bennett]), gameData)
      const c2WithoutMaximumMode = evaluateScenario(
        createScenario(2, fourWindsAnemoActionId, [bennett], [], undefined, 6, false),
        gameData
      )

      expect(c1.actionExpectedDamage).toBeCloseTo(c0.actionExpectedDamage * 2)
      expect(c1.appliedEffects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: "varka.passive.winds_vanguard.four_stacks.damage_bonus",
            target: "damageBonus",
            value: 0.3
          }),
          expect.objectContaining({
            id: "varka.passive.dawn_winds_march.anemo_damage_bonus",
            target: "damageBonus",
            value: expect.closeTo(Math.min(c1.stats.effectiveAttack * 0.0001, 0.25), 10)
          })
        ])
      )
      expect(c1.rotation.events).toHaveLength(1)
      expect(c2.rotation.events).toHaveLength(2)
      expect(c2WithoutMaximumMode.rotation.events).toHaveLength(2)
      expect(c2WithoutMaximumMode.appliedEffects.map((effect) => effect.id)).toEqual(
        expect.arrayContaining(["varka.passive.dawn_winds_march.anemo_damage_bonus", c2EffectId])
      )
      expect(c2WithoutMaximumMode.appliedEffects.map((effect) => effect.id)).toContain(
        "varka.passive.winds_vanguard.four_stacks.damage_bonus"
      )
      expect(c2.appliedEffects).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: c2EffectId, target: "additionalDamageEvent", value: 8 })])
      )

      const c2Event = requireAdditionalEvent(c2)
      expect(c2Event).toMatchObject({ element: "anemo", hitCount: 1 })
      expect(c2Event.trace[0]).toMatchObject({ coefficient: 8, kind: "scaling", stat: "attack" })
      expect(requireDamageBonus(c2, 0) - requireDamageBonus(c2, 1)).toBeCloseTo(0.3)
    }

    {
      const bennett = createTeammate("Bennett", 0)
      const c2 = evaluateScenario(createScenario(2, fourWindsAnemoActionId, [bennett]), gameData)
      const c3 = evaluateScenario(createScenario(3, fourWindsAnemoActionId, [bennett]), gameData)
      const c4 = evaluateScenario(createScenario(4, fourWindsAnemoActionId, [bennett]), gameData)
      const c5 = evaluateScenario(createScenario(5, fourWindsAnemoActionId, [bennett]), gameData)
      const c6 = evaluateScenario(createScenario(6, fourWindsAnemoActionId, [bennett]), gameData)

      expect(requireFirstScalingCoefficient(c3)).toBeGreaterThan(requireFirstScalingCoefficient(c2))
      expect(requireAdditionalEvent(c2).trace[0]).toMatchObject({ coefficient: 8 })
      expect(requireAdditionalEvent(c3).trace[0]).toMatchObject({ coefficient: 8 })
      expect(c3.appliedEffects).toEqual(
        expect.arrayContaining([expect.objectContaining({ target: "talentLevel", value: 3 })])
      )
      expect(c5.actionExpectedDamage).toBeCloseTo(c4.actionExpectedDamage)
      expect(c6.stats.critDamage - c5.stats.critDamage).toBeCloseTo(0.8)
      expect(c6.appliedEffects).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: c6EffectId, target: "critDamage", value: 0.8 })])
      )
      expect(c6.rotation.events[0]!.expectedDamage).toBeGreaterThan(c5.rotation.events[0]!.expectedDamage)
      expect(requireAdditionalEvent(c6).expectedDamage).toBeGreaterThan(requireAdditionalEvent(c5).expectedDamage)
    }

    {
      const bennett = createTeammate("Bennett", 0)
      const anemoAction = requireAction(fourWindsAnemoActionId)
      const pyroAction = requireAction(fourWindsPyroActionId)

      expect(listActiveCombatActionEffectOptionsForAction(anemoAction).map((option) => option.id)).not.toContain(
        c4TriggerEffectId
      )
      expect(listActiveCombatActionEffectOptionsForAction(pyroAction).map((option) => option.id)).not.toContain(
        c4TriggerEffectId
      )

      const anemoBaseline = evaluateScenario(createScenario(3, fourWindsAnemoActionId, [bennett]), gameData)
      const anemoC4 = evaluateScenario(
        createScenario(4, fourWindsAnemoActionId, [bennett]),
        gameData
      )
      const pyroBaseline = evaluateScenario(createScenario(3, fourWindsPyroActionId, [bennett]), gameData)
      const pyroC4 = evaluateScenario(
        createScenario(4, fourWindsPyroActionId, [bennett]),
        gameData
      )

      expect(anemoC4.stats.damageBonus - anemoBaseline.stats.damageBonus).toBeCloseTo(0.2)
      expect(pyroC4.stats.damageBonus - pyroBaseline.stats.damageBonus).toBeCloseTo(0.2)
      expect(anemoC4.appliedEffects.map((effect) => effect.id)).toContain(c4AnemoEffectId)
      expect(pyroC4.appliedEffects.map((effect) => effect.id)).toContain(c4TriggerEffectId)
      expect(requireAdditionalEvent(anemoC4).expectedDamage).toBeGreaterThan(
        requireAdditionalEvent(anemoBaseline).expectedDamage
      )
      const multiple = evaluateScenario(createScenario(4, fourWindsAnemoActionId,
        [bennett, createTeammate("Xingqiu", 1)], [c4TriggerEffectId, c4HydroEffectId]), gameData)
      expect(multiple.appliedEffects.filter(effect => effect.id.startsWith("varka.constellation.4.")))
        .toEqual([expect.objectContaining({ id: c4AnemoEffectId, value: 0.2 })])
      const forcedHydro = evaluateScenario(createScenario(4, fourWindsHydroActionId, [bennett], [c4HydroEffectId]), gameData)
      expect(forcedHydro.appliedEffects.some(effect => effect.id === c4HydroEffectId)).toBe(false)
    }
  })

  it("retains C4 for foreground and background teammates while qualifying each element and source rank", () => {
    const varka = createVarkaBuild(4), bennett = createTeammate("Bennett", 0)
    const fischl = createBuild("Fischl", "test.varka.background-fischl", "FavoniusWarbow")
    const base = createScenario(4, fourWindsAnemoActionId, [bennett, fischl])
    for (const [primary, targetActionId, teammates] of [
      [bennett, "bennett.burst.initial_hit", [varka, fischl]],
      [fischl, "fischl.skill.nightrider.oz.level_one_bolt", [varka, bennett]]
    ] as const) {
      const input = { ...base, primary, targetActionId, teammates: [...teammates],
        conditions: { ...base.conditions, onFieldBuildId: bennett.buildId } }
      const output = evaluateScenario(input, gameData)
      expect(output.appliedEffects.filter(effect => effect.id.startsWith("varka.constellation.4.")))
        .toEqual([expect.objectContaining({ sourceId: varka.buildId, value: 0.2 })])
      const locked = evaluateScenario({ ...input, teammates: input.teammates.map(member =>
        member.characterId === "Varka" ? { ...member, constellation: 3 } : member) }, gameData)
      expect(locked.appliedEffects.some(effect => effect.id.startsWith("varka.constellation.4."))).toBe(false)
    }
    const noReaction = evaluateScenario(createScenario(4, fourWindsAnemoActionId, [createTeammate("Venti", 0)]), gameData)
    expect(noReaction.appliedEffects.some(effect => effect.id.startsWith("varka.constellation.4."))).toBe(false)
  })
})
