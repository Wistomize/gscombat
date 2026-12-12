import { auditCombatConstellations, getCharacterCombatCoverage, getCombatActionEffectDefinition,
  raidenNationalBuiltinBuild, raidenNationalBuiltinScenario, type CombatScalarMetricDefinition } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { validateMetricDeclaration } from "../../../src/audit/metric-integrity.js"
import type { CombatRegistryIntegrityIssue } from "../../../src/audit/types.js"
import { evaluateScalarMetric } from "../../../src/metrics/scalar.js"
import { isScalarReferencedEffectCompatible, resolveScalarEffectReferences } from "../../../src/metrics/scalar-effect-references.js"
import type { CombatMetricFormulaNode, EvaluateCombatMetricInput } from "../../../src/metrics/types.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const coverage = getCharacterCombatCoverage("Prune")!
const metric = coverage.metrics![0] as CombatScalarMetricDefinition
const rally = "prune.passive.resonant_ringing.all_damage_bonus"
const c2 = "prune.constellation.2.hunting.attack_percent"
const c6 = "prune.constellation.6.story_ending.resonant_ringing.reaction_triggered.flat_attack"
const oathSelf = "prune.locked_passive.demon_hunters_oath.reaction_triggered.self_attack_percent"
const oathRecipient = "prune.locked_passive.demon_hunters_oath.swirl_triggered.hexerei_attack_percent"
const normal = "prune.normal.auto.first_hit"
type Result = ReturnType<typeof evaluateScenario>

function build(characterId: string, constellation = 0, weaponId = "ApprenticesNotes"): CharacterBuild {
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `prune-review.${characterId}`,
    artifacts: [], constellation, level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function sourceBuild(constellation = 0): CharacterBuild {
  const sets = ["GladiatorsFinale", "WanderersTroupe", "EmblemOfSeveredFate", "ShimenawasReminiscence", "Berserker"]
  return { ...build("Prune", constellation, "SkywardAtlas"), artifacts: raidenNationalBuiltinBuild.artifacts.map((piece, i) =>
    ({ ...piece, setId: sets[i]!, substats: [], mainStat: i < 2 ? piece.mainStat : { stat: "atk_percent", value: 0.466 } })) }
}

function evaluate(primary: CharacterBuild, targetActionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {}): Result {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", ...conditions } }, db)
}

function supportInput(source: CharacterBuild, recipient: CharacterBuild, allies: CharacterBuild[] = [],
  onFieldBuildId?: string): EvaluateCombatMetricInput {
  return { build: source, metricId: metric.id, gameData: db, context: {
    teammates: [recipient, ...allies].filter(member => member.buildId !== source.buildId),
    recipient: { buildId: recipient.buildId, isWithinSourceArea: true },
    ...(onFieldBuildId ? { onFieldBuildId } : {})
  } }
}

function terms(node: CombatMetricFormulaNode): CombatMetricFormulaNode[] {
  return [node, ...(node.kind === "condition" ? terms(node.operand)
    : node.kind === "term" ? [] : node.operands.flatMap(terms))]
}

function value(result: Result, id: string): number | undefined {
  return result.appliedEffects.find(effect => effect.id === id)?.value
}

describe("Prune cumulative ranks, qualified reaction actor and shared support effect", () => {
  it("accounts for six cumulative ranks without adding the unselected bounce or duplicating self C6", () => {
    expect(coverage.constellations!.map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
    expect(auditCombatConstellations(coverage, coverage.constellations!)).toMatchObject({ errors: [], pending: [], complete: true })
    expect(coverage.metrics!.map(entry => entry.id)).toEqual([rally])
    expect(coverage.constellations![3]!.clauses[0]).toMatchObject({ status: "out_of_scope", reason: expect.stringContaining("不新增") })
    const allies = [build("Sucrose"), build("RaidenShogun", 0, "BeginnersProtector")]
    for (let constellation = 0; constellation <= 6; constellation++) {
      const source = sourceBuild(constellation)
      const result = evaluate(source, normal, allies)
      expect(value(result, c2)).toBe(constellation >= 2 ? 0.4 : undefined)
      expect(value(result, c6)).toBe(constellation >= 6 ? 350 : undefined)
      expect(result.appliedEffects.filter(effect => effect.id === c6)).toHaveLength(constellation >= 6 ? 1 : 0)
      expect(value(result, oathSelf)).toBe(0.6)
      expect(value(result, oathRecipient)).toBeUndefined()
      expect(value(result, rally)).toBeUndefined()
      for (const [slot, gate] of [["skill", 5], ["burst", 3]] as const) {
        const action = coverage.actions.find(action => action.talentSlot === slot)!
        const output = evaluate(source, action.id, allies)
        expect(output.rotation.events[0]!.trace[0]).toMatchObject({ coefficient:
          db.getCharacterSkillParameter("Prune", slot, 0, constellation >= gate ? 13 : 10) })
      }
    }
  })

  it("uses the identical source attack and effect for support and damage, retaining the source/cap formula", () => {
    const recipient = build("RaidenShogun", 0, "BeginnersProtector")
    const sucrose = build("Sucrose")
    const values: number[] = []
    for (const constellation of [0, 2, 6]) {
      const source = sourceBuild(constellation)
      const input = supportInput(source, recipient, [sucrose], recipient.buildId)
      const support = evaluateScalarMetric(metric, input)
      const damage = evaluate(recipient, "raiden.burst.initial_slash", [source, sucrose])
      if (support.formula.kind === "rotation_events") throw new Error("Expected a pure support formula")
      const formulaTerms = terms(support.formula)
      const attack = formulaTerms.find(term => term.kind === "term" && term.role === "source_stat")!.value
      const expected = Math.min(Math.max(attack - 2000, 0) * db.getCharacterSkillParameter("Prune", "passive2", 0, 1)!, 0.5)
      expect(support.value).toBeCloseTo(expected)
      expect(value(damage, rally)).toBeCloseTo(support.value)
      expect(formulaTerms).toContainEqual(expect.objectContaining({ kind: "term", value: -2000 }))
      expect(formulaTerms).toContainEqual(expect.objectContaining({ kind: "term", value: 0.5 }))
      expect(formulaTerms).toContainEqual(expect.objectContaining({ kind: "term", value: 0.00025 }))
      values.push(support.value)
      const outside = { ...input, context: { ...input.context!, recipient: { buildId: recipient.buildId, isWithinSourceArea: false } } }
      expect(evaluateScalarMetric(metric, outside).value).toBe(0)
      expect(evaluateScalarMetric(metric, supportInput(source, source, [recipient, sucrose], source.buildId)).value).toBe(0)
    }
    expect(values[0]).toBeGreaterThan(0)
    expect(values[1]).toBeGreaterThan(values[0]!)
    expect(values[2]).toBe(0.5)
  })

  it("requires A4 and a reachable source reaction, and excludes independent constellation hits", () => {
    const source = sourceBuild(6)
    const sucrose = build("Sucrose")
    const arlecchino = build("Arlecchino", 2, "BeginnersProtector")
    const low = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
    const lowOutput = evaluate(low, normal, [sucrose, arlecchino])
    for (const id of [oathSelf, oathRecipient, rally, c6]) expect(value(lowOutput, id)).toBeUndefined()
    expect(evaluateScalarMetric(metric, supportInput(low, arlecchino, [sucrose], arlecchino.buildId)).value).toBe(0)
    expect(evaluateScalarMetric(metric, supportInput(source, sucrose, [], sucrose.buildId)).value).toBe(0)
    const independent = evaluate(arlecchino, "arlecchino.constellation.2.balemoon_bloodfire", [source, sucrose])
    expect(value(independent, rally)).toBeUndefined()
    const fischl = build("Fischl", 0, "HuntersBow")
    const oz = evaluate(fischl, "fischl.skill.nightrider.oz.level_one_bolt", [source, arlecchino], { onFieldBuildId: arlecchino.buildId })
    expect(value(oz, rally)).toBeGreaterThan(0)
    expect(value(oz, c6)).toBeUndefined()
    expect(value(evaluate(fischl, "fischl.skill.nightrider.oz.level_one_bolt", [source, arlecchino]), c6)).toBeUndefined()
    expect(value(evaluate(fischl, "fischl.skill.nightrider.oz.level_one_bolt", [source, arlecchino],
      { onFieldBuildId: arlecchino.buildId, activeEffectIds: [c6] }), c6)).toBeUndefined()
    expect(value(evaluate(arlecchino, "arlecchino.constellation.2.balemoon_bloodfire", [source, fischl]), c6)).toBe(350)
    const unknown = supportInput(source, fischl, [arlecchino])
    const reference = resolveScalarEffectReferences({ ...metric, postCapActionEffectIds: [rally] }, unknown,
      { actionOwnerBuildId: source.buildId, onFieldBuildId: null })
    expect(reference.postCapEffects.map(effect => effect.id)).toEqual([rally])
  })

  it("does not combine one actor's Hexerei identity with another actor's reaction or grant the extra30 to everybody", () => {
    const source = sourceBuild(6)
    const mona = build("Mona")
    const zhongli = build("Zhongli", 0, "BeginnersProtector")
    const noHexereiReaction = evaluate(source, normal, [mona, zhongli])
    expect(value(noHexereiReaction, oathSelf)).toBeUndefined()
    expect(value(noHexereiReaction, c6)).toBe(350)
    const kaeya = build("Kaeya", 0, "DullBlade")
    expect(value(evaluate(source, normal, [mona, kaeya]), oathSelf)).toBe(0.6)
    const sucrose = build("Sucrose")
    const barbara = build("Barbara")
    expect(value(evaluate(sucrose, "sucrose.skill.astable_anemohypostasis_creation_6308", [source, mona, barbara]), oathRecipient)).toBe(0.3)
    expect(value(evaluate(barbara, "barbara.normal.auto.first_hit", [source, sucrose, mona]), oathRecipient)).toBeUndefined()
    expect(value(evaluate(mona, "mona.normal.auto.first_hit", [source, sucrose, barbara]), oathRecipient)).toBeUndefined()
  })

  it("binds recipient and identity filters to the same actor, preserves aura providers and excludes source for both reaction families", () => {
    const source = sourceBuild(6)
    const sucrose = build("Sucrose")
    const barbara = build("Barbara")
    const query = { builds: [source, sucrose, barbara], gameData: db, activeEffectIds: [],
      sourceBuildId: source.buildId, recipientBuildId: sucrose.buildId,
      fieldContext: { actionOwnerBuildId: barbara.buildId, onFieldBuildId: barbara.buildId },
      requirement: { kind: "reaction_trigger", provider: "recipient", recipient: "recipient",
        reactionFamily: "swirl", excludeSourceProvider: true, providerHexereiRequired: true } as const }
    const before = structuredClone(query.fieldContext)
    expect(new Set(findCapabilityProviders(query).map(provider => provider.sourceBuildId))).toEqual(new Set([sucrose.buildId]))
    for (const recipientBuildId of [barbara.buildId, source.buildId]) {
      expect(findCapabilityProviders({ ...query, recipientBuildId })).toEqual([])
    }
    const party = { ...query, requirement: { ...query.requirement, provider: "party" as const } }
    expect(new Set(findCapabilityProviders(party).map(provider => provider.sourceBuildId))).toEqual(new Set([sucrose.buildId]))
    const qiqi = build("Qiqi", 0, "DullBlade")
    const vesna = build("Vesna", 0, "DullBlade")
    const stellar = findCapabilityProviders({ ...query, builds: [source, vesna, qiqi], recipientBuildId: vesna.buildId,
      fieldContext: { actionOwnerBuildId: vesna.buildId, onFieldBuildId: vesna.buildId },
      requirement: { kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_swirl", excludeSourceProvider: true } })
    expect(new Set(stellar.map(provider => provider.sourceBuildId))).toEqual(new Set([vesna.buildId]))
    expect(query.fieldContext).toEqual(before)
  })

  it("uses declared support applicability, rejects scope widening in runtime and audit, and keeps legacy unscoped references", () => {
    const effect = getCombatActionEffectDefinition(rally)!
    if (effect.target !== "damageBonus") throw new Error("Expected an ordinary damage-bonus effect")
    expect(isScalarReferencedEffectCompatible(metric, effect)).toBe(true)
    const validIssues: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration(coverage, metric, db, new Set(), validIssues)
    expect(validIssues).toEqual([])
    expect(isScalarReferencedEffectCompatible(metric, { ...effect, targetFilter: { talentSlots: ["skill"] } })).toBe(false)
    expect(isScalarReferencedEffectCompatible({ ...metric, appliesTo: ["charged"] },
      { ...effect, targetFilter: { talentSlots: ["normal"], attackKinds: ["normal"] } })).toBe(false)
    const { appliesTo: _scope, ...unscoped } = metric
    expect(isScalarReferencedEffectCompatible(unscoped, { ...effect, targetFilter: { recipientSourceRelation: "not_source" } })).toBe(true)
    const issues: CombatRegistryIntegrityIssue[] = []
    validateMetricDeclaration(coverage, unscoped, db, new Set(), issues)
    expect(issues).toContainEqual(expect.objectContaining({ code: "invalid-metric-expression", message: expect.stringContaining("incompatible post-cap effect") }))
    const source = sourceBuild(6)
    const recipient = build("RaidenShogun", 0, "BeginnersProtector")
    expect(() => evaluateScalarMetric(unscoped, supportInput(source, recipient, [], recipient.buildId))).toThrow(/incompatible post-cap effect/)
  })
})
