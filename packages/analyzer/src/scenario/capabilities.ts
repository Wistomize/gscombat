import { equipmentCombatCapabilities, getCharacterCombatDefinition, getCharacterBurstEnergyCost, isHexereiCharacter, isSupportedCapabilityTrigger, type CombatCapability, type CombatCapabilityRequirement, type CombatQualifiedProviderCountSelector } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { getBuildFieldPresence, type FieldContext } from "../core/field-presence.js"
import { resolveBuildElement, resolveBuildTalentParameterOwnerId } from "../core/build-variant.js"
import { resolveEffectiveTalentLevel } from "../core/talent-levels.js"
import { recordCapabilityCandidate } from "../core/constellation-reads.js"
import { countArtifactSet } from "../core/artifact-stats.js"
import type { ObservedCapabilityRead } from "../core/constellation-observation.js"
import { attachOpportunityObservations, getCapabilityQueryObservations, recordProvider,
  withCapabilityDependencies } from "./capability-observation.js"

/** A qualified provider and its kit evidence; never a persisted or inferred team-wide flag. */
export interface CombatCapabilityProvider {
  readonly sourceBuildId: string
  readonly recipientBuildId: string
  readonly capability: CombatCapability
}

/** Resolves declared capabilities without evaluating damage or changing the real foreground identity. */
export function findCapabilityProviders(input: {
  readonly builds: readonly CharacterBuild[]
  readonly fieldContext: FieldContext
  readonly activeEffectIds: readonly string[]
  readonly requirement: CombatCapabilityRequirement
  readonly sourceBuildId: string
  readonly recipientBuildId: string
  readonly gameData?: GameDataRepository
  readonly enemyCount?: number
  /** Reaction prerequisites are proven from unconditional application, never from their own gated follow-up. */
  readonly ignoreReactionRequirements?: boolean
  /** Dependency-path guard, scoped to build plus capability rather than the whole party query. */
  readonly capabilityDependencyPath?: ReadonlySet<string>
  /** Read-only proofs for existing equipment or resonance queries in an observed primary evaluation. */
  readonly observeEquipmentOpportunities?: boolean
}): readonly CombatCapabilityProvider[] {
  if (input.requirement.recipient === "on_field") {
    const recipientBuildId = input.fieldContext.onFieldBuildId
    if (!recipientBuildId || !input.builds.some(build => build.buildId === recipientBuildId)) return []
    return findCapabilityProviders({ ...input, recipientBuildId,
      requirement: { ...input.requirement, recipient: "recipient" } })
  }
  if (input.requirement.provider === "on_field" || input.requirement.provider === "recipient") {
    const actorId = input.requirement.provider === "on_field" ? input.fieldContext.onFieldBuildId : input.recipientBuildId
    const actor = input.builds.find((build) => build.buildId === actorId)
    if (!actor || (input.requirement.excludeSourceProvider && actor.buildId === input.sourceBuildId)) return []
    return findCapabilityProviders({ ...input, sourceBuildId: actor.buildId, recipientBuildId: actor.buildId,
      requirement: { ...input.requirement, provider: "source", recipient: "source",
        excludeSourceProvider: false, recipientOtherThanSource: false } })
  }
  if (input.requirement.recipientOtherThanSource) {
    const results = input.builds.filter((build) => build.buildId !== input.sourceBuildId).map((build) =>
      findCapabilityProviders({ ...input, recipientBuildId: build.buildId,
        requirement: { ...input.requirement, recipientOtherThanSource: false, recipient: "recipient" } }))
    const providers = results.flat()
    if (input.observeEquipmentOpportunities) attachOpportunityObservations(providers,
      getCapabilityQueryObservations(input.requirement, results.find(result => result.length > 0) ?? []))
    return providers
  }
  if (input.requirement.kind === "reaction_trigger") return findReactionProviders(input)
  if (input.requirement.kind === "elemental_normal_hit") {
    const hits = findCapabilityProviders({ ...input, requirement: { ...input.requirement,
      kind: "damage_hit", provider: "source", hitKinds: input.requirement.hitKinds ?? ["normal"],
      elements: ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"] } })
    const source = input.builds.find((build) => build.buildId === input.sourceBuildId)
    const melee = source && ["sword", "claymore", "polearm"].includes(
      input.gameData?.getWeapon(source.weapon.weaponId)?.weaponType ?? "")
    const infusionRequirement = { kind: "normal_attack_infusion", provider: "party", recipient: "source" } as const
    const infusions = melee ? findCapabilityProviders({ ...input, requirement: infusionRequirement }) : []
    const providers = [...hits, ...infusions]
    if (input.observeEquipmentOpportunities) attachOpportunityObservations(providers, hits.length > 0
      ? getCapabilityQueryObservations(input.requirement, hits) : getCapabilityQueryObservations(infusionRequirement, infusions))
    return providers
  }
  const recipientBuildId = input.requirement.recipient === "source" ? input.sourceBuildId : input.recipientBuildId
  const recipient = input.builds.find((build) => build.buildId === recipientBuildId)
  const ownKitHealingOnly = recipient !== undefined &&
    getCharacterCombatDefinition(recipient.characterId)?.healingReception === "own_kit_only"
  const providers = input.builds.flatMap((build) => {
    if (!matchesCapabilityProvider(input, build)) return []
    const characterCapabilities = getCharacterCombatDefinition(build.characterId)?.capabilities ?? []
    const capabilities = [
      ...characterCapabilities,
      ...equipmentCombatCapabilities.filter((entry) => "weaponId" in entry ? entry.weaponId === build.weapon.weaponId
        : countArtifactSet(build, entry.artifactSetId) >= entry.minimumPieces).map((entry) => entry.capability)
    ]
    return capabilities.flatMap((capability) => {
      if (capability.kind !== input.requirement.kind) return []
      recordCapabilityCandidate(build.buildId, capability.id)
      if (capability.shieldAction) {
        if (capability.kind !== "shield") throw new Error(`Action gate on non-shield capability: ${capability.id}`)
        const action = build.buildId === input.fieldContext.actionOwnerBuildId ? input.fieldContext.actionId : undefined
        const rule = capability.shieldAction
        if ("only" in rule ? action !== rule.only : action === rule.except) return []
      }
      if (capability.onFieldSourceRelation !== undefined) {
        if (capability.onFieldSourceRelation !== "not_source") throw new Error(`Unsupported capability foreground relation: ${capability.id}`)
        const foreground = input.builds.find(member => member.buildId === input.fieldContext.onFieldBuildId)
        if (!foreground || foreground.buildId === build.buildId) return []
      }
      const dependencyKey = `${build.buildId}:${capability.id}`
      if (input.capabilityDependencyPath?.has(dependencyKey)) return []
      const dependencies: ObservedCapabilityRead[] | undefined = input.observeEquipmentOpportunities ? [] : undefined
      if (capability.triggerCapability) {
        if (!isSupportedCapabilityTrigger(capability)) throw new Error(`Unsupported capability trigger: ${capability.id}`)
        const absent = capability.triggerCapability.present === false
        // A missing foreground or repository is not proof that a reaction cannot be prepared.
        if (absent && (!input.gameData || !input.builds.some(member => member.buildId === input.fieldContext.onFieldBuildId))) return []
        const dependencyPath = new Set(input.capabilityDependencyPath)
        dependencyPath.add(dependencyKey)
        const triggers = findCapabilityProviders({ ...input, sourceBuildId: build.buildId,
          requirement: capability.triggerCapability, capabilityDependencyPath: dependencyPath })
        const triggerPresent = triggers.length > 0
        if (absent ? triggerPresent : !triggerPresent) return []
        dependencies?.push(...getCapabilityQueryObservations(capability.triggerCapability, triggers))
      }
      if (capability.requiresParticlePickup) {
        if (input.fieldContext.onFieldBuildId !== build.buildId) return []
        const requirement = { kind: "particle_generation", provider: "party", recipient: "source" } as const
        const generators = findCapabilityProviders({ ...input, requirement })
        if (generators.length === 0) return []
        dependencies?.push(...getCapabilityQueryObservations(requirement, generators))
      }
      if (capability.kind === "energy_spend" && (getCharacterBurstEnergyCost(build) ?? 0) < 15) return []
      if (capability.kind === "healing" && ownKitHealingOnly &&
        (build.buildId !== recipientBuildId || !characterCapabilities.includes(capability))) return []
      if ((input.enemyCount ?? 1) < (capability.minimumEnemyCount ?? 1)) return []
      if (input.ignoreReactionRequirements && capability.requiredReactionFamily) return []
      if (capability.requiredReactionFamily) {
        const requirement = { kind: "reaction_trigger", recipient: "source", provider: "source",
          reactionFamily: capability.requiredReactionFamily,
          ...(capability.requiredReactionCounterpartElements ? { counterpartElements: capability.requiredReactionCounterpartElements } : {}) } as const
        const reactions = findReactionProviders({ ...input, requirement, ignoreReactionRequirements: true })
        if (reactions.length === 0) return []
        dependencies?.push(...getCapabilityQueryObservations(requirement, reactions))
      }
      if (capability.requiredTeamReaction) {
        const requirement = { kind: "reaction_trigger", recipient: "source", provider: "party",
          reactionFamily: capability.requiredTeamReaction,
          ...(capability.requiredTeamSpecialReactions ? { specialReactions: capability.requiredTeamSpecialReactions } : {}) } as const
        const reactions = findReactionProviders({ ...input, requirement })
        if (reactions.length === 0) return []
        dependencies?.push(...getCapabilityQueryObservations(requirement, reactions))
      }
      if (input.requirement.specialReactions && !input.requirement.specialReactions.some((kind) => capability.specialReactions?.includes(kind))) return []
      if (input.requirement.hitKinds && !input.requirement.hitKinds.some((kind) => capability.hitKinds?.includes(kind))) return []
      if (input.requirement.elements && !input.requirement.elements.some((element) => capability.elements?.includes(element))) return []
      if (input.requirement.sustained !== undefined && capability.sustained !== input.requirement.sustained) return []
      if (build.ascension < (capability.minimumSourceAscension ?? 0)) return []
      if (build.constellation < (capability.minimumSourceConstellation ?? 0)) return []
      if (capability.minimumPartyElementCount) {
        const gate = capability.minimumPartyElementCount
        if (!input.gameData || input.builds.filter((member) =>
          gate.elements.includes(resolveBuildElement(member, input.gameData!) as NonNullable<CombatCapability["elements"]>[number])).length < gate.count) return []
      }
      if (capability.travelerElement !== undefined &&
        (build.variant?.kind !== "traveler" || build.variant.element !== capability.travelerElement)) return []
      if (capability.requiredActiveEffectIds !== undefined &&
        !capability.requiredActiveEffectIds.every((id) => input.activeEffectIds.includes(id))) return []
      if (capability.sourceFieldPresence !== "any" &&
        getBuildFieldPresence(input.fieldContext, build.buildId) !== capability.sourceFieldPresence) return []
      const describesOwnAction = ["damage_hit", "skill_cast", "skill_reset", "special_reaction_damage", "energy_spend"].includes(capability.kind)
      if (!describesOwnAction && capability.recipient === "self" && recipientBuildId !== build.buildId) return []
      if (capability.recipient === "on_field" && input.fieldContext.onFieldBuildId !== recipientBuildId) return []
      return [withCapabilityDependencies({ sourceBuildId: build.buildId, recipientBuildId, capability }, dependencies)]
    })
  })
  const range = input.requirement.distinctHitKinds
  let kindReads: ObservedCapabilityRead[] | undefined
  if (range) {
    const kinds = new Set(providers.flatMap((provider) => provider.capability.hitKinds ?? []))
    const plunges = input.requirement.kind === "damage_hit" ? findCapabilityProviders({ ...input, requirement: {
      kind: "plunge_access", provider: "party", recipient: input.requirement.recipient
    } }) : []
    if (plunges.length > 0) kinds.add("plunge")
    const count = kinds.size
    if (count < range.minimum || (range.maximum !== undefined && count > range.maximum)) return []
    if (input.observeEquipmentOpportunities) {
      kindReads = []
      const witnessed = new Set<string>()
      for (const provider of providers) {
        if (witnessed.size >= range.minimum) break
        const novel = (provider.capability.hitKinds ?? []).filter(kind => !witnessed.has(kind))
        if (novel.length > 0) { novel.forEach(kind => witnessed.add(kind)); recordProvider(kindReads, provider) }
      }
      if (witnessed.size < range.minimum && !witnessed.has("plunge") && plunges[0]) recordProvider(kindReads, plunges[0])
    }
  }
  const window = input.requirement.opportunityWindow
  if (window) {
    const reads: ObservedCapabilityRead[] | undefined = input.observeEquipmentOpportunities ? [] : undefined
    const count = input.requirement.kind === "energy_spend" ? providers.reduce((sum, provider) => {
      const { capability, sourceBuildId } = provider
      const profile = capability.energySpend
      if (!profile) return sum
      if ("withinSeconds" in profile) {
        const count = profile.withinSeconds <= window.seconds ? profile.count : 0
        if (count > 0) recordProvider(reads, provider)
        return sum + count
      }
      const build = input.builds.find((member) => member.buildId === sourceBuildId)
      if (!build || !input.gameData) return sum
      const resolution = resolveEffectiveTalentLevel({ build, talentSlot: "burst",
        team: { builds: input.builds, gameData: input.gameData } })
      const cooldown = input.gameData.getCharacterSkillParameter(resolveBuildTalentParameterOwnerId(build), "burst", profile.burstCooldownParameterIndex, resolution.talentLevel)
      const modifiers: ObservedCapabilityRead[] | undefined = reads ? [] : undefined
      const multiplier = resolvePreparedCooldownMultiplier({ ...input, sourceBuildId }, "burst", modifiers)
      const count = cooldown && cooldown > 0 ? Math.ceil(window.seconds / (cooldown * multiplier)) : 0
      if (count > 0 && reads) {
        recordProvider(reads, provider, { sourceBuildId, slot: "burst", resolution })
        reads.push(...modifiers!)
      }
      return sum + count
    }, 0) : countSkillOpportunities(input, window, reads)
    if (count < window.minimum || (window.maximum !== undefined && count > window.maximum)) return []
    if (reads) attachOpportunityObservations(providers, [...(kindReads ?? []), ...reads])
  } else if (kindReads) attachOpportunityObservations(providers, kindReads)
  return providers
}

/** Counts actual native-element attackers once, without applying any hypothetical foreground stat effects. */
export function countQualifiedCapabilityProviders(
  input: Omit<Parameters<typeof findCapabilityProviders>[0], "requirement"> & {
    readonly selector: CombatQualifiedProviderCountSelector
  },
  observations?: ObservedCapabilityRead[]
): number {
  const { selector, gameData } = input
  assertQualifiedProviderCountSelector(selector)
  if (!gameData) throw new Error("Qualified-provider counting requires game data")
  const qualifiedIds = new Set<string>()
  const visitedIds = new Set<string>()
  for (const build of input.builds) {
    if (visitedIds.has(build.buildId) || (selector.excludeSource && build.buildId === input.sourceBuildId)) continue
    visitedIds.add(build.buildId)
    const nativeElement = resolveBuildElement(build, gameData)
    if (!nativeElement || nativeElement === "physical" || !selector.nativeElements.includes(nativeElement)) continue
    const providers = findCapabilityProviders({ ...input,
      ...(observations ? { observeEquipmentOpportunities: true } : {}),
      sourceBuildId: build.buildId, recipientBuildId: build.buildId,
      fieldContext: selector.prepareProviderOnField
        ? { ...input.fieldContext, onFieldBuildId: build.buildId } : input.fieldContext,
      requirement: { kind: "damage_hit", provider: "source", recipient: "source", elements: [nativeElement] }
    })
    const provider = providers.find(provider => provider.sourceBuildId === build.buildId)
    if (provider) {
      qualifiedIds.add(build.buildId)
      recordProvider(observations, provider)
    }
  }
  return qualifiedIds.size
}

/** Rejects unsupported counting selectors even when the current source does not meet its activation gate. */
export function assertQualifiedProviderCountSelector(selector: CombatQualifiedProviderCountSelector): void {
  const elements = new Set(["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"])
  if (selector.requireNativeElementHit !== true || selector.nativeElements.length === 0 ||
    new Set(selector.nativeElements).size !== selector.nativeElements.length ||
    selector.nativeElements.some(element => !elements.has(element)) ||
    (selector.excludeSource !== undefined && typeof selector.excludeSource !== "boolean") ||
    (selector.prepareProviderOnField !== undefined && selector.prepareProviderOnField !== true)) {
    throw new Error("Qualified-provider selector requires unique native elements and own-element hit evidence")
  }
}

/** Bounded preparation opportunities, not combat timeline simulation or extra damage events. */
function countSkillOpportunities(
  input: Parameters<typeof findCapabilityProviders>[0], window: NonNullable<CombatCapabilityRequirement["opportunityWindow"]>,
  observed: ObservedCapabilityRead[] | undefined
): number {
  const { seconds, measure } = window
  const source = input.builds.find((build) => build.buildId === input.sourceBuildId)
  if (!source || !input.gameData) return 0
  const hitKinds = input.requirement.hitKinds ?? ["skill"]
  const query = (kind: CombatCapability["kind"]) => findCapabilityProviders({ ...input,
    requirement: { kind, provider: "source", recipient: "source", ...(kind === "damage_hit" ? { hitKinds } : {}) }
  })
  const hits = query("damage_hit")
  if (measure === "hits" && hits.length === 0) return 0
  const owner = resolveBuildTalentParameterOwnerId(source)
  const resolution = resolveEffectiveTalentLevel({ build: source, talentSlot: "skill",
    team: { builds: input.builds, gameData: input.gameData } })
  const castProofs: ObservedCapabilityRead[][] | undefined = observed ? [] : undefined
  const counts = (measure === "casts" || hitKinds.includes("skill") ? query("skill_cast") : []).map(provider => {
    const { capability } = provider
    const proof: ObservedCapabilityRead[] | undefined = observed ? [] : undefined
    if (proof) castProofs!.push(proof)
    const profile = capability.skillCast
    if (!profile) return 0
    const rawCooldown = input.gameData!.getCharacterSkillParameter(owner, "skill", profile.cooldownParameterIndex, resolution.talentLevel)
    if (rawCooldown === undefined || rawCooldown <= 0) return 0
    const reduction = profile.cooldownReductionSeconds ?? 0
    if (!Number.isFinite(reduction) || reduction < 0) throw new Error(`Invalid skill cooldown reduction: ${capability.id}`)
    const reductionUses = profile.cooldownReductionUses
    if (reductionUses !== undefined && (!Number.isSafeInteger(reductionUses) || reductionUses <= 0 || reduction <= 0)) {
      throw new Error(`Invalid skill cooldown reduction uses: ${capability.id}`)
    }
    const recurringCooldown = rawCooldown * (profile.cooldownMultiplier ?? 1) *
      (profile.ignoreExternalCooldownModifiers ? 1 : resolvePreparedCooldownMultiplier(input, "skill", proof))
    const cooldown = recurringCooldown - reduction
    if (!Number.isFinite(cooldown) || cooldown <= 0) throw new Error(`Non-positive prepared skill cooldown: ${capability.id}`)
    recordProvider(proof, provider, observed ? { sourceBuildId: source.buildId, slot: "skill", resolution } : undefined)
    if (measure === "casts" && window.refreshableMaximum !== undefined &&
      (reductionUses === undefined ? cooldown : recurringCooldown) < seconds) return window.refreshableMaximum
    const resets = !profile.ignoreExternalCooldownModifiers && hits.length > 0 ? query("skill_reset") : []
    const reset = resets.length > 0 ? 1 : 0
    if (reset) { recordProvider(proof, resets[0]!); recordProvider(proof, hits[0]!) }
    if (measure === "hits" && !reset) recordProvider(proof, hits[0]!)
    // An opportunity exactly at the window end cannot retain the first stack.
    const reducedCycles = Math.max(0, Math.ceil(seconds / cooldown) - 1)
    // Spend the bounded refund first, then use ordinary cooldowns without inventing later triggers.
    const cycles = reductionUses === undefined ? reducedCycles : Math.min(reductionUses, reducedCycles) +
      Math.max(0, Math.ceil((seconds - reductionUses * cooldown) / recurringCooldown) - 1)
    const casts = ((profile.initialUses ?? 1) + cycles + reset) * (profile.castsPerUse ?? 1)
    return measure === "hits" ? Math.max(0, casts - (profile.nonDamagingInitialUses ?? 0)) : casts
  })
  const separatedHits = measure === "hits" ? hits.map(({ capability }) => {
    const proof = capability.hitOpportunities ?? (hitKinds.includes("skill") ? capability.skillHitOpportunities : undefined)
    return proof && proof.withinSeconds <= seconds &&
      proof.minimumSeparationSeconds >= (window.minimumSeparationSeconds ?? 0.3) ? proof.count : 0
  }) : []
  const opportunities = Math.max(measure === "hits" && hits.length > 0 ? 1 : 0, ...counts, ...separatedHits)
  if (observed && opportunities > 0) {
    // Match Math.max's existing branch order. Ties need one proof, not every queried alternative.
    if (measure === "hits" && hits.length > 0 && opportunities === 1) recordProvider(observed, hits[0]!)
    else {
      const castIndex = counts.indexOf(opportunities)
      if (castIndex >= 0) observed.push(...castProofs![castIndex]!)
      else recordProvider(observed, hits[separatedHits.indexOf(opportunities)]!)
    }
  }
  // Only a consumer explicitly accepting simultaneous hits may use the configured target count.
  return opportunities * (measure === "hits" && window.minimumSeparationSeconds === 0 ? input.enemyCount ?? 1 : 1)
}

/** Applies qualified cast-time cooldown multipliers once per declared capability, not once per copy of a character. */
function resolvePreparedCooldownMultiplier(input: Parameters<typeof findCapabilityProviders>[0], slot: "skill" | "burst",
  observed?: ObservedCapabilityRead[]): number {
  const providers = findCapabilityProviders({ ...input,
    requirement: { kind: "talent_cooldown_multiplier", provider: "party", recipient: "source" } })
  const byCapability = new Map(providers.map(provider => [provider.capability.id, provider]))
  return [...byCapability.values()].reduce((product, provider) => {
    const multiplier = provider.capability.cooldownMultiplier?.[slot] ?? 1
    if (multiplier !== 1) recordProvider(observed, provider)
    return product * multiplier
  }, 1)
}

/** Filters actors only; reaction counterparts remain available even when they are not eligible trigger owners. */
function matchesCapabilityProvider(input: Parameters<typeof findCapabilityProviders>[0], build: CharacterBuild): boolean {
  return (input.requirement.provider !== "source" || build.buildId === input.sourceBuildId) &&
    (!input.requirement.excludeSourceProvider || build.buildId !== input.sourceBuildId) &&
    (!input.requirement.providerHexereiRequired || isHexereiCharacter(build.characterId))
}

/** Checks application-capable source kits, rather than treating a direct special-damage metric as a trigger. */
function findReactionProviders(input: Parameters<typeof findCapabilityProviders>[0]): readonly CombatCapabilityProvider[] {
  const hits = input.builds.flatMap((build) => findCapabilityProviders({
    ...input, sourceBuildId: build.buildId, recipientBuildId: build.buildId,
    requirement: { kind: "damage_hit", provider: "source", recipient: "source" }
  }))
  const family = input.requirement.reactionFamily ?? "any"
  const eligibleProviderIds = new Set(input.builds.filter(build => matchesCapabilityProvider(input, build)).map(build => build.buildId))
  const hydroCrystalConverted = family === "ordinary_crystallize" && findCapabilityProviders({ ...input,
    requirement: { kind: "reaction_conversion", provider: "party", recipient: "source", specialReactions: ["lunar_crystallize"] }
  }).length > 0
  if (family === "lunar" || family === "stellar" || family === "stellar_swirl" || family === "stellar_superconduct") {
    const converters = findCapabilityProviders({ ...input, requirement: {
      kind: "reaction_conversion", provider: "party", recipient: "source"
    } })
    const conversions = new Set(converters.flatMap((provider) => provider.capability.specialReactions ?? []))
    const candidates = family === "lunar" ? ["lunar_charged", "lunar_bloom", "lunar_crystallize"] as const
      : family === "stellar" ? ["stellar_swirl", "stellar_superconduct"] as const : [family]
    return candidates.flatMap((kind) => {
      if (input.requirement.specialReactions && !input.requirement.specialReactions.includes(kind)) return []
      if (!conversions.has(kind)) return []
      const pairs = kind === "lunar_charged" ? [["hydro", "electro"], ["electro", "hydro"]] as const
        : kind === "lunar_bloom" ? [["dendro", "hydro"], ["hydro", "dendro"]] as const
        : kind === "lunar_crystallize" ? [["geo", "hydro"], ["hydro", "geo"]] as const
        : kind === "stellar_superconduct" ? [["cryo", "electro"], ["electro", "cryo"]] as const
        : [["anemo", "cryo"]] as const
      return hits.flatMap((provider) => {
        if (!eligibleProviderIds.has(provider.sourceBuildId)) return []
        let counterpart: CombatCapabilityProvider | undefined
        const eligible = pairs.some(([element, otherElement]) => provider.capability.elements?.includes(element) &&
          (counterpart = hits.find(other => other.sourceBuildId !== provider.sourceBuildId &&
            other.capability.elements?.includes(otherElement))) !== undefined)
        if (!eligible) return []
        const reads: ObservedCapabilityRead[] | undefined = input.observeEquipmentOpportunities ? [] : undefined
        if (reads) {
          recordProvider(reads, converters.find(converter => converter.capability.specialReactions?.includes(kind))!)
          recordProvider(reads, counterpart!)
        }
        return [withCapabilityDependencies(provider, reads)]
      })
    })
  }
  const availableElements = new Set(hits.flatMap((provider) => provider.capability.elements ?? []))
  return hits.flatMap((provider) => {
    if (!eligibleProviderIds.has(provider.sourceBuildId)) return []
    const reads: ObservedCapabilityRead[] | undefined = input.observeEquipmentOpportunities ? [] : undefined
    const eligible = provider.capability.elements?.some((element) => {
      if (input.requirement.elements && !input.requirement.elements.includes(element)) return false
      if (family === "bloom_family" && (element === "electro" || element === "pyro")) {
        const canBloom = availableElements.has("hydro") && availableElements.has("dendro")
        if (canBloom && reads) for (const required of ["hydro", "dendro"] as const) {
          recordProvider(reads, hits.find(other => other.capability.elements?.includes(required))!)
        }
        return canBloom
      }
      const counterpart = hits.find((other) => other.sourceBuildId !== provider.sourceBuildId &&
        other.capability.elements?.some((counterpart) =>
          !(hydroCrystalConverted && counterpart === "hydro") &&
          (!input.requirement.reactionElements || input.requirement.reactionElements.includes(element) || input.requirement.reactionElements.includes(counterpart)) &&
          (!input.requirement.counterpartElements || input.requirement.counterpartElements.includes(counterpart)) &&
          canPrepareReaction(element, counterpart, family)))
      if (counterpart) recordProvider(reads, counterpart)
      return counterpart !== undefined
    })
    return eligible ? [withCapabilityDependencies(provider, reads)] : []
  })
}

/** Element-pair eligibility only: no enemy aura, trigger counts or frame-window simulation is inferred. */
function canPrepareReaction(
  element: NonNullable<CombatCapability["elements"]>[number],
  counterpart: NonNullable<CombatCapability["elements"]>[number],
  family: NonNullable<CombatCapabilityRequirement["reactionFamily"]>
): boolean {
  const swirlable = ["pyro", "hydro", "electro", "cryo"]
  const pair = [element, counterpart].sort().join("+")
  if (family === "electro_charged") return pair === "electro+hydro"
  if (family === "swirl") return element === "anemo" && swirlable.includes(counterpart)
  if (family === "crystallize" || family === "ordinary_crystallize") return element === "geo" && swirlable.includes(counterpart)
  if (family === "bloom" || family === "bloom_family") return pair === "dendro+hydro"
  if (family === "burning") return pair === "dendro+pyro"
  if (family === "superconduct") return pair === "cryo+electro"
  if (element === "anemo" || element === "geo") return swirlable.includes(counterpart)
  return ["cryo+electro", "cryo+hydro", "cryo+pyro", "electro+hydro", "electro+pyro",
    "hydro+pyro", "dendro+hydro", "dendro+pyro", "dendro+electro"].includes(pair)
}
