import { isDeepStrictEqual } from "node:util"
import {
  getCombatActionDefinition, listCharacterCombatCoverage, listCombatConstellationExecutions,
  listCombatMetrics, raidenNationalBuiltinBuild
} from "../../../../packages/content/dist/index.js"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "../../../../packages/game-data/dist/index.js"
import {
  evaluateCombatMetric, evaluateScenario, raidenNationalBuiltinScenario
} from "../../../../packages/analyzer/dist/index.js"

// Read-only smoke audit of the two production observation entries, using the existing system fixture.
// Single-character defaults do not establish party-dependent mechanics or all conditional branches.
const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const metrics = listCombatMetrics().filter(metric => metric.status === "verified")
const weapons = db.listWeapons()
const detailed = process.argv.includes("--details")
const allConstellations = process.argv.includes("--all-constellations")
const constellationSources = allConstellations ? db.listCharacterConstellations() : []
const failures = [], statusCounts = {}, missing = new Map(), zeroCounts = {}
const reads = new Map()
for (const method of ["getCharacterStat", "getWeaponStat", "getCharacterSkillParameter"]) {
  const original = db[method].bind(db)
  db[method] = (...args) => {
    reads.set(method, (reads.get(method) ?? 0) + 1)
    return original(...args)
  }
}
const executionKinds = {}
for (const coverage of listCharacterCombatCoverage()) {
  for (const execution of listCombatConstellationExecutions(coverage)) {
    executionKinds[execution.reference.kind] = (executionKinds[execution.reference.kind] ?? 0) + 1
  }
}
let evaluated = 0
try {
  const configurations = metrics.flatMap(metric => {
    const action = getCombatActionDefinition(metric.sourceActionId)
    const ranks = allConstellations ? [0, ...constellationSources.filter(source =>
      source.characterId === metric.characterId && source.travelerElement === (action.travelerElement ?? null) &&
      source.unlockable).map(source => source.rank)].filter(rank => rank >= (metric.minimumSourceConstellation ?? 0)) : [6]
    return ranks.map(constellation => ({ metric, action, constellation }))
  })
  for (const { metric, action, constellation } of configurations) {
    try {
      const character = db.getCharacter(metric.characterId)
      const weapon = weapons.find(candidate => candidate.weaponType === character.weaponType &&
        db.getWeaponStat(candidate.id, "atk", 90, 6) !== undefined)
      const build = {
        ...raidenNationalBuiltinBuild, buildId: `audit.${metric.characterId}`, characterId: metric.characterId,
        constellation, talents: { normal: 10, skill: 10, burst: 10 },
        ...(metric.characterId === "Traveler" ? {
          variant: { kind: "traveler", gender: "female", element: action.travelerElement ?? "anemo" }
        } : {}),
        weapon: { weaponId: weapon.id, level: 90, ascension: 6, refinement: 1 }
      }
      const scenario = {
        ...raidenNationalBuiltinScenario, primary: build, teammates: [], externalBuffs: [],
        conditions: { ...raidenNationalBuiltinScenario.conditions, activeEffectIds: [], actionParameters: {} },
        targetActionId: metric.kind === "damage" ? metric.actionId : metric.sourceActionId
      }
      const input = { build, gameData: db, metricId: metric.id, context: {
        teammates: [], recipient: { buildId: build.buildId, currentHpFraction: 0.5, incomingHealingBonus: 0,
          isMoonsign: true, isWithinSourceArea: true, missingHp: 999_999 }, source: { currentHpFraction: 0.5 }
      } }
      const evaluate = collectConstellationExplanation => metric.kind === "damage"
        ? evaluateScenario(scenario, db, { collectConstellationExplanation })
        : evaluateCombatMetric({ ...input, collectConstellationExplanation })
      reads.clear()
      const plain = evaluate(false), plainReads = new Map(reads)
      reads.clear()
      const result = evaluate(true), { constellationExplanation, ...previousFields } = result
      if (!isDeepStrictEqual(plain, previousFields)) throw new Error("Explanation changes existing result fields")
      if (!isDeepStrictEqual(plainReads, reads)) throw new Error("Explanation changes database query counts")
      if (!constellationExplanation) throw new Error("Production entry returns no explanation")
      const scope = metric.kind === "damage" ? "damage" : "support"
      const value = metric.kind === "damage" ? result.actionExpectedDamage : result.value
      if (!Number.isFinite(value)) throw new Error("Formal metric result is not finite")
      if (value === 0) {
        zeroCounts[scope] = (zeroCounts[scope] ?? 0) + 1
      }
      for (const clause of constellationExplanation.clauses) for (const reference of clause.references) {
        if (clause.rank > constellation && reference.status !== "locked") {
          throw new Error(`Locked C${clause.rank} clause ${clause.id} reported ${reference.status}`)
        }
        const key = `${scope}:${reference.kind}`
        statusCounts[key] ??= {}
        statusCounts[key][reference.status] = (statusCounts[key][reference.status] ?? 0) + 1
        if (reference.status !== "not_connected") continue
        const missingKey = JSON.stringify([metric.characterId, build.variant?.element, clause.id, reference.kind, reference.id])
        const item = missing.get(missingKey) ?? { character: metric.characterId, clauseId: clause.id,
          kind: reference.kind, id: reference.id, occurrences: [] }
        item.occurrences.push({ metricId: metric.id, constellation, scope, reason: reference.reason })
        missing.set(missingKey, item)
      }
      evaluated++
    } catch (error) { failures.push({ metricId: metric.id, constellation, message: error.message }) }
  }
  const report = {
    scope: allConstellations
      ? "All verified metrics at each source-unlockable rank above their declared minimum; single-character defaults, not a full party or numerical audit"
      : "All verified metrics at C6 with single-character system defaults; not a full party or numerical audit",
    metrics: metrics.length, configurations: configurations.length, evaluated, failureCount: failures.length,
    failures: detailed ? failures : failures.slice(0, 10), zeroCounts, executionKinds, statusCounts,
    unconnectedUniqueReferences: missing.size,
    ...(detailed ? { unconnected: [...missing.values()] } : {})
  }
  console.log(JSON.stringify(report, null, 2))
  if (failures.length) process.exitCode = 1
} finally { db.close() }
