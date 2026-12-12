import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionDefinition,
  listCombatActionEffectsForSources, raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CombatActionMetadata, CombatCapability } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveCombatActionEffectsForCandidates } from "../../../src/effects/action-effects.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"
import { validateCombatRegistryIntegrity } from "../../../src/audit/registry-integrity.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const coda = "odette.skill.adagio_coda_at_dawn.final_hit."
const coordinated = "odette.constellation.4.snow_swan_dream.coordinated_attack."
const attack = "odette.constellation.2.marvelous_splendor.attack_percent"
const splendor = "odette.passive.spring_rite.marvelous_splendor.stellar_damage_bonus"
const extraSplendor = "odette.constellation.1.marvelous_splendor.additional_stellar_damage_bonus"
const retainedSplendor = "odette.constellation.6.marvelous_splendor.retained_stellar_damage_bonus"
const retainedAttack = "odette.constellation.6.marvelous_splendor.retained_attack_percent"
const partyElevation = "odette.constellation.6.marvelous_splendor.party_stellar_elevation"
const selfElevation = "odette.constellation.6.self_stellar_elevation"
const ownQ = "odette.burst.snow_swan_dream.self_stellar_damage_bonus"
const sharedQ = "odette.constellation.4.snow_swan_dream.party_stellar_damage_bonus"
const pathetique = "odette.passive.pathetique.base_damage_multiplier"
const radiance = ["odette.constellation.2.radiance.stellar_conduct.resistance_reduction",
  "odette.constellation.2.radiance.stellar_swirl.resistance_reduction"]
const ray = "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"
type Result = ReturnType<typeof evaluateScenario>
type Event = Result["rotation"]["events"][number]

function build(characterId = "Odette", weaponId = "DullBlade", constellation = 0): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `batch19.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, ...conditions } }
}

function baseTerms(event: Event) {
  const step = event.trace.find(entry => entry.kind === "special_reaction" &&
    entry.formula.kind === "special_reaction_base_damage")
  if (step?.kind !== "special_reaction" || step.formula.kind !== "special_reaction_base_damage") {
    throw new Error("Expected direct stellar base damage")
  }
  return step.formula.terms!
}

function sourceEffects(source: CharacterBuild, recipient: CharacterBuild, onFieldBuildId?: string) {
  const action = getCombatActionDefinition(`${coda}stellar_superconduct`)!
  const party = source.buildId === recipient.buildId ? [source, build("Sandrone", "WasterGreatsword")] : [source, recipient]
  const candidates = listCombatActionEffectsForSources([{ characterId: "Odette", weaponId: "DullBlade", artifactSetIds: [] }])
    .filter(effect => !radiance.includes(effect.id))
  return resolveCombatActionEffectsForCandidates({ action: { ...action, specialReaction: { kind: "stellar_superconduct" } },
    primary: recipient, teammates: party.filter(member => member.buildId !== recipient.buildId),
    activeEffectIds: candidates.filter(effect => effect.source.kind === "character" &&
      source.constellation >= (effect.source.minimumSourceConstellation ?? 0) &&
      source.ascension >= (effect.source.minimumSourceAscension ?? 0)).map(effect => effect.id),
    baseEnergyRecharge: 1, gameData: db,
    fieldContext: { actionOwnerBuildId: recipient.buildId, onFieldBuildId: onFieldBuildId ?? null },
    sourceFinalAttackByBuildId: new Map(party.map(member => [member.buildId, 3000]))
  }, candidates).appliedEffects
}

describe("Odette approved Splendor ownership and independent stellar events", () => {
  it("isolates the independent C1 hit from real weapon skill crit without changing the old inherited default", () => {
    const source = build("Odette", "FesteringDesire", 1)
    const action = getCombatActionDefinition(`${coda}stellar_superconduct`)!
    const evaluate = (candidate: CombatActionMetadata, primary = source) => evaluateDeclaredDirectScenarioAction({
      action: candidate, build: primary, gameData: db, buffs: [],
      enemy: { name: "test target", level: 100, resistance: 0.1, defenseReduction: 0 },
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId }
    })
    const result = evaluate(action)
    const [main, extra] = action.timeline!.damageEvents
    if (!extra) throw new Error("Missing C1 event")
    const { damageCategory: _category, ...legacyExtra } = extra
    const legacy = evaluate({ ...action, timeline: { ...action.timeline!,
      damageEvents: [main, legacyExtra] } })
    const critEffect = "weapon.festering-desire.skill-crit-rate"
    expect(result.rotation.events[0]!.appliedEffectIds).toContain(critEffect)
    expect(result.rotation.events[1]!.appliedEffectIds).not.toContain(critEffect)
    expect(legacy.rotation.events[1]!.appliedEffectIds).toContain(critEffect)
    expect(result.rotation.events[0]!.expectedDamage).toBeCloseTo(legacy.rotation.events[0]!.expectedDamage)
    expect(result.rotation.events[1]!.expectedDamage).toBeLessThan(legacy.rotation.events[1]!.expectedDamage)
    const lowSkill = evaluate(action, { ...source, talents: { ...source.talents, skill: 1 } })
    expect(lowSkill.rotation.events[0]!.expectedDamage).toBeLessThan(result.rotation.events[0]!.expectedDamage)
    expect(lowSkill.rotation.events[1]!.expectedDamage).toBeCloseTo(result.rotation.events[1]!.expectedDamage)

    const coverage = getCharacterCombatCoverage("Odette")!
    for (const damageCategory of ["skill", "independent"]) {
      const malformed = { ...action, timeline: { ...action.timeline!, damageEvents: action.timeline!.damageEvents.map(event =>
        ({ ...event, damageCategory, ...(damageCategory === "independent" ? { specialReaction: undefined } : {}) })) } } as unknown as CombatActionMetadata
      expect(validateCombatRegistryIntegrity({ gameData: db, registry: [{ ...coverage, actions: [malformed] }] })
        .issues.some(issue => issue.code === "invalid-damage-event-category")).toBe(true)
      expect(() => evaluate(malformed)).toThrow(/independent category requires/)
    }
  })

  it("exposes only the prepared stellar branch, rejects unknown negative proof and prepares native Coda's Furnace set", () => {
    const source = build("Odette", "DullBlade", 4)
    const lisa = build("Lisa", "ApprenticesNotes")
    const sucrose = build("Sucrose", "ApprenticesNotes")
    const kaeya = build("Kaeya", "DullBlade")
    const query = { builds: [source, kaeya], fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: source.buildId },
      sourceBuildId: source.buildId, recipientBuildId: source.buildId, activeEffectIds: [], gameData: db,
      requirement: { kind: "special_reaction_damage", provider: "source", recipient: "source" } as const }
    for (const [members, branch] of [[[], "stellar_superconduct"], [[lisa], "stellar_superconduct"],
      [[sucrose], "stellar_swirl"], [[lisa, sucrose], "stellar_superconduct"]] as const) {
      const providers = findCapabilityProviders({ ...query, builds: [source, ...members] })
      expect(new Set(providers.flatMap(entry => entry.capability.specialReactions ?? []))).toEqual(new Set([branch]))
      expect(providers.every(entry => !entry.capability.id.includes("constellation.4"))).toBe(true)
    }
    const { gameData: _repository, ...withoutRepository } = query
    expect(findCapabilityProviders(withoutRepository)).toEqual([])
    expect(findCapabilityProviders({ ...query, fieldContext: { ...query.fieldContext, onFieldBuildId: null } })).toEqual([])
    const lunarQuery = { ...query, builds: [build("Ineffa", "BeginnersProtector"), build("Barbara", "ApprenticesNotes")],
      sourceBuildId: "batch19.Ineffa", recipientBuildId: "batch19.Ineffa",
      fieldContext: { actionOwnerBuildId: "batch19.Ineffa", onFieldBuildId: "batch19.Ineffa" } }
    expect(findCapabilityProviders({ ...lunarQuery,
      requirement: { ...query.requirement, provider: "party", specialReactions: ["lunar_charged"] } }).length).toBeGreaterThan(0)
    expect(findCapabilityProviders({ ...lunarQuery,
      requirement: { ...query.requirement, provider: "party", specialReactions: ["stellar_superconduct", "stellar_swirl"] } })).toEqual([])
    const equipped = { ...source, artifacts: raidenNationalBuiltinBuild.artifacts.slice(0, 4)
      .map(artifact => ({ ...artifact, setId: "HeartOfTheFurnace" })) }
    const result = evaluateScenario(scenario(equipped, `${coda}stellar_superconduct`, [kaeya]), db)
    expect(result.appliedEffects.find(effect => effect.id === "artifact.heart-of-the-furnace.4pc.after-stellar-reaction.self-attack-percent")?.value)
      .toBeCloseTo(0.12)
    expect(result.appliedEffects.find(effect => effect.id === "artifact.heart-of-the-furnace.4pc.party-stellar-reaction-damage-bonus")?.value)
      .toBeCloseTo(0.5)
    expect(result.appliedEffects.some(effect => radiance.includes(effect.id))).toBe(false)

    const coverage = getCharacterCombatCoverage("Odette")!
    const native = coverage.capabilities!.find(entry => entry.triggerCapability?.present === false)!
    for (const triggerCapability of [{ ...native.triggerCapability, kind: "special_reaction_damage" },
      { ...native.triggerCapability, provider: "on_field" }, { ...native.triggerCapability, hitKinds: ["skill"] }]) {
      const malformed = { ...native, triggerCapability } as CombatCapability
      expect(validateCombatRegistryIntegrity({ gameData: db, registry: [{ ...coverage, capabilities: [malformed] }] })
        .issues.some(issue => issue.code === "invalid-capability-trigger")).toBe(true)
    }
  })

  it("shares one holder qualification for A1, C1, C2 and C6, never guessing unknown foreground", () => {
    const recipient = build("Sandrone", "WasterGreatsword")
    for (const constellation of [0, 1, 2, 6]) {
      const source = build("Odette", "DullBlade", constellation)
      for (const foreground of [source.buildId, recipient.buildId, undefined]) {
        for (const target of [source, recipient]) {
          const effects = sourceEffects(source, target, foreground)
          const holder = foreground !== undefined && (foreground === source.buildId
            ? target.buildId === source.buildId : target.buildId !== source.buildId || constellation === 6)
          const value = (id: string) => effects.find(effect => effect.id === id)?.value ?? 0
          expect(value(splendor) + value(extraSplendor) + value(retainedSplendor))
            .toBeCloseTo(holder ? constellation >= 1 ? 0.9 : 0.6 : 0)
          expect(value(attack) + value(retainedAttack)).toBeCloseTo(holder && constellation >= 2 ? 0.42 : 0)
          expect(value(partyElevation)).toBeCloseTo(holder && constellation === 6 ? 0.25 : 0)
          expect(value(selfElevation)).toBeCloseTo(target.buildId === source.buildId && constellation === 6 ? 0.2 : 0)
        }
      }
      const unascended = { ...source, ascension: 0, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }
      const effects = sourceEffects(unascended, recipient, recipient.buildId)
      expect(effects.some(effect => [splendor, extraSplendor, retainedSplendor, attack, retainedAttack, partyElevation]
        .includes(effect.id))).toBe(false)
    }
  })

  it("returns the same C2 ratio for support and real damage, without copying a fixed 42%", () => {
    const recipient = build("Sandrone", "WasterGreatsword")
    const lisa = build("Lisa", "ApprenticesNotes")
    for (const constellation of [2, 6]) {
      const source = build("Odette", "DullBlade", constellation)
      for (const foreground of [source.buildId, recipient.buildId, undefined]) {
        for (const target of [source, recipient]) {
          const support = evaluateCombatMetric({ build: source, metricId: attack, gameData: db,
            context: { teammates: [recipient, lisa], ...(foreground ? { onFieldBuildId: foreground } : {}),
              recipient: { buildId: target.buildId, incomingHealingBonus: 0 } } })
          const expected = sourceEffects(source, target, foreground).filter(effect => [attack, retainedAttack].includes(effect.id))
            .reduce((sum, effect) => sum + effect.value, 0)
          expect(support.value, `C${constellation}; foreground=${foreground ?? "unknown"}; recipient=${target.buildId}`)
            .toBeCloseTo(expected)
          if (foreground === target.buildId) {
            const output = evaluateScenario(scenario(target, target === source ? `${coda}stellar_superconduct` : ray,
              [target === source ? recipient : source, lisa], { onFieldBuildId: foreground }), db)
            expect(output.appliedEffects.filter(effect => [attack, retainedAttack].includes(effect.id))
              .reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(support.value)
          }
        }
      }
    }
    expect(() => evaluateCombatMetric({ build: build(), metricId: attack, gameData: db })).toThrow()
  })

  it("gates whole radiance branches, keeps non-radiant superconduct Coda and ignores conflicting legacy choices", () => {
    const source = build("Odette", "DullBlade", 6)
    const lisa = build("Lisa", "ApprenticesNotes")
    const sucrose = build("Sucrose", "ApprenticesNotes")
    const qiqi = build("Qiqi", "DullBlade", 6)
    for (const [teammates, branch] of [
      [[], "stellar_superconduct"], [[lisa], "stellar_superconduct"],
      [[sucrose], "stellar_swirl"], [[lisa, sucrose], "stellar_superconduct"]
    ] as const) {
      const party = [...teammates, qiqi]
      for (const kind of ["stellar_superconduct", "stellar_swirl"] as const) {
        const result = evaluateScenario(scenario(source, `${coda}${kind}`, party), db)
        expect(result.rotation.events.length).toBe(kind === branch ? 2 : 0)
        expect(result.actionExpectedDamage > 0).toBe(kind === branch)
        const legacy = evaluateScenario(scenario(source, `${coda}${kind}`, party, { activeEffectIds: radiance }), db)
        expect(legacy.actionExpectedDamage).toBeCloseTo(result.actionExpectedDamage)
        if (kind === branch) {
          expect(result.appliedEffects.find(effect => effect.id === ownQ)?.value)
            .toBeCloseTo(db.getCharacterSkillParameter("Odette", "burst", 2, 13)!)
          expect(baseTerms(result.rotation.events[0]!)[0]!.coefficient)
            .toBeCloseTo(db.getCharacterSkillParameter("Odette", "skill", kind === "stellar_superconduct" ? 2 : 3, 13)!)
          expect(baseTerms(result.rotation.events[1]!)[0]!.coefficient).toBeCloseTo(kind === "stellar_superconduct" ? 3 : 4.5)
        }
      }
    }
  })

  it("uses cumulative Q levels once for self and C4 half-share, retaining the bonus off-field", () => {
    const recipient = build("Sandrone", "WasterGreatsword")
    for (const constellation of [0, 3, 4, 5, 6]) {
      const source = build("Odette", "DullBlade", constellation)
      const q = db.getCharacterSkillParameter("Odette", "burst", 2, constellation >= 5 ? 13 : 10)!
      for (const foreground of [source.buildId, recipient.buildId]) {
        const own = sourceEffects(source, source, foreground)
        const other = sourceEffects(source, recipient, foreground)
        expect(own.find(effect => effect.id === ownQ)?.value).toBeCloseTo(q)
        expect(own.some(effect => effect.id === sharedQ)).toBe(false)
        expect(other.find(effect => effect.id === sharedQ)?.value ?? 0).toBeCloseTo(constellation >= 4 ? q / 2 : 0)
        expect(other.some(effect => effect.id === ownQ)).toBe(false)
      }
    }
  })

  it("keeps C4 independent, background and talent-invariant, with only the eligible branch generated", () => {
    const source = build("Odette", "DullBlade", 4)
    const lisa = build("Lisa", "ApprenticesNotes")
    const sucrose = build("Sucrose", "ApprenticesNotes")
    const kaeya = build("Kaeya", "DullBlade")
    for (const [teammate, branch, coefficient] of [[lisa, "stellar_superconduct", 0.66],
      [sucrose, "stellar_swirl", 0.99], [kaeya, "stellar_superconduct", 0.66]] as const) {
      for (const kind of ["stellar_superconduct", "stellar_swirl"] as const) {
        const id = `${coordinated}${kind}`
        const result = evaluateScenario(scenario(source, id, [teammate], { onFieldBuildId: teammate.buildId }), db)
        expect(result.rotation.events.length).toBe(kind === branch ? 1 : 0)
        if (kind === branch) {
          expect(baseTerms(result.rotation.events[0]!)[0]!.coefficient).toBeCloseTo(coefficient)
          expect(result.appliedEffects.some(effect => [splendor, extraSplendor, attack].includes(effect.id))).toBe(false)
        }
        const lowSkill = { ...source, talents: { ...source.talents, skill: 1 } }
        expect(evaluateScenario(scenario(lowSkill, id, [teammate], { onFieldBuildId: teammate.buildId }), db).actionExpectedDamage)
          .toBeCloseTo(result.actionExpectedDamage)
        expect(() => evaluateScenario(scenario({ ...source, constellation: 3 }, id, [teammate]), db)).toThrow()
      }
    }
    const coverage = getCharacterCombatCoverage("Odette")!
    expect(coverage.metrics).toHaveLength(5)
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    expect(coverage.constellations!.flatMap(rank => rank.clauses).some(clause => clause.status === "unreviewed")).toBe(false)
    const effect = listCombatActionEffectsForSources([{ characterId: "Odette", weaponId: "DullBlade", artifactSetIds: [] }])
      .find(entry => entry.id === pathetique)
    expect(effect && "target" in effect ? effect.targetFilter?.directSpecialReactionOnly : undefined).toBe(true)
  })
})
