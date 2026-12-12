import { bennettNationalBuiltinBuild, getCombatActionDefinition, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, ConstellationExplanation, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it, vi } from "vitest"
import { evaluateScenario, type ScenarioIntervention } from "../../../src/scenario/evaluate.js"
import { EquipmentComparisonSession } from "../../../src/analysis/equipment-session.js"
import { ConstellationExplanationCollector, getUnconnectedConstellationExplanation } from "../../../src/core/constellation-explanation.js"
import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"
import { resolveDependentActiveEffectIds } from "../../../src/effects/dependent-effects.js"
import * as capabilities from "../../../src/scenario/capabilities.js"
import * as sourceStats from "../../../src/evaluators/source-stats.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const build = { ...structuredClone(bennettNationalBuiltinBuild), constellation: 6 }
const scenario = { ...raidenNationalBuiltinScenario, primary: build, teammates: [], externalBuffs: [],
  targetActionId: "bennett.burst.initial_hit", conditions: { activeEffectIds: ["bennett.burst.field"], enemyCount: 1 } }
function refs(result: ConstellationExplanation, rank: number) {
  return result.clauses.filter(clause => clause.rank === rank).flatMap(clause => clause.references)
}

function character(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return { ...structuredClone(build), characterId, buildId: `observation.${characterId}`, artifacts: [], constellation,
    talents: { normal: 10, skill: 10, burst: 10 }, weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function eventRef(explanation: ConstellationExplanation, actionId: string, eventId: string, replacement = false) {
  const id = JSON.stringify({ kind: "event", actionId, eventId, ...(replacement ? { gate: "replacement" } : {}) })
  return explanation.clauses.flatMap(clause => clause.references).find(reference => reference.kind === "event" && reference.id === id)
}

function scalingRef(explanation: ConstellationExplanation, actionId: string, damagePartId: string, index = 0) {
  return explanation.clauses.flatMap(clause => clause.references).find(reference => {
    if (reference.kind !== "scaling_term") return false
    const identity = JSON.parse(reference.id)
    return identity.actionId === actionId && identity.damagePartId === damagePartId && identity.index === index
  })
}

function metricRef(explanation: ConstellationExplanation, metricId: string) {
  return explanation.clauses.flatMap(clause => clause.references).find(reference =>
    reference.kind === "metric" && JSON.parse(reference.id).metricId === metricId)
}

function parameterRef(explanation: ConstellationExplanation, actionId: string, parameterId: string, index = 0,
  field = "rangeBySourceConstellation") {
  return explanation.clauses.flatMap(clause => clause.references).find(reference => {
    if (reference.kind !== "scenario_parameter") return false
    const identity = JSON.parse(reference.id)
    return identity.actionId === actionId && identity.parameterId === parameterId && identity.field === field && identity.index === index
  })
}

function preparedRef(explanation: ConstellationExplanation, actionId: string, parameterId: string, index = 0) {
  return explanation.clauses.flatMap(clause => clause.references).find(reference => {
    if (reference.kind !== "prepared_parameter") return false
    const identity = JSON.parse(reference.id)
    return identity.actionId === actionId && identity.parameterId === parameterId && identity.index === index
  })
}

/** Observes actual calls, while preserving all old output fields and invoking the real database/resolvers. */
function observedDamage(input: EvaluationScenario, intervention: ScenarioIntervention = {}) {
  const calls = [vi.spyOn(db, "getCharacterSkillParameter"), vi.spyOn(capabilities, "findCapabilityProviders"),
    vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps")]
  try {
    const plain = evaluateScenario(input, db, intervention)
    const counts = calls.map(call => call.mock.calls.length)
    calls.forEach(call => call.mockClear())
    const { constellationExplanation, ...result } = evaluateScenario(input, db,
      { ...intervention, collectConstellationExplanation: true })
    expect(result).toEqual(plain)
    expect(calls.map(call => call.mock.calls.length)).toEqual(counts)
    return { result, explanation: constellationExplanation! }
  } finally { calls.forEach(call => call.mockRestore()) }
}

describe("primary constellation observations", () => {
  it("explains ordinary damage bonuses excluded by a special-reaction formula without changing results or reads", () => {
    const id = "yae_miko.constellation.4.sakura_channeling.after_sesshou_sakura_hit.electro_damage_bonus"
    for (const constellation of [0, 4, 6]) for (const stellar of [false, true]) {
      const primary = character("YaeMiko", "ApprenticesNotes", constellation)
      const { explanation, result } = observedDamage({ ...scenario, primary,
        targetActionId: stellar ? "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct"
          : "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt",
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      expect(refs(explanation, 4)).toContainEqual(expect.objectContaining({ id,
        status: constellation < 4 ? "locked" : stellar ? "metric_irrelevant" : "applied",
        ...(constellation >= 4 && stellar ? { reason: expect.stringContaining("特殊反应公式") } : {}) }))
      expect(result.appliedEffects.some(effect => effect.id === id)).toBe(constellation >= 4 && !stellar)
      expect(result.rotation.dpr).toBeGreaterThan(0)
    }
  })

  it("explains superseded automatic effects from the existing priority selection without changing evaluation", () => {
    const cases = [
      { characterId: "Mualani", weaponId: "ApprenticesNotes", rank: 1,
        actionId: "mualani.skill.surfshark_wavebreaker.sharkys_surging_bite.full_wave_momentum",
        replaced: ["mualani.constellation.1.relaxed_meztli.first_surfshark_bite.hp_additive_damage"],
        selected: "mualani.constellation.6.spirit_of_the_springs.c1_sharkys_surging_bite.hp_additive_damage" },
      { characterId: "Navia", weaponId: "WasterGreatsword", rank: 6, actionId: "navia.skill.ceremonial_crystalshot",
        replaced: ["one", "two"].map(tier => `navia.constellation.6.flexible_finesse.${tier}_excess_crystal_shrapnel.crit_damage`),
        selected: "navia.constellation.6.flexible_finesse.three_excess_crystal_shrapnel.crit_damage" },
      { characterId: "Sethos", weaponId: "HuntersBow", rank: 2, actionId: "sethos.normal.royal_reed_archery.shadowpiercing_shot",
        replaced: ["sethos.constellation.2.secret_rite_papyrus.one_stack.electro_damage_bonus"],
        selected: "sethos.constellation.2.secret_rite_papyrus.two_stacks.electro_damage_bonus" }
    ]
    for (const item of cases) for (const constellation of [0, 6]) {
      const primary = character(item.characterId, item.weaponId, constellation)
      const { explanation, result } = observedDamage({ ...scenario, primary, targetActionId: item.actionId,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      for (const id of item.replaced) {
        expect(refs(explanation, item.rank)).toContainEqual(expect.objectContaining({ id, kind: "action_effect",
          status: constellation === 0 ? "locked" : "condition_unmet",
          ...(constellation === 6 ? { reason: expect.stringContaining("自动互斥") } : {}) }))
        expect(result.appliedEffects.some(effect => effect.id === id)).toBe(false)
      }
      expect(explanation.clauses.flatMap(clause => clause.references)).toContainEqual(expect.objectContaining({
        id: item.selected, kind: "action_effect", status: constellation === 0 ? "locked" : "applied" }))
    }
    const primary = character("Mualani", "ApprenticesNotes", 1)
    const original = observedDamage({ ...scenario, primary, targetActionId: cases[0]!.actionId,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
    expect(refs(original.explanation, 1)).toContainEqual(expect.objectContaining({
      id: cases[0]!.replaced[0], status: "applied" }))
  })

  it("uses the verified damage identity to exclude other formula terms even without event observations", () => {
    for (const constellation of [0, 6]) {
      const escoffier = character("Escoffier", "BeginnersProtector", constellation)
      const damage = observedDamage({ ...scenario, primary: escoffier,
        targetActionId: "escoffier.skill.low_temperature_cooking.cold_storage.frosty_parfait.single_hit",
        conditions: { activeEffectIds: [], enemyCount: 1 } })
      expect(refs(damage.explanation, 4)).toContainEqual(expect.objectContaining({ kind: "metric_term",
        status: constellation === 0 ? "locked" : "metric_irrelevant" }))
      const mizuki = character("YumemizukiMizuki", "ApprenticesNotes", constellation)
      const reaction = observedDamage({ ...scenario, primary: mizuki,
        targetActionId: "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.single_pyro_swirl",
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: mizuki.buildId } })
      const stellar = refs(reaction.explanation, 1).filter(reference =>
        reference.kind === "event" || reference.kind === "scaling_term")
      expect(stellar).toHaveLength(2)
      expect(stellar.every(reference => reference.status === (constellation === 0 ? "locked" : "metric_irrelevant"))).toBe(true)
    }
  })

  it("retains indirect talent provenance in consumed snapshots without borrowing a teammate's constellation", () => {
    const primary = character("YunJin", "BeginnersProtector", 6)
    const gorou = character("Gorou", "HuntersBow", 6)
    const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "sourceStat")
    try {
      const { explanation } = observedDamage({ ...scenario, primary, teammates: [gorou],
        targetActionId: "yun_jin.normal.auto.first_hit",
        conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1,
          onFieldBuildId: primary.buildId } })
      expect(reads.mock.calls.some(([, , snapshot]) => snapshot.talents.some(read =>
        read.effectId === "gorou.skill.field.defense_buff" && read.sourceBuildId === gorou.buildId &&
        read.slot === "skill" && read.resolution.talentLevel === 13))).toBe(true)
      expect(explanation.clauses.every(clause => clause.id.startsWith("yun-jin."))).toBe(true)
      expect(refs(explanation, 3)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", id: "burst", status: "applied" }))
    } finally { reads.mockRestore() }
    for (const constellation of [4, 5, 6]) {
      const noelle = character("Noelle", "WasterGreatsword", constellation)
      const { explanation } = observedDamage({ ...scenario, primary: noelle,
        targetActionId: "noelle.burst.sweeping_time.normal_attack_combo", conditions: { activeEffectIds: [], enemyCount: 1 } })
      expect(refs(explanation, 5)).toContainEqual(expect.objectContaining({ kind: "talent_bonus",
        status: constellation < 5 ? "locked" : "applied" }))
    }
  })

  it("follows real DEF and shared EM reads without attributing teammate clauses to the current owner", () => {
    const primary = character("YunJin", "BeginnersProtector", 6)
    const teammate = character("Bennett", "DullBlade", 6)
    const flag = observedDamage({ ...scenario, primary, teammates: [teammate],
      targetActionId: "yun_jin.normal.auto.first_hit",
      conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1 } })
    expect(refs(flag.explanation, 4)).toContainEqual(expect.objectContaining({
      id: "yun_jin.constellation.4.ascend_cloud_hanger.crystallize.defense_percent",
      status: "applied", reason: expect.stringContaining("来源防御快照")
    }))
    expect(flag.explanation.clauses.every(clause => clause.id.startsWith("yun-jin."))).toBe(true)
    const nahida = character("Nahida", "ApprenticesNotes", 6)
    const mastery = observedDamage({ ...scenario, primary: nahida, teammates: [teammate, character("Sucrose", "ApprenticesNotes", 6)],
      targetActionId: "nahida.skill.all_schemes_to_know.tri_karma_purification.single_hit",
      conditions: { activeEffectIds: [], equipmentEffectMode: "maximum_reachable", enemyCount: 1, onFieldBuildId: nahida.buildId } })
    expect(refs(mastery.explanation, 4)).toContainEqual(expect.objectContaining({
      kind: "action_effect", status: "applied", reason: expect.stringContaining("来源分享前精通快照")
    }))
    expect(mastery.explanation.clauses.every(clause => clause.id.startsWith("nahida."))).toBe(true)
  })
  it("distinguishes an unselected option, irrelevant effects and unqueried cooldowns", () => {
    const option = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
    const omen = "mona.burst.stellaris_phantasm.omen.damage_bonus"
    for (const constellation of [0, 1, 6]) for (const selected of [false, true]) {
      if (constellation === 0 && selected) continue
      const primary = character("Mona", "ApprenticesNotes", constellation)
      const { explanation } = observedDamage({ ...scenario, primary, targetActionId: "mona.normal.auto.first_hit",
        conditions: { activeEffectIds: [omen, ...(selected ? [option] : [])], enemyCount: 1 } })
      expect(refs(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "scenario_effect_option",
        status: constellation === 0 ? "locked" : selected ? "metric_irrelevant" : "condition_unmet" }))
    }
    for (const selected of [false, true]) {
      const primary = character("Chongyun", "WasterGreatsword", 2)
      const { explanation } = observedDamage({ ...scenario, primary,
        targetActionId: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade",
        conditions: { activeEffectIds: selected ? ["chongyun.skill.chonghuas_frost_field"] : [], enemyCount: 1 } })
      expect(refs(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "scenario_effect_option",
        status: selected ? "metric_irrelevant" : "condition_unmet" }))
      expect(refs(explanation, 2).find(reference => reference.kind === "capability")?.status).toBe("metric_irrelevant")
    }
    const borrowed = observedDamage({ ...scenario, primary: character("Diluc", "WasterGreatsword", 6),
      teammates: [character("Mona", "ApprenticesNotes", 6)],
      targetActionId: "diluc.skill.searing_onslaught.third_hit.hydro_aura_vaporize",
      conditions: { activeEffectIds: [omen, option], enemyCount: 1 } })
    expect(borrowed.result.appliedEffects.some(effect => effect.id.endsWith("vaporize.background_increment"))).toBe(true)
    expect(borrowed.explanation.clauses.every(clause => clause.id.startsWith("diluc."))).toBe(true)
  })

  it("requires actual option-dependent consumption, not selection, in the formal reaction evaluator", () => {
    const option = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
    const omen = "mona.burst.stellaris_phantasm.omen.damage_bonus"
    const primary = character("Mona", "ApprenticesNotes", 6)
    // Mona's public metric is reaction-free. This typed evaluator fixture adds a reaction, not a new public metric.
    const action = { ...getCombatActionDefinition("mona.normal.auto.first_hit")!,
      amplifyingReaction: { kind: "vaporize_forward" as const, bonus: 0 } }
    const calls = [vi.spyOn(db, "getCharacterSkillParameter"), vi.spyOn(capabilities, "findCapabilityProviders"),
      vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps")]
    try {
      for (const inOmen of [false, true]) for (const selected of [false, true]) {
        calls.forEach(call => call.mockClear())
        const teammates = [character("Diluc", "WasterGreatsword")]
        const activeEffectIds = resolveDependentActiveEffectIds({ action, primary, teammates,
          activeEffectIds: [...(inOmen ? [omen] : []), ...(selected ? [option] : [])] })
        const input = { action, build: primary, teammates, buffs: [],
          enemy: scenario.enemy, gameData: db, activeEffectIds }
        const plain = evaluateDeclaredDirectScenarioAction(input)
        const counts = calls.map(call => call.mock.calls.length)
        calls.forEach(call => call.mockClear())
        const observer = new ConstellationExplanationCollector(primary, action.id, activeEffectIds)
        const result = evaluateDeclaredDirectScenarioAction({ ...input, constellationObserver: observer })
        expect(result).toEqual(plain)
        expect(calls.map(call => call.mock.calls.length)).toEqual(counts)
        const explanation = observer.finishDamage(result.appliedEffects, action.id, [action.id], result.rotation.events.length > 0)
        expect(refs(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "scenario_effect_option",
          status: inOmen && selected ? "applied" : "condition_unmet" }))
        if (inOmen && selected) {
          expect(result.appliedEffects).toContainEqual(expect.objectContaining({
            id: "mona.constellation.1.prophecy_of_submersion.vaporize.background_increment",
            sourceId: primary.buildId, value: 0.09
          }))
          // A prepared state cannot establish application if the final entry has no settled event.
          const empty = observer.finishDamage(result.appliedEffects, action.id, [action.id], false)
          expect(refs(empty, 1)).toContainEqual(expect.objectContaining({ kind: "scenario_effect_option",
            status: "condition_unmet", reason: expect.stringContaining("没有可结算伤害段") }))
        }
      }
    } finally { calls.forEach(call => call.mockRestore()) }
  })

  it("explains only consumed infusion windows, with cumulative gates and current-source isolation", () => {
    const infusion = "bennett.constellation.6.pyro_infusion"
    for (const constellation of [5, 6]) for (const inField of [false, true]) {
      const primary = character("Bennett", "DullBlade", constellation)
      const { result, explanation } = observedDamage({ ...scenario, primary,
        targetActionId: "bennett.normal.auto.first_hit", conditions: {
          activeEffectIds: inField ? ["bennett.burst.field"] : [], enemyCount: 1, onFieldBuildId: primary.buildId
        } })
      expect(result.rotation.events[0]?.element).toBe(constellation === 6 && inField ? "pyro" : "physical")
      expect(refs(explanation, 6)).toContainEqual(expect.objectContaining({ kind: "element_override", id: infusion,
        status: constellation < 6 ? "locked" : inField ? "applied" : "condition_unmet" }))
      if (constellation === 6 && inField) {
        expect(result.rotation.events[0]?.elementOverride?.id).toBe(infusion)
        expect(refs(explanation, 6).filter(reference => reference.kind === "element_override" && reference.id !== infusion)
          .every(reference => reference.status === "metric_irrelevant")).toBe(true)
      }
    }
    const primary = character("Lynette", "DullBlade", 6)
    const lynette = observedDamage({ ...scenario, primary, targetActionId: "lynette.normal.auto.first_hit",
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
    expect(lynette.result.rotation.events[0]?.element).toBe("anemo")
    expect(refs(lynette.explanation, 6)).toContainEqual(expect.objectContaining({
      kind: "element_override", status: "applied", id: "lynette.constellation.6.watchful_eye.anemo_infusion"
    }))
    const xinyan = character("Xinyan", "WasterGreatsword", 6)
    const borrowed = observedDamage({ ...scenario, primary: xinyan, teammates: [build],
      targetActionId: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit" })
    expect(borrowed.result.rotation.events[0]?.element).toBe("pyro")
    expect(borrowed.explanation.clauses.every(clause => clause.id.startsWith("xinyan."))).toBe(true)
  })

  it("observes a cumulative effect-value bonus only with its consumed parent effect", () => {
    const damage = "furina.burst.let-the-people-rejoice.maximum-fanfare.damage-bonus"
    const healing = "furina.burst.let-the-people-rejoice.maximum-fanfare.incoming-healing"
    for (const constellation of [0, 1, 6]) {
      const primary = character("Furina", "DullBlade", constellation)
      const { explanation } = observedDamage({ ...scenario, primary,
        targetActionId: "furina.skill.salon_solitaire.mademoiselle_crabaletta.single_hit",
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" } })
      expect(refs(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "effect_value_bonus", id: damage,
        status: constellation === 0 ? "locked" : "applied" }))
      expect(refs(explanation, 1).find(reference => reference.id === healing)?.status).not.toBe("applied")
      expect(explanation.clauses.every(clause => clause.id.startsWith("furina."))).toBe(true)
    }
  })

  it("records existing effect/talent decisions without changing numeric results or claiming unconnected references", () => {
    const plain = evaluateScenario(scenario, db)
    expect(plain.constellationExplanation).toBeUndefined()
    const observed = evaluateScenario(scenario, db, { collectConstellationExplanation: true })
    const { constellationExplanation: explanation, ...numbers } = observed
    expect(numbers).toEqual(plain)
    expect(explanation?.scope).toBe("damage_execution")
    expect(refs(explanation!, 1)).toContainEqual(expect.objectContaining({ kind: "action_effect", status: "applied" }))
    expect(refs(explanation!, 2)).toContainEqual(expect.objectContaining({ kind: "action_effect", status: "condition_unmet" }))
    expect(refs(explanation!, 3)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", id: "skill",
      status: "metric_irrelevant", reason: expect.stringContaining("未读取") }))
    expect(refs(explanation!, 5)).toContainEqual(expect.objectContaining({ kind: "talent_bonus", status: "applied" }))
    expect(refs(explanation!, 6).filter(reference => reference.kind === "element_override")
      .every(reference => reference.status === "metric_irrelevant")).toBe(true)
    expect(explanation!.clauses.every(clause => clause.id.startsWith("bennett."))).toBe(true)
  })

  it("keeps unlocked conditions, locked ranks, metric scope and unsupported support entry points distinct", () => {
    const unselected = evaluateScenario({ ...scenario, conditions: { ...scenario.conditions, activeEffectIds: [] } }, db,
      { collectConstellationExplanation: true }).constellationExplanation!
    expect(refs(unselected, 1)).toContainEqual(expect.objectContaining({ status: "condition_unmet" }))
    const c0 = evaluateScenario({ ...scenario, primary: { ...build, constellation: 0 } }, db,
      { collectConstellationExplanation: true }).constellationExplanation!
    expect(c0.clauses.every(clause => !clause.unlocked && clause.references.every(reference => reference.status === "locked"))).toBe(true)
    const physical = evaluateScenario({ ...scenario, targetActionId: "bennett.normal.auto.first_hit",
      primary: { ...build, constellation: 5 } }, db, { collectConstellationExplanation: true }).constellationExplanation!
    // Q levels still affect this normal hit through the field's ATK buff; they are not irrelevant.
    expect(refs(physical, 5)).toContainEqual(expect.objectContaining({ status: "applied" }))
    const support = getUnconnectedConstellationExplanation(build, "bennett.burst.inspiration_field.attack_bonus")
    expect(support.scope).toBe("not_connected")
    expect(support.clauses.flatMap(clause => clause.references).every(reference => reference.status === "not_connected")).toBe(true)
    const cyno = { ...build, characterId: "Cyno", buildId: "observation.Cyno",
      weapon: { weaponId: "TheCatch", level: 90, ascension: 6, refinement: 1 } }
    const noEvents = evaluateScenario({ ...scenario, primary: cyno,
      targetActionId: "cyno.constellation.6.raiment_just_scorer.duststalker_bolt.stellar_superconduct",
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: cyno.buildId } }, db,
    { collectConstellationExplanation: true })
    expect(noEvents.rotation.events).toHaveLength(0)
    const noEventRefs = noEvents.constellationExplanation!.clauses.flatMap(clause => clause.references)
    expect(noEventRefs.filter(reference => !["event", "metric", "scenario_parameter", "prepared_parameter"].includes(reference.kind))
      .every(reference => reference.status === "condition_unmet" && reference.reason.includes("未生成可结算伤害段"))).toBe(true)
    expect(metricRef(noEvents.constellationExplanation!, noEvents.constellationExplanation!.metricId))
      .toMatchObject({ status: "condition_unmet", reason: expect.stringContaining("没有生成可结算伤害段") })
    // Cyno's existing prepared parameter resolves to zero before the timeline consumes it.
    expect(noEventRefs).toContainEqual(expect.objectContaining({ kind: "event", status: "condition_unmet",
      reason: expect.stringContaining("命中次数为0") }))
    expect(noEventRefs).toContainEqual(expect.objectContaining({ kind: "event", status: "metric_irrelevant" }))
    const unknownResult = new ConstellationExplanationCollector(cyno, noEvents.constellationExplanation!.metricId)
      .finish([], true, false)
    expect(unknownResult.clauses.flatMap(clause => clause.references).filter(reference =>
      reference.kind === "action_effect" || reference.kind === "talent_bonus")
      .every(reference => reference.status === "not_connected")).toBe(true)
  })

  it("keeps one baseline explanation unchanged across equipment and progression counterfactuals", () => {
    const session = new EquipmentComparisonSession(scenario, db)
    const before = structuredClone(session.evaluation.constellationExplanation)
    expect(before).toBeDefined()
    session.core()
    const candidate = session.weaponCandidates()[0]!
    const artifactCandidate = session.artifactCandidates[0]!
    const sourceReads = vi.spyOn(ConstellationExplanationCollector.prototype, "sourceStat")
    const talentReads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectTalent")
    const opportunityReads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectCapabilities")
    try {
      const weapon = session.weapon(candidate.weaponId, candidate.refinement)
      const artifact = session.artifact(artifactCandidate.id)
      expect(sourceReads).not.toHaveBeenCalled()
      expect(talentReads).not.toHaveBeenCalled()
      expect(opportunityReads).not.toHaveBeenCalled()
      expect(weapon).not.toHaveProperty("constellationExplanation")
      expect(artifact).not.toHaveProperty("constellationExplanation")
    } finally { sourceReads.mockRestore(); talentReads.mockRestore(); opportunityReads.mockRestore() }
    expect(session.evaluation.constellationExplanation).toEqual(before)
    expect(evaluateScenario({ ...scenario, primary: { ...build, constellation: 0 } }, db).constellationExplanation).toBeUndefined()
  })

  it("observes final ordinary event gates and constellation replacement without changing settled results", () => {
    const primary = character("Wriothesley", "ApprenticesNotes", 2)
    const actionId = "wriothesley.normal.rebuke_vaulting_fist.single_hit"
    const input = { ...scenario, primary, targetActionId: actionId,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId, onFieldCurrentHpFraction: 0.55 } }
    const plain = evaluateScenario(input, db)
    const { constellationExplanation: explanation, ...observed } = evaluateScenario(input, db,
      { collectConstellationExplanation: true })
    expect(observed).toEqual(plain)
    expect(observed.rotation.events).toHaveLength(1)
    expect(eventRef(explanation!, actionId, "rebuke-vaulting-fist-c2-full-edicts")).toMatchObject({ status: "applied" })
    expect(eventRef(explanation!, actionId, "rebuke-vaulting-fist", true)).toMatchObject({ status: "applied",
      reason: expect.stringContaining("替换") })
    expect(eventRef(explanation!, actionId, "rebuke-vaulting-fist-c1-prepared")).toMatchObject({ status: "condition_unmet" })
    expect(eventRef(explanation!, actionId, "rebuke-vaulting-fist-c1-prepared", true)).toMatchObject({ status: "applied" })
    expect(eventRef(explanation!, actionId, "rebuke-vaulting-fist-c2-before-a4")).toMatchObject({
      status: "condition_unmet", reason: expect.stringContaining("突破") })
    const locked = evaluateScenario({ ...input, primary: { ...primary, constellation: 0 } }, db,
      { collectConstellationExplanation: true }).constellationExplanation!
    expect(eventRef(locked, actionId, "rebuke-vaulting-fist-c2-full-edicts")).toMatchObject({ status: "locked" })
  })

  it("observes mixed stellar events and empty-result HP rejection without fabricating application", () => {
    const primary = character("Wriothesley", "ApprenticesNotes", 6)
    const teammates = [character("Sandrone", "WasterGreatsword"), character("Lisa", "ApprenticesNotes")]
    const actionId = "wriothesley.normal.luster_vaulting_fist.stellar_superconduct"
    for (const hp of [0.55, 0.6]) {
      const input = { ...scenario, primary, teammates, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId, onFieldCurrentHpFraction: hp } }
      const plain = evaluateScenario(input, db)
      const { constellationExplanation: explanation, ...observed } = evaluateScenario(input, db,
        { collectConstellationExplanation: true })
      expect(observed).toEqual(plain)
      expect(observed.rotation.events).toHaveLength(hp < 0.6 ? 2 : 0)
      for (const eventId of ["stellar-hit-c2-full-edicts", "c6-stellar-icicle"]) {
        expect(eventRef(explanation!, actionId, eventId)).toMatchObject({ status: hp < 0.6 ? "applied" : "condition_unmet" })
      }
      if (hp === 0.6) {
        expect(eventRef(explanation!, actionId, "c6-stellar-icicle")?.reason).toContain("生命比例")
        expect(explanation!.clauses.flatMap(clause => clause.references).some(reference => reference.status === "applied")).toBe(false)
      }
    }
    const noTrigger = evaluateScenario({ ...scenario, primary, targetActionId: actionId,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId, onFieldCurrentHpFraction: 0.55 } }, db,
    { collectConstellationExplanation: true })
    expect(noTrigger.rotation.events).toHaveLength(0)
    expect(eventRef(noTrigger.constellationExplanation!, actionId, "c6-stellar-icicle")).toMatchObject({
      status: "condition_unmet", reason: expect.stringContaining("触发能力") })
  })

  it("observes ordinary scaling terms, cumulative locks and an ascension-gated non-first term", () => {
    const actionId = "yelan.burst.exquisite_throw.single_wave"
    for (const constellation of [0, 2, 6]) {
      const primary = character("Yelan", "HuntersBow", constellation)
      const { explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1 } })
      expect(scalingRef(explanation, actionId, "c2-additional-water-arrow")).toMatchObject({
        status: constellation < 2 ? "locked" : "applied"
      })
      if (constellation === 6) expect(refs(explanation, 6)).toContainEqual(expect.objectContaining({
        kind: "scaling_term", status: "metric_irrelevant"
      }))
    }
    const volcano = "varesa.burst.guardian_of_the_sacred_mountain.apex_drive.volcano"
    for (const ascension of [0, 1]) {
      const primary = { ...character("Varesa", "ApprenticesNotes", 1), ascension, level: 20,
        talents: { normal: 1, skill: 1, burst: 1 } }
      const { result, explanation } = observedDamage({ ...scenario, primary, targetActionId: volcano,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      expect(result.rotation.events).toHaveLength(1)
      expect(scalingRef(explanation, volcano, "apex-drive-volcano-impact", 1)).toMatchObject({
        status: ascension === 0 ? "condition_unmet" : "applied"
      })
    }
  })

  it("does not claim a prepared mixed-reaction part was consumed when its event branch was filtered", () => {
    const primary = character("Odette", "DullBlade", 1)
    for (const reaction of ["stellar_superconduct", "stellar_swirl"]) {
      const actionId = `odette.skill.adagio_coda_at_dawn.final_hit.${reaction}`
      const { result, explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      const ref = scalingRef(explanation, actionId, "c1-additional-hit")
      expect(result.rotation.events).toHaveLength(reaction === "stellar_superconduct" ? 2 : 0)
      expect(ref).toMatchObject({ status: reaction === "stellar_superconduct" ? "applied" : "condition_unmet" })
      if (reaction === "stellar_swirl") expect(ref?.reason).toContain("没有进入本次正式结算")
      expect(refs(explanation, 1)).toContainEqual(expect.objectContaining({ kind: "scaling_term", status: "metric_irrelevant" }))
    }
  })

  it("observes standalone lunar scaling even in a zero-Mastery counterfactual", () => {
    const primary = { ...character("Lauma", "ApprenticesNotes", 6), ascension: 0, level: 20,
      talents: { normal: 1, skill: 1, burst: 1 } }
    for (const [metric, partId] of [
      ["frostgrove_sanctuary", "frostgrove-sanctuary-c6-lunar-bloom"],
      ["normal_attack_conversion", "pale-hymn-c6-normal-conversion-lunar-bloom"]
    ] as const) {
      const actionId = `lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.${metric}.lunar_bloom`
      // The pinned source has 200 base EM even at A0; remove it through the real stat-delta path for this zero-value boundary.
      const { result, explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1 } }, { artifactStatDeltas: { elemental_mastery: -200 } })
      expect(result.stats.elementalMastery).toBe(0)
      expect(result.rotation.dpr).toBe(0)
      expect(scalingRef(explanation, actionId, partId)).toMatchObject({ status: "applied" })
      expect(metricRef(explanation, actionId)).toMatchObject({ status: "applied" })
      expect(refs(explanation, 6)).toContainEqual(expect.objectContaining({ kind: "scaling_term", status: "metric_irrelevant" }))
    }
  })

  it("observes the actual constellation range, including replacement, manual zero and unrelated actions", () => {
    const actionId = "lohen.burst.six_hits"
    const parameterId = "will-to-win-consumed"
    for (const constellation of [0, 3, 4, 6]) {
      const primary = character("Lohen", "DullBlade", constellation)
      const { explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      expect(parameterRef(explanation, actionId, parameterId)).toMatchObject({
        status: constellation < 1 ? "locked" : constellation < 4 ? "applied" : "condition_unmet"
      })
      expect(parameterRef(explanation, actionId, parameterId, 1)).toMatchObject({
        status: constellation < 4 ? "locked" : "applied"
      })
      if (constellation >= 1) expect(parameterRef(explanation, "lohen.skill.bone_chilling_heart.single_hit", parameterId))
        .toMatchObject({ status: "metric_irrelevant" })
    }
    const primary = character("Lohen", "DullBlade", 6)
    const manual = { [parameterId]: 0 }
    const skill = "lohen.skill.bone_chilling_heart.single_hit"
    const { explanation } = observedDamage({ ...scenario, primary, targetActionId: skill,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId, actionParameters: manual } })
    expect(parameterRef(explanation, skill, parameterId)).toMatchObject({ status: "applied", reason: expect.stringContaining("本次输入0") })
    expect(manual).toEqual({ [parameterId]: 0 })
    expect(refs(explanation, 2)).toContainEqual(expect.objectContaining({ kind: "metric", status: "metric_irrelevant" }))
    const blade = "lohen.constellation.2.blade.single_hit"
    expect(metricRef(observedDamage({ ...scenario, primary, targetActionId: blade,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } }).explanation, blade))
      .toMatchObject({ status: "applied" })
  })

  it("distinguishes input-value gates from later automatic effect adjustments", () => {
    const primary = character("Xingqiu", "DullBlade", 6)
    const actionId = "xingqiu.burst.raincutter.rain_sword.single_volley"
    for (const count of [3, 5]) {
      const { explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        conditions: { activeEffectIds: [], enemyCount: 1, actionParameters: { "rain-sword-hit-count": count } } })
      expect(parameterRef(explanation, actionId, "rain-sword-hit-count", 0, "minimumSourceConstellationByValue"))
        .toMatchObject({ status: count === 5 ? "applied" : "condition_unmet" })
    }
    const skill = "xingqiu.skill.fatal_rainscreen"
    const { explanation } = observedDamage({ ...scenario, primary, targetActionId: skill,
      conditions: { activeEffectIds: [], enemyCount: 1 } })
    // Its C4 effect prepares 150% after input validation; that is an effect, not a manually selected 150 input.
    expect(parameterRef(explanation, skill, "evilsoother-prepared", 0, "minimumSourceConstellationByValue"))
      .toMatchObject({ status: "condition_unmet", reason: expect.stringContaining("本次输入100") })
    expect(refs(explanation, 4)).toContainEqual(expect.objectContaining({ kind: "action_effect", status: "applied" }))
  })

  it("retains the real effective-parameter rejection without querying the gate again", () => {
    const primary = character("Nefer", "ApprenticesNotes", 2)
    const actionId = "nefer.skill.senet_strategy.phantom_performance.second_hit"
    for (const prepared of [false, true]) {
      const input = { ...scenario, primary, targetActionId: actionId,
        teammates: prepared ? [character("Columbina", "ApprenticesNotes")] : [],
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } }
      const { explanation } = observedDamage(input)
      expect(parameterRef(explanation, actionId, "a1-veil-stack-count"))
        .toMatchObject({ status: prepared ? "applied" : "condition_unmet" })
      if (!prepared) expect(parameterRef(explanation, actionId, "a1-veil-stack-count")?.reason).toContain("有效资格不满足")
    }
  })

  it("observes the last adopted automatic preparation without re-querying capabilities or combining cases", () => {
    const actionId = "skirk.burst.havoc_ruin.slash"
    const resource = "prepared-burst-excess-subtlety"
    const ready = "prepared-burst-ready"
    for (const constellation of [0, 1, 2, 6]) for (const withRifts of [false, true]) {
      const primary = character("Skirk", "DullBlade", constellation)
      const { result, explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        teammates: withRifts ? [character("Barbara", "ApprenticesNotes")] : [],
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      expect(result.rotation.events.length > 0).toBe(withRifts || constellation >= 2)
      const state = constellation < 2 ? "locked" : withRifts ? "condition_unmet" : "applied"
      expect(preparedRef(explanation, actionId, resource)).toMatchObject({ status: state })
      expect(preparedRef(explanation, actionId, ready)).toMatchObject({ status: state })
      expect(preparedRef(explanation, actionId, resource, 2)).toMatchObject({
        status: constellation < 2 ? "locked" : withRifts ? "applied" : "condition_unmet"
      })
      if (constellation >= 2) {
        expect(preparedRef(explanation, actionId, resource)?.reason).toContain(withRifts ? "被后续档位覆盖" : "取值5")
        if (withRifts) expect(preparedRef(explanation, actionId, resource, 2)?.reason).toContain("取值22")
      }
    }
    const primary = character("Skirk", "DullBlade", 2)
    const normal = "skirk.skill.seven_phase_flash.normal.fifth_hit"
    const { explanation } = observedDamage({ ...scenario, primary, targetActionId: normal,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
    expect(preparedRef(explanation, actionId, resource)).toMatchObject({ status: "metric_irrelevant" })
    for (const enabled of [false, true]) expect(() => evaluateScenario({ ...scenario, primary, targetActionId: actionId,
      conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId,
        actionParameters: { [resource]: 22 } } }, db, { collectConstellationExplanation: enabled }))
      .toThrow("cannot be overridden")
  })

  it("keeps mutually exclusive prepared bolts and empty-event conditions distinct", () => {
    const primary = character("Cyno", "BeginnersProtector", 6)
    const parameter = "prepared-duststalker-bolt-count"
    const action = "cyno.constellation.6.raiment_just_scorer.duststalker_bolt."
    for (const radiance of [false, true]) for (const stellar of [false, true]) {
      const actionId = action + (stellar ? "stellar_superconduct" : "no_reaction")
      const { result, explanation } = observedDamage({ ...scenario, primary, targetActionId: actionId,
        teammates: radiance ? [character("Sandrone", "WasterGreatsword")] : [],
        conditions: { activeEffectIds: [], enemyCount: 1, onFieldBuildId: primary.buildId } })
      const applicable = radiance === stellar
      expect(result.rotation.events).toHaveLength(applicable ? 1 : 0)
      expect(preparedRef(explanation, actionId, parameter)).toMatchObject({
        status: applicable ? "applied" : "condition_unmet"
      })
      if (!applicable) expect(preparedRef(explanation, actionId, parameter)?.reason).toContain("资格不满足")
      const otherAction = action + (stellar ? "no_reaction" : "stellar_superconduct")
      expect(preparedRef(explanation, otherAction, parameter)).toMatchObject({ status: "metric_irrelevant" })
    }
  })
})
