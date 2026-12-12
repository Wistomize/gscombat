import { evaluateRotation, type RotationDamageEvent } from "@gscombat/calculator"
import { getCombatActionDefinition, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario,
  type CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { EquipmentComparisonSession } from "../../src/analysis/equipment-session.js"
import { prepareArtifactLoadout } from "../../src/analysis/artifact-comparison.js"
import { applyBaseDamageFlatHitQuotas } from "../../src/evaluators/base-damage-charges.js"
import { evaluateDeclaredDirectScenarioAction } from "../../src/evaluators/declared-scenario.js"
import { evaluateDeclaredDirectScenarioAction as evaluateObservedDirect } from "../../src/evaluators/direct.js"
import type { ResolvedBaseDamageFlatHitQuota } from "../../src/effects/types.js"
import { normalizeScenarioEffectSelections } from "../../src/effects/effect-selection.js"
import { evaluateScenario } from "../../src/scenario/evaluate.js"
import { resolveTeamState } from "../../src/scenario/team-state.js"
import { ConstellationExplanationCollector } from "../../src/core/constellation-explanation.js"
import type { ConstellationObserver } from "../../src/core/constellation-observation.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const xilo = "xilonen.constellation.4.such_a_transfiguration.source_samples.normal_attack.base_damage"
const quill = "shenhe.skill.spring_spirit_summoning.icy_quill.single_cryo_flat_damage_increase"
const coldCook = "escoffier.constellation.2.rich_and_fresh_stewed_cuisine.cold_cook.cryo_base_damage_flat"
const nicoleBurst = "nicole.constellation.4.guiding_blessing.a1_other_on_field.skill_or_burst.base_damage_flat"
const charged = "ningguang.normal.charged_attack.with_star_jades"
const ayakaCharged = "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack"
const ayakaBurst = "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting"
const weapons: Record<string, string> = { Ningguang: "ApprenticesNotes", Nicole: "ApprenticesNotes", Citlali: "ApprenticesNotes",
  Shenhe: "BeginnersProtector", Escoffier: "BeginnersProtector", Xilonen: "DullBlade",
  KamisatoAyaka: "DullBlade", KamisatoAyato: "DullBlade", Diona: "HuntersBow", YunJin: "BeginnersProtector" }

function build(characterId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), buildId: `quota.${characterId}`, characterId,
    artifacts: [], constellation, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId: weapons[characterId]!, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[],
  activeEffectIds: string[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, targetActionId, teammates, externalBuffs: [],
    conditions: { activeEffectIds, equipmentEffectMode: "maximum_reachable", enemyCount: 1,
      onFieldBuildId: primary.buildId } }
}

type Rotation = ReturnType<typeof evaluateRotation>
function hitCounts(rotation: Rotation, effectId?: string): number {
  return rotation.events.reduce((sum, event) => sum + (!effectId || event.appliedEffectIds.includes(effectId)
    ? event.hitCount : 0), 0)
}

function flatValues(rotation: Rotation): number[] {
  return rotation.events.map(event => {
    const scaling = event.trace.find(entry => entry.kind === "scaling" || entry.kind === "scaling_terms")
    return scaling && "flatDamage" in scaling ? scaling.flatDamage ?? 0 : 0
  })
}

/** Typed multi-hit fixture, not a new player metric or an assumed real-world rotation. */
function grouped(actionId: string, count: number): CombatActionMetadata {
  const action = getCombatActionDefinition(actionId)!
  return { ...action, timeline: { duration: 1, damageEvents: [{ at: 0, id: "group",
    damagePartId: action.damageParts![0]!.id, hitCount: count, snapshot: "hit" }] } }
}

function evaluateFixture(action: CombatActionMetadata, primary: CharacterBuild, teammates: CharacterBuild[],
  activeEffectIds: string[] = [], constellationObserver?: ConstellationObserver) {
  const prepared = normalizeScenarioEffectSelections(scenario(primary, action.id, teammates, activeEffectIds),
    db, resolveTeamState(primary, teammates, db), action)
  return evaluateObservedDirect({ action, build: primary, teammates, constellationObserver,
    activeEffectIds: prepared.conditions.activeEffectIds,
    fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
    gameData: db, buffs: [], enemy: raidenNationalBuiltinScenario.enemy })
}

describe("ordinary flat-base quotas through the shared evaluator", () => {
  it("observes a current-source exemption only in final eligible hits, not preparation or another source", () => {
    const skill = grouped("shenhe.skill.spring_spirit_summoning.press", 8)
    // Typed Cryo normal fixture exercises the existing exemption, not a new public Shenhe metric.
    const normal: CombatActionMetadata = { ...skill, attackKind: "normal", talentSlot: "normal" }
    for (const constellation of [5, 6]) for (const action of [skill, normal]) {
      const primary = build("Shenhe", constellation)
      const observer = new ConstellationExplanationCollector(primary, action.id)
      const plain = evaluateFixture(action, primary, [])
      const result = evaluateFixture(action, primary, [], [], observer)
      expect(result).toEqual(plain)
      const explanation = observer.finishDamage(result.appliedEffects, action.id, [], result.rotation.events.length > 0)
      expect(explanation.clauses.flatMap(clause => clause.references)).toContainEqual(expect.objectContaining({
        kind: "effect_hit_quota_exemption", id: quill,
        status: constellation < 6 ? "locked" : action === skill ? "metric_irrelevant" : "applied"
      }))
      expect(hitCounts(result.rotation, quill)).toBe(constellation === 6 && action === normal ? 8 : 7)
    }
    const source = build("Shenhe", 6), primary = build("KamisatoAyaka", 6)
    const observer = new ConstellationExplanationCollector(primary, ayakaCharged)
    const result = evaluateFixture(grouped(ayakaCharged, 8), primary, [source], [], observer)
    expect(hitCounts(result.rotation, quill)).toBe(8)
    expect(observer.finishDamage(result.appliedEffects, ayakaCharged, [], true).clauses
      .flatMap(clause => clause.references).some(reference => reference.id === quill)).toBe(false)
  })

  it("starts Citlali's C1 with ten blades without borrowing later reaction replenishment", () => {
    const blade = "citlali.constellation.1.blade_of_the_four_hundred_stars.base_damage"
    const primary = build("Ningguang"), source = build("Citlali", 1)
    const scene = scenario(primary, "ningguang.burst.starshatter.full", [source])
    const result = evaluateScenario(scene, db)
    expect(hitCounts(result.rotation)).toBe(12)
    expect(hitCounts(result.rotation, blade)).toBe(10)
    expect(result.rotation.events.map(event => event.hitCount)).toEqual([10, 2])
    expect(flatValues(result.rotation)[0]).toBeGreaterThan(0)
    expect(flatValues(result.rotation).at(-1)).toBe(0)
    expect(result.rotation.events.at(-1)!.expectedDamage).toBeGreaterThan(0)
    expect(evaluateScenario(scene, db)).toEqual(result)
    const c0 = evaluateScenario({ ...scene, teammates: [{ ...source, constellation: 0 }] }, db)
    expect(hitCounts(c0.rotation, blade)).toBe(0)
    const c6 = evaluateScenario({ ...scene, teammates: [{ ...source, constellation: 6 }] }, db)
    expect(hitCounts(c6.rotation, blade)).toBe(10)
    expect(flatValues(c6.rotation)[0]).toBeGreaterThan(flatValues(result.rotation)[0]!)
    expect(flatValues(c6.rotation).at(-1)).toBe(0)
  })

  it("starts Yun Jin's recipient-local flag with thirty charges on every evaluation", () => {
    const flag = "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase"
    const action = grouped("kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit", 32)
    const primary = build("KamisatoAyato"), source = build("YunJin", 6)
    const result = evaluateFixture(action, primary, [source])
    expect(db.getCharacterSkillParameter("YunJin", "burst", 5, 13)).toBe(30)
    expect(hitCounts(result.rotation)).toBe(32)
    expect(hitCounts(result.rotation, flag)).toBe(30)
    for (const tier of [1, 2]) {
      expect(hitCounts(result.rotation, `yun_jin.passive.breaking_conventions.unique_element_${tier}.base_damage_increase`))
        .toBe(30)
    }
    expect(result.rotation.events.map(event => event.hitCount)).toEqual([30, 2])
    expect(flatValues(result.rotation)[0]).toBeGreaterThan(0)
    expect(flatValues(result.rotation).at(-1)).toBe(0)
    expect(result.rotation.events.at(-1)!.expectedDamage).toBeGreaterThan(0)
    expect(evaluateFixture(action, primary, [source])).toEqual(result)
    const chargedResult = evaluateFixture(grouped(charged, 32), build("Ningguang"), [source])
    expect(hitCounts(chargedResult.rotation, flag)).toBe(0)
  })

  it("keeps all eight real Ningguang hits but applies Xilonen C4 to only the first six", () => {
    const scene = scenario(build("Ningguang", 6), charged, [build("Xilonen", 4)], [xilo])
    const result = evaluateScenario(scene, db)
    expect(hitCounts(result.rotation)).toBe(8)
    expect(hitCounts(result.rotation, xilo)).toBe(6)
    expect(result.rotation.events.map(event => event.hitCount)).toEqual([1, 5, 2])
    expect(flatValues(result.rotation).at(-1)).toBe(0)
    expect(result.rotation.events.at(-1)!.expectedDamage).toBeGreaterThan(0)
    expect(result.actionExpectedDamage).toBeCloseTo(result.rotation.dpr, 8)
    expect(result.rotation.dpr).toBeCloseTo(result.rotation.events.reduce((sum, event) => sum + event.expectedDamage, 0), 8)
    expect(evaluateScenario(scene, db)).toEqual(result)
    const zeroJades = evaluateScenario({ ...scene,
      conditions: { ...scene.conditions, actionParameters: { "star-jade-count": 0 } } }, db)
    expect(hitCounts(zeroJades.rotation)).toBe(1)
    expect(hitCounts(zeroJades.rotation, xilo)).toBe(1)
  })

  it("limits a twelve-gem Burst to eight Nicole C4 charges without altering the other four hits", () => {
    const scene = scenario(build("Ningguang"), "ningguang.burst.starshatter.full", [build("Nicole", 4)])
    const result = evaluateScenario(scene, db)
    // Nicole's existing two coordinated hits remain independent; they are not extra Starshatter gems.
    expect(hitCounts(result.rotation)).toBe(14)
    expect(hitCounts(result.rotation, nicoleBurst)).toBe(8)
    expect(result.rotation.events.slice(0, 2).map(event => event.hitCount)).toEqual([8, 4])
    expect(flatValues(result.rotation).slice(0, 2)).toEqual([expect.any(Number), 0])
    expect(flatValues(result.rotation)[0]).toBeGreaterThan(0)
    expect(result.eventStatContributions?.[result.rotation.events[1]!.id])
      .toEqual(result.eventStatContributions?.[result.rotation.events[0]!.id])
  })

  it("gives all three Ayaka Charged hits Cold Cook, then proves five and seven distinct source pools", () => {
    const ayaka = build("KamisatoAyaka", 6), escoffier = build("Escoffier", 2)
    const real = evaluateScenario(scenario(ayaka, ayakaCharged, [escoffier]), db)
    expect(hitCounts(real.rotation, coldCook)).toBe(3)
    const fixture = grouped(ayakaCharged, 8)
    const result = evaluateFixture(fixture, ayaka, [escoffier, build("Shenhe", 5)])
    expect(result.rotation.events.map(event => event.hitCount)).toEqual([5, 2, 1])
    expect(hitCounts(result.rotation, coldCook)).toBe(5)
    expect(hitCounts(result.rotation, quill)).toBe(7)
    expect(flatValues(result.rotation).at(-1)).toBe(0)
    const c6 = evaluateFixture(fixture, ayaka, [escoffier, build("Shenhe", 6)])
    expect(hitCounts(c6.rotation, coldCook)).toBe(5)
    expect(hitCounts(c6.rotation, quill)).toBe(8)
    expect(hitCounts(evaluateFixture(grouped(ayakaBurst, 8), ayaka, [build("Shenhe", 6)]).rotation, quill)).toBe(7)
    const lowC2 = evaluateScenario(scenario(ayaka, ayakaCharged, [build("Escoffier", 1)]), db)
    expect(hitCounts(lowC2.rotation, coldCook)).toBe(0)
  })

  it("shares a quota with independent additional attacks after the parent hits have spent it", () => {
    const action = grouped("kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit", 6)
    const result = evaluateFixture(action, build("KamisatoAyato", 6), [build("Xilonen", 4)], [xilo])
    expect(hitCounts(result.rotation)).toBe(8)
    expect(hitCounts(result.rotation, xilo)).toBe(6)
    expect(flatValues(result.rotation).slice(1)).toEqual([0, 0])
    expect(result.rotation.events.slice(1).every(event => event.expectedDamage > 0)).toBe(true)
    expect(result.result.expectedDamage).toBeCloseTo(result.rotation.dpr, 8)
  })

  it("preserves single-hit ICD while the seventh Icy Quill is consumed", () => {
    const action = grouped(ayakaBurst, 1)
    const partId = action.damageParts![0]!.id
    const hit = (index: number) => ({ id: `hit-${index}`, at: index * 0.1,
      damagePartId: partId, snapshot: "hit" as const,
      elementalApplication: { icd: { kind: "standard" as const, groupId: "quota-icd" } } })
    const timeline: CombatActionMetadata = { ...action, timeline: { duration: 1,
      damageEvents: [hit(0), ...Array.from({ length: 7 }, (_, index) => hit(index + 1))] } }
    const primary = build("KamisatoAyaka"), source = build("Shenhe")
    const result = evaluateDeclaredDirectScenarioAction({ action: timeline, build: primary, teammates: [source],
      activeEffectIds: [quill], fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
      gameData: db, buffs: [], enemy: raidenNationalBuiltinScenario.enemy,
      rotationAuras: [{ id: "pyro-aura", element: "pyro", start: 0, end: 1 }] })
    expect(hitCounts(result.rotation, quill)).toBe(7)
    expect(result.rotation.events.map(event => event.elementalApplication?.applied))
      .toEqual([true, false, false, true, false, false, true, false])
    expect(flatValues(result.rotation).at(-1)).toBe(0)
  })

  it("keeps special-reaction hits outside ordinary quotas in a mixed declaration", () => {
    // Synthetic event topology tests the shared compiler; it does not add a Moon action to Ayaka's kit.
    const action = grouped(ayakaBurst, 8)
    const ordinary = action.timeline!.damageEvents[0]!
    const mixed: CombatActionMetadata = { ...action, timeline: { duration: 1,
      damageEvents: [{ at: 0, snapshot: "hit", damagePartId: action.damageParts![0]!.id,
        id: "special-first", hitCount: 3, specialReaction: { kind: "lunar_bloom" } }, ordinary] } }
    const result = evaluateFixture(mixed, build("KamisatoAyaka"), [build("Shenhe")])
    expect(hitCounts(result.rotation)).toBe(11)
    expect(hitCounts(result.rotation, quill)).toBe(7)
    const special = result.rotation.events.find(event => event.id.endsWith(".special-first"))!
    expect(special.trace.some(entry => entry.kind === "special_reaction")).toBe(true)
    expect(special.appliedEffectIds).not.toContain(quill)
    expect(result.result.expectedDamage).toBeCloseTo(result.rotation.dpr, 8)
  })

  it("keeps comparison candidates and critical-overflow conversion independent of spent quotas", () => {
    const primary = build("Ningguang", 6)
    primary.artifacts = structuredClone(raidenNationalBuiltinBuild.artifacts)
      .map(piece => ({ ...piece, setId: "TestNoArtifactSet" }))
    const scene = scenario(primary, charged, [build("Xilonen", 4), build("Diona")], [xilo])
    scene.externalBuffs = [{ sourceId: "quota.test.cr", label: "quota critical overflow", stat: "crit_rate", value: 1 }]
    const session = new EquipmentComparisonSession(scene, db)
    const result = session.artifact("four:BlizzardStrayer")
    expect(result.critConversions.length).toBeGreaterThan(0)
    expect(session.artifact("four:BlizzardStrayer")).toEqual(result)
    const candidate = session.artifactCandidates.find(row => row.id === "four:BlizzardStrayer")!
    const actual = evaluateScenario(prepareArtifactLoadout(scene, candidate), db,
      { artifactStatDeltas: { crit_rate: -0.2, crit_damage: 0.4 } })
    expect(result.expectedDamage).toBeCloseTo(actual.actionExpectedDamage, 8)
    expect(hitCounts(actual.rotation, xilo)).toBe(6)
    const { constellationExplanation, ...baseline } = session.evaluation
    expect(constellationExplanation).toBeDefined()
    expect(baseline).toEqual(evaluateScenario(scene, db))
    expect(session.weapon("TheWidsith", 1)).toEqual(session.weapon("TheWidsith", 1))
  })

  it("isolates owners and sources, shares category projections, and never revives an exhausted exempt pool", () => {
    const event = (id: string, ownerId: string, time: number, hitCount = 1): RotationDamageEvent => ({
      id, ownerId, time, hitCount, element: "cryo", canCrit: true, appliedEffectIds: [id],
      scaling: { stat: "attack", coefficient: 1, flatDamage: 100 },
      stats: { attack: 100, defense: 100, hp: 1000, elementalMastery: 0, critRate: 0, critDamage: 0.5,
        damageBonus: 0, level: 90 } })
    const events = [event("zero", "a", 0, 0), event("first", "a", 0, 2), event("exempt", "a", 0.1, 8),
      event("other-category", "a", 0.2, 5), event("exhausted-exempt", "a", 0.3),
      event("other-owner", "b", 0.4, 8), event("other-source", "a", 0.5, 8)]
    const quotas = new Map(events.map(entry => [entry.id, [{ effectId: entry.id,
      sourceId: entry.id === "other-source" ? "another-source" : "source", groupId: "shared", count: 7,
      value: 100, consumes: !entry.id.includes("exempt") } satisfies ResolvedBaseDamageFlatHitQuota]]))
    const observations: Array<[string, string, string, string]> = []
    const allocated = applyBaseDamageFlatHitQuotas(events, quotas, {
      hitQuotaExemption: (id, sourceId, ownerId, status) => observations.push([id, sourceId, ownerId, status])
    })
    const result = evaluateRotation({ events: allocated, enemy: { level: 100, resistance: 0.1, defenseReduction: 0 }, duration: 1 })
    expect(hitCounts(result)).toBe(32)
    expect(hitCounts(result, "exempt")).toBe(8)
    expect(hitCounts(result, "exhausted-exempt")).toBe(0)
    expect(hitCounts(result, "other-owner")).toBe(7)
    expect(hitCounts(result, "other-source")).toBe(7)
    expect(applyBaseDamageFlatHitQuotas(events, quotas)).toEqual(allocated)
    expect(events[4]!.scaling.flatDamage).toBe(100)
    expect(observations).toContainEqual(["exempt", "source", "a", "applied"])
    expect(observations).toContainEqual(["exhausted-exempt", "source", "a", "condition_unmet"])
    expect(observations).toContainEqual(["other-category", "source", "a", "metric_irrelevant"])
    expect(observations.some(([id]) => id === "zero")).toBe(false)
    const rejected: string[] = []
    const probabilityZero = { ...events[2]!, expectedTriggerProbability: 0 }
    expect(applyBaseDamageFlatHitQuotas([probabilityZero], quotas, {
      hitQuotaExemption: (_id, _source, _owner, status) => rejected.push(status)
    })).toEqual([probabilityZero])
    expect(rejected).toEqual(["condition_unmet"])
  })
})
