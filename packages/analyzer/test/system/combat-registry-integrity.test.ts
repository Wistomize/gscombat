import {
  getCharacterCombatDefinition,
  raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario,
  reviewedMultiScalingEvidenceRegistry,
  type CharacterCombatCoverage,
  type CombatActionMetadata,
  type CombatTalentDamageScalingTerm,
  type CombatMetricDefinition,
  type ReviewedMultiScalingEvidenceRecord,
  type ReviewedTalentMultiScalingEvidenceTerm,
  type SingleScalingCombatDamagePart
} from "@gscombat/content"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import {
  assertCombatRegistryIntegrity,
  validateCombatRegistryIntegrity
} from "../../src/audit/registry-integrity.js"
import { resolveDeclaredEventCoefficientMultiplier } from "../../src/evaluators/shared.js"
import { normalizeScenarioEffectSelections } from "../../src/effects/effect-selection.js"
import { resolveTeamState } from "../../src/scenario/team-state.js"
import { resolveActionScenarioParameters } from "../../src/evaluators/scenario-parameters.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

function requireCoverage(characterId: string): CharacterCombatCoverage {
  const coverage = getCharacterCombatDefinition(characterId)
  if (!coverage) throw new Error(`Expected ${characterId} to be present in the combat registry`)
  return coverage
}

function requireAction(coverage: CharacterCombatCoverage): CombatActionMetadata {
  const action = coverage.actions[0]
  if (!action) throw new Error(`Expected ${coverage.characterId} to declare one combat action`)
  return action
}

function requireTalentEvidenceTerm(
  term: ReviewedMultiScalingEvidenceRecord["terms"][number] | undefined
): ReviewedTalentMultiScalingEvidenceTerm {
  if (!term || term.fixedCoefficient !== undefined) throw new Error("Expected a reviewed talent scaling term")
  return term
}

function createCoverage(
  characterId: string,
  actions: readonly CombatActionMetadata[],
  metrics: readonly CombatMetricDefinition[] = []
): CharacterCombatCoverage {
  return {
    actions,
    characterId,
    detail: "Integrity-test declaration",
    label: characterId,
    metrics,
    status: "draft"
  }
}

function createAnemoTravelerAction(
  overrides: Partial<CombatActionMetadata> = {}
): CombatActionMetadata {
  return {
    characterId: "Traveler",
    damageKind: "direct",
    damageParts: [{ coefficientParameterId: "gender-specific-normal-hit", id: "gender-specific-normal-hit" }],
    element: "anemo",
    evaluator: "declared_direct",
    id: "test.traveler.anemo.gender-specific-normal",
    kind: "damage",
    parameterReferences: [
      {
        groupId: "auto",
        id: "gender-specific-normal-hit",
        parameterIndex: 6,
        source: "talent",
        talentSlot: "normal"
      }
    ],
    scalingStat: "attack",
    status: "verified",
    talentSlot: "normal",
    travelerElement: "anemo",
    ...overrides
  }
}

describe("combat registry integrity", () => {
  it("audits fixed skill cooldown refunds and known-other-foreground capability declarations", () => {
    const capability = requireCoverage("Traveler").capabilities!.find(entry =>
      entry.skillCast?.cooldownReductionSeconds === 4.5)!
    const audit = (replacement: typeof capability) => validateCombatRegistryIntegrity({ gameData, registry: [
      { ...createCoverage("Traveler", [createAnemoTravelerAction()]), capabilities: [replacement] }
    ] }).issues
    expect(audit(capability)).toEqual([])
    for (const seconds of [0, 3, 4.5]) {
      expect(audit({ ...capability, skillCast: { ...capability.skillCast!, cooldownReductionSeconds: seconds } }))
        .toEqual([])
    }
    expect(audit({ ...capability, skillCast: { ...capability.skillCast!, cooldownReductionUses: 1 } })).toEqual([])
    const invalid = [
      ...[-1, NaN, Infinity].map(seconds => ({ ...capability,
        skillCast: { ...capability.skillCast!, cooldownReductionSeconds: seconds } })),
      ...[0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map(uses => ({ ...capability,
        skillCast: { ...capability.skillCast!, cooldownReductionUses: uses } })),
      { ...capability, skillCast: { ...capability.skillCast!, cooldownReductionSeconds: 0, cooldownReductionUses: 1 } },
      { ...capability, skillCast: { cooldownParameterIndex: capability.skillCast!.cooldownParameterIndex, cooldownReductionUses: 1 } },
      { ...capability, kind: "healing" as const },
      { ...capability, onFieldSourceRelation: "source" as "not_source" }
    ]
    for (const replacement of invalid) expect(audit(replacement)).toContainEqual(
      expect.objectContaining({ code: "invalid-capability-preparation" }))
  })

  it("audits effective manual parameter gates and self-owned EM lookups without widening allowed targets", () => {
    const coverage = requireCoverage("Nefer")
    const action = coverage.actions.find(candidate => candidate.id.endsWith("phantom_performance.second_hit"))!
    const parameter = action.scenarioParameters![0]!
    const effect = coverage.actionEffects!.find(candidate => candidate.value.kind === "action_parameter_lookup")!
    if (effect.target !== "elementalMastery") throw new Error("Expected Nefer's source-owned mastery lookup")
    const valid = { ...createCoverage("Nefer", [action]), actionEffects: [effect] }
    expect(validateCombatRegistryIntegrity({ gameData, registry: [valid] }).issues).toEqual([])
    expect(() => resolveActionScenarioParameters(action, undefined, 0)).toThrow(/actual party context/)
    const invalidParameters = [
      { ...parameter, effectiveWhen: { minimumSourceAscension: 7 } },
      { ...parameter, effectiveWhen: { minimumMoonsignLevel: "invalid" as "ascendant_gleam" } },
      { ...parameter, effectiveWhen: { condition: { kind: "arbitrary_condition" as "hexerei_secret_rite" } } },
      { ...parameter, effectiveWhen: { condition: { kind: "hexerei_secret_rite" as const, minimum: 1 } } },
      { ...parameter, minimumValue: 1, allowedValues: [1, 2, 3, 4, 5] }
    ]
    for (const invalid of invalidParameters) {
      const altered = { ...action, scenarioParameters: [invalid] }
      expect(validateCombatRegistryIntegrity({ gameData, registry: [
        { ...valid, actions: [altered] }
      ] }).issues).toContainEqual(expect.objectContaining({ code: "invalid-action-scenario-parameter" }))
      expect(() => resolveActionScenarioParameters(altered, undefined, 0)).toThrow()
    }
    expect(validateCombatRegistryIntegrity({ gameData, registry: [
      { ...valid, actionEffects: [{ ...effect, target: "attackPercent" }] }
    ] }).issues).toContainEqual(expect.objectContaining({ code: "invalid-action-parameter-lookup" }))
  })

  it("audits source-owned event forms and bounded final-attack coefficient bonuses", () => {
    const coverage = requireCoverage("Durin")
    const action = coverage.actions.find(candidate => candidate.id === "durin.burst.white_flame_dragon.single_hit")!
    const event = action.timeline!.damageEvents[0]!
    if (event.damagePartId === undefined) throw new Error("Expected a direct dragon event")
    const makeCoverage = (replacement: typeof event, actionEffects = coverage.actionEffects ?? []) => ({
      ...createCoverage("Durin", [{ ...action, timeline: { duration: 1, damageEvents: [replacement] } }]), actionEffects
    })
    expect(validateCombatRegistryIntegrity({ gameData, registry: [makeCoverage(event)] }).issues).toEqual([])
    for (const ids of [[], ["missing.form"], ["durin.burst.form.white_flame_dragon", "durin.burst.form.white_flame_dragon"]]) {
      expect(validateCombatRegistryIntegrity({ gameData, registry: [makeCoverage({ ...event, requiredActiveEffectIds: ids })] }).issues)
        .toContainEqual(expect.objectContaining({ code: "invalid-damage-event-form" }))
    }
    for (const coefficientMultiplier of [
      { kind: "source_final_attack_bonus" as const, bonusPerAttack: -1, maximumBonus: 0.75 },
      { kind: "source_final_attack_bonus" as const, bonusPerAttack: 0.0003, maximumBonus: Infinity },
      { kind: "source_final_attack_bonus" as const, bonusPerAttack: 0.0003, maximumBonus: 0.75, minimumSourceAscension: 7 }
    ]) {
      const invalid = { ...event, coefficientMultiplier }
      expect(validateCombatRegistryIntegrity({ gameData, registry: [makeCoverage(invalid)] }).issues)
        .toContainEqual(expect.objectContaining({ code: "invalid-damage-scaling-term" }))
      expect(() => resolveDeclaredEventCoefficientMultiplier(invalid, action,
        { ...raidenNationalBuiltinBuild, characterId: "Durin" }, gameData, new Map(), action.id)).toThrow(/invalid final-attack/)
    }
  })

  it("audits finite read-only preparation, team levels and discard-only legacy selections together", () => {
    const source = requireCoverage("Skirk")
    const action = source.actions.find((entry) => entry.preparedParameters?.some((parameter) => parameter.kind === "qualified_provider_count"))
    const count = action?.preparedParameters?.find((parameter) => parameter.kind === "qualified_provider_count")
    const gated = action?.preparedParameters?.find((parameter) => parameter.kind === "gated")
    const bonus = source.teamTalentLevelBonuses?.[0]
    const legacyId = action?.legacyAutomaticEffectIds?.[0]
    if (!action || !count || !gated || !bonus || !legacyId) throw new Error("Missing maintained preparation fixture")
    const lookup = {
      activation: "automatic" as const, id: "system.provider-count.attack", label: "同源能力人数查表",
      source: { kind: "character" as const, characterId: source.characterId }, target: "attackPercent" as const,
      value: { kind: "qualified_provider_count_lookup" as const, selector: count.selector, values: [0, 0.1, 0.2, 0.4] }
    }
    const fixture: CharacterCombatCoverage = {
      ...createCoverage(source.characterId, [action]), actionEffects: [lookup], teamTalentLevelBonuses: [bonus]
    }
    expect(validateCombatRegistryIntegrity({ gameData, registry: [fixture] }).issues).toEqual([])
    const withAction = (overrides: Partial<CombatActionMetadata>): CharacterCombatCoverage =>
      ({ ...fixture, actions: [{ ...action, ...overrides }] })
    const invalidDeclarations: readonly [CharacterCombatCoverage, string][] = [
      [withAction({ preparedParameters: [...action.preparedParameters!, count] }), "duplicate-action-scenario-parameter-id"],
      [withAction({ scenarioParameters: [{ id: count.id, label: "玩家冲突", defaultValue: 0, minimumValue: 0, maximumValue: 3 }] }),
        "duplicate-action-scenario-parameter-id"],
      [withAction({ preparedParameters: [{ ...count, minimumSourceConstellation: 7 }, gated] }), "invalid-action-prepared-parameter"],
      [withAction({ preparedParameters: [count, { ...gated,
        cases: [{ minimumSourceAscension: 4, maximumSourceAscension: 1, value: 3 }] }] }), "invalid-action-prepared-parameter"],
      [withAction({ preparedParameters: [count, { ...gated, defaultValue: Number.POSITIVE_INFINITY }] }),
        "invalid-action-prepared-parameter"],
      [{ ...fixture, actionEffects: [{ ...lookup, value: { ...lookup.value, values: [0] } }] },
        "invalid-qualified-provider-count-lookup"],
      [{ ...fixture, actionEffects: [{ ...lookup, value: { ...lookup.value, values: [0, 0.1, Number.NaN, 0.4] } }] },
        "invalid-qualified-provider-count-lookup"],
      [{ ...fixture, actionEffects: [{ ...lookup, value: { ...lookup.value,
        selector: { ...count.selector, nativeElements: ["hydro", "hydro"] } } }] }, "invalid-qualified-provider-count-lookup"],
      [{ ...fixture, teamTalentLevelBonuses: [bonus, bonus] }, "duplicate-team-talent-level-bonus-id"],
      [{ ...fixture, teamTalentLevelBonuses: [{ ...bonus, talentSlot: "passive" as typeof bonus.talentSlot }] },
        "invalid-team-talent-level-bonus"],
      [{ ...fixture, teamTalentLevelBonuses: [{ ...bonus, value: 1.5 }] }, "invalid-team-talent-level-bonus"],
      [{ ...fixture, teamTalentLevelBonuses: [{ ...bonus, recipientSourceRelation: "other" as "source" }] },
        "invalid-team-talent-level-bonus"],
      [{ ...fixture, teamTalentLevelBonuses: [{ ...bonus, source: { ...bonus.source, minimumSourceConstellation: 7 } }] },
        "invalid-team-talent-level-bonus"],
      [withAction({ legacyAutomaticEffectIds: [legacyId, legacyId] }), "invalid-legacy-automatic-effect-id"],
      [withAction({ legacyAutomaticEffectIds: [lookup.id] }), "invalid-legacy-automatic-effect-id"]
    ]
    for (const [invalid, code] of invalidDeclarations) {
      expect(validateCombatRegistryIntegrity({ gameData, registry: [invalid] }).issues.map((issue) => issue.code)).toContain(code)
    }

    const scenario = { ...raidenNationalBuiltinScenario, conditions: {
      ...raidenNationalBuiltinScenario.conditions, activeEffectIds: [legacyId],
      activeEffectSourceBuildIds: { [legacyId]: raidenNationalBuiltinScenario.primary.buildId }
    } }
    const team = resolveTeamState(scenario.primary, scenario.teammates, gameData)
    const normalized = normalizeScenarioEffectSelections(scenario, gameData, team)
    expect(normalized.conditions.activeEffectIds).not.toContain(legacyId)
    expect(normalized.conditions.activeEffectSourceBuildIds?.[legacyId]).toBeUndefined()
    expect(scenario.conditions.activeEffectIds).toEqual([legacyId])
    expect(scenario.conditions.activeEffectSourceBuildIds[legacyId]).toBe(scenario.primary.buildId)
    expect(() => normalizeScenarioEffectSelections({ ...scenario, conditions: {
      ...scenario.conditions, activeEffectIds: ["system.unknown-not-a-legacy-effect"]
    } }, gameData, team)).toThrow(/not registered/)
  })

  it("allows pure participant reactions without dummy damage parts but rejects an empty direct action", () => {
    const coverage = requireCoverage("YumemizukiMizuki")
    const reaction = coverage.actions.find((action) => action.id.endsWith("single_stellar_swirl"))!
    expect(validateCombatRegistryIntegrity({ gameData, registry: [createCoverage(coverage.characterId, [reaction])] }).issues).toEqual([])
    const { timeline: _, ...emptyAction } = reaction
    expect(validateCombatRegistryIntegrity({ gameData, registry: [createCoverage(coverage.characterId, [emptyAction])] }).issues)
      .toContainEqual(expect.objectContaining({ code: "missing-declared-direct-damage-parts" }))
    const vortex = coverage.actions.find((action) => action.id.endsWith("single_stellar_swirl_vortex"))!
    for (const scenarioParameters of [[], [{ ...vortex.scenarioParameters![0]!, maximumValue: 7 }]]) {
      const invalid = { ...vortex, scenarioParameters }
      expect(validateCombatRegistryIntegrity({ gameData, registry: [createCoverage(coverage.characterId, [invalid])] }).issues)
        .toContainEqual(expect.objectContaining({ code: "invalid-stellar-swirl-reaction-event" }))
    }
  })
  it.each([
    ["negative", "倍率", -1],
    ["zero", "倍率", 0],
    ["NaN", "倍率", Number.NaN],
    ["infinite", "倍率", Number.POSITIVE_INFINITY],
    ["empty label", " ", 2]
  ])("rejects invalid support whole-result multipliers: %s", (_name, label, value) => {
    for (const characterId of ["Diona", "YumemizukiMizuki"]) {
      const coverage = requireCoverage(characterId)
      const metric = coverage.metrics?.find((entry) => characterId === "Diona"
        ? entry.kind === "scalar" && entry.semantic === "shield"
        : entry.kind === "healing")
      if (!metric || (metric.kind !== "scalar" && metric.kind !== "healing")) throw new Error("Missing support fixture")
      const invalid: CombatMetricDefinition = metric.kind === "healing"
        ? { ...metric, selfRecipientMultiplier: { label, value } }
        : { ...metric, shieldAbsorptionMultipliers: [{ label, value, minimumSourceConstellation: 2 }] }
      const report = validateCombatRegistryIntegrity({ gameData, registry: [{ ...coverage, metrics: [invalid] }] })
      expect(report.issues).toContainEqual(expect.objectContaining({
        metricId: metric.id,
        code: metric.kind === "healing" ? "invalid-healing-metric-extension" : "invalid-scalar-metric-scope"
      }))
    }
  })

  it("rejects shield multiplier gates outside integer C1-C6 and non-shield scope", () => {
    const coverage = requireCoverage("Diona")
    const metric = coverage.metrics?.find((entry) => entry.kind === "scalar" && entry.semantic === "shield")
    if (!metric || metric.kind !== "scalar") throw new Error("Missing shield fixture")
    const invalidMetrics: CombatMetricDefinition[] = [
      ...[0, 7, 2.5, Number.NaN].map((minimumSourceConstellation) => ({
        ...metric, shieldAbsorptionMultipliers: [{ label: "整盾倍率", value: 1.15, minimumSourceConstellation }]
      })),
      { ...metric, semantic: "damage_bonus", shieldAbsorptionMultipliers: [{ label: "错乘区", value: 1.15, minimumSourceConstellation: 2 }] }
    ]
    for (const invalid of invalidMetrics) {
      const report = validateCombatRegistryIntegrity({ gameData, registry: [{ ...coverage, metrics: [invalid] }] })
      expect(report.issues).toContainEqual(expect.objectContaining({ metricId: metric.id, code: "invalid-scalar-metric-scope" }))
    }
  })

  it("rejects conflicting formula routing but accepts direct timelines with special-reaction events", () => {
    const coverage = requireCoverage("Ineffa")
    const normal = coverage.actions.find((action) => action.id === "ineffa.normal.auto.first_hit")!
    const invalid = { ...normal, damageKind: "special_reaction" as const }
    const report = validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("Ineffa", [invalid])] })
    expect(report.issues.map((issue) => issue.code)).toContain("conflicting-damage-formula-routing")
    const mixed = coverage.actions.find((action) => action.id.includes("a_dawning_morn_for_you"))!
    expect(validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("Ineffa", [mixed])] }).issues).toEqual([])
  })

  it("rejects invalid or duplicate character-owned talent-level constellation mappings", () => {
    const huTao = requireCoverage("HuTao")
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        {
          // Isolate invalid level mappings; do not attach real clauses owning a different mapping.
          ...createCoverage("HuTao", huTao.actions, huTao.metrics),
          talentLevelConstellationBonuses: [
            { minimumSourceConstellation: 7, talentSlot: "skill", value: 3 },
            { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
            { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }
          ]
        }
      ]
    })

    expect(report.issues.map((issue) => issue.code)).toEqual([
      "invalid-character-talent-level-constellation-bonus",
      "duplicate-character-talent-level-constellation-bonus"
    ])
  })

  it("publishes reviewed Dehya multi-scaling evidence against the pinned source", () => {
    const evidence = reviewedMultiScalingEvidenceRegistry.records.find(
      (record) => record.actionId === "dehya.burst.flame_manes_fist"
    )

    expect(evidence).toMatchObject({
      actionId: "dehya.burst.flame_manes_fist",
      damagePartId: "flame-manes-fist",
      source: {
        sourcePath: "libs/gi/sheets/src/Characters/Dehya/index.tsx",
        upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073"
      },
      terms: [
        {
          coefficientParameterId: "flame-manes-fist-attack",
          groupId: "burst",
          parameterIndex: 0,
          snapshotChecks: [
            { expectedCoefficient: 0.987, talentLevel: 1 },
            { expectedCoefficient: 1.7766, talentLevel: 10 }
          ],
          stat: "attack",
          symbol: "fistDmgAtk",
          talentSlot: "burst"
        },
        {
          coefficientParameterId: "flame-manes-fist-hp",
          groupId: "burst",
          parameterIndex: 1,
          snapshotChecks: [
            { expectedCoefficient: 0.01692, talentLevel: 1 },
            { expectedCoefficient: 0.030456, talentLevel: 10 }
          ],
          stat: "hp",
          symbol: "fistDmgHp",
          talentSlot: "burst"
        }
      ]
    })
  })

  it("publishes reviewed Nefer multi-scaling evidence against the pinned source", () => {
    const evidence = reviewedMultiScalingEvidenceRegistry.records.find(
      (record) => record.actionId === "nefer.skill.senet_strategy.dance_of_a_thousand_nights.initial_hit"
    )

    expect(evidence).toMatchObject({
      actionId: "nefer.skill.senet_strategy.dance_of_a_thousand_nights.initial_hit",
      damagePartId: "dance-of-a-thousand-nights-initial-hit",
      source: {
        sourcePath: "libs/gi/sheets/src/Characters/Nefer/index.tsx",
        upstreamCommit: "21c98eb60355160274a8c4cecfc5671e2151a073",
        upstreamRepository: "https://github.com/frzyc/genshin-optimizer"
      },
      terms: [
        {
          coefficientParameterId: "dance-of-a-thousand-nights-attack",
          explanation: expect.stringContaining("skillDmgAtk"),
          groupId: "skill",
          parameterIndex: 0,
          snapshotChecks: [
            { expectedCoefficient: 0.76384, talentLevel: 1 },
            { expectedCoefficient: 1.374912, talentLevel: 10 }
          ],
          stat: "attack",
          symbol: "skillDmgAtk",
          talentSlot: "skill"
        },
        {
          coefficientParameterId: "dance-of-a-thousand-nights-elemental-mastery",
          explanation: expect.stringContaining("skillDmgEleMas"),
          groupId: "skill",
          parameterIndex: 1,
          snapshotChecks: [
            { expectedCoefficient: 1.52768, talentLevel: 1 },
            { expectedCoefficient: 2.749824, talentLevel: 10 }
          ],
          stat: "elementalMastery",
          symbol: "skillDmgEleMas",
          talentSlot: "skill"
        }
      ]
    })
  })

  it("requires reviewed evidence for every verified multi-scaling damage part", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Dehya", [action])],
      reviewedMultiScalingEvidence: []
    })

    expect(report.issues.map((issue) => issue.code)).toEqual(["missing-reviewed-multi-scaling-evidence"])
  })

  it("requires reviewed evidence to match every verified multi-scaling term pair exactly", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const evidence = reviewedMultiScalingEvidenceRegistry.records.find(
      (record) => record.actionId === action.id && record.damagePartId === "flame-manes-fist"
    )
    if (!evidence) throw new Error("Expected reviewed evidence for Dehya's Flame-Mane's Fist")
    const firstTerm = requireTalentEvidenceTerm(evidence.terms[0])
    const secondTerm = requireTalentEvidenceTerm(evidence.terms[1])

    const mismatchedEvidenceSets: readonly (readonly ReviewedMultiScalingEvidenceRecord[])[] = [
      [
        {
          ...evidence,
          terms: [firstTerm, { ...secondTerm, stat: "defense" }]
        }
      ],
      [
        {
          ...evidence,
          terms: [{ ...firstTerm, coefficientParameterId: "wrong-parameter-id" }, secondTerm]
        }
      ],
      [
        {
          ...evidence,
          terms: [firstTerm]
        } as unknown as ReviewedMultiScalingEvidenceRecord
      ],
      [
        {
          ...evidence,
          terms: [firstTerm, secondTerm, secondTerm]
        }
      ]
    ]

    for (const reviewedMultiScalingEvidence of mismatchedEvidenceSets) {
      const report = validateCombatRegistryIntegrity({
        gameData,
        registry: [createCoverage("Dehya", [action])],
        reviewedMultiScalingEvidence
      })

      expect(report.issues.map((issue) => issue.code)).toEqual(["reviewed-multi-scaling-evidence-term-mismatch"])
    }
  })

  it("requires every reviewed multi-scaling source path and snapshot check to match its action term", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const evidence = reviewedMultiScalingEvidenceRegistry.records.find(
      (record) => record.actionId === action.id && record.damagePartId === "flame-manes-fist"
    )
    if (!evidence) throw new Error("Expected reviewed evidence for Dehya's Flame-Mane's Fist")
    const firstTerm = requireTalentEvidenceTerm(evidence.terms[0])
    const secondTerm = requireTalentEvidenceTerm(evidence.terms[1])
    const secondSnapshotCheck = firstTerm.snapshotChecks[1]
    if (!secondSnapshotCheck) {
      throw new Error("Expected two reviewed terms and snapshots for Dehya's Flame-Mane's Fist")
    }

    const mismatchedEvidenceSets: readonly (readonly ReviewedMultiScalingEvidenceRecord[])[] = [
      [
        {
          ...evidence,
          terms: [{ ...firstTerm, groupId: "skill" }, secondTerm]
        }
      ],
      [
        {
          ...evidence,
          terms: [{ ...firstTerm, parameterIndex: 999 }, secondTerm]
        }
      ],
      [
        {
          ...evidence,
          terms: [{ ...firstTerm, talentSlot: "skill" }, secondTerm]
        }
      ],
      [
        {
          ...evidence,
          terms: [
            {
              ...firstTerm,
              snapshotChecks: [
                { ...firstTerm.snapshotChecks[0], expectedCoefficient: 0 },
                secondSnapshotCheck
              ] as const
            },
            secondTerm
          ]
        }
      ]
    ]

    for (const reviewedMultiScalingEvidence of mismatchedEvidenceSets) {
      const report = validateCombatRegistryIntegrity({
        gameData,
        registry: [createCoverage("Dehya", [action])],
        reviewedMultiScalingEvidence
      })

      expect(report.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            actionId: "dehya.burst.flame_manes_fist",
            code: "reviewed-multi-scaling-evidence-source-mismatch",
            damagePartId: "flame-manes-fist"
          })
        ])
      )
    }
  })

  it("proves every current declared talent parameter exists in the pinned snapshot", () => {
    const report = validateCombatRegistryIntegrity({ gameData })

    expect(report).toEqual({ isValid: true, issues: [] })
    expect(() => assertCombatRegistryIntegrity({ gameData })).not.toThrow()
  }, 20_000)

  it("rejects invalid ordinary transformative-reaction CRIT effect declarations", () => {
    const kuki = requireCoverage("KukiShinobu")
    const action = kuki.actions.find(
      (entry) => entry.id === "kuki_shinobu.skill.sanctifying_ring.grass_ring.single_hyperbloom"
    )
    if (!action) throw new Error("Expected Kuki Shinobu's Hyperbloom action")
    const validSource = { characterId: "KukiShinobu", kind: "character" as const, minimumSourceConstellation: 6 }
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        {
          ...createCoverage("KukiShinobu", [action]),
          actionEffects: [
            {
              activation: "maximum_reachable",
              id: "test.transformative-crit.missing-reaction-filter",
              label: "Missing reaction filter",
              source: validSource,
              target: "transformativeReactionCritRate",
              value: { kind: "fixed", value: 0.2 }
            },
            {
              activation: "maximum_reachable",
              id: "test.transformative-crit.additive-reaction-filter",
              label: "Wrong reaction family",
              source: validSource,
              target: "transformativeReactionCritDamage",
              targetFilter: { reactionKinds: ["aggravate"] },
              value: { kind: "fixed", value: 1 }
            },
            {
              activation: "maximum_reachable",
              id: "test.transformative-crit.negative-value",
              label: "Negative value",
              source: validSource,
              target: "transformativeReactionCritRate",
              targetFilter: { reactionKinds: ["hyperbloom"] },
              value: { kind: "fixed", value: -0.1 }
            },
            {
              activation: "maximum_reachable",
              id: "test.transformative-crit.weapon-source",
              label: "Wrong source",
              source: { kind: "weapon", weaponId: "FavoniusSword" },
              target: "transformativeReactionCritDamage",
              targetFilter: { reactionKinds: ["hyperbloom"] },
              value: { kind: "fixed", value: 1 }
            }
          ]
        }
      ]
    })

    expect(report.issues.filter((issue) => issue.code === "invalid-transformative-reaction-crit-effect"))
      .toHaveLength(4)
  })

  it("rejects action-final Crit triggers without one stable declared-direct parent event", () => {
    const yanfei = requireCoverage("Yanfei")
    const action = yanfei.actions.find(
      (entry) => entry.id === "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize"
    )
    const effect = yanfei.actionEffects?.find(
      (entry) => entry.id === "yanfei.passive.blazing_eye.three_scarlet_seals.crit_triggered_charged_attack"
    )
    if (!action || !effect || effect.target !== "additionalDamageEvent") {
      throw new Error("Expected Yanfei's three-seal charged action and Blazing Eye effect")
    }

    const missingEventReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [{
        ...createCoverage("Yanfei", [action]),
        actionEffects: [{
          ...effect,
          id: "test.yanfei.blazing-eye.missing-parent-event",
          targetFilter: { ...effect.targetFilter, actionIds: [action.id] },
          value: {
            ...effect.value,
            expectedTriggerProbability: { kind: "action_final_crit_rate", triggeringEventId: "missing-event" }
          }
        }]
      }]
    })
    const unsupportedEvaluatorReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [{
        ...createCoverage("Yanfei", [{ ...action, evaluator: "declared_special_reaction" }]),
        actionEffects: [{
          ...effect,
          id: "test.yanfei.blazing-eye.unsupported-parent-evaluator",
          targetFilter: { ...effect.targetFilter, actionIds: [action.id] }
        }]
      }]
    })

    expect(missingEventReport.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "invalid-additional-damage-event-trigger-probability" })
    ]))
    expect(unsupportedEvaluatorReport.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "invalid-additional-damage-event-trigger-probability" })
    ]))
  })

  it("rejects special, grouped, and dynamic action-final Crit parent events", () => {
    const yanfei = requireCoverage("Yanfei")
    const action = yanfei.actions.find(
      (entry) => entry.id === "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize"
    )
    const effect = yanfei.actionEffects?.find(
      (entry) => entry.id === "yanfei.passive.blazing_eye.three_scarlet_seals.crit_triggered_charged_attack"
    )
    const damagePartId = action?.damageParts?.[0]?.id
    if (!action || !effect || effect.target !== "additionalDamageEvent" || !damagePartId) {
      throw new Error("Expected Yanfei's three-seal charged action, damage part, and Blazing Eye effect")
    }
    const baseEvent = { at: 0, damagePartId, id: damagePartId, snapshot: "hit" as const }
    const invalidParents: readonly { action: CombatActionMetadata; label: string }[] = [
      {
        action: {
          ...action,
          timeline: {
            damageEvents: [{ ...baseEvent, specialReaction: { kind: "lunar_bloom" as const } }],
            duration: 1
          }
        },
        label: "special-reaction parent"
      },
      {
        action: {
          ...action,
          timeline: { damageEvents: [{ ...baseEvent, hitCount: 2 }], duration: 1 }
        },
        label: "grouped multi-hit parent"
      },
      {
        action: {
          ...action,
          scenarioParameters: [{
            allowedValues: [1, 2],
            defaultValue: 1,
            id: "test-parent-hit-count",
            label: "Test parent hit count",
            maximumValue: 2,
            minimumValue: 1
          }],
          timeline: {
            damageEvents: [{
              ...baseEvent,
              hitCount: { kind: "scenario_parameter", parameterId: "test-parent-hit-count" }
            }],
            duration: 1
          }
        },
        label: "dynamic hit-count parent"
      },
      {
        action: {
          ...action,
          timeline: {
            damageEvents: [{ ...baseEvent, expectedTriggerProbability: 0.5 }],
            duration: 1
          }
        },
        label: "non-guaranteed parent"
      }
    ]

    for (const invalidParent of invalidParents) {
      const report = validateCombatRegistryIntegrity({
        gameData,
        registry: [{
          ...createCoverage("Yanfei", [invalidParent.action]),
          actionEffects: [{
            ...effect,
            id: `test.yanfei.blazing-eye.${invalidParent.label.replaceAll(" ", "-")}`,
            targetFilter: { ...effect.targetFilter, actionIds: [action.id] }
          }]
        }]
      })

      expect(report.issues, invalidParent.label).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "invalid-additional-damage-event-trigger-probability" })
      ]))
    }
  })

  it("rejects intrinsic effects without a declared source or complete bounded-state lookup", () => {
    const xiao = requireCoverage("Xiao")
    const action = xiao.actions.find((entry) => entry.id === "xiao.burst.bane_of_all_evil.high_plunge")
    const a1Effect = action?.intrinsicEffects?.find(
      (effect) => effect.kind === "flat" && effect.coefficientParameterId === "a1-bane-damage-bonus-per-stage"
    )
    if (!action || !a1Effect || !a1Effect.scenarioParameterMultiplier) {
      throw new Error("Expected Xiao's selected action to declare its bounded A1 effect")
    }
    const invalidSource = {
      ...action,
      id: "test.xiao.intrinsic-effect.missing-source",
      intrinsicEffects: [{ ...a1Effect, coefficientParameterId: "missing-intrinsic-source" }]
    }
    const invalidLookup = {
      ...action,
      id: "test.xiao.intrinsic-effect.incomplete-lookup",
      intrinsicEffects: [
        {
          ...a1Effect,
          scenarioParameterMultiplier: {
            ...a1Effect.scenarioParameterMultiplier,
            values: [{ multiplier: 1, parameterValue: 0 }]
          }
        }
      ]
    }
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Xiao", [invalidSource, invalidLookup])]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "test.xiao.intrinsic-effect.missing-source",
          code: "invalid-action-intrinsic-effect",
          parameterId: "missing-intrinsic-source"
        }),
        expect.objectContaining({
          actionId: "test.xiao.intrinsic-effect.incomplete-lookup",
          code: "invalid-action-intrinsic-effect",
          parameterId: "a1-bane-extra-stage-count"
        })
      ])
    )
  })

  it("rejects conflicting static caps and invalid affine intrinsic-effect multipliers", () => {
    const traveler = requireCoverage("Traveler")
    const travelerAction = traveler.actions.find((entry) => entry.id === "traveler.dendro.skill.razorgrass_blade")
    const travelerEffect = travelerAction?.intrinsicEffects?.[0]
    const mavuika = requireCoverage("Mavuika")
    const mavuikaAction = mavuika.actions.find(
      (entry) => entry.id === "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize"
    )
    const mavuikaEffect = mavuikaAction?.intrinsicEffects?.[0]
    if (
      !travelerAction ||
      !travelerEffect ||
      travelerEffect.kind !== "source_stat" ||
      !mavuikaAction ||
      !mavuikaEffect ||
      mavuikaEffect.kind !== "flat" ||
      !mavuikaEffect.scenarioParameterMultiplier ||
      "values" in mavuikaEffect.scenarioParameterMultiplier
    ) {
      throw new Error("Expected Traveler and Mavuika to declare the reviewed intrinsic effects")
    }
    const invalidStaticCap = {
      ...travelerAction,
      id: "test.traveler.intrinsic-effect.invalid-static-cap",
      intrinsicEffects: [{ ...travelerEffect, maximumValue: -0.01 }]
    }
    const conflictingCaps = {
      ...travelerAction,
      id: "test.traveler.intrinsic-effect.conflicting-caps",
      intrinsicEffects: [
        { ...travelerEffect, maximumValue: 0.15, maximumValueParameterId: travelerEffect.coefficientParameterId }
      ]
    }
    const invalidLinearMultiplier = {
      ...mavuikaAction,
      id: "test.mavuika.intrinsic-effect.invalid-linear-multiplier",
      intrinsicEffects: [
        {
          ...mavuikaEffect,
          scenarioParameterMultiplier: {
            ...mavuikaEffect.scenarioParameterMultiplier,
            perParameterValue: -1
          }
        }
      ]
    }
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Traveler", [invalidStaticCap, conflictingCaps]),
        createCoverage("Mavuika", [invalidLinearMultiplier])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "test.traveler.intrinsic-effect.invalid-static-cap",
          code: "invalid-action-intrinsic-effect"
        }),
        expect.objectContaining({
          actionId: "test.traveler.intrinsic-effect.conflicting-caps",
          code: "invalid-action-intrinsic-effect"
        }),
        expect.objectContaining({
          actionId: "test.mavuika.intrinsic-effect.invalid-linear-multiplier",
          code: "invalid-action-intrinsic-effect"
        })
      ])
    )
  })

  it("limits capped stat-to-Attack conversions to valid actions and validates both source ratios", () => {
    const huTao = requireCoverage("HuTao")
    const action = huTao.actions.find(
      (entry) => entry.id === "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize"
    )
    const conversion = action?.cappedStatToAttackConversion
    if (!action || !conversion) {
      throw new Error("Expected Hu Tao's Paramita Papilio action to declare a capped conversion")
    }

    expect(validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("HuTao", [action])] })).toEqual({
      isValid: true,
      issues: []
    })

    const invalidPlacementReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("HuTao", [
          { ...action, id: "test.hu-tao.capped-conversion.draft", status: "draft" },
          { ...action, id: "test.hu-tao.capped-conversion.non-attack", scalingStat: "hp" }
        ])
      ]
    })
    expect(invalidPlacementReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "test.hu-tao.capped-conversion.draft",
          code: "invalid-action-capped-stat-to-attack-conversion"
        }),
        expect.objectContaining({
          actionId: "test.hu-tao.capped-conversion.non-attack",
          code: "invalid-action-capped-stat-to-attack-conversion"
        })
      ])
    )

    const missingReferencesReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("HuTao", [
          {
            ...action,
            cappedStatToAttackConversion: {
              ...conversion,
              capRatioParameterId: "missing-cap-ratio",
              ratioParameterId: "missing-ratio"
            }
          }
        ])
      ]
    })
    expect(missingReferencesReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-action-capped-stat-to-attack-conversion",
          parameterId: "missing-ratio"
        }),
        expect.objectContaining({
          code: "invalid-action-capped-stat-to-attack-conversion",
          parameterId: "missing-cap-ratio"
        })
      ])
    )

    const snapshotDriftReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("HuTao", [
          {
            ...action,
            cappedStatToAttackConversion: {
              ...conversion,
              capRatioSnapshotChecks: [{ expectedCoefficient: 3, talentLevel: 10 }],
              ratioSnapshotChecks: [{ expectedCoefficient: 0.06, talentLevel: 10 }]
            }
          }
        ])
      ]
    })
    expect(snapshotDriftReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actualCoefficient: 0.06256,
          code: "talent-coefficient-snapshot-mismatch",
          damagePartId: "capped-stat-to-attack-conversion-ratio",
          expectedCoefficient: 0.06,
          parameterId: "paramita-papilio-attack-increase",
          talentLevel: 10
        }),
        expect.objectContaining({
          actualCoefficient: 4,
          code: "talent-coefficient-snapshot-mismatch",
          damagePartId: "capped-stat-to-attack-conversion-cap-ratio",
          expectedCoefficient: 3,
          parameterId: "paramita-papilio-max-attack-increase",
          talentLevel: 10
        })
      ])
    )
  })

  it("validates Bennett's self-owned healing and attack-buff metric parameters against the pinned snapshot", () => {
    const bennett = requireCoverage("Bennett")

    expect(bennett.metrics).toEqual([
      expect.objectContaining({ id: "bennett.burst.field.heal_tick", kind: "healing", status: "verified" }),
      expect.objectContaining({ id: "bennett.burst.field.attack_buff", kind: "stat_buff", status: "verified" })
    ])
    expect(validateCombatRegistryIntegrity({ gameData, registry: [bennett] })).toEqual({ isValid: true, issues: [] })
  })

  it("rejects duplicate, detached, and snapshot-drifted self metrics", () => {
    const bennett = requireCoverage("Bennett")
    const healingMetric = bennett.metrics?.find((metric) => metric.kind === "healing")
    if (!healingMetric) throw new Error("Expected Bennett healing metric")
    if (!healingMetric.percentageParameter) throw new Error("Expected Bennett talent-derived healing percentage")

    const duplicateReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Bennett", bennett.actions, [healingMetric, { ...healingMetric }])]
    })
    expect(duplicateReport.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "duplicate-metric-id", metricId: healingMetric.id })])
    )

    const detachedReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", bennett.actions, [
          { ...healingMetric, sourceActionId: "bennett.burst.missing_field" }
        ])
      ]
    })
    expect(detachedReport.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "missing-metric-source-action", metricId: healingMetric.id })])
    )

    const driftedReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", bennett.actions, [
          {
            ...healingMetric,
            percentageParameter: {
              ...healingMetric.percentageParameter,
              snapshotChecks: [{ expectedValue: 0.2, talentLevel: 10 }]
            }
          }
        ])
      ]
    })
    expect(driftedReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "metric-parameter-snapshot-mismatch",
          metricId: healingMetric.id,
          parameterId: "healing-percentage"
        })
      ])
    )
  })

  it("rejects malformed targets and recipient requirements before a support metric reaches evaluation", () => {
    const bennett = requireCoverage("Bennett")
    const healingMetric = bennett.metrics?.find((metric) => metric.kind === "healing")
    if (!healingMetric) throw new Error("Expected Bennett healing metric")
    const healthRequirement = healingMetric.recipientRequirements.find(
      (requirement) => requirement.kind === "recipient_hp_fraction"
    )
    if (!healthRequirement) throw new Error("Expected Bennett healing HP requirement")

    const invalidTargetReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", bennett.actions, [{ ...healingMetric, target: "enemy" } as never])
      ]
    })
    const invalidRequirementReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", bennett.actions, [
          {
            ...healingMetric,
            recipientRequirements: [{ ...healthRequirement, threshold: 1.1 }]
          }
        ])
      ]
    })

    expect(invalidTargetReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "invalid-metric-target", metricId: healingMetric.id })
      ])
    )
    expect(invalidRequirementReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "invalid-metric-recipient-requirement", metricId: healingMetric.id })
      ])
    )
  })

  it("rejects contradictory healing ratios and invalid constellation-gated healing extensions", () => {
    const bennett = requireCoverage("Bennett")
    const healingMetric = bennett.metrics?.find((metric) => metric.kind === "healing")
    if (!healingMetric?.percentageParameter) throw new Error("Expected Bennett talent-derived healing percentage")

    const invalidMetrics = [
      {
        ...healingMetric,
        id: "test.healing.invalid-base-ratio",
        ratio: 0.1
      },
      {
        ...healingMetric,
        additionalScalingTerms: [
          {
            label: "Invalid capped C6 healing",
            maximumValue: -1,
            minimumSourceConstellation: 7,
            ratio: 0.1,
            scalingStat: "hp" as const
          }
        ],
        id: "test.healing.invalid-additional-term"
      },
      {
        ...healingMetric,
        id: "test.healing.invalid-recipient-bonus",
        recipientIncomingHealingBonuses: [
          {
            label: "Invalid recipient bonus",
            minimumSourceConstellation: 0,
            recipientRequirement: {
              comparison: "at_most" as const,
              kind: "recipient_hp_fraction" as const,
              label: "Recipient HP at most 50%",
              threshold: 0.5
            },
            value: 0.3
          }
        ]
      }
    ] as unknown as readonly CombatMetricDefinition[]
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Bennett", bennett.actions, invalidMetrics)]
    })

    expect(report.issues.filter((issue) => issue.code === "invalid-healing-metric-extension")).toHaveLength(3)

    const strictRecipientReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Bennett", bennett.actions, [{
        ...healingMetric,
        id: "test.healing.valid-strict-recipient-bonus",
        recipientIncomingHealingBonuses: [{
          label: "Valid strict recipient bonus",
          minimumSourceConstellation: 4,
          recipientRequirement: {
            comparison: "less_than",
            kind: "recipient_hp_fraction",
            label: "Recipient HP below 50%",
            threshold: 0.5
          },
          value: 0.5
        }]
      }])]
    })
    expect(strictRecipientReport.issues.filter((issue) => issue.code === "invalid-healing-metric-extension"))
      .toHaveLength(0)
  })

  it("validates ranked-element healing multipliers and their cumulative constellation ownership", () => {
    const coverage = requireCoverage("Jahoda")
    const metric = coverage.metrics?.find(entry => entry.kind === "healing")
    if (!metric || metric.kind !== "healing") throw new Error("Expected healing fixture")
    const term = metric.sourceHealingMultipliers![1]!
    const invalidTerms = [
      { ...term, value: 0 }, { ...term, value: Number.NaN }, { ...term, label: " " },
      { ...term, minimumSourceConstellation: 7 }, { ...term, minimumSourceAscension: 7 },
      { ...term, condition: { ...term.condition, rank: 0 } },
      { ...term, condition: { ...term.condition, rank: 1.5 } },
      { ...term, condition: { ...term.condition, rank: 5 } },
      { ...term, condition: { ...term.condition, priority: ["hydro", "hydro"] as const } },
      { ...term, condition: { ...term.condition, priority: ["pyro", "electro"] as const } }
    ]
    for (const invalid of invalidTerms) {
      const report = validateCombatRegistryIntegrity({ gameData, registry: [{ ...coverage,
        metrics: [{ ...metric, sourceHealingMultipliers: [metric.sourceHealingMultipliers![0]!, invalid] }] }] })
      expect(report.issues).toContainEqual(expect.objectContaining({ code: "invalid-healing-metric-extension" }))
    }
    const valid = validateCombatRegistryIntegrity({ gameData, registry: [coverage] })
    expect(valid.issues).toEqual([])
  })

  it("rejects duplicate action IDs and actions assigned to a different coverage character", () => {
    const raiden = requireCoverage("RaidenShogun")
    const bennett = requireCoverage("Bennett")
    const raidenAction = requireAction(raiden)
    const bennettAction = requireAction(bennett)
    const registry = [
      createCoverage("RaidenShogun", [{ ...raidenAction, id: "shared.action" }]),
      createCoverage("Bennett", [{ ...bennettAction, id: "shared.action", characterId: "RaidenShogun" }])
    ]
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ actionId: "shared.action", code: "duplicate-action-id" }),
        expect.objectContaining({ actionId: "shared.action", code: "action-character-mismatch" })
      ])
    )
    expect(() => assertCombatRegistryIntegrity({ gameData, registry })).toThrow("[duplicate-action-id]")
  })

  it("rejects talent references that do not exist for their canonical coverage character", () => {
    const raiden = requireCoverage("RaidenShogun")
    const action = requireAction(raiden)
    const registry = [
      createCoverage("RaidenShogun", [
        {
          ...action,
          parameterReferences: [
            {
              groupId: "burst",
              id: "missing-coefficient",
              parameterIndex: 999,
              source: "talent",
              talentSlot: "burst"
            }
          ]
        }
      ])
    ]
    const report = validateCombatRegistryIntegrity({ gameData, registry })

    expect(report.isValid).toBe(false)
    expect(report.issues).toEqual(
      expect.arrayContaining([
        {
          actionId: "raiden.burst.initial_slash",
          characterId: "RaidenShogun",
          code: "missing-talent-parameter",
          message: expect.any(String),
          parameterId: "missing-coefficient"
        }
      ])
    )
  })

  it("requires every verified declared-direct action to map unique damage parts to declared talent references", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const missingPartsReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Xingqiu", [{ ...action, damageParts: [] }])]
    })
    const malformedPartsReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            damageParts: [
              { coefficientParameterId: "first-hit-multiplier", id: "rainscreen-hit" },
              { coefficientParameterId: "not-a-declared-talent-reference", id: "rainscreen-hit" }
            ]
          }
        ])
      ]
    })

    expect(missingPartsReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "xingqiu.skill.fatal_rainscreen",
          code: "missing-declared-direct-damage-parts"
        })
      ])
    )
    expect(malformedPartsReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-damage-part-id", damagePartId: "rainscreen-hit" }),
        expect.objectContaining({
          code: "missing-damage-part-coefficient-reference",
          damagePartId: "rainscreen-hit",
          parameterId: "not-a-declared-talent-reference"
        })
      ])
    )
  })

  it("rejects malformed explicit damage-event timelines before they can silently drop a hit", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            timeline: {
              damageEvents: [
                { at: 0, damagePartId: "first-hit", id: "repeated-event", snapshot: "cast" },
                { at: -0.1, damagePartId: "missing-hit", id: "repeated-event", snapshot: "hit" }
              ],
              duration: 1
            }
          } satisfies CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-damage-event-id" }),
        expect.objectContaining({ code: "invalid-damage-event-time" }),
        expect.objectContaining({ code: "missing-damage-event-part", damagePartId: "missing-hit" }),
        expect.objectContaining({ code: "unmapped-declared-damage-part", damagePartId: "second-hit" })
      ])
    )
  })

  it("rejects an action timeline whose valid events are not ordered by time", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            timeline: {
              damageEvents: [
                { at: 0.5, damagePartId: "first-hit", id: "first-hit", snapshot: "cast" },
                { at: 0.25, damagePartId: "second-hit", id: "second-hit", snapshot: "hit" }
              ],
              duration: 0.7
            }
          } satisfies CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-damage-event-time",
          damageEventId: "second-hit"
        })
      ])
    )
  })

  it("rejects parameterized damage events that reference undeclared action state", () => {
    const navia = requireCoverage("Navia")
    const action = navia.actions.find((candidate) => candidate.id === "navia.skill.ceremonial_crystalshot")
    if (!action?.timeline || !action.scenarioParameters) throw new Error("Expected Navia's parameterized Crystalshot")
    const [firstParameter] = action.scenarioParameters
    const [firstEvent] = action.timeline.damageEvents
    if (!firstParameter || !firstEvent) throw new Error("Expected Navia's declared Crystalshot parameter and event")
    if (firstEvent.damagePartId === undefined) throw new Error("Expected Navia's declared damage-part event")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Navia", [
          {
            ...action,
            scenarioParameters: [firstParameter, { ...firstParameter }],
            timeline: {
              ...action.timeline,
              damageEvents: [
                {
                  ...firstEvent,
                  coefficientMultiplier: {
                    kind: "scenario_parameter_lookup" as const,
                    parameterId: "missing-parameter",
                    values: [{ multiplier: 1, parameterValue: 1 }]
                  },
                  hitCount: { kind: "scenario_parameter", parameterId: "missing-parameter" }
                }
              ]
            }
          } satisfies CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-action-scenario-parameter-id" }),
        expect.objectContaining({ code: "invalid-action-scenario-parameter-reference" })
      ])
    )
  })

  it("validates fixed event coefficients without requiring a player-owned scenario parameter", () => {
    const action = requireAction(requireCoverage("KamisatoAyaka"))
    for (const multiplier of [0, 0.2, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const event = { at: 0, id: "fixed-coefficient", damagePartId: action.damageParts![0]!.id,
        snapshot: "cast" as const, coefficientMultiplier: { kind: "fixed" as const, multiplier } }
      const report = validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("KamisatoAyaka", [{
        ...action, timeline: { duration: 1, damageEvents: [event] }
      }])] })
      const resolve = () => resolveDeclaredEventCoefficientMultiplier(event, action, raidenNationalBuiltinBuild,
        gameData, new Map(), action.id)
      if (Number.isFinite(multiplier) && multiplier >= 0) {
        expect(report.issues).toEqual([])
        expect(resolve()).toBe(multiplier)
      } else {
        expect(report.issues).toContainEqual(expect.objectContaining({ code: "invalid-damage-scaling-term" }))
        expect(resolve).toThrow("invalid fixed coefficient multiplier")
      }
    }
  })

  it("validates whole-event HP and ascension gates without accepting invalid or unreachable ranges", () => {
    const action = requireAction(requireCoverage("KamisatoAyaka"))
    const event = { at: 0, id: "qualified-hit", damagePartId: action.damageParts![0]!.id, snapshot: "hit" as const }
    for (const threshold of [0, 0.5, 0.6, 1, -1, 1.1, Number.NaN]) {
      const report = validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("KamisatoAyaka", [{
        ...action, timeline: { duration: 1, damageEvents: [{ ...event,
          sourceOnFieldHpRequirement: { comparison: "less_than", threshold } }] }
      }])] })
      expect(report.issues.some(issue => issue.code === "invalid-damage-event-source-hp"))
        .toBe(!Number.isFinite(threshold) || threshold < 0 || threshold > 1)
    }
    for (const [minimumSourceAscension, maximumSourceAscension, valid] of [
      [0, 3, true], [4, 5, true], [4, 3, false], [-1, 3, false], [1, 6, false], [1.5, 3, false]
    ] as const) {
      const report = validateCombatRegistryIntegrity({ gameData, registry: [createCoverage("KamisatoAyaka", [{
        ...action, timeline: { duration: 1, damageEvents: [{ ...event, minimumSourceAscension, maximumSourceAscension }] }
      }])] })
      expect(report.issues.some(issue => issue.code === "invalid-damage-event-source-ascension")).toBe(!valid)
    }
  })

  it("rejects timelines that no declared-direct damage evaluator can execute", () => {
    const bennett = requireCoverage("Bennett")
    const supportAction = bennett.actions.find((action) => action.kind === "support")
    if (!supportAction) throw new Error("Expected Bennett to declare a support action")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", [
          {
            ...supportAction,
            timeline: {
              damageEvents: [{ at: 0, damagePartId: "field", id: "field", snapshot: "cast" }],
              duration: 1
            }
          } satisfies CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "timeline-unsupported-evaluator" })])
    )
  })

  it("rejects an elemental-override tag on a catalyst normal attack", () => {
    const barbara = requireCoverage("Barbara")
    const action = requireAction(barbara)
    const firstPart = action.damageParts?.[0]
    if (!firstPart) throw new Error("Expected Barbara to declare a normal-attack damage part")
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Barbara", [
          {
            ...action,
            element: "physical",
            timeline: {
              damageEvents: [
                {
                  at: 0,
                  damagePartId: firstPart.id,
                  elementOverrideTarget: "normal_attack",
                  id: "invalid-infused-catalyst-hit",
                  snapshot: "hit"
                }
              ],
              duration: 1
            }
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: action.id,
          code: "invalid-element-override-action",
          damageEventId: "invalid-infused-catalyst-hit"
        })
      ])
    )
  })

  it("validates the source ownership and pinned duration values of an elemental override effect", () => {
    const chongyun = requireCoverage("Chongyun")
    const effect = chongyun.effects?.[0]
    if (!effect || !effect.durationParameter) throw new Error("Expected Chongyun to declare a talent-duration elemental override effect")
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        {
          ...createCoverage("Chongyun", []),
          effects: [
            {
              ...effect,
              durationChecks: [{ expectedCoefficient: 999, talentLevel: 1 }],
              sourceCharacterId: "Bennett"
            }
          ]
        }
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "effect-character-mismatch",
          effectId: "chongyun.skill.chonghuas_frost_field"
        }),
        expect.objectContaining({
          code: "effect-duration-snapshot-mismatch",
          effectId: "chongyun.skill.chonghuas_frost_field"
        })
      ])
    )
  })

  it("rejects declared-direct scaling shapes that its evaluator cannot compile", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const flameManesFist = action.damageParts?.find((part) => part.id === "flame-manes-fist")
    if (!flameManesFist || flameManesFist.scalingTerms === undefined) {
      throw new Error("Expected Dehya's action to declare one mixed-scaling part")
    }

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Dehya", [
          {
            ...action,
            damageParts: [
              flameManesFist,
              { coefficientParameterId: "flame-manes-fist-attack", id: "unsupported-second-part" }
            ]
          } satisfies CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "invalid-declared-direct-scaling-shape" })])
    )
  })

  it("rejects unsupported timeline snapshots and action-level reaction assumptions", () => {
    const xiangling = requireCoverage("Xiangling")
    const action = requireAction(xiangling)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xiangling", [
          {
            ...action,
            timeline: {
              damageEvents: [
                { at: 0, damagePartId: "pyronado-tick", id: "pyronado-tick", snapshot: "dynamic" },
                { at: 0.5, damagePartId: "pyronado-tick", id: "pyronado-tick-second", snapshot: "hit" }
              ],
              duration: 1
            }
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "invalid-damage-event-snapshot", damageEventId: "pyronado-tick" }),
        expect.objectContaining({ code: "timeline-action-level-reaction-unsupported" })
      ])
    )
  })

  it("rejects missing, non-finite, out-of-duration, and post-hit explicit snapshot times", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            timeline: {
              damageEvents: [
                {
                  at: 0.1,
                  damagePartId: "first-hit",
                  id: "missing-snapshot-time",
                  snapshot: "time"
                },
                {
                  at: 0.2,
                  damagePartId: "second-hit",
                  id: "non-finite-snapshot-time",
                  snapshot: "time",
                  snapshotAt: Number.POSITIVE_INFINITY
                },
                {
                  at: 0.3,
                  damagePartId: "first-hit",
                  id: "post-hit-snapshot-time",
                  snapshot: "time",
                  snapshotAt: 0.4
                },
                {
                  at: 0.4,
                  damagePartId: "second-hit",
                  id: "out-of-duration-snapshot-time",
                  snapshot: "time",
                  snapshotAt: 0.8
                }
              ],
              duration: 0.7
            }
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-damage-event-snapshot-time",
          damageEventId: "missing-snapshot-time"
        }),
        expect.objectContaining({
          code: "invalid-damage-event-snapshot-time",
          damageEventId: "non-finite-snapshot-time"
        }),
        expect.objectContaining({
          code: "invalid-damage-event-snapshot-time",
          damageEventId: "post-hit-snapshot-time"
        }),
        expect.objectContaining({
          code: "invalid-damage-event-snapshot-time",
          damageEventId: "out-of-duration-snapshot-time"
        })
      ])
    )
  })

  it("rejects a timed elemental application with an invalid standard ICD group", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            timeline: {
              damageEvents: [
                {
                  at: 0,
                  damagePartId: "first-hit",
                  elementalApplication: { icd: { groupId: "   ", kind: "standard" } },
                  id: "first-hit",
                  snapshot: "cast"
                },
                { at: 0.35, damagePartId: "second-hit", id: "second-hit", snapshot: "hit" }
              ],
              duration: 0.7
            }
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "invalid-elemental-application-icd" })])
    )
  })

  it("rejects a timed elemental application with a non-finite reaction bonus", () => {
    const xingqiu = requireCoverage("Xingqiu")
    const action = requireAction(xingqiu)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xingqiu", [
          {
            ...action,
            timeline: {
              damageEvents: [
                {
                  at: 0,
                  damagePartId: "first-hit",
                  elementalApplication: { icd: { kind: "none" }, reactionBonus: Number.NaN },
                  id: "first-hit",
                  snapshot: "cast"
                },
                { at: 0.35, damagePartId: "second-hit", id: "second-hit", snapshot: "hit" }
              ],
              duration: 0.7
            }
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: "invalid-elemental-application-reaction-bonus" })])
    )
  })

  it("rejects a locked damage-part coefficient that drifts from the pinned snapshot", () => {
    const bennett = requireCoverage("Bennett")
    const action = requireAction(bennett)
    const initialHit = action.damageParts?.find(
      (part): part is SingleScalingCombatDamagePart =>
        part.id === "initial-hit" && part.coefficientParameterId !== undefined
    )
    if (!initialHit) {
      throw new Error("Expected Bennett's initial hit to declare a single-scaling damage part")
    }

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Bennett", [
          {
            ...action,
            damageParts: [
              {
                ...initialHit,
                snapshotChecks: [{ expectedCoefficient: 4.2, talentLevel: 10 }]
              }
            ]
          }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "bennett.burst.initial_hit",
          actualCoefficient: 4.1904,
          code: "talent-coefficient-snapshot-mismatch",
          damagePartId: "initial-hit",
          expectedCoefficient: 4.2,
          parameterId: "initial-hit-multiplier",
          talentLevel: 10
        })
      ])
    )
  })

  it("validates every stat-specific coefficient inside a mixed-scaling damage part", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const flameManesFist = action.damageParts?.find((part) => part.id === "flame-manes-fist")
    if (!flameManesFist || flameManesFist.scalingTerms === undefined) {
      throw new Error("Expected Dehya's Flame-Mane's Fist to declare mixed scaling terms")
    }
    const [attackTerm, hpTerm] = flameManesFist.scalingTerms
    if (!attackTerm || !hpTerm) throw new Error("Expected Dehya's hit to have attack and health scaling terms")
    if (attackTerm.fixedCoefficient !== undefined || hpTerm.fixedCoefficient !== undefined) {
      throw new Error("Expected Dehya's hit to use talent-table scaling terms")
    }
    const talentHpTerm = hpTerm as CombatTalentDamageScalingTerm

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Dehya", [
          {
            ...action,
            damageParts: [
              {
                ...flameManesFist,
                scalingTerms: [
                  attackTerm,
                  { ...talentHpTerm, snapshotChecks: [{ expectedCoefficient: 0.03, talentLevel: 10 }] }
                ]
              }
            ]
          }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actualCoefficient: 0.030456,
          code: "talent-coefficient-snapshot-mismatch",
          damagePartId: "flame-manes-fist",
          expectedCoefficient: 0.03,
          parameterId: "flame-manes-fist-hp",
          talentLevel: 10
        })
      ])
    )
  })

  it("validates a declared multiplier coefficient inside a mixed-scaling damage term", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const flameManesFist = action.damageParts?.find((part) => part.id === "flame-manes-fist")
    if (!flameManesFist || flameManesFist.scalingTerms === undefined) {
      throw new Error("Expected Dehya's Flame-Mane's Fist to declare mixed scaling terms")
    }
    const [attackTerm, hpTerm] = flameManesFist.scalingTerms
    if (!attackTerm || !hpTerm) throw new Error("Expected Dehya's hit to have attack and health scaling terms")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Dehya", [
          {
            ...action,
            damageParts: [
              {
                ...flameManesFist,
                scalingTerms: [
                  attackTerm,
                  { ...hpTerm, coefficientMultiplierParameterId: "missing-conversion-ratio" }
                ]
              }
            ]
          }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "missing-damage-part-coefficient-reference",
          damagePartId: "flame-manes-fist",
          parameterId: "missing-conversion-ratio"
        })
      ])
    )
  })

  it("requires reviewed mixed-scaling evidence to declare a coefficient multiplier", () => {
    const dehya = requireCoverage("Dehya")
    const action = requireAction(dehya)
    const flameManesFist = action.damageParts?.find((part) => part.id === "flame-manes-fist")
    if (!flameManesFist || flameManesFist.scalingTerms === undefined) {
      throw new Error("Expected Dehya's Flame-Mane's Fist to declare mixed scaling terms")
    }
    const [attackTerm, hpTerm] = flameManesFist.scalingTerms
    if (!attackTerm || !hpTerm) throw new Error("Expected Dehya's hit to have attack and health scaling terms")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Dehya", [
          {
            ...action,
            damageParts: [
              {
                ...flameManesFist,
                scalingTerms: [
                  attackTerm,
                  { ...hpTerm, coefficientMultiplierParameterId: "flame-manes-fist-attack" }
                ]
              }
            ]
          }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "reviewed-multi-scaling-evidence-term-mismatch",
          damagePartId: "flame-manes-fist"
        })
      ])
    )
  })

  it("validates snapshot checks for a mixed-scaling coefficient multiplier", () => {
    const noelle = requireCoverage("Noelle")
    const action = noelle.actions.find((entry) => entry.id === "noelle.burst.sweeping_time.normal_attack_combo")
    const firstHit = action?.damageParts?.find((part) => part.id === "sweeping-time-normal-hit-one")
    if (!action || !firstHit || firstHit.scalingTerms === undefined) {
      throw new Error("Expected Noelle's Sweeping Time normal combo to declare mixed scaling terms")
    }
    const [attackTerm, defenseTerm] = firstHit.scalingTerms
    if (!attackTerm || !defenseTerm) throw new Error("Expected Noelle's first hit to have attack and defense terms")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Noelle", [
          {
            ...action,
            damageParts: action.damageParts?.map((part) =>
              part.id !== firstHit.id
                ? part
                : {
                    ...firstHit,
                    scalingTerms: [
                      attackTerm,
                      {
                        ...defenseTerm,
                        coefficientMultiplierSnapshotChecks: [{ expectedCoefficient: 0.7, talentLevel: 10 }]
                      }
                    ]
                  }
            )
          } as unknown as CombatActionMetadata
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "noelle.burst.sweeping_time.normal_attack_combo",
          actualCoefficient: 0.72,
          code: "talent-coefficient-snapshot-mismatch",
          damagePartId: "sweeping-time-normal-hit-one",
          expectedCoefficient: 0.7,
          parameterId: "sweeping-time-defense-to-attack-ratio",
          talentLevel: 10
        })
      ])
    )
  })

  it("does not require damage parts from special or support actions", () => {
    const raiden = requireCoverage("RaidenShogun")
    const bennett = requireCoverage("Bennett")
    const raidenAction = requireAction(raiden)
    const bennettSupportAction = bennett.actions.find((action) => action.kind === "support")
    if (!bennettSupportAction) throw new Error("Expected Bennett to declare one support action")

    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("RaidenShogun", [raidenAction]),
        createCoverage("Bennett", [
          {
            ...bennettSupportAction,
            damageKind: "direct",
            evaluator: "declared_direct",
            status: "verified"
          }
        ])
      ]
    })

    expect(report).toEqual({ isValid: true, issues: [] })
  })

  it("rejects duplicated coverage characters and non-canonical snapshot character IDs", () => {
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("NotInSnapshot", []), createCoverage("NotInSnapshot", [])]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ characterId: "NotInSnapshot", code: "missing-snapshot-character" }),
        expect.objectContaining({ characterId: "NotInSnapshot", code: "duplicate-character-id" })
      ])
    )
  })

  it("validates a static Traveler action against its explicitly declared talent parameter owner", () => {
    const travelerAction: CombatActionMetadata = {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [{ coefficientParameterId: "first-hit-multiplier", id: "first-hit" }],
      element: "anemo",
      evaluator: "declared_direct",
      id: "test.traveler.anemo.normal",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "first-hit-multiplier",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentParameterOwnerId: "TravelerAnemoF",
      talentSlot: "normal"
    }

    expect(
      validateCombatRegistryIntegrity({
        gameData,
        registry: [createCoverage("Traveler", [travelerAction])]
      })
    ).toEqual({ isValid: true, issues: [] })
  })

  it("validates an element-restricted Traveler action against both matching gender talent owners", () => {
    const action = createAnemoTravelerAction()

    expect(
      validateCombatRegistryIntegrity({
        gameData,
        registry: [createCoverage("Traveler", [action])]
      })
    ).toEqual({ isValid: true, issues: [] })
  })

  it("rejects invalid Traveler element eligibility declarations", () => {
    const action = createAnemoTravelerAction()
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("RaidenShogun", [{ ...action, characterId: "RaidenShogun", id: "test.not-traveler" }]),
        createCoverage("Traveler", [
          { ...action, id: "test.traveler.fixed-owner", talentParameterOwnerId: "TravelerAnemoF" }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "test.not-traveler",
          code: "invalid-traveler-element-eligibility"
        }),
        expect.objectContaining({
          actionId: "test.traveler.fixed-owner",
          code: "invalid-traveler-element-eligibility"
        })
      ])
    )
  })

  it("reports independently when either Traveler gender table drifts from an action snapshot", () => {
    const action = createAnemoTravelerAction({
      damageParts: [
        {
          coefficientParameterId: "gender-specific-normal-hit",
          id: "gender-specific-normal-hit",
          snapshotChecks: [{ expectedCoefficient: 0.7224, talentLevel: 1 }]
        }
      ]
    })
    const maleDriftReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Traveler", [action])]
    })
    const femaleDriftReport = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Traveler", [
          {
            ...action,
            damageParts: [
              {
                coefficientParameterId: "gender-specific-normal-hit",
                id: "gender-specific-normal-hit",
                snapshotChecks: [{ expectedCoefficient: 0.60716, talentLevel: 1 }]
              }
            ]
          }
        ])
      ]
    })

    expect(maleDriftReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actualCoefficient: 0.60716,
          code: "talent-coefficient-snapshot-mismatch",
          expectedCoefficient: 0.7224
        })
      ])
    )
    expect(maleDriftReport.issues.some((issue) => issue.message.includes("TravelerAnemoM"))).toBe(true)
    expect(femaleDriftReport.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actualCoefficient: 0.7224,
          code: "talent-coefficient-snapshot-mismatch",
          expectedCoefficient: 0.60716
        })
      ])
    )
    expect(femaleDriftReport.issues.some((issue) => issue.message.includes("TravelerAnemoF"))).toBe(true)
  })

  it("reports missing Traveler action parameters for each matching gender owner", () => {
    const action = createAnemoTravelerAction({
      damageParts: [{ coefficientParameterId: "missing-gender-specific-parameter", id: "missing-hit" }],
      parameterReferences: [
        {
          groupId: "auto",
          id: "missing-gender-specific-parameter",
          parameterIndex: 999,
          source: "talent",
          talentSlot: "normal"
        }
      ]
    })
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Traveler", [action])]
    })
    const missingParameterIssues = report.issues.filter(
      (issue) => issue.code === "missing-talent-parameter" && issue.parameterId === "missing-gender-specific-parameter"
    )

    expect(missingParameterIssues).toHaveLength(2)
    expect(missingParameterIssues.some((issue) => issue.message.includes("TravelerAnemoF"))).toBe(true)
    expect(missingParameterIssues.some((issue) => issue.message.includes("TravelerAnemoM"))).toBe(true)
  })

  it("validates element-restricted Traveler metric parameters against both gender owners", () => {
    const action = createAnemoTravelerAction()
    const metric: CombatMetricDefinition = {
      characterId: "Traveler",
      id: "test.traveler.anemo.gender-specific-metric",
      kind: "scalar",
      label: "Gender-specific metric",
      ratioParameter: {
        reference: {
          groupId: "auto",
          id: "gender-specific-normal-hit",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        },
        snapshotChecks: [{ expectedValue: 0.7224, talentLevel: 1 }]
      },
      semantic: "damage_bonus",
      sourceActionId: action.id,
      status: "verified",
      target: "self",
      unit: "ratio"
    }
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Traveler", [action], [metric])]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actualValue: 0.60716,
          code: "metric-parameter-snapshot-mismatch",
          expectedValue: 0.7224,
          metricId: metric.id
        })
      ])
    )
    expect(report.issues.some((issue) => issue.message.includes("TravelerAnemoM"))).toBe(true)
  })

  it("rejects a Spread declaration on a non-Dendro hit", () => {
    const collei = requireCoverage("Collei")
    const action = requireAction(collei)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [createCoverage("Collei", [{ ...action, element: "pyro" }])]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "collei.skill.floral_sidewinder.outbound.spread",
          code: "additive-reaction-element-mismatch"
        })
      ])
    )
  })

  it("rejects an action that declares both amplifying and additive reactions", () => {
    const xiangling = requireCoverage("Xiangling")
    const action = requireAction(xiangling)
    const report = validateCombatRegistryIntegrity({
      gameData,
      registry: [
        createCoverage("Xiangling", [
          { ...action, additiveReaction: { bonus: 0, kind: "aggravate" } }
        ])
      ]
    })

    expect(report.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          actionId: "xiangling.burst.pyronado.reverse_vaporize",
          code: "conflicting-reaction-declarations"
        })
      ])
    )
  })
})
