import type { CatalogResponse, CharacterConstellationsResponse } from "@gscombat/contracts"
import { raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, CoreAnalysisResponse, SupportMetricEvaluationResponse } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { buildApp } from "../../src/app.js"

const app = buildApp()
const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(async () => { await app.close(); gameData.close() })

describe("on-demand constellation wording and coverage", () => {
  it("publishes Fischl's separate C6 coordinated shot and enforces its unlock over HTTP", async () => {
    const id = "fischl.constellation.6.evernight_raven.coordinated_shot"
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json<CatalogResponse>()
    const fischl = catalog.characters.find(character => character.characterId === "Fischl")!
    expect(fischl.primaryActions).toContainEqual(expect.objectContaining({ id, minimumSourceConstellation: 6 }))
    for (const constellation of [5, 6]) {
      const primary: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Fischl",
        buildId: "api.fischl.c6", artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
        weapon: { weaponId: "TheStringless", level: 90, ascension: 6, refinement: 1 } }
      const teammate: CharacterBuild = { ...primary, characterId: "Bennett", buildId: "api.fischl.foreground",
        constellation: 0, weapon: { ...primary.weapon, weaponId: "DullBlade" } }
      const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
        ...raidenNationalBuiltinScenario, primary, teammates: [teammate], externalBuffs: [], targetActionId: id,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: teammate.buildId,
          equipmentEffectMode: "maximum_reachable" }
      } })
      expect(response.statusCode, response.body).toBe(constellation === 6 ? 200 : 400)
      if (constellation < 6) continue
      const result = response.json<CoreAnalysisResponse>()
      expect(result.evaluation.rotation.events).toHaveLength(1)
      expect(result.evaluation.rotation.dpr).toBeGreaterThan(0)
      expect(result.constellationExplanation!.clauses.find(clause => clause.id === "fischl.c6.oz.coordinated-hit")!
        .references.every(reference => reference.status === "applied")).toBe(true)
    }
  })

  it("reports a consumed direct equipment trigger without changing the constellation unlock", async () => {
    for (const constellation of [5, 6]) {
      const primary: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Faruzan",
        buildId: "api.equipment-trigger.Faruzan", constellation,
        artifacts: raidenNationalBuiltinScenario.primary.artifacts.map(piece => ({ ...piece, setId: "TenacityOfTheMillelith" })),
        weapon: { weaponId: "HuntersBow", level: 90, ascension: 6, refinement: 1 } }
      const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
        ...raidenNationalBuiltinScenario, primary, teammates: [], externalBuffs: [],
        targetActionId: "faruzan.skill.wind_realm_of_nasamjnin.skill_damage",
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId }
      } })
      expect(response.statusCode, response.body).toBe(200)
      const explanation = response.json<CoreAnalysisResponse>().constellationExplanation!
      expect(explanation.clauses.every(clause => clause.id.startsWith("faruzan."))).toBe(true)
      expect(explanation.clauses.flatMap(clause => clause.references).find(reference => reference.kind === "capability"))
        .toMatchObject({ status: constellation === 6 ? "applied" : "locked" })
    }
  })

  it("delivers consumed equipment opportunity provenance on the current owner only", async () => {
    const primary: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Chongyun",
      buildId: "api.equipment-proof.Chongyun", artifacts: [], constellation: 2,
      talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "WasterGreatsword", level: 90, ascension: 6, refinement: 1 } }
    const teammate: CharacterBuild = { ...primary, characterId: "Nilou", buildId: "api.equipment-proof.Nilou",
      constellation: 0, weapon: { ...primary.weapon, weaponId: "KeyOfKhajNisut" } }
    const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...raidenNationalBuiltinScenario, primary, teammates: [teammate], externalBuffs: [],
      targetActionId: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
      conditions: { activeEffectIds: ["chongyun.skill.chonghuas_frost_field"], enemyCount: 1,
        equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId }
    } })
    expect(response.statusCode, response.body).toBe(200)
    const explanation = response.json<CoreAnalysisResponse>().constellationExplanation!
    expect(explanation.clauses.every(clause => clause.id.startsWith("chongyun."))).toBe(true)
    const references = explanation.clauses.filter(clause => clause.rank === 2).flatMap(clause => clause.references)
    expect(references).toContainEqual(expect.objectContaining({ kind: "capability", status: "applied",
      reason: expect.stringContaining(teammate.buildId) }))
    expect(references).toContainEqual(expect.objectContaining({ kind: "scenario_effect_option", status: "applied" }))
  })

  it("reports consumed indirect talent levels over HTTP without attributing rejected source preparations", async () => {
    const source: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Gorou",
      buildId: "api.indirect-talent.Gorou", artifacts: [], constellation: 6,
      talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "HuntersBow", level: 90, ascension: 6, refinement: 1 } }
    const teammate: CharacterBuild = { ...source, characterId: "Zhongli", buildId: "api.indirect-talent.Zhongli",
      weapon: { ...source.weapon, weaponId: "BeginnersProtector" } }
    for (const isWithinSourceArea of [true, false]) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
        build: source, metricId: "gorou.constellation.4.general_glory.single_healing",
        context: { teammates: [teammate], activeEffectIds: ["gorou.skill.field.defense_buff"],
          onFieldBuildId: source.buildId, recipient: { buildId: source.buildId, isWithinSourceArea } }
      } })
      expect(response.statusCode, response.body).toBe(200)
      const body = response.json<SupportMetricEvaluationResponse>()
      const explanation = body.constellationExplanation!
      expect(explanation.clauses.every(clause => clause.id.startsWith("gorou."))).toBe(true)
      const talent = explanation.clauses.filter(clause => clause.rank === 3)
        .flatMap(clause => clause.references).find(reference => reference.kind === "talent_bonus")!
      if (isWithinSourceArea) expect(talent).toMatchObject({ status: "applied", reason: expect.stringContaining("有效13级") })
      else expect(talent.status).not.toBe("applied")
      expect(body.metric.value > 0).toBe(isWithinSourceArea)
    }
  })

  it("projects automatic Alyosha support without stack inputs and keeps cumulative unlocks and field gates", async () => {
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json<CatalogResponse>()
    const alyosha = catalog.characters.find(character => character.characterId === "Alyosha")!
    expect(alyosha.supportMetrics).toHaveLength(5)
    expect(alyosha.supportMetrics.every(metric => !metric.scenarioParameters?.length)).toBe(true)
    const source: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Alyosha",
      buildId: "api.alyosha.support", constellation: 6, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "BeginnersProtector", level: 90, ascension: 6, refinement: 1 } }
    const recipient: CharacterBuild = { ...source, characterId: "Sandrone", buildId: "api.alyosha.recipient",
      constellation: 0, weapon: { ...source.weapon, weaponId: "WasterGreatsword" } }
    const context = { teammates: [recipient], recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
      onFieldBuildId: recipient.buildId }
    const masteryId = "alyosha.constellation.6.hunters_precision.elemental_mastery"
    for (const [metricId, expected] of [["alyosha.skill.hunters_precision.attack_percent", 0.50032],
      ["alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus", 0.4],
      [masteryId, 100]] as const) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
        payload: { build: source, metricId, context } })
      expect(response.statusCode, response.body).toBe(200)
      const result = response.json<SupportMetricEvaluationResponse>()
      expect(result.metric.value).toBeCloseTo(expected)
      expect(result.constellationWarnings?.clauses).toEqual([])
    }
    for (const [metricId, constellation] of [[masteryId, 5],
      ["alyosha.constellation.4.tugarin.lowest_hp_party_member.healing", 3]] as const) {
      const locked = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
        payload: { build: { ...source, constellation }, metricId, context } })
      expect(locked.statusCode, locked.body).toBe(400)
    }
    const offField = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
      build: source, metricId: masteryId, context: { ...context, onFieldBuildId: source.buildId }
    } })
    expect(offField.statusCode, offField.body).toBe(200)
    expect(offField.json<SupportMetricEvaluationResponse>().metric.value).toBe(0)
    const details = (await app.inject({ method: "GET", url: "/v1/characters/Alyosha/constellations?constellation=6" }))
      .json<CharacterConstellationsResponse>()
    expect(details.issues).toEqual([])
    expect(details.entries.every(entry => entry.status === "accounted_for")).toBe(true)
  })

  it("publishes Yanfei's C4 shield and enforces its unlock without separate Mika controls", async () => {
    const metricId = "yanfei.constellation.4.done_deal.initial_shield"
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json()
    const yanfei = catalog.characters.find((character: { characterId: string }) => character.characterId === "Yanfei")
    expect(yanfei.supportMetrics).toContainEqual(expect.objectContaining({ id: metricId, minimumSourceConstellation: 4 }))
    const build: CharacterBuild = { ...raidenNationalBuiltinScenario.primary, characterId: "Yanfei",
      buildId: "api.yanfei.shield", artifacts: [], constellation: 4,
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    for (const constellation of [3, 4, 6]) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
        build: { ...build, constellation }, metricId,
        context: { onFieldBuildId: build.buildId, recipient: { buildId: build.buildId } }
      } })
      expect(response.statusCode, response.body).toBe(constellation < 4 ? 400 : 200)
      if (constellation >= 4) {
        const evaluation = response.json<SupportMetricEvaluationResponse>()
        expect(evaluation.constellationWarnings?.clauses).toEqual([])
      }
    }
    for (const characterId of ["Yanfei", "Mika"]) {
      const details = (await app.inject({ method: "GET", url: `/v1/characters/${characterId}/constellations?constellation=6` }))
        .json<CharacterConstellationsResponse>()
      expect(details.issues).toEqual([])
      expect(details.entries.every(entry => entry.status === "accounted_for")).toBe(true)
    }
  })

  it("keeps Nilou support-only while applying her approved party defaults through analysis", async () => {
    const metricId = "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus"
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json()
    const nilou = catalog.characters.find((character: { characterId: string }) => character.characterId === "Nilou")
    expect(nilou.primaryActions).toEqual([])
    expect(nilou.supportMetrics.map((metric: { id: string }) => metric.id)).toEqual([metricId])
    const build = (characterId: string, weaponId: string): CharacterBuild => ({
      ...raidenNationalBuiltinScenario.primary, characterId, buildId: `api.nilou.${characterId}`, constellation: 2,
      artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId, level: 90, ascension: 6, refinement: 1 }
    })
    const source = build("Nilou", "DullBlade"), collei = build("Collei", "HuntersBow")
    const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...raidenNationalBuiltinScenario, primary: collei, teammates: [source], externalBuffs: [],
      targetActionId: "collei.burst.trump_card_kitty.leap_tick",
      conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" }
    } })
    expect(response.statusCode, response.body).toBe(200)
    expect(response.json<CoreAnalysisResponse>().evaluation.appliedEffects).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "nilou.passive.court_of_dancing_petals.party_elemental_mastery", value: 100 }),
      expect.objectContaining({ id: "nilou.constellation.2.the_starry_skies_their_flowers_rain.dendro_resistance_reduction", value: 0.35 })
    ]))
    const support = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
      build: source, metricId, context: { teammates: [collei], recipient: { buildId: collei.buildId } }
    } })
    expect(support.statusCode, support.body).toBe(200)
    expect(support.json<SupportMetricEvaluationResponse>().constellationWarnings?.clauses).toEqual([])
    const details = (await app.inject({ method: "GET", url: "/v1/characters/Nilou/constellations?constellation=6" }))
      .json<CharacterConstellationsResponse>()
    expect(details.issues).toEqual([])
    expect(details.entries.every(entry => entry.status === "accounted_for")).toBe(true)
    expect(details.entries[0]?.clauses).toContainEqual(expect.objectContaining({
      id: "nilou.c1.review", status: "out_of_scope", reason: expect.stringContaining("未计入")
    }))
  })

  it("publishes and enforces Klee's separate C4 metric while keeping cumulative defaults automatic", async () => {
    const id = "klee.constellation.4.sparkly_explosion"
    const catalog = (await app.inject({ method: "GET", url: "/v1/catalog" })).json()
    const klee = catalog.characters.find((character: { characterId: string }) => character.characterId === "Klee")
    expect(klee.primaryActions).toContainEqual(expect.objectContaining({ id, minimumSourceConstellation: 4 }))
    for (const constellation of [3, 4, 6]) {
      const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "Klee", buildId: "api.klee.c4",
        artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
        weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
      const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
        ...raidenNationalBuiltinScenario, primary, teammates: [], externalBuffs: [], targetActionId: id,
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" }
      } })
      expect(response.statusCode, response.body).toBe(constellation < 4 ? 400 : 200)
      if (constellation < 4) continue
      const result = response.json<CoreAnalysisResponse>()
      expect(result.evaluation.rotation.events).toHaveLength(1)
      expect(result.evaluation.appliedEffects).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: `${id}.on_field.damage_bonus`, value: 1 }),
        expect.objectContaining({ id: "klee.constellation.1.chained_reactions.spark_triggered.attack_percent", value: 0.6 }),
        expect.objectContaining({ id: "klee.constellation.2.sparkling_burst.enemy_defense_reduction", value: 0.23 })
      ]))
    }
    const primary = { ...raidenNationalBuiltinScenario.primary, characterId: "Klee", buildId: "api.klee.badges",
      artifacts: [], constellation: 6, talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    const sucrose = { ...primary, characterId: "Sucrose", buildId: "api.sucrose.badges", constellation: 0 }
    for (const teammates of [[], [sucrose]]) {
      const damages: number[] = []
      for (const count of [0, 3, 4]) {
        const response = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
          ...raidenNationalBuiltinScenario, primary, teammates, externalBuffs: [],
          targetActionId: "klee.normal.charged_attack.single_hit", conditions: {
            activeEffectIds: ["klee.locked_passive.spark_magic.three_boom_badges.original_damage_multiplier"],
            enemyCount: 1, equipmentEffectMode: "maximum_reachable",
            actionParameters: { "boom-badge-count": count }
          }
        } })
        expect(response.statusCode, response.body).toBe(count === 4 ? 400 : 200)
        if (count === 4) continue
        const result = response.json<CoreAnalysisResponse>()
        expect(result.evaluation.stats.actionParameters?.["boom-badge-count"]).toBe(teammates.length ? count : 0)
        damages.push(result.analysis.baselineExpectedDamage)
      }
      expect(damages[1]! / damages[0]!).toBeCloseTo(teammates.length ? 1.5 : 1)
    }
    const details = (await app.inject({ method: "GET", url: "/v1/characters/Klee/constellations?constellation=6" }))
      .json<CharacterConstellationsResponse>()
    expect(details.issues).toEqual([])
    expect(details.entries[0]?.clauses).toContainEqual(expect.objectContaining({
      id: "klee.c1.review", status: "out_of_scope", reason: expect.stringContaining("未计入")
    }))
  })

  it("keeps damage/support results while reporting only the calculated build's unlocked gaps", async () => {
    const build = (characterId: string, constellation: number, weaponId: string): CharacterBuild => ({
      ...raidenNationalBuiltinScenario.primary, buildId: `warnings.${characterId}`, characterId, constellation,
      level: 90, ascension: 6, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId, level: 90, ascension: 6, refinement: 1 }
    })
    const primary = build("Lohen", 6, "DullBlade"), teammate = build("Nahida", 2, "ApprenticesNotes")
    const scenario = { ...raidenNationalBuiltinScenario, primary, teammates: [teammate], externalBuffs: [],
      targetActionId: "lohen.skill.bone_chilling_heart.single_hit",
      conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1 } }
    let core: CoreAnalysisResponse | undefined
    for (const url of ["/v1/analysis/core", "/v1/analysis"]) {
      const response = await app.inject({ method: "POST", url, payload: scenario })
      expect(response.statusCode, response.body).toBe(200)
      const body = response.json<CoreAnalysisResponse>()
      expect(body.analysis.baselineExpectedDamage).toBeGreaterThan(0)
      expect(body.constellationWarnings).toMatchObject({ characterId: "Lohen", buildId: primary.buildId, constellation: 6,
        clauses: [expect.objectContaining({ id: "lohen.c6.sequence", rank: 6, status: "unimplemented" })] })
      expect(JSON.stringify(body.constellationWarnings)).not.toContain("nahida")
      expect(JSON.stringify(body.constellationWarnings)).not.toContain("description")
      expect(body.constellationExplanation).toMatchObject({ characterId: "Lohen", buildId: primary.buildId,
        scope: "damage_execution", metricId: scenario.targetActionId })
      expect(body.constellationExplanation?.clauses.flatMap(clause => clause.references))
        .toContainEqual(expect.objectContaining({ status: "applied" }))
      expect(body.constellationExplanation?.clauses.flatMap(clause => clause.references))
        .toContainEqual(expect.objectContaining({ kind: "talent_bonus", id: "burst", status: "metric_irrelevant" }))
      expect(body.constellationExplanation?.clauses.flatMap(clause => clause.references))
        .toContainEqual(expect.objectContaining({ kind: "scenario_parameter", status: "applied" }))
      expect(body.constellationExplanation?.clauses.flatMap(clause => clause.references))
        .toContainEqual(expect.objectContaining({ kind: "metric", status: "metric_irrelevant" }))
      expect(JSON.stringify(body.constellationExplanation)).not.toContain("nahida")
      if (core) expect(body.analysis.baselineExpectedDamage).toBe(core.analysis.baselineExpectedDamage)
      core = body
    }
    const blade = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...scenario, targetActionId: "lohen.constellation.2.blade.single_hit"
    } })
    expect(blade.statusCode, blade.body).toBe(200)
    expect(blade.json<CoreAnalysisResponse>().constellationExplanation?.clauses.flatMap(clause => clause.references))
      .toContainEqual(expect.objectContaining({ kind: "metric", status: "applied" }))
    const yelan = build("Yelan", 2, "HuntersBow")
    const scaling = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...scenario, primary: yelan, teammates: [], targetActionId: "yelan.burst.exquisite_throw.single_wave"
    } })
    expect(scaling.statusCode, scaling.body).toBe(200)
    const scalingExplanation = scaling.json<CoreAnalysisResponse>().constellationExplanation!
    expect(scalingExplanation.clauses.every(clause => clause.id.startsWith("yelan."))).toBe(true)
    expect(scalingExplanation.clauses.flatMap(clause => clause.references))
      .toContainEqual(expect.objectContaining({ kind: "scaling_term", status: "applied" }))
    const skirk = build("Skirk", 2, "DullBlade")
    const preparation = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...scenario, primary: skirk, teammates: [build("Barbara", 0, "ApprenticesNotes")],
      targetActionId: "skirk.burst.havoc_ruin.slash", conditions: {
        activeEffectIds: [], enemyCount: 1, onFieldBuildId: skirk.buildId
      }
    } })
    expect(preparation.statusCode, preparation.body).toBe(200)
    const preparedExplanation = preparation.json<CoreAnalysisResponse>().constellationExplanation!
    expect(preparedExplanation.clauses.every(clause => clause.id.startsWith("skirk."))).toBe(true)
    expect(preparedExplanation.clauses.flatMap(clause => clause.references))
      .toContainEqual(expect.objectContaining({ kind: "prepared_parameter", status: "applied", reason: expect.stringContaining("取值22") }))
    expect(preparedExplanation.clauses.flatMap(clause => clause.references))
      .toContainEqual(expect.objectContaining({ kind: "prepared_parameter", status: "condition_unmet",
        reason: expect.stringContaining("被后续档位覆盖") }))
    const low = await app.inject({ method: "POST", url: "/v1/analysis/core", payload: {
      ...scenario, primary: { ...primary, constellation: 0 }
    } })
    expect(low.statusCode, low.body).toBe(200)
    expect(low.json<CoreAnalysisResponse>().constellationWarnings?.clauses).toEqual([])
    expect(low.json<CoreAnalysisResponse>().constellationExplanation?.clauses.every(clause =>
      !clause.unlocked && clause.references.every(reference => reference.status === "locked"))).toBe(true)
    const shield = build("Zhongli", 6, "BeginnersProtector")
    const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
      build: shield, metricId: "zhongli.skill.jade_shield.initial_absorption",
      context: { teammates: [teammate], onFieldBuildId: shield.buildId, recipient: { buildId: shield.buildId } }
    } })
    expect(response.statusCode, response.body).toBe(200)
    const support = response.json<SupportMetricEvaluationResponse>()
    expect(support.metric.value).toBeGreaterThan(0)
    expect(support.constellationWarnings?.characterId).toBe("Zhongli")
    expect(support.constellationExplanation?.scope).toBe("support_execution")
    expect(support.constellationExplanation?.clauses.flatMap(clause => clause.references)
      .some(reference => reference.kind === "talent_bonus" && reference.status === "applied")).toBe(true)
    expect(support.constellationExplanation?.clauses.flatMap(clause => clause.references))
      .toContainEqual(expect.objectContaining({ kind: "talent_bonus", id: "burst", status: "metric_irrelevant" }))
    // Zhongli's excluded C6 metric is a reviewed scope decision, not an unresolved implementation gap.
    expect(support.constellationWarnings?.clauses).toEqual([])
    expect(JSON.stringify(support.constellationWarnings)).not.toContain("nahida")
    const healer = build("Dori", 4, "WasterGreatsword")
    const healing = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
      build: healer, metricId: "dori.burst.alcazarzarays_exactitude.jinni.heal_tick",
      context: { teammates: [teammate], onFieldBuildId: teammate.buildId,
        recipient: { buildId: teammate.buildId, currentHpFraction: 0.4, isWithinSourceArea: true } }
    } })
    expect(healing.statusCode, healing.body).toBe(200)
    const healingResult = healing.json<SupportMetricEvaluationResponse>()
    expect(healingResult.metric.value).toBeGreaterThan(0)
    expect(healingResult.constellationWarnings).toMatchObject({ characterId: "Dori", clauses: [] })
    expect(healingResult.constellationExplanation?.clauses.flatMap(clause => clause.references)).toContainEqual(
      expect.objectContaining({ kind: "action_effect", status: "applied",
        id: "dori.constellation.4.discretionary_supplement.low_hp.incoming_healing_bonus" }))
    expect(healingResult.constellationExplanation?.clauses.every(clause => clause.id.startsWith("dori."))).toBe(true)
    expect(JSON.stringify(healingResult.constellationWarnings)).not.toContain("nahida")
  })

  it("returns six cumulative ranks with exact pinned base/upgraded texts and honest scope status", async () => {
    for (const [characterId, constellation] of [["Citlali", 6], ["Nahida", 2], ["Qiqi", 6], ["Aloy", 6]] as const) {
      const response = await app.inject({ method: "GET", url: `/v1/characters/${characterId}/constellations?constellation=${constellation}` })
      expect(response.statusCode).toBe(200)
      const body = response.json<CharacterConstellationsResponse>()
      expect(body.gameVersion).toBe(gameData.getManifest().gameVersion)
      expect(body.entries).toHaveLength(6)
      expect(body.issues).toEqual([])
      for (const entry of body.entries) {
        const source = gameData.getCharacterConstellations(characterId).find((item) => item.rank === entry.rank)!
        expect(entry.source).toMatchObject({ name: source.name, description: source.description, source: source.source })
        expect(entry.source?.supplements).toEqual(source.supplements.map(({ section, name, description, source }) =>
          ({ section, name, description, source })))
        expect(entry.unlocked).toBe(source.unlockable && entry.rank <= constellation)
        expect(entry.clauses.every((clause) => !Object.hasOwn(clause, "execution"))).toBe(true)
      }
      if (characterId === "Citlali") {
        expect(body.entries[3]?.status).toBe("accounted_for")
        expect(body.entries[3]?.clauses.every((clause) => clause.status === "out_of_scope")).toBe(true)
      }
      if (characterId === "Nahida") {
        expect(body.entries[1]).toMatchObject({ unlocked: true, status: "accounted_for" })
        expect(body.entries[1]?.clauses.every((clause) => clause.status === "implemented")).toBe(true)
        // C2 is now implemented; the separate C1 interval gap must remain visible.
        expect(body.entries[0]?.clauses).toContainEqual(expect.objectContaining({
          id: "nahida.c1.electro-trigger-interval", status: "unimplemented", reason: expect.any(String)
        }))
      }
      if (characterId === "Qiqi") {
        expect(body.entries.some((entry) => entry.source!.supplements.length > 0)).toBe(true)
        expect(body.entries[5]?.status).toBe("accounted_for")
        expect(body.entries[1]?.status).toBe("incomplete")
      }
      if (characterId === "Aloy") expect(body.entries.every((entry) => entry.status === "unavailable" && !entry.unlocked)).toBe(true)
    }
    const initial = await app.inject({ method: "GET", url: "/v1/characters/Nahida/constellations" })
    expect(initial.json<CharacterConstellationsResponse>().entries.every((entry) => !entry.unlocked)).toBe(true)
  })

  it("isolates Traveler forms and rejects invalid identities or rank input without changing calculation endpoints", async () => {
    for (const travelerElement of ["anemo", "cryo", "dendro"] as const) {
      const response = await app.inject({ method: "GET", url: `/v1/characters/Traveler/constellations?travelerElement=${travelerElement}&constellation=6` })
      expect(response.statusCode).toBe(200)
      const body = response.json<CharacterConstellationsResponse>()
      expect(body.travelerElement).toBe(travelerElement)
      expect(body.entries.map((entry) => entry.id)).toEqual(gameData.getCharacterConstellations("Traveler", travelerElement).map((entry) => entry.id))
    }
    for (const url of [
      "/v1/characters/Traveler/constellations", "/v1/characters/Qiqi/constellations?travelerElement=cryo",
      "/v1/characters/Traveler/constellations?travelerElement=physical",
      ...[-1, 7, 1.5, "invalid"].map((rank) => `/v1/characters/Nahida/constellations?constellation=${rank}`)
    ]) {
      const response = await app.inject({ method: "GET", url })
      expect(response.statusCode).toBe(400)
      expect(response.json().code).toBe("invalid_request")
    }
    const missing = await app.inject({ method: "GET", url: "/v1/characters/missing/constellations" })
    expect(missing.statusCode).toBe(404)
    const catalog = await app.inject({ method: "GET", url: "/v1/catalog" })
    expect(catalog.statusCode).toBe(200)
    expect(catalog.body).not.toContain("sourceSection")
    expect(catalog.body).not.toContain("unreviewedSections")
    expect(catalog.body).not.toContain(gameData.getCharacterConstellations("Qiqi")[0]!.description)
  })
})
