import {
  getCombatActionDefinition,
  listCombatMetrics,
  raidenNationalBuiltinBuild,
  type CombatMetricDefinition
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { buildApp } from "../../src/app.js"

const app = buildApp()
const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(async () => {
  await app.close()
  gameData.close()
})

function createSupportMetricBuild(metric: Exclude<CombatMetricDefinition, { readonly kind: "damage" }>): CharacterBuild {
  const character = gameData.getCharacter(metric.characterId)
  if (!character) throw new Error(`Missing ${metric.characterId} from the pinned game-data snapshot`)
  const sourceAction = getCombatActionDefinition(metric.sourceActionId)
  if (!sourceAction) throw new Error(`Missing source action ${metric.sourceActionId} for ${metric.id}`)
  const weapon = gameData
    .listWeapons()
    .find(
      (candidate) =>
        candidate.weaponType === character.weaponType && gameData.getWeaponStat(candidate.id, "atk", 90, 6) !== undefined
    )
  if (!weapon) throw new Error(`Missing a level-90 compatible weapon for ${metric.characterId}`)
  return {
    ...raidenNationalBuiltinBuild,
    buildId: `test.api.support-metric.${metric.characterId}`,
    characterId: metric.characterId,
    constellation: metric.minimumSourceConstellation ?? 0,
    label: `${metric.characterId} support metric API fixture`,
    talents: { burst: 10, normal: 10, skill: 10 },
    ...(metric.characterId === "Traveler"
      ? { variant: { element: sourceAction.travelerElement ?? "anemo", gender: "female", kind: "traveler" } }
      : {}),
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: weapon.id }
  }
}

function createFurinaSupportMetricBuild(constellation: 0 | 1): CharacterBuild {
  return {
    ...raidenNationalBuiltinBuild,
    buildId: `test.api.support-metric.furina.c${constellation}`,
    characterId: "Furina",
    constellation,
    label: `Furina C${constellation} support metric API fixture`,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "FavoniusSword" }
  }
}

function createFurinaFanfareContext(build: CharacterBuild, fanfarePoints?: number) {
  return {
    ...(fanfarePoints === undefined ? {} : { actionParameters: { "fanfare-points": fanfarePoints } }),
    recipient: {
      buildId: build.buildId,
      currentHpFraction: 1,
      incomingHealingBonus: 0,
      isMoonsign: false,
      isWithinSourceArea: true,
      missingHp: 999_999
    },
    source: { currentHpFraction: 1 },
    teammates: []
  }
}

describe("support metric API system", () => {
  it("accepts the catalog's Bennett field state for healing without losing cumulative C1 and C5", async () => {
    const metricId = "jean.burst.dandelion_breeze.party_healing"
    const declaration = listCombatMetrics().find(entry => entry.id === metricId)!
    if (declaration.kind === "damage") throw new Error("Expected a support metric")
    const jean = { ...createSupportMetricBuild(declaration), artifacts: [] }
    const fieldId = "bennett.burst.field"
    const evaluate = async (constellation: number, selected: boolean) => {
      const bennett: CharacterBuild = { ...jean, buildId: "api.support.bennett-field", characterId: "Bennett", constellation }
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
        payload: { build: jean, metricId, context: {
          teammates: [bennett], activeEffectIds: selected ? [fieldId] : [], onFieldBuildId: jean.buildId,
          recipient: { buildId: jean.buildId, currentHpFraction: 1, isWithinSourceArea: true }
        } } })
      expect(response.statusCode, response.body).toBe(200)
      return response.json().metric as { value: number; scalingValue: number }
    }
    const withoutField = await evaluate(6, false)
    const c0 = await evaluate(0, true)
    const c1 = await evaluate(1, true)
    const c4 = await evaluate(4, true)
    const c5 = await evaluate(5, true)
    const c6 = await evaluate(6, true)
    expect(c0.value).toBeGreaterThan(withoutField.value)
    expect(c1.value).toBeGreaterThan(c0.value)
    expect(c4.value).toBeCloseTo(c1.value)
    expect(c5.value).toBeGreaterThan(c4.value)
    expect(c6.value).toBeCloseTo(c5.value)
  })

  it("serializes Sigewinne's source-only and other-recipient conditions, and enforces the C2 unlock", async () => {
    const metricId = "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield"
    const declaration = listCombatMetrics().find((entry) => entry.id === metricId)!
    if (declaration.kind === "damage") throw new Error("Expected a support metric")
    const source = createSupportMetricBuild(declaration)
    const teammate = { ...raidenNationalBuiltinBuild, buildId: "api.sigewinne.recipient" }
    for (const [selectedId, self, succeeds] of [
      [metricId, true, true], [metricId, false, false],
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick", false, true],
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick", true, false],
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal", true, true],
      ["sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal", false, false]
    ] as const) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
        build: source, metricId: selectedId, context: { teammates: [teammate], onFieldBuildId: teammate.buildId,
          recipient: { buildId: self ? source.buildId : teammate.buildId, isWithinSourceArea: true } }
      } })
      expect(response.statusCode, response.body).toBe(200)
      const result = response.json().metric
      expect(result.conditions).toContainEqual(expect.objectContaining({
        kind: "recipient_source_relation", satisfied: succeeds
      }))
      if (succeeds) expect(result.value).toBeGreaterThan(0)
      else {
        expect(result.value).toBe(0)
        expect(result.potentialValue).toBeGreaterThan(0)
      }
    }
    const locked = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate",
      payload: { build: { ...source, constellation: 1 }, metricId,
        context: { recipient: { buildId: source.buildId }, teammates: [] } } })
    expect(locked.statusCode, locked.body).toBe(400)
  })

  it("rejects a constellation-exclusive support metric below its declared minimum", async () => {
    const metric = listCombatMetrics().find(
      (candidate): candidate is Exclude<CombatMetricDefinition, { readonly kind: "damage" }> =>
        candidate.kind !== "damage" && candidate.status === "verified" &&
        (candidate.minimumSourceConstellation ?? 0) > 0
    )
    if (!metric) throw new Error("Expected a maintained constellation-exclusive support metric")
    const build = createSupportMetricBuild(metric)
    const response = await app.inject({
      method: "POST", url: "/v1/support-metrics/evaluate",
      payload: { build: { ...build, constellation: build.constellation - 1 }, metricId: metric.id }
    })
    expect(response.statusCode, response.body).toBe(400)
    expect(response.json().message).toContain(metric.id)
    expect(response.json().message).toContain(`requires source constellation ${metric.minimumSourceConstellation}`)
  })

  it("serializes repaired support formulas for the actual foreground recipient", async () => {
    const cases = [
      ["Diona", "HuntersBow", "diona.burst.signature_mix.heal_tick"],
      ["Diona", "HuntersBow", "diona.skill.icy_paws.press.base_absorption"],
      ["Layla", "DullBlade", "layla.skill.nights_of_formal_focus.curtain_of_slumber.initial_absorption"],
      ["Shenhe", "BeginnersProtector", "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase"],
      ["Sayu", "WasterGreatsword", "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick"],
      ["Furina", "DullBlade", "furina.constellation.6.center_of_attention.ousia.nearby_party.heal_tick"]
    ] as const
    for (const [characterId, weaponId, metricId] of cases) {
      const source: CharacterBuild = {
        ...raidenNationalBuiltinBuild, artifacts: [], ascension: 6,
        buildId: `api.repaired-support.${characterId}`, characterId, constellation: 6, level: 90,
        talents: { burst: 10, normal: 10, skill: 10 },
        weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
      }
      const response = await app.inject({
        method: "POST", url: "/v1/support-metrics/evaluate",
        payload: {
          build: source, metricId,
          context: {
            onFieldBuildId: source.buildId,
            recipient: { buildId: source.buildId, currentHpFraction: 0.5, isWithinSourceArea: true },
            teammates: []
          }
        }
      })
      expect(response.statusCode, response.body).toBe(200)
      const metric = response.json().metric
      expect(metric.value).toBeGreaterThan(0)
      expect(metric.formula.value).toBeCloseTo(metric.value)
      if (characterId === "Diona") {
        expect(response.json().constellationExplanation.clauses.flatMap((clause: { references: unknown[] }) => clause.references))
          .toContainEqual(expect.objectContaining({ kind: "action_effect",
            id: "diona.constellation.6.cat_tail_closing_time.self_hp_percent", status: "applied" }))
      }
      if (characterId === "Diona" && metric.kind === "healing") {
        expect(metric.scalingStat).toBe("hp")
        expect(metric.value).toBeCloseTo(3598.15921579834)
      }
      if (characterId === "Furina") {
        expect(response.json().constellationExplanation.clauses.flatMap((clause: { references: unknown[] }) => clause.references))
          .toContainEqual(expect.objectContaining({ kind: "effect_value_bonus",
            id: "furina.burst.let-the-people-rejoice.maximum-fanfare.incoming-healing", status: "applied" }))
      }
      if (characterId === "Shenhe") {
        expect(response.json().constellationExplanation.clauses.flatMap((clause: { references: unknown[] }) => clause.references))
          .toContainEqual(expect.objectContaining({ kind: "effect_hit_quota_exemption", status: "metric_irrelevant" }))
      }
      if (characterId === "Sayu") expect(metric.value).toBeCloseTo(2368.5083798090236)
    }
  })

  it("uses Mizuki's Dreamdrifter mastery only while she is on-field and doubles only her own snack", async () => {
    const mizuki: CharacterBuild = {
      ...raidenNationalBuiltinBuild, characterId: "YumemizukiMizuki", buildId: "api.snack.mizuki",
      level: 90, ascension: 6, constellation: 6, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 }
    }
    // An Anemo teammate isolates the 10% share from A4's separate +100 mastery.
    const jean: CharacterBuild = { ...mizuki, characterId: "Jean", buildId: "api.snack.jean", constellation: 0,
      weapon: { ...mizuki.weapon, weaponId: "DullBlade" } }
    const baseMastery = gameData.getCharacterAscensionBonus(mizuki.characterId, "eleMas", 6)!
    const qRatio = gameData.getCharacterSkillParameter(mizuki.characterId, "burst", 2, 13)!
    const qFlat = gameData.getCharacterSkillParameter(mizuki.characterId, "burst", 6, 13)!
    for (const [teammates, picker, expectedMastery, pickupMultiplier] of [
      [[], mizuki, baseMastery * 1.1, 2],
      [[jean], mizuki, baseMastery * 1.1, 2],
      [[jean], jean, baseMastery, 1]
    ] as const) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
        build: mizuki, metricId: "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal",
        context: { teammates, onFieldBuildId: picker.buildId, recipient: { buildId: picker.buildId, currentHpFraction: 0.5 } }
      } })
      expect(response.statusCode, response.body).toBe(200)
      const { metric } = response.json()
      expect(metric.scalingValue).toBeCloseTo(expectedMastery, 8)
      expect(metric.value).toBeCloseTo((expectedMastery * qRatio + qFlat) * pickupMultiplier, 8)
      expect(metric.formula.value).toBeCloseTo(metric.value, 8)
    }
  })

  it("gates each Mizuki snack heal by the actual picker, not the healer", async () => {
    const snack = "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal"
    const extra = "yumemizuki_mizuki.constellation.4.snack.additional_low_hp_party_heal"
    const mizuki: CharacterBuild = { ...raidenNationalBuiltinBuild, characterId: "YumemizukiMizuki",
      buildId: "snack.mizuki", constellation: 4, artifacts: [],
      weapon: { weaponId: "ApprenticesNotes", level: 90, ascension: 6, refinement: 1 } }
    const jean: CharacterBuild = { ...mizuki, characterId: "Jean", buildId: "snack.jean", constellation: 0,
      weapon: { ...mizuki.weapon, weaponId: "DullBlade" } }
    for (const [metricId, foreground, recipient, inArea, allowed] of [
      [snack, jean, mizuki, true, false], [snack, undefined, jean, true, false], [snack, jean, jean, true, true],
      [extra, jean, jean, true, false], [extra, undefined, mizuki, true, false], [extra, jean, mizuki, true, true],
      [extra, mizuki, jean, true, true], [extra, jean, mizuki, false, false]
    ] as const) {
      const response = await app.inject({ method: "POST", url: "/v1/support-metrics/evaluate", payload: {
        build: mizuki, metricId, context: { teammates: [jean], onFieldBuildId: foreground?.buildId,
          recipient: { buildId: recipient.buildId, currentHpFraction: 1, isWithinSourceArea: inArea } }
      } })
      expect(response.statusCode, response.body).toBe(200)
      const { metric } = response.json()
      if (!allowed) {
        expect(metric.value).toBe(0)
        expect(metric.potentialValue).toBeGreaterThan(0)
      } else if (metricId === extra) {
        expect(metric.value).toBeCloseTo(2.66 * metric.scalingValue)
      } else expect(metric.value).toBeGreaterThan(0)
      expect(metric.conditions).toContainEqual(expect.objectContaining({
        kind: metricId === snack ? "recipient_on_field" : "recipient_off_field",
        satisfied: foreground !== undefined && (metricId === snack ? foreground === recipient : foreground !== recipient)
      }))
    }
  })

  it("serializes every verified non-damage metric through real Fastify injection", async () => {
    const metrics = listCombatMetrics().filter(
      (metric): metric is Exclude<CombatMetricDefinition, { readonly kind: "damage" }> =>
        metric.kind !== "damage" && metric.status === "verified"
    )

    expect(metrics.length).toBeGreaterThan(0)
    for (const metric of metrics) {
      const build = createSupportMetricBuild(metric)
      const sourceAction = getCombatActionDefinition(metric.sourceActionId)
      const ratioParameter =
        metric.kind === "scalar" && metric.ratioScenarioParameter !== undefined
          ? sourceAction?.scenarioParameters?.find((parameter) => parameter.id === metric.ratioScenarioParameter?.parameterId)
          : undefined
      const response = await app.inject({
        method: "POST",
        payload: {
          build,
          context: {
            ...(ratioParameter ? { actionParameters: { [ratioParameter.id]: ratioParameter.minimumValue } } : {}),
            recipient: {
              buildId: build.buildId,
              currentHpFraction: 0.5,
              incomingHealingBonus: 0,
              isMoonsign: true,
              isWithinSourceArea: true,
              missingHp: 999_999
            },
            source: { currentHpFraction: 0.5 },
            teammates: []
          },
          metricId: metric.id
        },
        url: "/v1/support-metrics/evaluate"
      })

      expect(response.statusCode, `${metric.id}: ${response.body}`).toBe(200)
      expect(response.json()).toMatchObject({
        engineVersion: "support-metric-3-weapon-rules",
        metric: { id: metric.id, kind: metric.kind }
      })
      expect(response.json().metric.label).not.toMatch(/C0|0命|零命/)
    }
  })

  it("uses Furina's configured constellation to resolve Fanfare defaults and manual bounds", async () => {
    const metricId = "furina.burst.let_the_people_rejoice.fanfare.damage_bonus"
    const furinaC0 = createFurinaSupportMetricBuild(0)
    const furinaC1 = createFurinaSupportMetricBuild(1)
    const c0Default = await app.inject({
      method: "POST",
      payload: { build: furinaC0, context: createFurinaFanfareContext(furinaC0), metricId },
      url: "/v1/support-metrics/evaluate"
    })
    const c1Default = await app.inject({
      method: "POST",
      payload: { build: furinaC1, context: createFurinaFanfareContext(furinaC1), metricId },
      url: "/v1/support-metrics/evaluate"
    })
    const c1InitialBurst = await app.inject({
      method: "POST",
      payload: { build: furinaC1, context: createFurinaFanfareContext(furinaC1, 150), metricId },
      url: "/v1/support-metrics/evaluate"
    })
    const c1BeforeInitialBurst = await app.inject({
      method: "POST",
      payload: { build: furinaC1, context: createFurinaFanfareContext(furinaC1, 149), metricId },
      url: "/v1/support-metrics/evaluate"
    })
    const c0OutOfRange = await app.inject({
      method: "POST",
      payload: { build: furinaC0, context: createFurinaFanfareContext(furinaC0, 400), metricId },
      url: "/v1/support-metrics/evaluate"
    })

    expect(c0Default.statusCode, c0Default.body).toBe(200)
    expect(c1Default.statusCode, c1Default.body).toBe(200)
    expect(c1InitialBurst.statusCode, c1InitialBurst.body).toBe(200)
    expect(c0Default.json().metric.value).toBeCloseTo(0.75)
    expect(c1Default.json().metric.value).toBeCloseTo(1)
    expect(c1InitialBurst.json().metric.value).toBeCloseTo(0.375)
    // These are caller-selected Fanfare bounds, not evaluator faults (ARCH-013).
    expect(c0OutOfRange.statusCode).toBe(400)
    expect(c0OutOfRange.json().code).toBe("invalid_action_parameters")
    expect(c0OutOfRange.json().message).toContain("from 0 to 300")
    expect(c1BeforeInitialBurst.statusCode).toBe(400)
    expect(c1BeforeInitialBurst.json().code).toBe("invalid_action_parameters")
    expect(c1BeforeInitialBurst.json().message).toContain("from 150 to 400")
  })
})
