import type {
  CharacterCombatCoverage,
  CombatActionMetadata,
  CombatHealingSourceMultiplier,
  CombatMetricDefinition,
  CombatMetricTalentParameter
} from "@gscombat/content"
import type { GameDataRepository } from "@gscombat/game-data"
import { isScalarReferencedEffectCompatible } from "../metrics/scalar-effect-references.js"

import {
  expectedTalentGroups,
  getActionTalentParameterOwnerIds,
  isTalentParameterGroupCompatible,
  isValidMetricAscension,
  isValidMetricConstellation
} from "./talent-validation.js"
import type { CombatRegistryIntegrityIssue } from "./types.js"

export function validateMetricDeclaration(
  coverage: CharacterCombatCoverage,
  metric: CombatMetricDefinition,
  gameData: GameDataRepository,
  metricIds: Set<string>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const issueBase = { characterId: coverage.characterId, metricId: metric.id }
  if (metric.characterId !== coverage.characterId) {
    issues.push({
      ...issueBase,
      code: "metric-character-mismatch",
      message: `Metric ${metric.id} declares ${metric.characterId}, but its coverage entry belongs to ${coverage.characterId}`
    })
  }
  for (const id of [metric.id, ...(metric.legacyIds ?? [])]) {
    if (metricIds.has(id) || id.trim().length === 0) {
      issues.push({ ...issueBase, code: "duplicate-metric-id",
        message: `Metric ID or alias ${id} must be nonempty and unique in the combat registry` })
    }
    metricIds.add(id)
  }
  validateMetricSourceConstellation(metric, issues)
  if (metric.kind === "scalar" && metric.sourceShieldCapabilityId !== undefined) {
    const capability = coverage.capabilities?.find(entry => entry.id === metric.sourceShieldCapabilityId)
    if (metric.semantic !== "shield" || metric.target !== "friendly_recipient" || !capability || capability.kind !== "shield" ||
      (metric.minimumSourceConstellation ?? 0) < (capability.minimumSourceConstellation ?? 0)) {
      issues.push({ ...issueBase, code: "invalid-metric-expression",
        message: `Shield metric ${metric.id} must reference its own shield capability with a compatible constellation gate` })
    }
  }
  if ((metric.kind === "healing" || metric.kind === "scalar") && metric.sourceHealingCapabilityId !== undefined) {
    const capability = coverage.capabilities?.find((entry) => entry.id === metric.sourceHealingCapabilityId)
    if (!capability || capability.kind !== "healing" ||
      (metric.kind === "scalar" && (metric.semantic !== "trigger_probability" || metric.target !== "friendly_recipient")) ||
      (metric.minimumSourceConstellation ?? 0) < (capability.minimumSourceConstellation ?? 0)) {
      issues.push({ ...issueBase, code: "invalid-metric-expression",
        message: `Healing metric ${metric.id} must reference its own healing capability with a compatible constellation gate` })
    }
  }

  const sourceAction = coverage.actions.find((action) => action.id === metric.sourceActionId)
  if (!sourceAction) {
    issues.push({
      ...issueBase,
      code: "missing-metric-source-action",
      message: `Metric ${metric.id} references undeclared source action ${metric.sourceActionId}`
    })
    return
  }
  if (
    metric.kind === "damage" &&
    (metric.actionId !== sourceAction.id || sourceAction.kind !== "damage" || sourceAction.status !== "verified")
  ) {
    issues.push({
      ...issueBase,
      code: "metric-action-mismatch",
      message: `Damage metric ${metric.id} must source one verified damage action from the same coverage declaration`
    })
  }

  validateMetricTarget(metric, issues)
  validateMetricConstellationBonuses(metric, issues)
  if (metric.kind === "damage") return

  const talentParameterOwnerIds = getActionTalentParameterOwnerIds(sourceAction)
  const availableTalentParameterOwnerIds = talentParameterOwnerIds.filter((talentParameterOwnerId) => {
    if (gameData.listCharacterSkillParameterOwnerIds().includes(talentParameterOwnerId)) return true
    issues.push({
      ...issueBase,
      code: "missing-talent-parameter-owner",
      message: `Talent parameter owner ${talentParameterOwnerId} for metric ${metric.id} does not exist in the pinned snapshot`
    })
    return false
  })
  if (availableTalentParameterOwnerIds.length === 0) return

  if (metric.kind === "healing") {
    validateMetricScalingStat(
      metric.id,
      coverage.characterId,
      metric.scalingStat,
      ["attack", "defense", "elementalMastery", "hp"],
      issues
    )
    if (metric.percentageParameter) {
      validateMetricTalentParameter(
        metric,
        metric.percentageParameter,
        availableTalentParameterOwnerIds,
        gameData,
        issues
      )
    }
    if (metric.flatParameter) {
      validateMetricTalentParameter(metric, metric.flatParameter, availableTalentParameterOwnerIds, gameData, issues)
    }
    validateHealingMetricExtensions(metric, issues)
    return
  }

  if (metric.kind === "scalar") {
    const overrideRanks = new Set<number>()
    for (const entry of metric.flatConstellationOverrides ?? []) {
      if (!isValidMetricConstellation(entry.minimumSourceConstellation) || entry.minimumSourceConstellation < 1 ||
        overrideRanks.has(entry.minimumSourceConstellation) || !Number.isFinite(entry.value) || entry.label.trim().length === 0 ||
        (metric.semantic === "trigger_probability" && (entry.value < 0 || entry.value > 1))) {
        issues.push({ ...issueBase, code: "invalid-metric-expression",
          message: `Metric ${metric.id} has an invalid or duplicate constellation flat override` })
      }
      overrideRanks.add(entry.minimumSourceConstellation)
    }
    if (metric.sourceAttackSnapshot && metric.scalingStat !== "attack") {
      issues.push({ ...issueBase, code: "invalid-metric-expression",
        message: `Metric ${metric.id} must scale with ATK to select an ATK snapshot` })
    }
    const gate = metric.sourceEffectRequirement
    if (gate) {
      const ids = [...gate.effectIds, ...(gate.competingEffectIds ?? [])]
      const invalid = ids.some(id => !coverage.actionEffects?.some(effect => effect.id === id &&
        effect.source.kind === "character" && effect.source.characterId === metric.characterId))
      if (invalid || !gate.effectIds.length || ids.length !== new Set(ids).size || !gate.label.trim()) {
        issues.push({ ...issueBase, code: "invalid-metric-expression",
          message: `Metric ${metric.id} requires distinct source effect references from its own character` })
      }
    }
    for (const id of metric.postCapActionEffectIds ?? []) {
      const effect = coverage.actionEffects?.find(entry => entry.id === id)
      if (!effect || effect.target === "additionalDamageEvent" || effect.target === "matchedActionAdditiveDamageTerm" ||
        !isScalarReferencedEffectCompatible(metric, effect)) {
        issues.push({ ...issueBase, code: "invalid-metric-expression",
          message: `Metric ${metric.id} references incompatible post-cap effect ${id}` })
      }
    }
    validateScalarMetricExpression(metric, issues)
    validateScalarMetricDamageScope(metric, issues)
    validateScalarShieldAbsorptionMultipliers(metric, issues)
    if (metric.scalingStat) {
      validateMetricScalingStat(
        metric.id,
        coverage.characterId,
        metric.scalingStat,
        ["attack", "base_attack", "defense", "elementalMastery", "hp"],
        issues
      )
    }
    if (metric.ratioParameter) {
      validateMetricTalentParameter(metric, metric.ratioParameter, availableTalentParameterOwnerIds, gameData, issues)
    }
    if (metric.flatParameter) {
      validateMetricTalentParameter(metric, metric.flatParameter, availableTalentParameterOwnerIds, gameData, issues)
    }
    if (metric.maximumValueParameter) {
      validateMetricTalentParameter(metric, metric.maximumValueParameter, availableTalentParameterOwnerIds, gameData, issues)
    }
    if (metric.ratioScenarioParameter) {
      validateMetricActionScenarioParameter(metric, sourceAction, issues)
    }
    return
  }

  validateMetricScalingStat(
    metric.id,
    coverage.characterId,
    metric.scalingStat,
    ["attack", "base_attack", "defense", "hp"],
    issues
  )
  validateMetricTalentParameter(metric, metric.ratioParameter, availableTalentParameterOwnerIds, gameData, issues)
}

function validateMetricSourceConstellation(
  metric: CombatMetricDefinition,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const issueBase = { characterId: metric.characterId, metricId: metric.id }
  const minimum = metric.minimumSourceConstellation
  if (minimum !== undefined && !isValidMetricConstellation(minimum)) {
    issues.push({
      ...issueBase,
      code: "invalid-metric-source-constellation",
      message: `Metric ${metric.id} must declare a minimum source constellation from one through six`
    })
    return
  }

  const constellationIdMatch = metric.id.match(/\.constellation\.(\d)\./)
  if (!constellationIdMatch) return
  const constellation = Number(constellationIdMatch[1])
  if (isValidMetricConstellation(constellation) && minimum === constellation) return
  issues.push({
    ...issueBase,
    code: "invalid-metric-source-constellation",
    message: `Constellation-owned metric ${metric.id} must require source constellation ${constellation}`
  })
}

function validateMetricTarget(metric: CombatMetricDefinition, issues: CombatRegistryIntegrityIssue[]): void {
  const issueBase = { characterId: metric.characterId, metricId: metric.id }
  if (metric.kind === "damage") {
    if (metric.target === "enemy") return
    issues.push({
      ...issueBase,
      code: "invalid-metric-target",
      message: `Damage metric ${issueBase.metricId} must target the enemy`
    })
    return
  }
  if (metric.kind === "scalar" && (metric.target === "enemy" || metric.target === "self")) return

  if (metric.target !== "friendly_recipient") {
    issues.push({
      ...issueBase,
      code: "invalid-metric-target",
      message: `Support metric ${issueBase.metricId} must target one explicit friendly recipient`
    })
    return
  }

  validateMetricRecipientRequirements(metric, issues)
  if (metric.kind === "scalar") validateMetricRecipientTargetRouting(metric, issues)
}

function validateMetricRecipientTargetRouting(
  metric: Extract<CombatMetricDefinition, { readonly kind: "scalar"; readonly target: "friendly_recipient" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const routing = metric.recipientTargetRouting
  if (routing === undefined || routing === "active_recipient_if_moonsign_else_self") return
  issues.push({
    characterId: metric.characterId,
    code: "invalid-metric-recipient-target-routing",
    message: `Scalar metric ${metric.id} declares an unsupported friendly-recipient target route`,
    metricId: metric.id
  })
}

function validateMetricRecipientRequirements(
  metric: Extract<CombatMetricDefinition, { readonly target: "friendly_recipient" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const issueBase = { characterId: metric.characterId, metricId: metric.id }
  for (const requirement of metric.recipientRequirements) {
    if ((requirement.kind === "recipient_in_source_area" || requirement.kind === "recipient_on_field" ||
      requirement.kind === "recipient_off_field") &&
      requirement.label.trim().length > 0) continue
    if (
      requirement.kind === "recipient_source_relation" &&
      requirement.label.trim().length > 0 &&
      (requirement.relation === "source" || requirement.relation === "not_source")
    ) {
      continue
    }
    if (
      requirement.kind === "recipient_hp_fraction" &&
      requirement.label.trim().length > 0 &&
      (requirement.comparison === "at_most" || requirement.comparison === "above") &&
      Number.isFinite(requirement.threshold) &&
      requirement.threshold >= 0 &&
      requirement.threshold <= 1 &&
      (requirement.waivedAtSourceConstellation === undefined ||
        isValidMetricConstellation(requirement.waivedAtSourceConstellation))
    ) {
      continue
    }
    issues.push({
      ...issueBase,
      code: "invalid-metric-recipient-requirement",
      message: `Metric ${metric.id} declares an invalid friendly-recipient requirement`
    })
  }
}

function validateScalarMetricExpression(
  metric: Extract<CombatMetricDefinition, { readonly kind: "scalar" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const hasRatio = metric.ratio !== undefined || metric.ratioParameter !== undefined
  const hasFlat = metric.flat !== undefined || metric.flatParameter !== undefined
  const hasScaling = metric.scalingStat !== undefined
  const finiteValues = [metric.flat, metric.ratio, metric.maximumValue, metric.minimumScalingValue]
    .filter((value): value is number => value !== undefined)
    .every(Number.isFinite)
  const validLimits =
    (metric.maximumValue === undefined || metric.maximumValue >= 0) &&
    (metric.minimumScalingValue === undefined || metric.minimumScalingValue >= 0) &&
    (metric.minimumSourceAscension === undefined || isValidMetricAscension(metric.minimumSourceAscension))
  const hasConflictingMaximum = metric.maximumValue !== undefined && metric.maximumValueParameter !== undefined

  const hasValidContribution = hasScaling ? hasRatio : hasFlat || hasRatio

  if (finiteValues && validLimits && !hasConflictingMaximum && hasValidContribution) return
  issues.push({
    characterId: metric.characterId,
    code: "invalid-metric-expression",
    message:
      `Scalar metric ${metric.id} needs a finite direct contribution or a source stat paired with a finite ratio, ` +
      "and all limits must be non-negative with at most one fixed or talent-derived maximum",
    metricId: metric.id
  })
}

function validateMetricActionScenarioParameter(
  metric: Extract<CombatMetricDefinition, { readonly kind: "scalar" }>,
  sourceAction: CombatActionMetadata,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const parameterId = metric.ratioScenarioParameter?.parameterId
  if (!parameterId) return
  const exists = sourceAction.scenarioParameters?.some((parameter) => parameter.id === parameterId) ?? false
  if (exists) return
  issues.push({
    characterId: metric.characterId,
    code: "invalid-metric-action-scenario-parameter",
    message: `Scalar metric ${metric.id} references undeclared source-action snapshot ${parameterId}`,
    metricId: metric.id
  })
}

function validateHealingMetricExtensions(
  metric: Extract<CombatMetricDefinition, { readonly kind: "healing" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const additionalScalingTerms = metric.additionalScalingTerms ?? []
  const sourceHealingBonuses = metric.sourceHealingBonuses ?? []
  const conditionalScalingBonuses = metric.conditionalScalingBonuses ?? []
  const recipientIncomingHealingBonuses = metric.recipientIncomingHealingBonuses ?? []
  const validSourceHealingMultipliers = (metric.sourceHealingMultipliers ?? []).every(isValidHealingSourceMultiplier)
  const validExpectedHealingMultipliers = (metric.expectedHealingMultipliers ?? []).every((entry) =>
    entry.label.trim().length > 0 && isValidMetricConstellation(entry.minimumSourceConstellation) &&
    entry.probability === "source_final_crit_rate" && Number.isFinite(entry.extraRatio) && entry.extraRatio >= 0)
  const hasPercentageParameter = metric.percentageParameter !== undefined
  const hasFixedRatio = metric.ratio !== undefined
  const validBaseRatio =
    hasPercentageParameter !== hasFixedRatio &&
    (metric.ratio === undefined || (Number.isFinite(metric.ratio) && metric.ratio >= 0))
  const validFlat = metric.flat === undefined || (Number.isFinite(metric.flat) && metric.flat >= 0)
  const selfMultiplier = metric.selfRecipientMultiplier
  const validSelfMultiplier = selfMultiplier === undefined || (
    selfMultiplier.label.trim().length > 0 && Number.isFinite(selfMultiplier.value) && selfMultiplier.value > 0
  )
  const validAdditionalScalingTerms = additionalScalingTerms.every(
    (term) =>
      term.label.trim().length > 0 &&
      Number.isFinite(term.ratio) &&
      term.ratio >= 0 &&
      ["attack", "defense", "elementalMastery", "hp"].includes(term.scalingStat) &&
      (term.minimumSourceAscension === undefined || isValidMetricAscension(term.minimumSourceAscension)) &&
      (term.minimumSourceConstellation === undefined ||
        isValidMetricConstellation(term.minimumSourceConstellation)) &&
      (term.maximumValue === undefined || (Number.isFinite(term.maximumValue) && term.maximumValue >= 0))
  )
  const validSourceHealingBonuses = sourceHealingBonuses.every((bonus) => {
    const requirement = bonus.sourceRequirement
    const scaling = bonus.sourceStatScaling
    const validValue = scaling
      ? bonus.value === undefined && ["attack", "defense", "elementalMastery", "hp"].includes(scaling.scalingStat) &&
        Number.isFinite(scaling.ratio) && scaling.ratio >= 0 &&
        (scaling.maximumValue === undefined || (Number.isFinite(scaling.maximumValue) && scaling.maximumValue >= 0)) &&
        (scaling.sourceMultiplier === undefined || (scaling.sourceMultiplier.label.trim().length > 0 &&
          Number.isFinite(scaling.sourceMultiplier.value) && scaling.sourceMultiplier.value >= 0))
      : Number.isFinite(bonus.value) && bonus.value! >= 0
    return (
      bonus.label.trim().length > 0 &&
      validValue &&
      (bonus.minimumSourceAscension === undefined || isValidMetricAscension(bonus.minimumSourceAscension)) &&
      (requirement === undefined ||
        (requirement.kind === "source_hp_fraction" &&
          requirement.label.trim().length > 0 &&
          (requirement.comparison === "at_most" || requirement.comparison === "above") &&
          Number.isFinite(requirement.threshold) &&
          requirement.threshold >= 0 &&
          requirement.threshold <= 1))
    )
  })
  const validConditionalScalingBonuses = conditionalScalingBonuses.every((bonus) => {
    const requirement = bonus.recipientRequirement
    return (
      bonus.label.trim().length > 0 &&
      isValidMetricConstellation(bonus.minimumSourceConstellation) &&
      Number.isFinite(bonus.ratio) &&
      bonus.ratio >= 0 &&
      requirement.kind === "recipient_hp_fraction" &&
      requirement.label.trim().length > 0 &&
      (requirement.comparison === "at_most" || requirement.comparison === "above") &&
      Number.isFinite(requirement.threshold) &&
      requirement.threshold >= 0 &&
      requirement.threshold <= 1 &&
      requirement.waivedAtSourceConstellation === undefined
    )
  })
  const validRecipientIncomingHealingBonuses = recipientIncomingHealingBonuses.every((bonus) => {
    const requirement = bonus.recipientRequirement
    return (
      bonus.label.trim().length > 0 &&
      isValidMetricConstellation(bonus.minimumSourceConstellation) &&
      Number.isFinite(bonus.value) &&
      bonus.value >= 0 &&
      requirement.kind === "recipient_hp_fraction" &&
      requirement.label.trim().length > 0 &&
      (requirement.comparison === "at_most" || requirement.comparison === "above" ||
        requirement.comparison === "less_than") &&
      Number.isFinite(requirement.threshold) &&
      requirement.threshold >= 0 &&
      requirement.threshold <= 1 &&
      requirement.waivedAtSourceConstellation === undefined
    )
  })
  if (
    metric.includeHealingBonus &&
    validBaseRatio &&
    validFlat &&
    validSelfMultiplier &&
    validSourceHealingMultipliers &&
    validExpectedHealingMultipliers &&
    validAdditionalScalingTerms &&
    validSourceHealingBonuses &&
    validConditionalScalingBonuses &&
    validRecipientIncomingHealingBonuses
  ) {
    return
  }
  if (
    !metric.includeHealingBonus &&
    sourceHealingBonuses.length === 0 &&
    validBaseRatio &&
    validFlat &&
    validSelfMultiplier &&
    validSourceHealingMultipliers &&
    validExpectedHealingMultipliers &&
    validAdditionalScalingTerms &&
    validConditionalScalingBonuses &&
    validRecipientIncomingHealingBonuses
  ) {
    return
  }
  issues.push({
    characterId: metric.characterId,
    code: "invalid-healing-metric-extension",
    message:
      `Healing metric ${metric.id} must declare exactly one valid fixed or talent-derived base ratio, valid source-stat ` +
      "additions, finite non-negative kit modifiers, and a labeled finite positive self-recipient multiplier",
    metricId: metric.id
  })
}

/** Rejects invalid ranks, tie-break sets and unlock gates before generic healing evaluation. */
function isValidHealingSourceMultiplier(entry: CombatHealingSourceMultiplier): boolean {
  const condition = entry.condition
  const elements = ["pyro", "hydro", "electro", "cryo", "anemo", "geo", "dendro"]
  return entry.label.trim().length > 0 && Number.isFinite(entry.value) && entry.value > 0 &&
    (entry.minimumSourceAscension === undefined || isValidMetricAscension(entry.minimumSourceAscension)) &&
    (entry.minimumSourceConstellation === undefined || isValidMetricConstellation(entry.minimumSourceConstellation)) &&
    (entry.minimumMoonsignLevel === undefined || ["nascent_gleam", "ascendant_gleam"].includes(entry.minimumMoonsignLevel)) &&
    condition.kind === "party_element_rank" && condition.priority.length > 0 &&
    condition.priority.every(element => elements.includes(element)) &&
    new Set(condition.priority).size === condition.priority.length && condition.priority.includes(condition.element) &&
    Number.isInteger(condition.rank) && condition.rank >= 1 && condition.rank <= condition.priority.length
}

function validateScalarShieldAbsorptionMultipliers(
  metric: Extract<CombatMetricDefinition, { readonly kind: "scalar" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const multipliers = metric.shieldAbsorptionMultipliers
  if (multipliers === undefined) return
  if (metric.semantic === "shield" && multipliers.every((entry) =>
    entry.label.trim().length > 0 &&
    Number.isFinite(entry.value) && entry.value > 0 &&
    isValidMetricConstellation(entry.minimumSourceConstellation)
  )) return
  issues.push({
    characterId: metric.characterId,
    code: "invalid-scalar-metric-scope",
    message: `Scalar metric ${metric.id} allows whole-shield multipliers only for shields, with non-empty labels, ` +
      "finite positive values and integer constellation thresholds from one through six",
    metricId: metric.id
  })
}

function validateScalarMetricDamageScope(
  metric: Extract<CombatMetricDefinition, { readonly kind: "scalar" }>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const hasScope = metric.affectedElement !== undefined || metric.appliesTo !== undefined
  const appliesTo = metric.appliesTo ?? []
  const validAppliesTo = appliesTo.length > 0 && new Set(appliesTo).size === appliesTo.length &&
    appliesTo.every(type => ["normal", "charged", "plunge", "skill", "burst"].includes(type))
  if (metric.semantic === "damage_bonus" && hasScope && metric.affectedElement === undefined &&
    metric.unit === "ratio" && validAppliesTo && metric.postCapActionEffectIds?.length) return
  const isElementalFlatDamageBonus = metric.semantic === "elemental_flat_damage_bonus"
  const isElementalNormalAttackDamageBonus = metric.semantic === "elemental_normal_attack_damage_bonus"
  const isNormalAndChargedAttackDamageBonus = metric.semantic === "normal_and_charged_attack_damage_bonus"
  if (!isElementalFlatDamageBonus && !isElementalNormalAttackDamageBonus && !isNormalAndChargedAttackDamageBonus) {
    if (!hasScope) return
    issues.push({
      characterId: metric.characterId,
      code: "invalid-scalar-metric-scope",
      message: `Scalar metric ${metric.id} only declares affected damage scope for a scoped damage-bonus output`,
      metricId: metric.id
    })
    return
  }
  if (isNormalAndChargedAttackDamageBonus) {
    const isNormalAndChargedAttackOnly =
      appliesTo.length === 2 && appliesTo.includes("normal") && appliesTo.includes("charged")
    if (metric.affectedElement === undefined && metric.unit === "ratio" && isNormalAndChargedAttackOnly) return
    issues.push({
      characterId: metric.characterId,
      code: "invalid-scalar-metric-scope",
      message:
        `Normal-and-charged damage-bonus metric ${metric.id} requires ratio units, no fixed element, ` +
        "and exactly the normal and charged damage categories",
      metricId: metric.id
    })
    return
  }
  if (isElementalNormalAttackDamageBonus) {
    const isNormalAttackOnly = appliesTo.length === 1 && appliesTo[0] === "normal"
    if (metric.affectedElement === undefined && metric.unit === "ratio" && isNormalAttackOnly) return
    issues.push({
      characterId: metric.characterId,
      code: "invalid-scalar-metric-scope",
      message:
        `Elemental normal-attack damage-bonus metric ${metric.id} requires ratio units, no fixed element, ` +
        "and exactly the normal-attack damage category",
      metricId: metric.id
    })
    return
  }
  const validAffectedElement =
    metric.affectedElement === "anemo" ||
    metric.affectedElement === "cryo" ||
    metric.affectedElement === "dendro" ||
    metric.affectedElement === "electro" ||
    metric.affectedElement === "geo" ||
    metric.affectedElement === "hydro" ||
    metric.affectedElement === "pyro"
  if (validAffectedElement && validAppliesTo) return
  issues.push({
    characterId: metric.characterId,
    code: "invalid-scalar-metric-scope",
    message: `Elemental flat-damage metric ${metric.id} requires one elemental scope and non-empty unique damage categories`,
    metricId: metric.id
  })
}

function validateMetricConstellationBonuses(
  metric: CombatMetricDefinition,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const issueBase = { characterId: metric.characterId, metricId: metric.id }
  if (metric.kind !== "stat_buff") return
  for (const bonus of metric.ratioConstellationBonuses ?? []) {
    if (isValidMetricConstellation(bonus.minimumConstellation) && Number.isFinite(bonus.value)) continue
    issues.push({
      ...issueBase,
      code: "invalid-metric-constellation-bonus",
      message: `Metric ${metric.id} must declare finite ratio bonuses at constellation one through six`
    })
  }
}

function validateMetricScalingStat(
  metricId: string,
  characterId: string,
  scalingStat: string,
  allowedScalingStats: readonly string[],
  issues: CombatRegistryIntegrityIssue[]
): void {
  if (allowedScalingStats.includes(scalingStat)) return
  issues.push({
    characterId,
    code: "invalid-metric-scaling-stat",
    message: `Metric ${metricId} declares unsupported scaling stat ${scalingStat}`,
    metricId
  })
}

function validateMetricTalentParameter(
  metric: Exclude<CombatMetricDefinition, { readonly kind: "damage" }>,
  parameter: CombatMetricTalentParameter,
  talentParameterOwnerIds: readonly string[],
  gameData: GameDataRepository,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const reference = parameter.reference
  const issueBase = { characterId: metric.characterId, metricId: metric.id, parameterId: reference.id }
  if (!isTalentParameterGroupCompatible(reference.talentSlot, reference.groupId)) {
    issues.push({
      ...issueBase,
      code: "metric-talent-reference-slot-mismatch",
      message:
        `Metric parameter ${reference.id} for ${metric.id} uses ${reference.groupId}, expected one of ` +
        `${expectedTalentGroups(reference.talentSlot)} for ${reference.talentSlot}`
    })
  }

  for (const talentParameterOwnerId of talentParameterOwnerIds) {
    const levelOneValue = gameData.getCharacterSkillParameter(
      talentParameterOwnerId,
      reference.groupId,
      reference.parameterIndex,
      1
    )
    if (levelOneValue === undefined) {
      issues.push({
        ...issueBase,
        code: "missing-metric-talent-parameter",
        message: `Metric parameter ${reference.id} for ${metric.id} is missing from ${talentParameterOwnerId}`
      })
    }

    for (const check of parameter.snapshotChecks) {
      const actualValue = gameData.getCharacterSkillParameter(
        talentParameterOwnerId,
        reference.groupId,
        reference.parameterIndex,
        check.talentLevel
      )
      if (actualValue === check.expectedValue) continue
      issues.push({
        ...issueBase,
        ...(actualValue === undefined ? {} : { actualValue }),
        code: "metric-parameter-snapshot-mismatch",
        expectedValue: check.expectedValue,
        message:
          `Metric parameter ${reference.id} for ${metric.id} at level ${check.talentLevel} is expected to be ` +
          `${check.expectedValue}, but ${talentParameterOwnerId} contains ${actualValue ?? "no value"}`,
        talentLevel: check.talentLevel
      })
    }
  }
}
