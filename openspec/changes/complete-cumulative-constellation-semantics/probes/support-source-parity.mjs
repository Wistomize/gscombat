import { getCombatActionDefinition, listCombatMetrics, raidenNationalBuiltinBuild }
  from "../../../../packages/content/dist/index.js"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "../../../../packages/game-data/dist/index.js"
import { evaluateCombatMetric } from "../../../../packages/analyzer/dist/index.js"
import { resolveScenarioSourceStatMaps } from "../../../../packages/analyzer/dist/evaluators/source-stats.js"
import { resolveSupportFieldContext } from "../../../../packages/analyzer/dist/core/field-presence.js"
import { normalizeScenarioEffectSelections } from "../../../../packages/analyzer/dist/effects/effect-selection.js"
import { resolveTeamState } from "../../../../packages/analyzer/dist/scenario/team-state.js"

// Read-only parity audit, not an independent game-formula oracle. Normalize the damage-side preparation first;
// comparing an unprepared snapshot with a prepared support metric would manufacture differences.
const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const weapons = { sword: "DullBlade", claymore: "WasterGreatsword", polearm: "BeginnersProtector",
  bow: "HuntersBow", catalyst: "ApprenticesNotes" }
const keys = { hp: "sourceFinalHpByBuildId", attack: "sourceAttackAfterShareByBuildId",
  defense: "sourceFinalDefenseByBuildId", elementalMastery: "sourceFinalElementalMasteryByBuildId" }
const build = (id, constellation) => ({
  ...structuredClone(raidenNationalBuiltinBuild), characterId: id, buildId: `parity.${id}`,
  level: 90, ascension: 6, constellation, artifacts: [], talents: { normal: 10, skill: 10, burst: 10 },
  weapon: { weaponId: weapons[db.getCharacter(id).weaponType], level: 90, ascension: 6, refinement: 1 }
})
let checked = 0
const differences = [], failures = []
try {
  for (const metric of listCombatMetrics().filter(metric => metric.status === "verified" &&
    metric.kind !== "damage" && keys[metric.scalingStat])) {
    for (const rank of [0, 6].filter(rank => rank >= (metric.minimumSourceConstellation ?? 0))) {
      const source = build(metric.characterId, rank)
      const teammate = build(metric.characterId === "Jean" ? "RaidenShogun" : "Jean", 6)
      for (const onField of [source, teammate]) {
        try {
          const action = getCombatActionDefinition(metric.sourceActionId)
          const teammates = [teammate]
          const context = { teammates, onFieldBuildId: onField.buildId, source: { currentHpFraction: 1 },
            recipient: { buildId: source.buildId, currentHpFraction: 0.5, isWithinSourceArea: true, isMoonsign: true } }
          const result = evaluateCombatMetric({ build: source, gameData: db, metricId: metric.id, context })
          const fieldContext = resolveSupportFieldContext(source.buildId, onField.buildId, 1)
          const team = resolveTeamState(source, teammates, db)
          const scenario = normalizeScenarioEffectSelections({
            primary: source, teammates, targetActionId: action.id, gameDataVersion: db.getManifest().gameVersion,
            enemy: { level: 100, name: "来源一致性检查", resistance: 0.1, defenseReduction: 0 }, externalBuffs: [],
            conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
              onFieldBuildId: onField.buildId }
          }, db, team, action, fieldContext)
          const snapshots = resolveScenarioSourceStatMaps({
            action, primary: source, teammates, gameData: db, buffs: [], enemyCount: 1, fieldContext,
            activeEffectIds: scenario.conditions.activeEffectIds,
            activeEffectSourceBuildIds: scenario.conditions.activeEffectSourceBuildIds
          })
          const key = metric.sourceAttackSnapshot === "before_share" ? "sourceFinalAttackByBuildId" : keys[metric.scalingStat]
          const expected = snapshots[key].get(source.buildId)
          if (!Number.isFinite(expected) || !Number.isFinite(result.scalingValue)) throw new Error("Non-finite source stat")
          checked++
          if (Math.abs(result.scalingValue - expected) > 1e-6) differences.push({
            metricId: metric.id, rank, foreground: onField.characterId, stat: metric.scalingStat,
            support: result.scalingValue, snapshot: expected, value: result.value
          })
        } catch (error) { failures.push({ metricId: metric.id, rank, foreground: onField.characterId, message: error.message }) }
      }
    }
  }
  console.log(JSON.stringify({
    scope: "C0/C6 source attributes, one teammate, explicit foreground, no artifacts; differences need semantic review",
    checked, differences, failures
  }, null, 2))
  if (failures.length) process.exitCode = 1
} finally { db.close() }
