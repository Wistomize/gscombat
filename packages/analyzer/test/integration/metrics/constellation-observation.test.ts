import { bennettNationalBuiltinBuild, getCombatActionDefinition, getCombatMetricDefinition, type CombatScalarMetricDefinition } from "@gscombat/content"
import type { CharacterBuild, ConstellationExplanation } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it, vi } from "vitest"
import { evaluateCombatMetric, type EvaluateCombatMetricInput } from "../../../src/metrics/evaluate.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"
import * as capabilities from "../../../src/scenario/capabilities.js"
import * as sourceStats from "../../../src/evaluators/source-stats.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())

function character(characterId: string, weaponId: string, constellation = 6): CharacterBuild {
  return { ...structuredClone(bennettNationalBuiltinBuild), characterId, buildId: `support-observer.${characterId}`,
    artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function references(explanation: ConstellationExplanation, rank: number) {
  return explanation.clauses.filter(clause => clause.rank === rank).flatMap(clause => clause.references)
}

/** Checks every existing result field and actual parameter reads, not just the final scalar. */
function observed(input: Omit<EvaluateCombatMetricInput, "gameData">, evaluate = evaluateCombatMetric) {
  const reads = vi.spyOn(db, "getCharacterSkillParameter")
  const characterReads = vi.spyOn(db, "getCharacter")
  const weaponReads = vi.spyOn(db, "getWeapon")
  const capabilityQueries = vi.spyOn(capabilities, "findCapabilityProviders")
  const sourceQueries = vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps")
  try {
    const plain = evaluate({ ...input, gameData: db })
    const count = reads.mock.calls.length
    const entityCounts = [characterReads.mock.calls.length, weaponReads.mock.calls.length]
    const capabilityCount = capabilityQueries.mock.calls.length, sourceCount = sourceQueries.mock.calls.length
    reads.mockClear()
    characterReads.mockClear()
    weaponReads.mockClear()
    capabilityQueries.mockClear()
    sourceQueries.mockClear()
    const result = evaluate({ ...input, gameData: db, collectConstellationExplanation: true })
    expect(reads.mock.calls).toHaveLength(count)
    expect([characterReads.mock.calls.length, weaponReads.mock.calls.length]).toEqual(entityCounts)
    expect(capabilityQueries.mock.calls).toHaveLength(capabilityCount)
    expect(sourceQueries.mock.calls).toHaveLength(sourceCount)
    const { constellationExplanation, ...numbers } = result
    expect(numbers).toEqual(plain)
    expect(constellationExplanation).toMatchObject({ scope: "support_execution", metricId: input.metricId,
      buildId: input.build.buildId, characterId: input.build.characterId })
    return { result, explanation: constellationExplanation! }
  } finally {
    reads.mockRestore(); characterReads.mockRestore(); weaponReads.mockRestore()
    capabilityQueries.mockRestore(); sourceQueries.mockRestore()
  }
}

describe("formal support constellation observations", () => {
  it("separates source scaling from unrelated party buffs and critical damage in completed formulas", () => {
    const teammate = character("Jean", "DullBlade", 0)
    for (const [source, weapon, metricId, rank, suffix] of [
      ["Bennett", "DullBlade", "bennett.burst.field.heal_tick", 1, "field_attack_bonus"],
      ["Bennett", "DullBlade", "bennett.burst.field.attack_buff", 1, "field_attack_bonus"],
      ["Vodyanitsa", "ApprenticesNotes", "vodyanitsa.skill.distant_song.heal", 1, ".attack"],
      ["Xinyan", "WasterGreatsword", "xinyan.skill.sweeping_fervor.level_three_shield.base_absorption", 6, "defense_to_flat_attack"],
      ["Illuga", "BeginnersProtector", "illuga.burst.song_of_the_nightbird.single_geo_damage_bonus", 6, "extra_crit_rate"],
      ["YumemizukiMizuki", "ApprenticesNotes", "yumemizuki_mizuki.constellation.4.snack.additional_low_hp_party_heal", 6, "over_500.crit_damage"]
    ] as const) {
      const build = character(source, weapon)
      const { explanation } = observed({ build, metricId, context: { teammates: [teammate],
        onFieldBuildId: teammate.buildId, recipient: { buildId: metricId.includes("snack") ? build.buildId : teammate.buildId,
          currentHpFraction: 0.5, isWithinSourceArea: true } } })
      expect(references(explanation, rank).find(ref => ref.id.endsWith(suffix))?.status, metricId).toBe("metric_irrelevant")
    }
  })

  it("distinguishes a gated after-share shield from the source's actual attack gains", () => {
    const build = character("Nicole", "ApprenticesNotes")
    const metricId = "nicole.skill.sacred_word_revelation.unseen_light.blazing_light_shield.initial_absorption"
    for (const known of [true, false]) {
      const { result, explanation } = observed({ build, metricId, context: {
        ...(known ? { onFieldBuildId: build.buildId } : {}), recipient: { buildId: build.buildId }
      } })
      expect(result.value > 0).toBe(known)
      expect(references(explanation, 2).find(ref => ref.id.endsWith("grace.flat_attack"))?.status)
        .toBe(known ? "applied" : "condition_unmet")
      expect(references(explanation, 6).find(ref => ref.id.endsWith("guidance.flat_attack"))?.status).not.toBe("applied")
    }
  })

  it("rules out Sigewinne's burst-only crit on her two heals and self shield without changing their results", () => {
    const effects = ["sigewinne.constellation.6.most_radiant_sprite.healing_crit_rate",
      "sigewinne.constellation.6.most_radiant_sprite.healing_crit_damage"]
    const teammate = character("Jean", "DullBlade", 0)
    for (const [metricId, target] of [
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick", "teammate"],
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal", "self"],
      ["sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield", "self"]
    ] as const) {
      const values = []
      for (const [rank, staleEffectIds] of [[5, false], [6, false], [6, true]] as const) {
        const build = character("Sigewinne", "HuntersBow", rank)
        const { result, explanation } = observed({ build, metricId, context: {
          teammates: [teammate], onFieldBuildId: build.buildId, activeEffectIds: staleEffectIds ? effects : [],
          recipient: { buildId: target === "self" ? build.buildId : teammate.buildId, isWithinSourceArea: true }
        } })
        const refs = references(explanation, 6)
        const status = rank < 6 ? "locked" : "metric_irrelevant"
        for (const id of effects) expect(refs.find(ref => ref.id === id)?.status, metricId).toBe(status)
        expect(refs.find(ref => ref.kind === "scenario_effect_option")?.status, metricId).toBe(status)
        values.push(result.value)
      }
      expect(values[0]).toBeGreaterThan(0)
      expect(new Set(values).size).toBe(1)
    }
  })

  it("does not treat Nilou's personal crit as a multiplier on her HP-based Bountiful Core bonus", () => {
    const recipient = character("Collei", "HuntersBow", 0)
    const values = [5, 6].map(rank => {
      const build = { ...character("Nilou", "DullBlade", rank), artifacts: [{
        ...bennettNationalBuiltinBuild.artifacts[0]!, setId: "TestNoArtifactSet",
        mainStat: { stat: "hp" as const, value: 36000 }, substats: []
      }] }
      const { result, explanation } = observed({ build, metricId: "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus",
        context: { teammates: [recipient], recipient: { buildId: recipient.buildId }, onFieldBuildId: recipient.buildId } })
      for (const suffix of ["crit_rate", "crit_damage"]) expect(references(explanation, 6)).toContainEqual(
        expect.objectContaining({ id: `nilou.constellation.6.frostbreakers_melody.${suffix}`,
          status: rank === 5 ? "locked" : "metric_irrelevant" }))
      return result.value
    })
    expect(values[0]).toBeGreaterThan(0)
    expect(values[0]).toBeLessThan(4)
    expect(values[1]).toBe(values[0])
  })

  it("separates Dahlia's shield strength and attack speed by the selected support formula", () => {
    const shield = "dahlia.burst.radiant_psalter.favonian_favor.base_absorption"
    const speed = "dahlia.burst.radiant_psalter.favonian_favor.attack_speed_bonus"
    const recipient = character("Jean", "DullBlade", 0)
    for (const constellation of [1, 6]) for (const metricId of [shield, speed]) {
      const build = character("Dahlia", "DullBlade", constellation)
      for (const onFieldBuildId of [recipient.buildId, undefined]) {
        const { result, explanation } = observed({ build, metricId, context: {
          teammates: [recipient], ...(onFieldBuildId ? { onFieldBuildId } : {}),
          recipient: { buildId: recipient.buildId }
        } })
        if (onFieldBuildId) expect(result.value).toBeGreaterThan(0)
        else expect(result.value).toBe(0)
        for (const [rank, id, applicable] of [
          [2, "dahlia.constellation.2.renewed_shield.strength", metricId === shield],
          [6, "dahlia.constellation.6.favonian_favor.attack_speed", metricId === speed]
        ] as const) {
          const status = constellation < rank ? "locked" : !applicable ? "metric_irrelevant"
            : onFieldBuildId ? "applied" : "condition_unmet"
          expect(references(explanation, rank).find(ref => ref.id === id)?.status, metricId + ": " + id).toBe(status)
        }
      }
    }
  })

  it("explains party-only stats excluded from the support source without attributing them to the recipient", () => {
    const cases = [
      { characterId: "Citlali", weaponId: "ApprenticesNotes", rank: 2,
        status: "metric_irrelevant",
        metricId: "citlali.skill.dawnfrost_darkstar.opal_shield.base_absorption",
        effectId: "citlali.constellation.2.heart_devourers_travail.on_field_elemental_mastery" },
      { characterId: "Iansan", weaponId: "BeginnersProtector", rank: 2,
        status: "metric_irrelevant",
        metricId: "iansan.passive.kinetic_energy_gradient_test.warming_up.heal_tick",
        effectId: "iansan.constellation.2.no_laziness_in_fitness.standard_action.off_field.attack_percent" },
      { characterId: "Illuga", weaponId: "BeginnersProtector", rank: 6,
        // The scalar consumes a shared source snapshot: retain its actual Moonsign rejection.
        status: "condition_unmet",
        metricId: "illuga.burst.song_of_the_nightbird.single_lunar_crystallize_bonus",
        effectId: "illuga.constellation.6.lightkeepers_oath.full_moonsign.extra_elemental_mastery" }
    ]
    for (const entry of cases) for (const constellation of [entry.rank - 1, 6]) {
      const build = character(entry.characterId, entry.weaponId, constellation)
      const recipient = character("Jean", "DullBlade")
      const { explanation } = observed({ build, metricId: entry.metricId, context: {
        teammates: [recipient], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true }
      } })
      expect(references(explanation, entry.rank)).toContainEqual(expect.objectContaining({
        id: entry.effectId, status: constellation < entry.rank ? "locked" : entry.status
      }))
      if (entry.characterId === "Citlali" && constellation >= 2) {
        expect(references(explanation, 2)).toContainEqual(expect.objectContaining({
          id: "citlali.constellation.2.heart_devourers_travail.self_elemental_mastery", status: "applied"
        }))
      }
    }
  })

  it("does not repeat party attack conversions when collecting support explanations", () => {
    const jean = character("Jean", "DullBlade")
    for (const [characterId, weaponId] of [["Bennett", "DullBlade"], ["KujouSara", "HuntersBow"],
      ["Iansan", "BeginnersProtector"], ["Nicole", "ApprenticesNotes"], ["Prune", "ApprenticesNotes"]] as const) {
      const source = character(characterId, weaponId)
      observed({ build: jean, metricId: "jean.burst.dandelion_breeze.party_healing", context: {
        teammates: [source, character("Kaeya", "DullBlade", 0)], onFieldBuildId: jean.buildId,
        activeEffectIds: characterId === "Bennett" ? ["bennett.burst.field"] : [],
        recipient: { buildId: jean.buildId, currentHpFraction: 1, isWithinSourceArea: true }
      } })
    }
  })

  it("excludes an unused local panel when a scalar only displays referenced effects", () => {
    const recipient = character("Arlecchino", "BeginnersProtector", 0)
    const hydro = character("Xingqiu", "DullBlade", 0)
    for (const constellation of [1, 2, 6]) {
      const build = character("Prune", "SkywardAtlas", constellation)
      const { explanation } = observed({ build, metricId: "prune.passive.resonant_ringing.all_damage_bonus",
        context: { teammates: [recipient, hydro], onFieldBuildId: recipient.buildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
      // This statless scalar DOES consume ATK through its referenced effect, even below its 2000-ATK floor.
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({
        id: "prune.constellation.2.hunting.attack_percent",
        status: constellation < 2 ? "locked" : "applied"
      }))
    }
    const alyosha = character("Alyosha", "BeginnersProtector")
    const { result, explanation } = observed({ build: alyosha,
      metricId: "alyosha.skill.hunters_precision.attack_percent",
      context: { onFieldBuildId: alyosha.buildId, recipient: { buildId: alyosha.buildId } } })
    expect(result.value).toBeCloseTo(0.50032)
    expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
      id: "alyosha.constellation.6.hunters_precision.elemental_mastery", status: "metric_irrelevant"
    }))
    expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
      id: "alyosha.constellation.6.hunters_precision.second_stack.attack_percent", status: "applied"
    }))
    expect(references(explanation, 3)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "applied" }))
  })

  it("retains original inactive source-stat rejections without enabling the effect or claiming unused attributes", () => {
    const candaceId = "candace.constellation.2.moon_piercing_brilliance.after_skill_hit.hp_percent"
    const xianyunId = "xianyun.constellation.2.white_clouds_at_dawn.self_attack_percent"
    const recipient = character("Arlecchino", "BeginnersProtector", 0)
    for (const constellation of [1, 6]) for (const selected of constellation === 1 ? [false] : [false, true]) {
      const build = character("Candace", "BeginnersProtector", constellation)
      const { explanation } = observed({ build,
        metricId: "candace.burst.sacred_rite_wagtails_tide.prayer_of_the_crimson_crown.elemental_normal_damage_bonus",
        context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
          activeEffectIds: selected ? [candaceId] : [], recipient: { buildId: recipient.buildId } } })
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ id: candaceId,
        status: constellation === 1 ? "locked" : selected ? "applied" : "condition_unmet" }))
    }
    const xianyun = character("Xianyun", "ApprenticesNotes")
    for (const metricId of ["xianyun.burst.stars_gather_at_dusk.instant_healing",
      "xianyun.constellation.4.white-clouds-at-dawn.third-skyladder.party-healing"]) {
      const { explanation } = observed({ build: xianyun, metricId, context: {
        onFieldBuildId: xianyun.buildId, recipient: { buildId: xianyun.buildId, isWithinSourceArea: true }
      } })
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ id: xianyunId, status: "condition_unmet" }))
      if (metricId.includes("third-skyladder")) expect(references(explanation, 2))
        .toContainEqual(expect.objectContaining({
          id: "xianyun.constellation.2.white_clouds_at_dawn.third_skyladder.self_attack_percent", status: "applied"
        }))
    }
    const bennett = character("Bennett", "DullBlade")
    const { explanation } = observed({ build: bennett, metricId: "bennett.burst.field.heal_tick", context: {
      onFieldBuildId: bennett.buildId,
      recipient: { buildId: bennett.buildId, isWithinSourceArea: true, currentHpFraction: 0.5 }
    } })
    expect(references(explanation, 2)).toContainEqual(expect.objectContaining({
      id: "bennett.constellation.2.impasse_conqueror.energy_recharge", status: "metric_irrelevant"
    }))
  })

  it("uses the validated support action to exclude other actions' parameters without resolving them", () => {
    for (const [characterId, weaponId, metricId] of [
      ["Mona", "ApprenticesNotes", "mona.burst.stellaris_phantasm.omen.damage_bonus"],
      ["Noelle", "WasterGreatsword", "noelle.skill.breastplate.healing_trigger_probability"]
    ] as const) for (const constellation of [5, 6]) {
      const build = character(characterId, weaponId, constellation)
      const { explanation } = observed({ build, metricId, context: {
        onFieldBuildId: build.buildId, recipient: { buildId: build.buildId, isWithinSourceArea: true }
      } })
      const parameters = references(explanation, 6).filter(reference => reference.kind === "scenario_parameter")
      expect(parameters).toHaveLength(1)
      expect(parameters[0]?.status).toBe(constellation === 5 ? "locked" : "metric_irrelevant")
    }
  })

  it("excludes damage-only parameters from completed single-heal formulas without changing their conditions", () => {
    for (const [characterId, weaponId, metricId] of [
      ["Furina", "DullBlade", "furina.constellation.6.center_of_attention.ousia.nearby_party.heal_tick"],
      ["Charlotte", "ApprenticesNotes", "charlotte.constellation.6.a_summation_of_interest.coordinated_attack.healing"],
      ["Dori", "WasterGreatsword", "dori.constellation.6.sprinkling_weight.normal_attack.nearby_party.healing"],
      ["Xilonen", "DullBlade", "xilonen.constellation.6.evernight_blessing.nearby_party.healing"]
    ] as const) {
      const build = character(characterId, weaponId)
      const recipient = character("Bennett", "DullBlade", 0)
      const metric = getCombatMetricDefinition(metricId)!
      const parameterId = getCombatActionDefinition(metric.sourceActionId)!.scenarioParameters![0]!.id
      for (const onField of [build, recipient]) {
        const input = { build, metricId, context: {
          teammates: [recipient], onFieldBuildId: onField.buildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea: true }
        } }
        const { result, explanation } = observed(input)
        const parameters = references(explanation, 6).filter(reference => reference.kind === "scenario_parameter" &&
          JSON.parse(reference.id).actionId === metric.sourceActionId)
        expect(parameters).toHaveLength(1)
        expect(parameters[0]).toMatchObject({ status: "metric_irrelevant" })
        const { constellationExplanation: _explanation, ...plain } = result
        for (const value of [0, 1]) {
          expect(evaluateCombatMetric({ ...input, gameData: db, context: { ...input.context,
            actionParameters: { [parameterId]: value } } })).toEqual(plain)
        }
      }
    }
  })

  it("keeps unknown support action identities unconnected", () => {
    const build = character("Mona", "ApprenticesNotes")
    const metricId = "mona.burst.stellaris_phantasm.omen.damage_bonus"
    const observer = new ConstellationExplanationCollector(build, metricId)
    observer.supportMetric(build.buildId, metricId, [])
    expect(references(observer.finishSupport(), 6).find(reference => reference.kind === "scenario_parameter")?.status)
      .toBe("not_connected")
    expect(references(observer.finishSupport(), 3).find(reference => reference.kind === "talent_bonus")?.status)
      .toBe("not_connected")
  })

  it("keeps screened healing providers unconnected without proof of final use", () => {
    const build = character("Dori", "WasterGreatsword")
    const { explanation } = observed({ build, metricId: "dori.burst.alcazarzarays_exactitude.jinni.heal_tick",
      context: { recipient: { buildId: build.buildId, currentHpFraction: 0.5, isWithinSourceArea: true } } })
    expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
      kind: "capability", status: "not_connected", reason: expect.stringContaining("候选筛选")
    }))
  })

  it("attributes the Fanfare parameter range only to its actual eligible support formula", () => {
    const recipient = character("Bennett", "DullBlade", 0)
    const metricId = "furina.burst.let_the_people_rejoice.fanfare.damage_bonus"
    for (const [constellation, points, expected] of [
      [0, undefined, 0.75], [1, undefined, 1], [6, undefined, 1.24],
      [1, 150, 0.375], [1, 300, 0.75], [0, 0, 0]
    ] as const) for (const isWithinSourceArea of [true, false]) {
      const build = character("Furina", "DullBlade", constellation)
      const input = { build, metricId, context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
        ...(points === undefined ? {} : { actionParameters: { "fanfare-points": points } }),
        recipient: { buildId: recipient.buildId, isWithinSourceArea } } }
      const saved = structuredClone(input)
      const { result, explanation } = observed(input)
      expect(input).toEqual(saved)
      // Fanfare has no source-area restriction; the observer must not invent one.
      expect(result.value).toBeCloseTo(expected, 12)
      const parameters = references(explanation, 1).filter(reference => reference.kind === "scenario_parameter")
      expect(parameters).toHaveLength(1)
      expect(parameters[0]?.status).toBe(constellation === 0 ? "locked" : "applied")
      expect(references(explanation, 1).filter(reference => reference.kind === "effect_value_bonus")
        .every(reference => reference.status === (constellation === 0 ? "locked" : "metric_irrelevant"))).toBe(true)
      if (constellation === 6) expect(references(explanation, 6)
        .filter(reference => reference.kind === "scenario_parameter")
        .every(reference => reference.status === "metric_irrelevant")).toBe(true)
      expect(explanation.clauses.every(clause => clause.id.startsWith("furina."))).toBe(true)
    }
    const build = character("Furina", "DullBlade", 1)
    for (const points of [0, 401]) for (const collectConstellationExplanation of [false, true]) {
      expect(() => evaluateCombatMetric({ build, metricId, gameData: db, collectConstellationExplanation,
        context: { actionParameters: { "fanfare-points": points }, onFieldBuildId: build.buildId,
          recipient: { buildId: build.buildId, isWithinSourceArea: true } } })).toThrow(/allowed integer from 150 to 400/)
    }
  })

  it("requires actual scalar parameter consumption and whole-formula eligibility, not a positive value", () => {
    const metricId = "furina.burst.let_the_people_rejoice.fanfare.damage_bonus"
    const definition = getCombatMetricDefinition(metricId)!
    if (definition.kind !== "scalar" || definition.target !== "friendly_recipient") throw new Error("Expected a friendly scalar")
    const { ratioParameter, ...constantMetric } = definition
    expect(ratioParameter).toBeDefined()
    // Formula-boundary fixtures only: the actual Fanfare metric has no recipient-area condition.
    const cases: readonly { metric: CombatScalarMetricDefinition; value: number; status: string }[] = [
      { metric: { ...constantMetric, ratio: 0 }, value: 0, status: "applied" },
      { metric: { ...definition, maximumValue: 0 }, value: 0, status: "applied" },
      { metric: { ...constantMetric, flat: 1 }, value: 1, status: "metric_irrelevant" },
      { metric: { ...definition, recipientRequirements: [{ kind: "recipient_in_source_area", label: "test area gate" }] },
        value: 0, status: "condition_unmet" }
    ]
    const build = character("Furina", "DullBlade", 1), recipient = character("Bennett", "DullBlade", 0)
    for (const entry of cases) {
      const { result, explanation } = observed({ build, metricId, context: { teammates: [recipient],
        onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId, isWithinSourceArea: false } } }, input => {
        const observer = input.collectConstellationExplanation ? new ConstellationExplanationCollector(build, metricId) : undefined
        const result = evaluateScalarMetric(entry.metric, input, observer)
        return observer ? { ...result, constellationExplanation: observer.finishSupport() } : result
      })
      expect(result.value).toBe(entry.value)
      expect(references(explanation, 1).find(reference => reference.kind === "scenario_parameter")?.status).toBe(entry.status)
    }
  })

  it("excludes unused reaction options while retaining explicitly referenced support effects and unknown entries", () => {
    const optionId = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
    const metricId = "mona.burst.stellaris_phantasm.omen.damage_bonus"
    for (const constellation of [0, 6]) {
      const build = character("Mona", "ApprenticesNotes", constellation)
      const { explanation } = observed({ build, metricId, context: {
        onFieldBuildId: build.buildId, activeEffectIds: [],
        recipient: { buildId: build.buildId, isWithinSourceArea: true }
      } })
      expect(references(explanation, 1).filter(reference => reference.kind === "action_effect" ||
        reference.kind === "scenario_effect_option")
        .every(reference => reference.status === (constellation === 0 ? "locked" : "metric_irrelevant"))).toBe(true)
      expect(references(explanation, 3).find(reference => reference.kind === "talent_bonus")?.status)
        .toBe(constellation === 0 ? "locked" : "applied")
    }
    // Registered character states now share source validation; unrelated reaction controls still cannot change Omen.
    const mona = character("Mona", "ApprenticesNotes")
    const selected = observed({ build: mona, metricId,
      context: { onFieldBuildId: mona.buildId, activeEffectIds: [optionId],
        recipient: { buildId: mona.buildId, isWithinSourceArea: true } }
    })
    const unselected = evaluateCombatMetric({ build: mona, metricId, gameData: db,
      context: { onFieldBuildId: mona.buildId, activeEffectIds: [],
        recipient: { buildId: mona.buildId, isWithinSourceArea: true } } })
    expect(selected.result.value).toBe(unselected.value)
    expect(references(selected.explanation, 1)).toContainEqual(expect.objectContaining({
      kind: "scenario_effect_option", status: "metric_irrelevant"
    }))
    for (const collectConstellationExplanation of [false, true]) expect(() => evaluateCombatMetric({
      build: mona, metricId, gameData: db, collectConstellationExplanation,
      context: { onFieldBuildId: mona.buildId, activeEffectIds: ["unknown.character.field"],
        recipient: { buildId: mona.buildId, isWithinSourceArea: true } }
    })).toThrow(/Metric equipment effect .* is not registered/)
    const build = character("Alyosha", "BeginnersProtector"), recipient = character("Sandrone", "WasterGreatsword", 0)
    for (const onFieldBuildId of [build.buildId, recipient.buildId]) {
      const { explanation } = observed({ build,
        metricId: "alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus",
        context: { teammates: [recipient], onFieldBuildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
      expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
        id: "alyosha.constellation.6.hunters_precision.second_stack.stellar_superconduct_damage_bonus",
        status: onFieldBuildId === recipient.buildId ? "applied" : "condition_unmet"
      }))
    }
    const unknown = new ConstellationExplanationCollector(mona, metricId)
    unknown.supportMetric(mona.buildId, metricId, [])
    expect(references(unknown.finishSupport("mona.burst.stellaris_phantasm.omen"), 1)
      .find(reference => reference.kind === "scenario_effect_option")?.status).toBe("not_connected")
  })

  it("does not label unrelated damage events and scaling terms as missing support observations", () => {
    for (const constellation of [0, 6]) {
      const build = character("YumemizukiMizuki", "ApprenticesNotes", constellation)
      const { explanation } = observed({ build,
        metricId: "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal",
        context: { onFieldBuildId: build.buildId,
          recipient: { buildId: build.buildId, isWithinSourceArea: true, currentHpFraction: 0.4 } } })
      const damage = references(explanation, 1).filter(reference =>
        reference.kind === "event" || reference.kind === "scaling_term")
      expect(damage).toHaveLength(2)
      expect(damage.every(reference => reference.status === (constellation === 0 ? "locked" : "metric_irrelevant"))).toBe(true)
    }
  })

  it("excludes typed damage-only effects from support formulas without hiding source stat consumption", () => {
    const cases = [
      { characterId: "Furina", weaponId: "DullBlade",
        metricId: "furina.burst.let_the_people_rejoice.fanfare.damage_bonus",
        effects: ["furina.constellation.6.center_of_attention.common.max_hp_additive_damage",
          "furina.constellation.6.center_of_attention.pneuma.max_hp_additive_damage"] },
      { characterId: "Ifa", weaponId: "ApprenticesNotes",
        metricId: "ifa.skill.airborne_disease_prevention.remedy_bullet.heal_tick",
        effects: ["ifa.constellation.6.promise_of_shelter.held_supporting_fire.additional_remedy_bullet"] }
    ]
    for (const entry of cases) for (const constellation of [5, 6]) {
      const build = character(entry.characterId, entry.weaponId, constellation)
      const { explanation } = observed({ build, metricId: entry.metricId,
        context: { onFieldBuildId: build.buildId, recipient: { buildId: build.buildId, isWithinSourceArea: true } } })
      for (const id of entry.effects) expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
        kind: "action_effect", id, status: constellation === 5 ? "locked" : "metric_irrelevant"
      }))
      if (entry.characterId === "Ifa") expect(references(explanation, 4)).toContainEqual(expect.objectContaining({
        id: "ifa.constellation.4.post_burst.elemental_mastery", status: "applied"
      }))
    }
    const build = character("Furina", "DullBlade")
    const { explanation } = observed({ build,
      metricId: "furina.constellation.6.center_of_attention.ousia.nearby_party.heal_tick",
      context: { onFieldBuildId: build.buildId, recipient: { buildId: build.buildId, isWithinSourceArea: true } } })
    for (const id of cases[0]!.effects) expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
      id, status: "metric_irrelevant"
    }))
  })

  it("does not attribute an equipment trigger when the support metric does not use its ATK", () => {
    const build = { ...character("Faruzan", "HuntersBow"),
      artifacts: bennettNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId: "TenacityOfTheMillelith" })) }
    const recipient = character("Bennett", "DullBlade", 0)
    for (const knownForeground of [true, false]) {
      const { result, explanation } = observed({ build,
        metricId: "faruzan.burst.prayerful_wind_benefit.anemo_damage_bonus",
        context: { teammates: [recipient], ...(knownForeground ? { onFieldBuildId: recipient.buildId } : {}),
          recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
      expect(result.value).toBeGreaterThan(0)
      expect(references(explanation, 6).find(reference => reference.kind === "capability")?.status).not.toBe("applied")
    }
  })

  it("follows equipment cast provenance only when the support formula consumes its source ATK", () => {
    const build = { ...character("Shenhe", "BeginnersProtector", 1),
      artifacts: bennettNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId: "PaleFlame" })) }
    const recipient = character("Chongyun", "WasterGreatsword", 0)
    for (const onFieldBuildId of [build.buildId, recipient.buildId]) {
      const { result, explanation } = observed({ build,
        metricId: "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase",
        context: { teammates: [recipient], onFieldBuildId, recipient: { buildId: recipient.buildId } } })
      expect(result.value).toBeGreaterThan(0)
      const capability = references(explanation, 1).find(reference => reference.kind === "capability")!
      if (onFieldBuildId === build.buildId) expect(capability).toMatchObject({ status: "applied" })
      else expect(capability.status).not.toBe("applied")
    }
  })

  it("attributes talent levels only through the source attribute actually consumed by the support formula", () => {
    const build = character("Gorou", "HuntersBow"), geo = character("Zhongli", "BeginnersProtector")
    const activeEffectIds = ["gorou.skill.field.defense_buff"]
    for (const onFieldBuildId of [build.buildId, geo.buildId]) for (const isWithinSourceArea of [true, false]) {
      const { result, explanation } = observed({ build, metricId: "gorou.constellation.4.general_glory.single_healing",
        context: { teammates: [geo], activeEffectIds, onFieldBuildId,
          recipient: { buildId: onFieldBuildId, isWithinSourceArea } } })
      const skill = references(explanation, 3).find(reference => reference.kind === "talent_bonus")!
      if (onFieldBuildId === build.buildId && isWithinSourceArea) {
        expect(result.value).toBeGreaterThan(0)
        expect(skill).toMatchObject({ status: "applied", reason: expect.stringContaining("有效13级") })
      } else expect(skill.status).not.toBe("applied")
      expect(references(explanation, 5).every(reference => reference.status !== "applied")).toBe(true)
      expect(explanation.clauses.every(clause => clause.id.startsWith("gorou."))).toBe(true)
    }
    const unused = observed({ build, metricId: "gorou.burst.general_glory.defense_percent_buff",
      context: { teammates: [geo], activeEffectIds, onFieldBuildId: build.buildId, recipient: { buildId: build.buildId } } })
    expect(references(unused.explanation, 3).every(reference => reference.status !== "applied")).toBe(true)
  })

  it("observes only the Fanfare value bonus used by the actual healing recipient", () => {
    const build = character("Furina", "DullBlade")
    const recipient = character("Bennett", "DullBlade")
    for (const isWithinSourceArea of [true, false]) {
      const { explanation } = observed({ build,
        metricId: "furina.constellation.6.center_of_attention.ousia.nearby_party.heal_tick",
        context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea, missingHp: 0 } } })
      expect(references(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "effect_value_bonus",
        id: "furina.burst.let-the-people-rejoice.maximum-fanfare.incoming-healing",
        status: isWithinSourceArea ? "applied" : "condition_unmet" }))
      expect(references(explanation, 1).find(reference =>
        reference.id === "furina.burst.let-the-people-rejoice.maximum-fanfare.damage-bonus")?.status).toBe("metric_irrelevant")
    }
    const { explanation } = observed({ build: recipient, metricId: "bennett.burst.field.heal_tick",
      context: { teammates: [build], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true, currentHpFraction: 0.4 } } })
    expect(explanation.clauses.every(clause => clause.id.startsWith("bennett."))).toBe(true)
  })

  it("separates cumulative C1 terms, recipient waiver, whole-metric rejection and real Q level reads", () => {
    const recipient = character("RaidenShogun", "BeginnersProtector")
    for (const constellation of [0, 1, 6]) for (const inArea of [true, false]) {
      const build = character("Bennett", "DullBlade", constellation)
      const { result, explanation } = observed({ build, metricId: "bennett.burst.field.attack_buff",
        context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
          recipient: { buildId: recipient.buildId, currentHpFraction: 0.5, isWithinSourceArea: inArea } } })
      const terms = references(explanation, 1).filter(reference => reference.kind === "metric_term")
      expect(terms).toHaveLength(2)
      expect(terms.every(reference => reference.status === (constellation === 0 ? "locked"
        : inArea ? "applied" : "condition_unmet"))).toBe(true)
      if (constellation === 6) expect(references(explanation, 5)).toContainEqual(expect.objectContaining({
        kind: "talent_bonus", status: inArea ? "applied" : "condition_unmet"
      }))
      expect(result.value > 0).toBe(constellation > 0 && inArea)
      expect(explanation.clauses.every(clause => clause.id.startsWith("bennett."))).toBe(true)
      expect(references(explanation, 6).filter(reference => reference.kind === "element_override")
        .every(reference => reference.status === (constellation < 6 ? "locked" : "metric_irrelevant"))).toBe(true)
    }
  })

  it("does not apply hit-quota exemptions to a support formula without damage hits", () => {
    const build = character("Shenhe", "BeginnersProtector")
    const { result, explanation } = observed({ build,
      metricId: "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase",
      context: { onFieldBuildId: build.buildId, recipient: { buildId: build.buildId } } })
    expect(result.value).toBeGreaterThan(0)
    expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
      kind: "effect_hit_quota_exemption", status: "metric_irrelevant"
    }))
  })

  it("does not treat an optional healing bonus's failed condition as a failed whole heal", () => {
    const build = character("SangonomiyaKokomi", "ApprenticesNotes")
    const recipient = character("Bennett", "DullBlade")
    for (const hp of [0.4, 0.8]) {
      const { result, explanation } = observed({ build,
        metricId: "sangonomiya_kokomi.skill.kurages_oath.bake_kurage.heal_tick",
        context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
          recipient: { buildId: recipient.buildId, currentHpFraction: hp, isWithinSourceArea: true } } })
      expect(result.value).toBeGreaterThan(0)
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "metric_term",
        status: hp <= 0.5 ? "applied" : "condition_unmet" }))
      expect(references(explanation, 5)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "applied" }))
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "metric_term", status: "metric_irrelevant" }))
    }
    const escoffier = character("Escoffier", "BeginnersProtector")
    for (const onFieldBuildId of [recipient.buildId, escoffier.buildId]) {
      const { explanation } = observed({ build: escoffier, metricId: "escoffier.passive.rehabilitation_diet.heal_tick",
        context: { teammates: [recipient], onFieldBuildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea: true } } })
      expect(references(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "metric_term",
        status: onFieldBuildId === recipient.buildId ? "applied" : "condition_unmet" }))
      expect(references(explanation, 5)).toContainEqual(expect.objectContaining({
        kind: "talent_bonus", id: "burst", status: "metric_irrelevant"
      }))
    }
  })

  it("records the actual healing probability replacement without claiming the unused talent parameter", () => {
    const build = character("Noelle", "WasterGreatsword")
    const recipient = character("Bennett", "DullBlade")
    for (const onFieldBuildId of [build.buildId, recipient.buildId, undefined]) {
      const { result, explanation } = observed({ build, metricId: "noelle.skill.breastplate.healing_trigger_probability",
        context: { teammates: [recipient], ...(onFieldBuildId ? { onFieldBuildId } : {}),
          recipient: { buildId: recipient.buildId } } })
      expect(result.value).toBe(onFieldBuildId === build.buildId ? 1 : 0)
      expect(references(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "metric_term",
        status: onFieldBuildId === build.buildId ? "applied" : "condition_unmet" }))
      // The C0 probability was read for preparation but replaced, so its E level was not used in the result formula.
      expect(references(explanation, 3)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "not_connected" }))
    }
  })

  it("retains a zero-valued eligible C6 term and observes shield multipliers independently", () => {
    const sayu = { ...character("Sayu", "WasterGreatsword"), level: 20, ascension: 0,
      talents: { normal: 1, skill: 1, burst: 1 } }
    const recipient = character("Bennett", "DullBlade")
    const healing = observed({ build: sayu, metricId: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId,
        recipient: { buildId: recipient.buildId, isWithinSourceArea: true, missingHp: 0 } } })
    expect(references(healing.explanation, 6)).toContainEqual(expect.objectContaining({ kind: "metric_term", status: "applied" }))
    expect(healing.result.kind === "healing" && healing.result.actualRestoredValue).toBe(0)
    const diona = character("Diona", "HuntersBow")
    const shield = observed({ build: diona, metricId: "diona.skill.icy_paws.press.base_absorption",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId } } })
    expect(references(shield.explanation, 2)).toContainEqual(expect.objectContaining({ kind: "metric_term", status: "applied" }))
    expect(references(shield.explanation, 5)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "applied" }))
  })

  it("observes only the source attributes consumed by the support formula, including whole-result rejection", () => {
    const recipient = character("Bennett", "DullBlade")
    for (const constellation of [5, 6]) for (const [onFieldBuildId, recipientId] of [
      [recipient.buildId, recipient.buildId],
      ["support-observer.Diona", "support-observer.Diona"],
      ["support-observer.Diona", recipient.buildId]
    ] as const) {
      const build = character("Diona", "HuntersBow", constellation)
      const { explanation } = observed({ build, metricId: "diona.burst.signature_mix.heal_tick",
        context: { teammates: [recipient], onFieldBuildId,
          recipient: { buildId: recipientId, currentHpFraction: 0.8 } } })
      expect(references(explanation, 6)).toContainEqual(expect.objectContaining({ kind: "action_effect",
        id: "diona.constellation.6.cat_tail_closing_time.self_hp_percent",
        status: constellation < 6 ? "locked" : recipientId === onFieldBuildId ? "applied" : "condition_unmet"
      }))
      // EM was prepared on the same source panel, but this heal consumes HP, not EM.
      expect(references(explanation, 6)).toContainEqual(expect.objectContaining({ kind: "action_effect",
        id: "diona.constellation.6.cat_tail_closing_time.high_hp.elemental_mastery",
        status: constellation < 6 ? "locked" : recipientId === onFieldBuildId ? "metric_irrelevant" : "condition_unmet"
      }))
    }
    const build = character("Xianyun", "ApprenticesNotes")
    for (const isWithinSourceArea of [true, false]) {
      const { explanation } = observed({ build,
        metricId: "xianyun.constellation.4.white-clouds-at-dawn.third-skyladder.party-healing",
        context: { teammates: [recipient], onFieldBuildId: build.buildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea } } })
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "action_effect",
        id: "xianyun.constellation.2.white_clouds_at_dawn.third_skyladder.self_attack_percent",
        status: isWithinSourceArea ? "applied" : "condition_unmet"
      }))
    }
  })

  it("observes referenced scalar effects on the owner, not the recipient or unused source snapshots", () => {
    const recipient = character("Bennett", "DullBlade")
    for (const constellation of [5, 6]) for (const foreground of ["recipient", "source", "unknown"]) {
      const build = character("Dahlia", "DullBlade", constellation)
      const { explanation } = observed({ build, metricId: "dahlia.burst.radiant_psalter.favonian_favor.attack_speed_bonus",
        context: { teammates: [recipient], recipient: { buildId: recipient.buildId },
          ...(foreground === "unknown" ? {} : { onFieldBuildId: foreground === "source" ? build.buildId : recipient.buildId }) } })
      expect(references(explanation, 6)).toContainEqual(expect.objectContaining({
        kind: "action_effect", id: "dahlia.constellation.6.favonian_favor.attack_speed",
        status: constellation < 6 ? "locked" : foreground === "recipient" ? "applied" : "condition_unmet"
      }))
      expect(explanation.clauses.every(clause => clause.id.startsWith("dahlia."))).toBe(true)
      // This support output does not consume the Q shield parameter merely because its source action is Q.
      expect(references(explanation, 3)).toContainEqual(expect.objectContaining({
        kind: "talent_bonus", id: "burst", status: "metric_irrelevant"
      }))
    }
    const build = character("YunJin", "BeginnersProtector")
    const { explanation } = observed({ build, metricId: "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId } } })
    expect(references(explanation, 3)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "applied" }))
    // The shared DEF snapshot replaces the local panel and is actually consumed by the flag formula.
    expect(references(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "action_effect", status: "applied" }))
  })

  it("keeps recipient healing and shield bonuses on their actual constellation source", () => {
    const teammate = character("Bennett", "DullBlade")
    for (const hp of [0.4, 0.5]) {
      const build = character("Dori", "WasterGreatsword")
      const { explanation } = observed({ build, metricId: "dori.burst.alcazarzarays_exactitude.jinni.heal_tick",
        context: { teammates: [teammate], onFieldBuildId: teammate.buildId,
          recipient: { buildId: teammate.buildId, currentHpFraction: hp, isWithinSourceArea: true } } })
      expect(references(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "action_effect",
        id: "dori.constellation.4.discretionary_supplement.low_hp.incoming_healing_bonus",
        status: hp < 0.5 ? "applied" : "condition_unmet" }))
      expect(explanation.clauses.every(clause => clause.id.startsWith("dori."))).toBe(true)
    }
    const dahlia = character("Dahlia", "DullBlade")
    for (const onFieldBuildId of [teammate.buildId, dahlia.buildId]) {
      const { explanation } = observed({ build: dahlia, metricId: "dahlia.burst.radiant_psalter.favonian_favor.base_absorption",
        context: { teammates: [teammate], onFieldBuildId, recipient: { buildId: teammate.buildId } } })
      expect(references(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "action_effect",
        id: "dahlia.constellation.2.renewed_shield.strength",
        status: onFieldBuildId === teammate.buildId ? "applied" : "condition_unmet" }))
    }
    const dori = character("Dori", "WasterGreatsword")
    const { explanation } = observed({ build: teammate, metricId: "bennett.burst.field.heal_tick",
      context: { teammates: [dori], onFieldBuildId: teammate.buildId,
        recipient: { buildId: teammate.buildId, currentHpFraction: 0.4, isWithinSourceArea: true } } })
    expect(explanation.clauses.every(clause => clause.id.startsWith("bennett."))).toBe(true)
  })

  it("follows consumed DEF snapshots without promoting rejected or unused source preparations", () => {
    for (const constellation of [3, 4, 6]) for (const elementAvailable of [false, true]) {
      const build = character("YunJin", "BeginnersProtector", constellation)
      const recipient = elementAvailable ? character("Bennett", "DullBlade") : character("Zhongli", "BeginnersProtector")
      const { explanation } = observed({ build, metricId: "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase",
        context: { teammates: [recipient], onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId } } })
      expect(references(explanation, 4)).toContainEqual(expect.objectContaining({
        id: "yun_jin.constellation.4.ascend_cloud_hanger.crystallize.defense_percent",
        status: constellation < 4 ? "locked" : elementAvailable ? "applied" : "condition_unmet"
      }))
      expect(explanation.clauses.every(clause => clause.id.startsWith("yun-jin."))).toBe(true)
    }
    const build = character("YunJin", "BeginnersProtector"), recipient = character("Bennett", "DullBlade")
    const { explanation } = observed({ build,
      metricId: "yun_jin.constellation.6.decorous_harmony.flying_cloud_flag_formation.normal_attack_speed_bonus",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId } } })
    expect(references(explanation, 4).every(reference => reference.status !== "applied")).toBe(true)
  })

  it("consumes post-share ATK provenance only when the selected support formula uses that snapshot", () => {
    const build = character("Nicole", "ApprenticesNotes"), recipient = character("Bennett", "DullBlade")
    const { explanation } = observed({ build,
      metricId: "nicole.skill.sacred_word_revelation.unseen_light.blazing_light_shield.initial_absorption",
      context: { teammates: [recipient], onFieldBuildId: recipient.buildId, recipient: { buildId: recipient.buildId } } })
    expect(references(explanation, 2)).toContainEqual(expect.objectContaining({
      kind: "action_effect", status: "applied", reason: expect.stringContaining("来源分享后攻击快照")
    }))
    expect(explanation.clauses.every(clause => clause.id.startsWith("nicole."))).toBe(true)
  })

  it("observes directly consumed healing and shield capabilities with their existing recipient gates", () => {
    const gorou = character("Gorou", "HuntersBow")
    const geo = character("Zhongli", "BeginnersProtector"), other = character("Bennett", "DullBlade")
    for (const recipient of [geo, other]) for (const onFieldBuildId of [recipient.buildId, gorou.buildId])
      for (const isWithinSourceArea of [true, false]) {
      const { explanation } = observed({ build: gorou, metricId: "gorou.constellation.4.general_glory.single_healing",
        context: { teammates: [recipient], onFieldBuildId,
          recipient: { buildId: recipient.buildId, isWithinSourceArea } } })
      expect(references(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "capability",
        status: recipient.characterId === "Zhongli" && onFieldBuildId === recipient.buildId && isWithinSourceArea
          ? "applied" : "condition_unmet"
      }))
    }
    const yanfei = character("Yanfei", "ApprenticesNotes")
    for (const onFieldBuildId of [other.buildId, yanfei.buildId]) {
      const { explanation } = observed({ build: yanfei, metricId: "yanfei.constellation.4.done_deal.initial_shield",
        context: { teammates: [other], onFieldBuildId, recipient: { buildId: other.buildId } } })
      expect(references(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "capability",
        status: onFieldBuildId === other.buildId ? "applied" : "condition_unmet"
      }))
    }
  })
})
