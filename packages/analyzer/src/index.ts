export {
  BENNETT_BURST_FIELD_EFFECT_ID as EFFECT_BENNETT_BURST_FIELD,
  RAIDEN_SKILL_EYE_EFFECT_ID as EFFECT_RAIDEN_SKILL_EYE
} from "@gscombat/content"
export { analyzeScenario, analyzeWeaponComparison, evaluateScenarioAnalysis } from "./analysis/analyze.js"
export { AnalysisInputError } from "./core/errors.js"
export type { AnalysisInputErrorCode } from "./core/errors.js"
export { EquipmentComparisonSession } from "./analysis/equipment-session.js"
export { listArtifactLoadoutCandidates, rankArtifactLoadouts } from "./analysis/artifact-comparison.js"
export type { ArtifactLoadoutCandidate, ArtifactLoadoutResult } from "./analysis/artifact-comparison.js"
export { describeWeaponChoices } from "./effects/weapon-state.js"
export { describeExclusiveEffectOptions } from "./effects/effect-selection.js"
export { resolveSupportFieldContext } from "./core/field-presence.js"
export { explainArtifactPreparations } from "./scenario/artifact-preparations.js"
export type {
  EffectiveArtifactResult,
  MarginalSubstatResult,
  ScenarioAnalysis,
  WeaponComparisonResult
} from "./analysis/analyze.js"
export { createCombatAuthoringAuditReport } from "./audit/authoring.js"
export type {
  CharacterCombatAuthoringWorkItem,
  CombatAuthoringAuditReport,
  CombatAuthoringCoreTalentGroups,
  CombatAuthoringReadiness,
  CombatAuthoringTalentParameterOwner
} from "./audit/authoring.js"
export { createCombatCoverageReport } from "./audit/coverage.js"
export type { CharacterCombatReadiness, CombatCoverageReport } from "./audit/coverage.js"
export { createConstellationCoverageReport, getCharacterConstellationCoverage } from "./audit/constellations.js"
export type { CharacterConstellationCoverage, ConstellationCoverageEntry, ConstellationCoverageReport } from "./audit/constellations.js"
export { assertCombatRegistryIntegrity, validateCombatRegistryIntegrity } from "./audit/registry-integrity.js"
export type {
  CombatRegistryIntegrityIssue,
  CombatRegistryIntegrityIssueCode,
  CombatRegistryIntegrityReport,
  ValidateCombatRegistryIntegrityInput
} from "./audit/registry-integrity.js"
export { aggregateArtifactStats, countArtifactSet } from "./core/artifact-stats.js"
export { resolveBaseCombatStats, resolveCoreCombatStats } from "./core/base-stats.js"
export type { ResolvedBaseCombatStats, ResolvedCoreCombatStats } from "./core/base-stats.js"
export {
  evaluateDeclaredDirectTalentAction,
  resolveDeclaredTalentCoefficient,
  resolveDeclaredTalentCoefficientValue
} from "./evaluators/declared-action.js"
export type {
  DeclaredDirectTalentActionEvaluation,
  DeclaredDirectTalentActionInput,
  DeclaredTalentCoefficientInput,
  ResolvedDeclaredTalentCoefficient
} from "./evaluators/declared-action.js"
export {
  evaluateDeclaredDirectScenarioAction,
  evaluateDeclaredSpecialReactionScenarioAction
} from "./evaluators/declared-scenario.js"
export type {
  DeclaredDirectActionPartEvaluation,
  DeclaredDirectScenarioEvaluation,
  DeclaredDirectScenarioInput,
  DeclaredSpecialReactionScenarioEvaluation,
  ResolvedDeclaredScenarioStats
} from "./evaluators/declared-scenario.js"
export { evaluateCombatMetric } from "./metrics/evaluate.js"
export type {
  CombatDamageMetricEvaluation,
  CombatDamageMetricFormula,
  CombatFlatStatBuffMetricEvaluation, CombatHealingMetricEvaluation, CombatMetricConditionEvaluation, CombatMetricEvaluation,
  CombatMetricEvaluationContext,
  CombatMetricFormula,
  CombatMetricFormulaAdd,
  CombatMetricFormulaCondition,
  CombatMetricFormulaMaximum,
  CombatMetricFormulaMinimum,
  CombatMetricFormulaMultiply,
  CombatMetricFormulaNode,
  CombatMetricFormulaTerm,
  CombatMetricFriendlyRecipient,
  CombatMetricFriendlyRecipientContext,
  CombatMetricSourceContext,
  CombatScalarMetricEvaluation,
  EvaluateCombatMetricInput
} from "./metrics/evaluate.js"
export { evaluateScenario, raidenNationalBuiltinScenario } from "./scenario/evaluate.js"
export type { AppliedScenarioBuff, ScenarioEvaluation, ScenarioIntervention } from "./scenario/evaluate.js"
export { resolveTeamState } from "./scenario/team-state.js"
export type { ResolvedTeamState } from "./scenario/team-state.js"
export { getCurrentCharacterConstellationWarnings } from "./audit/constellation-warnings.js"
export { getUnconnectedConstellationExplanation } from "./core/constellation-explanation.js"
