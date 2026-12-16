import type {
  CombatActionMetadata,
  CombatPreparedParameterGate,
  CombatQualifiedProviderCountSelector
} from "@gscombat/content"

import type { CombatRegistryIntegrityIssue } from "./types.js"

type ScenarioParameter = NonNullable<CombatActionMetadata["scenarioParameters"]>[number]
const elements = new Set(["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"])
const capabilityKinds = new Set([
  "hp_loss", "healing", "shield", "self_aura", "normal_attack_infusion", "bond_of_life_change", "bond_of_life_gain",
  "damage_taken", "damage_hit", "reaction_conversion", "special_reaction_damage", "plunge_access", "skill_cast",
  "skill_reset", "nightsoul_state", "energy_spend", "particle_generation", "talent_cooldown_multiplier",
  "reaction_trigger", "elemental_normal_hit", "polar_star_field"
])
const reactionFamilies = new Set([
  "any", "electro_charged", "swirl", "bloom", "bloom_family", "burning", "crystallize", "ordinary_crystallize",
  "superconduct", "lunar", "stellar", "stellar_swirl", "stellar_superconduct"
])

/** Checks the finite provider selector shared by prepared values and source-owned property lookups. */
export function isValidQualifiedProviderCountSelector(selector: CombatQualifiedProviderCountSelector): boolean {
  return selector.nativeElements.length > 0 && new Set(selector.nativeElements).size === selector.nativeElements.length &&
    selector.nativeElements.every((element) => elements.has(element)) && selector.requireNativeElementHit === true &&
    (selector.excludeSource === undefined || typeof selector.excludeSource === "boolean") &&
    (selector.prepareProviderOnField === undefined || selector.prepareProviderOnField === true)
}

/** Validates finite preparation gates shared by automatic and effective manual parameters. */
export function isValidPreparedParameterGate(gate: CombatPreparedParameterGate): boolean {
  const validRange = (minimum: number | undefined, maximum: number | undefined, lower: number, upper: number) =>
    (minimum === undefined || (Number.isInteger(minimum) && minimum >= lower && minimum <= upper)) &&
    (maximum === undefined || (Number.isInteger(maximum) && maximum >= 0 && maximum <= upper)) &&
    (minimum === undefined || maximum === undefined || minimum <= maximum)
  if (!validRange(gate.minimumSourceAscension, gate.maximumSourceAscension, 0, 6) ||
    !validRange(gate.minimumSourceConstellation, gate.maximumSourceConstellation, 1, 6) ||
    gate.maximumSourceConstellation === 6 || (gate.minimumMoonsignLevel !== undefined &&
      !["nascent_gleam", "ascendant_gleam"].includes(gate.minimumMoonsignLevel)) ||
    (gate.condition !== undefined && (!gate.condition || gate.condition.kind !== "hexerei_secret_rite" ||
      Object.keys(gate.condition).some(key => key !== "kind")))) return false
  const query = gate.triggerCapability
  if (!query) return true
  const validElements = (values: readonly string[] | undefined) => values === undefined ||
    (values.length > 0 && new Set(values).size === values.length && values.every((element) => elements.has(element)))
  const window = query.opportunityWindow
  const hitCounts = query.distinctHitKinds
  const integer = (value: number) => Number.isSafeInteger(value) && value >= 0
  return capabilityKinds.has(query.kind) && ["source", "recipient", "on_field"].includes(query.recipient) &&
    (query.provider === undefined || ["source", "party", "on_field", "recipient"].includes(query.provider)) &&
    (query.providerHexereiRequired === undefined || query.providerHexereiRequired === true) &&
    [query.recipientOtherThanSource, query.excludeSourceProvider, query.sustained, query.present]
      .every((value) => value === undefined || typeof value === "boolean") &&
    (query.reactionFamily === undefined || reactionFamilies.has(query.reactionFamily)) &&
    validElements(query.elements) && validElements(query.counterpartElements) && validElements(query.reactionElements) &&
    (query.hitKinds === undefined || (query.hitKinds.length > 0 && new Set(query.hitKinds).size === query.hitKinds.length && query.hitKinds.every((kind) =>
      ["normal", "charged", "plunge", "skill", "burst"].includes(kind)))) &&
    (query.specialReactions === undefined || (query.specialReactions.length > 0 && new Set(query.specialReactions).size === query.specialReactions.length && query.specialReactions.every((kind) =>
      ["lunar_bloom", "lunar_charged", "lunar_crystallize", "stellar_superconduct", "stellar_swirl"].includes(kind)))) &&
    (!hitCounts || (integer(hitCounts.minimum) && (hitCounts.maximum === undefined ||
      (integer(hitCounts.maximum) && hitCounts.maximum >= hitCounts.minimum)))) &&
    (!window || (Number.isFinite(window.seconds) && window.seconds > 0 && integer(window.minimum) &&
      ["casts", "hits"].includes(window.measure) && (window.maximum === undefined ||
        (integer(window.maximum) && window.maximum >= window.minimum)) &&
      (window.minimumSeparationSeconds === undefined ||
        (Number.isFinite(window.minimumSeparationSeconds) && window.minimumSeparationSeconds >= 0)) &&
      (window.refreshableMaximum === undefined || integer(window.refreshableMaximum))))
}

/** Adds only audit-time finite domains; these descriptors never become player inputs or runtime state. */
export function appendPreparedParameterAuditDomains(
  characterId: string,
  action: CombatActionMetadata,
  definitionsById: Map<string, ScenarioParameter>,
  issues: CombatRegistryIntegrityIssue[]
): void {
  const authoredIds = new Set<string>()
  for (const definition of action.preparedParameters ?? []) {
    const issueBase = { actionId: action.id, characterId, parameterId: definition.id }
    if (authoredIds.has(definition.id) || definitionsById.has(definition.id)) {
      issues.push({ ...issueBase, code: "duplicate-action-scenario-parameter-id",
        message: `Action ${action.id} repeats prepared parameter ${definition.id} or conflicts with a player parameter` })
      continue
    }
    authoredIds.add(definition.id)
    let values: number[] = []
    let valid = definition.id.trim().length > 0 && definition.label.trim().length > 0
    if (definition.kind === "qualified_provider_count") {
      valid &&= isValidPreparedParameterGate(definition) && isValidQualifiedProviderCountSelector(definition.selector)
      values = Array.from({ length: definition.selector.excludeSource ? 4 : 5 }, (_, index) => index)
    } else if (definition.kind === "gated") {
      values = [definition.defaultValue, ...definition.cases.map((entry) => entry.value)]
      valid &&= definition.cases.length > 0 && definition.cases.every(isValidPreparedParameterGate)
    } else {
      valid = false
    }
    valid &&= values.every((value) => Number.isSafeInteger(value) && value >= 0)
    if (!valid) {
      issues.push({ ...issueBase, code: "invalid-action-prepared-parameter",
        message: `Prepared parameter ${definition.id} for action ${action.id} requires a finite non-negative integer domain and valid source/capability gates` })
      continue
    }
    const allowedValues = [...new Set(values)]
    definitionsById.set(definition.id, {
      id: definition.id, label: definition.label, defaultValue: values[0]!, allowedValues,
      minimumValue: Math.min(...allowedValues), maximumValue: Math.max(...allowedValues)
    })
  }
}
