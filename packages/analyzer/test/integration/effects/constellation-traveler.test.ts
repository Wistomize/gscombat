import { auditCombatConstellations, getCharacterCombatCoverage, raidenNationalBuiltinBuild,
  raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario, TravelerElement } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"
import { resolveEffectiveTalentLevel } from "../../../src/core/talent-levels.js"
import { findCapabilityProviders } from "../../../src/scenario/capabilities.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())
const elements: readonly TravelerElement[] = ["anemo", "geo", "electro", "dendro", "hydro", "pyro", "cryo"]
const energyRecharge = "traveler.anemo.constellation.2.energy_recharge"
const cryoMastery = "traveler.cryo.constellation.2.active_character.elemental_mastery"
const cryoDamage = "traveler.cryo.constellation.6.party_stellar_damage_bonus"
const geoCritRate = "traveler.geo.constellation.1.invincible_stonewall.foreground.crit_rate"
const anemoResistance = "traveler.anemo.constellation.6.anemo.resistance_shred"
const absorption = (element: string) => `traveler.anemo.constellation.6.absorption.${element}`
const absorbedResistance = (element: string) => `traveler.anemo.constellation.6.absorbed_${element}.resistance_shred`
const electroResistance = "traveler.electro.constellation.2.electro.resistance_shred"
const dendroMastery = "traveler.dendro.passive.verdant_overgrowth.foreground.elemental_mastery"
const lamp = (element: string) => `traveler.dendro.constellation.6.withered_aggregation.${element}_lamp.party_damage_bonus`

function build(characterId: string, constellation = 0, element?: TravelerElement,
  gender: "male" | "female" = "female"): CharacterBuild {
  const weaponType = db.getCharacter(characterId)!.weaponType
  const weaponId = { sword: "DullBlade", claymore: "WasterGreatsword", catalyst: "ApprenticesNotes",
    polearm: "BeginnersProtector", bow: "HuntersBow" }[weaponType]
  if (!weaponId) throw new Error(`Missing test weapon for ${characterId}`)
  return { ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: `traveler-review.${characterId}`,
    constellation, artifacts: [], level: 90, ascension: 6, talents: { normal: 10, skill: 10, burst: 10 },
    ...(element ? { variant: { kind: "traveler", element, gender } as const } : {}),
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function evaluate(primary: CharacterBuild, actionId: string, teammates: CharacterBuild[] = [],
  conditions: Partial<EvaluationScenario["conditions"]> = {},
  intervention: Parameters<typeof evaluateScenario>[2] = {}) {
  return evaluateScenario({ ...raidenNationalBuiltinScenario, primary, teammates, targetActionId: actionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
      onFieldBuildId: primary.buildId, ...conditions } }, db, intervention)
}

describe("Traveler form-owned cumulative constellations", () => {
  it("owns all 42 ranks and resolves each form's C3/C5 once for either gender", () => {
    const coverage = getCharacterCombatCoverage("Traveler")!
    expect(coverage.constellations).toHaveLength(42)
    expect(auditCombatConstellations(coverage, coverage.constellations!).errors).toEqual([])
    for (const element of elements) {
      expect(coverage.constellations!.filter(entry => entry.source.travelerElement === element)
        .map(entry => entry.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      const skillRank = ["anemo", "geo", "electro", "cryo"].includes(element) ? 5 : 3
      for (const gender of ["male", "female"] as const) for (const constellation of [0, 2, 3, 5, 6]) {
        const source = build("Traveler", constellation, element, gender)
        for (const slot of ["normal", "skill", "burst"] as const) {
          const threshold = slot === "normal" ? Infinity : slot === "skill" ? skillRank : 8 - skillRank
          const resolved = resolveEffectiveTalentLevel({ build: source, talentSlot: slot })
          expect(resolved.talentLevel).toBe(constellation >= threshold ? 13 : 10)
          expect(resolved.bonuses).toHaveLength(constellation >= threshold ? 1 : 0)
        }
        expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
      }
    }
  })

  it("never projects Cryo source stats or team buffs from the six other forms", () => {
    const primary = build("Sandrone"), teammates = [build("Kaeya"), build("Lisa")]
    const action = "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"
    for (const element of elements) for (const constellation of [0, 2, 6]) {
      const source = build("Traveler", constellation, element)
      const output = evaluate(primary, action, [source, ...teammates], {
        activeEffectIds: element === "anemo" && constellation === 6 ? [absorption("electro")] : []
      })
      const cryoEffects = output.appliedEffects.filter(effect => effect.id.startsWith("traveler.cryo."))
      if (element !== "cryo") expect(cryoEffects).toEqual([])
      else {
        expect(cryoEffects.find(effect => effect.id === cryoMastery)?.value).toBe(constellation >= 2 ? 120 : undefined)
        expect(cryoEffects.find(effect => effect.id === cryoDamage)?.value).toBe(constellation >= 6 ? 0.4 : undefined)
        expect(cryoEffects.find(effect => effect.id === "traveler.cryo.passive.stellar_benediction.base_damage_bonus")?.value)
          .toBeGreaterThan(0)
      }
      expect(output.appliedEffects.some(effect => effect.id === energyRecharge)).toBe(false)
    }
    for (const element of elements.filter(value => value !== "cryo")) {
      const source = build("Traveler", 6, element)
      const actionId = getCharacterCombatCoverage("Traveler")!.actions.find(action => action.travelerElement === element)!.id
      expect(evaluate(source, actionId, teammates, { activeEffectIds: element === "anemo" ? [absorption("electro")] : [] })
        .appliedEffects.some(effect => effect.id.startsWith("traveler.cryo.")))
        .toBe(false)
    }
  })

  it("adds Anemo C2's unconditional recharge only to its owner, cumulatively and without manual selection", () => {
    const actionId = "traveler.anemo.skill.palm_vortex.initial_gust"
    const baseline = evaluate(build("Traveler", 1, "anemo"), actionId)
    for (const constellation of [2, 3, 6]) {
      const source = build("Traveler", constellation, "anemo")
      const output = evaluate(source, actionId)
      expect(output.appliedEffects.find(effect => effect.id === energyRecharge)).toMatchObject({ value: 0.16,
        sourceId: source.buildId })
      expect(output.stats.energyRecharge - baseline.stats.energyRecharge).toBeCloseTo(0.16)
    }
    const declaration = getCharacterCombatCoverage("Traveler")!.actionEffects!.find(effect => effect.id === energyRecharge)!
    expect(declaration.activation).toBe("automatic")
    expect(declaration.requiresSourceOnField).toBeUndefined()
    expect(declaration.requiresRecipientOnField).toBeUndefined()
    expect(declaration.source).toMatchObject({ travelerElement: "anemo", minimumSourceConstellation: 2 })
  })

  it("prepares Anemo C6 resistance and automatically absorbs the only eligible element for front or off-field damage", () => {
    const actionId = "traveler.anemo.skill.palm_vortex.initial_gust", source = build("Traveler", 6, "anemo")
    expect(evaluate(source, actionId).appliedEffects.find(effect => effect.id === anemoResistance))
      .toMatchObject({ target: "enemyResistanceReduction", value: 0.2, sourceId: source.buildId })
    expect(evaluate(build("Traveler", 5, "anemo"), actionId).appliedEffects.some(effect => effect.id === anemoResistance))
      .toBe(false)
    for (const [characterId, element, action] of [
      ["Diluc", "pyro", "diluc.skill.searing_onslaught.first_hit"],
      ["Xingqiu", "hydro", "xingqiu.skill.fatal_rainscreen"],
      ["Lisa", "electro", "lisa.skill.violet_arc.point_press"],
      ["Kaeya", "cryo", "kaeya.skill.frostgnaw"]
    ] as const) {
      const output = evaluate(build(characterId), action, [source])
      expect(output.appliedEffects.filter(effect => effect.id.startsWith("traveler.anemo.constellation.6.absorbed_")))
        .toEqual([expect.objectContaining({ id: absorbedResistance(element), value: 0.2, sourceId: source.buildId })])
    }
    const offField = build("Fischl")
    for (const onFieldBuildId of [source.buildId, undefined]) {
      const output = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: offField, teammates: [source],
        targetActionId: "fischl.skill.nightrider.oz.level_one_bolt", externalBuffs: [],
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) }
      }, db)
      expect(output.appliedEffects.find(effect => effect.id === absorbedResistance("electro")))
        .toMatchObject({ value: 0.2, sourceId: source.buildId })
    }
  })

  it("keeps Anemo C6 absorption a single party choice independent of the damage element", () => {
    const source = build("Traveler", 6, "anemo"), pyro = build("Diluc"), electro = build("Lisa")
    const actionId = "diluc.skill.searing_onslaught.first_hit"
    expect(() => evaluate(pyro, actionId, [source, electro])).toThrow(/请选择一种/)
    const selectedPyro = evaluate(pyro, actionId, [source, electro], { activeEffectIds: [absorption("pyro")] })
    expect(selectedPyro.appliedEffects.find(effect => effect.id === absorbedResistance("pyro")))
      .toMatchObject({ value: 0.2 })
    const selectedElectro = evaluate(pyro, actionId, [source, electro], { activeEffectIds: [absorption("electro")] })
    expect(selectedElectro.appliedEffects.some(effect => effect.id.startsWith("traveler.anemo.constellation.6.absorbed_")))
      .toBe(false)
    const electroOutput = evaluate(electro, "lisa.skill.violet_arc.point_press", [source, pyro],
      { activeEffectIds: [absorption("electro")] })
    expect(electroOutput.appliedEffects.find(effect => effect.id === absorbedResistance("electro")))
      .toMatchObject({ value: 0.2 })
    expect(() => evaluate(pyro, actionId, [source, electro],
      { activeEffectIds: [absorption("pyro"), absorption("electro")] })).toThrow(/只能选择一种/)
    expect(() => evaluate(pyro, actionId, [source, electro], { activeEffectIds: [absorption("hydro")] }))
      .toThrow(/不满足当前队伍/)
    expect(() => evaluate(pyro, actionId, [build("Traveler", 5, "anemo")], { activeEffectIds: [absorption("pyro")] }))
      .toThrow(/不满足当前队伍/)
  })

  it("uses uncapped Dendro A4 mastery scaling and retains its ascension gate", () => {
    const actionId = "traveler.dendro.skill.razorgrass_blade"
    for (const gender of ["male", "female"] as const) for (const elementalMastery of [0, 100, 200, 1000]) {
      const source = build("Traveler", 6, "dendro", gender)
      const output = evaluate(source, actionId, [], {}, { artifactStatDeltas: { elemental_mastery: elementalMastery } })
      const trace = output.rotation.events[0]!.trace.find(entry => entry.kind === "damage_bonus")!
      if (trace.kind !== "damage_bonus") throw new Error("Expected regular damage bonus")
      // A1's prepared 60 mastery also feeds A4; C6 independently grants 12% Dendro damage.
      expect(trace.bonus).toBeCloseTo((elementalMastery + 60) * 0.0015 + 0.12)
    }
    const source = { ...build("Traveler", 6, "dendro"), level: 50, ascension: 3,
      talents: { normal: 1, skill: 1, burst: 1 } }
    const output = evaluate(source, actionId, [], {}, { artifactStatDeltas: { elemental_mastery: 1000 } })
    expect(output.rotation.events[0]!.trace.find(entry => entry.kind === "damage_bonus"))
      .toMatchObject({ bonus: 0.12 })
  })

  it("prepares Dendro A1 only for the real foreground and keeps C6 Hydro/Electro conversion mutually exclusive", () => {
    const source = build("Traveler", 6, "dendro"), hydro = build("Xingqiu"), electro = build("Lisa")
    const actionId = "xingqiu.skill.fatal_rainscreen"
    for (const constellation of [0, 4, 6]) {
      const output = evaluate(hydro, actionId, [{ ...source, constellation }])
      expect(output.appliedEffects.filter(effect => effect.id === dendroMastery)).toEqual([
        expect.objectContaining({ value: 60, sourceId: source.buildId })])
      expect(output.appliedEffects.some(effect => effect.target === "damageBonus" && effect.id.startsWith(lamp("hydro"))))
        .toBe(constellation === 6)
    }
    const unascended = { ...source, ascension: 0, level: 20, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(evaluate(hydro, actionId, [unascended]).appliedEffects.some(effect => effect.id === dendroMastery ||
      effect.id.startsWith("traveler.dendro.constellation.6."))).toBe(false)
    expect(() => evaluate(hydro, actionId, [source, electro])).toThrow(/请选择一种/)
    const selected = evaluate(hydro, actionId, [source, electro], { activeEffectIds: [lamp("hydro")] })
    const other = evaluate(hydro, actionId, [source, electro], { activeEffectIds: [lamp("electro")] })
    expect(selected.stats.damageBonus - other.stats.damageBonus).toBeCloseTo(0.12)
    expect(() => evaluate(hydro, actionId, [source, electro], { activeEffectIds: [lamp("hydro"), lamp("electro")] }))
      .toThrow(/只能选择一种/)
    const offField = build("Fischl")
    for (const onFieldBuildId of [source.buildId, undefined]) {
      const output = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: offField, teammates: [source],
        targetActionId: "fischl.skill.nightrider.oz.level_one_bolt", externalBuffs: [],
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) } }, db)
      expect(output.appliedEffects.some(effect => effect.id === dendroMastery ||
        (effect.target === "damageBonus" && effect.id.startsWith("traveler.dendro.constellation.6.")))).toBe(false)
    }
    const pyro = evaluate(build("Diluc"), "diluc.skill.searing_onslaught.first_hit", [source])
    expect(pyro.appliedEffects.some(effect => effect.id.startsWith(lamp("pyro")))).toBe(false)
  })

  it("replaces Cryo C2's foreground 60 mastery with 120 only when that recipient has its own stellar capability", () => {
    const source = build("Traveler", 2, "cryo"), pyro = build("Diluc"), electro = build("Lisa")
    const values = (output: ReturnType<typeof evaluate>) => output.appliedEffects
      .filter(effect => effect.id.startsWith(cryoMastery)).map(effect => effect.value)
    for (const constellation of [0, 1, 2, 6]) {
      const output = evaluate(pyro, "diluc.skill.searing_onslaught.first_hit", [{ ...source, constellation }, electro])
      expect(values(output)).toEqual(constellation >= 2 ? [60] : [])
    }
    expect(values(evaluate(electro, "lisa.skill.violet_arc.point_press", [source]))).toEqual([120])
    expect(values(evaluate(build("Sucrose"), "sucrose.skill.astable_anemohypostasis_creation_6308", [source])))
      .toEqual([120])
    // Stellar Swirl is reachable through Sucrose; Sandrone supplies direct stellar damage, not an Anemo trigger.
    expect(values(evaluate(build("Sandrone"), "sandrone.normal.charged_attack.condensation_ray.stellar_superconduct",
      [source, build("Sucrose")])))
      .toEqual([120])
    const offField = build("Fischl")
    for (const onFieldBuildId of [source.buildId, undefined]) {
      const output = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: offField, teammates: [source],
        targetActionId: "fischl.skill.nightrider.oz.level_one_bolt", externalBuffs: [],
        conditions: { activeEffectIds: [cryoMastery], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) } }, db)
      expect(values(output)).toEqual([])
    }
  })

  it("automatically retains Cryo C6 for other front/off-field stellar damage without rewriting its own Q input", () => {
    const source = build("Traveler", 6, "cryo"), yae = build("YaeMiko"), mizuki = build("YumemizukiMizuki")
    const odette = build("Odette", 4)
    const yaeAction = "yae_miko.locked_passive.purification_proclamation.radiance.stellar_superconduct"
    const swirlAction = "yumemizuki_mizuki.skill.aisa_utamakura_pilgrimage.radiance_stellar_swirl_combo"
    const run = (primary: CharacterBuild, targetActionId: string, traveler: CharacterBuild, onFieldBuildId: string,
      teammates: CharacterBuild[] = []) =>
      evaluateScenario({ ...raidenNationalBuiltinScenario, primary, targetActionId, teammates: [traveler, ...teammates], externalBuffs: [],
        conditions: { activeEffectIds: [], enemyCount: 1, ...(onFieldBuildId ? { onFieldBuildId } : {}) } }, db)
    const bonus = (result: ReturnType<typeof run>) => {
      const entry = result.rotation.events[0]!.trace.find(entry => entry.kind === "special_reaction" &&
        entry.formula.kind === "special_reaction_damage_bonus")
      if (entry?.kind !== "special_reaction" || entry.formula.kind !== "special_reaction_damage_bonus") {
        throw new Error("Expected the dedicated stellar reaction bonus stage")
      }
      return entry.formula.bonus
    }
    for (const [primary, actionId, onFieldBuildId, teammates] of [
      [yae, yaeAction, yae.buildId, []], [mizuki, swirlAction, mizuki.buildId, []],
      [odette, "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_superconduct", source.buildId, [yae]],
      [odette, "odette.constellation.4.snow_swan_dream.coordinated_attack.stellar_swirl", mizuki.buildId, [mizuki]]
    ] as const) {
      const baseline = run(primary, actionId, { ...source, constellation: 5 }, onFieldBuildId, [...teammates])
      const result = run(primary, actionId, source, onFieldBuildId, [...teammates])
      expect(baseline.appliedEffects.some(effect => effect.id === cryoDamage)).toBe(false)
      expect(result.appliedEffects.filter(effect => effect.id === cryoDamage)).toEqual([
        expect.objectContaining({ sourceId: source.buildId, target: "specialReactionDamageBonus", value: 0.4 })])
      expect(bonus(result) - bonus(baseline)).toBeCloseTo(0.4)
      expect(result.actionExpectedDamage).toBeGreaterThan(baseline.actionExpectedDamage)
    }
    const ordinary = run(yae, "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt", source, yae.buildId)
    expect(ordinary.appliedEffects.some(effect => effect.id === cryoDamage)).toBe(false)
    const ownAction = "traveler.cryo.burst.ice_forged_edge.full_cold_radiance.stellar_superconduct"
    const ownDamage = [0, 8].map(stacks => {
      const result = evaluate(source, ownAction, [yae], { actionParameters: { "cold-radiance-stacks": stacks } })
      expect(result.appliedEffects.some(effect => effect.id === cryoDamage)).toBe(false)
      expect(result.stats.actionParameters?.["cold-radiance-stacks"]).toBe(stacks)
      return result.actionExpectedDamage
    })
    expect(ownDamage[1]).toBeGreaterThan(ownDamage[0]!)
    expect(source.talents).toEqual({ normal: 10, skill: 10, burst: 10 })
  })

  it("keeps the user-deferred Hydro C4/C6 explicitly unimplemented rather than treating them as damage or party shields", () => {
    const entries = getCharacterCombatCoverage("Traveler")!.constellations!
      .filter(entry => entry.source.travelerElement === "hydro" && [4, 6].includes(entry.source.rank))
    expect(entries).toHaveLength(2)
    for (const entry of entries) expect(entry.clauses).toEqual([
      expect.objectContaining({ status: "unimplemented", reason: expect.stringContaining("用户确认暂不新增") })])
  })

  it("unlocks Pyro C6's unoverridable Nightsoul first normal with three reaction results, never granting its crit to Q", () => {
    const baseId = "traveler.pyro.normal.nightsoul.first_hit"
    const variants = [baseId, `${baseId}.hydro_aura_vaporize`, `${baseId}.cryo_aura_melt`]
    const critId = "traveler.pyro.constellation.6.nightsoul_attacks.crit_damage"
    const c4Id = "traveler.pyro.constellation.4.ravaging_flame.follow_up.pyro_damage_bonus"
    const metrics = getCharacterCombatCoverage("Traveler")!.metrics!.filter(metric => variants.includes(metric.id))
    expect(metrics).toHaveLength(3)
    expect(metrics.every(metric => metric.minimumSourceConstellation === 6)).toBe(true)
    for (const gender of ["male", "female"] as const) {
      const source = build("Traveler", 6, "pyro", gender)
      const results = variants.map(actionId => evaluate(source, actionId))
      for (const result of results) {
        expect(result.rotation.events).toHaveLength(1)
        expect(result.rotation.events[0]!.trace.find(entry => entry.kind === "scaling"))
          .toMatchObject({ coefficient: 0.8789 })
        expect(result.rotation.events[0]!.trace.find(entry => entry.kind === "expected_crit"))
          .toMatchObject({ critDamage: 0.9 })
        expect(result.appliedEffects.filter(effect => effect.id === critId)).toEqual([
          expect.objectContaining({ sourceId: source.buildId, value: 0.4 })])
        expect(result.appliedEffects.filter(effect => effect.id === c4Id)).toEqual([
          expect.objectContaining({ sourceId: source.buildId, value: 0.2 })])
      }
      expect(results[1]!.actionExpectedDamage / results[0]!.actionExpectedDamage).toBeCloseTo(1.5)
      expect(results[2]!.actionExpectedDamage / results[0]!.actionExpectedDamage).toBeCloseTo(2)
      const q = evaluate(source, "traveler.pyro.burst.scorching_firestrike.hit")
      expect(q.appliedEffects.some(effect => effect.id === critId)).toBe(false)
      expect(q.appliedEffects.filter(effect => effect.id === c4Id)).toEqual([
        expect.objectContaining({ sourceId: source.buildId, value: 0.2 })])
      for (const actionId of variants) {
        expect(() => evaluate({ ...source, constellation: 5 }, actionId)).toThrow(/requires source constellation 6/)
        expect(() => evaluate(build("Traveler", 6, "cryo", gender), actionId)).toThrow()
      }
      const chongyun = build("Chongyun")
      expect(() => evaluate(source, baseId, [chongyun], { onFieldBuildId: chongyun.buildId })).toThrow()
      const infused = evaluate(source, baseId, [chongyun], { activeEffectIds: ["chongyun.skill.chonghuas_frost_field"] })
      expect(infused.actionExpectedDamage).toBeCloseTo(results[0]!.actionExpectedDamage)
    }
  })

  it("applies Pyro C4 to the same burst once, with cumulative unlocks and no teammate or form leakage", () => {
    const id = "traveler.pyro.constellation.4.ravaging_flame.follow_up.pyro_damage_bonus"
    const action = "traveler.pyro.burst.scorching_firestrike.hit"
    const c3 = evaluate(build("Traveler", 3, "pyro"), action)
    const c4 = evaluate(build("Traveler", 4, "pyro"), action)
    expect(c3.appliedEffects.some(effect => effect.id === id)).toBe(false)
    expect(c4.appliedEffects.filter(effect => effect.id === id)).toEqual([
      expect.objectContaining({ value: 0.2, target: "damageBonus" })])
    const bonus = c3.rotation.events[0]!.trace.find(entry => entry.kind === "damage_bonus")!
    expect(bonus.kind).toBe("damage_bonus")
    if (bonus.kind === "damage_bonus") {
      expect(c4.actionExpectedDamage / c3.actionExpectedDamage).toBeCloseTo((1 + bonus.bonus + 0.2) / (1 + bonus.bonus))
    }
    for (const constellation of [5, 6]) {
      const result = evaluate(build("Traveler", constellation, "pyro"), action, [], {}, { collectConstellationExplanation: true })
      expect(result.appliedEffects.filter(effect => effect.id === id)).toHaveLength(1)
      expect(result.constellationExplanation!.clauses.find(clause => clause.id === "traveler.pyro.c4.pyro-bonus")!
        .references.find(reference => reference.kind === "action_effect")).toMatchObject({ status: "applied" })
    }
    const teammate = evaluate(build("Diluc"), "diluc.skill.searing_onslaught.first_hit", [build("Traveler", 6, "pyro")])
    const otherForm = evaluate(build("Traveler", 6, "geo"), "traveler.geo.skill.starfell_sword.explosion")
    expect([teammate, otherForm].every(result => result.appliedEffects.every(effect => effect.id !== id))).toBe(true)
  })

  it("prepares Geo C1 only for the real foreground, with cumulative ranks and form isolation", () => {
    const primary = build("Collei"), actionId = "collei.burst.trump_card_kitty.initial_explosion"
    const baseline = evaluate(primary, actionId, [build("Traveler", 0, "geo")])
    for (const constellation of [1, 2, 6]) {
      const source = build("Traveler", constellation, "geo")
      const output = evaluate(primary, actionId, [source])
      expect(output.appliedEffects.filter(effect => effect.id === geoCritRate)).toEqual([
        expect.objectContaining({ sourceId: source.buildId, target: "critRate", value: 0.1 })
      ])
      expect(output.stats.critRate - baseline.stats.critRate).toBeCloseTo(0.1)
      const self = evaluate(source, "traveler.geo.skill.starfell_sword.explosion")
      expect(self.appliedEffects.filter(effect => effect.id === geoCritRate)).toHaveLength(1)
    }
    const offField = build("Emilie"), onField = build("Diluc")
    for (const onFieldBuildId of [onField.buildId, undefined]) {
      const output = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: offField, externalBuffs: [],
        targetActionId: "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack",
        teammates: [build("Traveler", 6, "geo"), onField],
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) }
      }, db)
      expect(output.appliedEffects.some(effect => effect.id === geoCritRate)).toBe(false)
    }
    for (const element of elements.filter(element => element !== "geo")) {
      const output = evaluate(primary, actionId, [build("Traveler", 6, element)])
      expect(output.appliedEffects.some(effect => effect.id === geoCritRate)).toBe(false)
    }
    expect(baseline.appliedEffects.some(effect => effect.id === geoCritRate)).toBe(false)
    const geoC2 = getCharacterCombatCoverage("Traveler")!.constellations!
      .find(entry => entry.source.travelerElement === "geo" && entry.source.rank === 2)!
    expect(geoC2.clauses[0]).toMatchObject({ status: "unimplemented", reason: expect.stringContaining("用户确认") })
  })

  it("retains Electro C2 enemy resistance reduction without applying a later thunder hit to Q's initial cast", () => {
    const primary = build("Lisa"), actionId = "lisa.skill.violet_arc.point_press"
    const baseline = evaluate(primary, actionId, [build("Traveler", 1, "electro")])
    expect(baseline.appliedEffects.some(effect => effect.id === electroResistance)).toBe(false)
    for (const constellation of [2, 3, 6]) {
      const source = build("Traveler", constellation, "electro")
      const output = evaluate(primary, actionId, [source])
      expect(output.appliedEffects.filter(effect => effect.id === electroResistance)).toEqual([
        expect.objectContaining({ target: "enemyResistanceReduction", value: 0.15, sourceId: source.buildId })
      ])
      const initial = evaluate(source, "traveler.electro.burst.bellowing_thunder.cast_hit", [primary])
      expect(initial.appliedEffects.some(effect => effect.id === electroResistance)).toBe(false)
    }
    const source = build("Traveler", 6, "electro"), offField = build("Fischl")
    for (const onFieldBuildId of [source.buildId, undefined]) {
      const output = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: offField, teammates: [source],
        targetActionId: "fischl.skill.nightrider.oz.level_one_bolt", externalBuffs: [],
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable",
          ...(onFieldBuildId === undefined ? {} : { onFieldBuildId }) }
      }, db)
      expect(output.appliedEffects.find(effect => effect.id === electroResistance)).toMatchObject({ value: 0.15 })
    }
    for (const element of elements.filter(element => element !== "electro")) {
      const output = evaluate(primary, actionId, [build("Traveler", 6, element)])
      expect(output.appliedEffects.some(effect => effect.id === electroResistance)).toBe(false)
    }
    const electroC6 = getCharacterCombatCoverage("Traveler")!.constellations!
      .find(entry => entry.source.travelerElement === "electro" && entry.source.rank === 6)!
    expect(electroC6.clauses[0]).toMatchObject({ status: "unimplemented", reason: expect.stringContaining("用户确认") })
  })

  it("uses Cryo E's fifteen-second cooldown, not its twelve-second star duration, for preparation opportunities", () => {
    for (const gender of ["male", "female"] as const) for (const constellation of [0, 4, 6]) {
      const primary = build("Traveler", constellation, "cryo", gender)
      const providers = (seconds: number, count: number) => findCapabilityProviders({
        builds: [primary], fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
        activeEffectIds: [], sourceBuildId: primary.buildId, recipientBuildId: primary.buildId, gameData: db,
        requirement: { kind: "skill_cast", provider: "source", recipient: "source",
          opportunityWindow: { seconds, minimum: count, maximum: count, measure: "casts" } }
      })
      expect(providers(13, 1).length).toBeGreaterThan(0)
      expect(providers(13, 2)).toEqual([])
      expect(providers(16, 2).length).toBeGreaterThan(0)
    }
  })

  it("prepares Electro amulet cooldown refunds only with an identified other foreground, after cooldown ratios", () => {
    const teammate = build("Lisa"), chongyun = build("Chongyun", 2)
    const query = (source: CharacterBuild, onFieldBuildId: string | null, seconds: number, count: number,
      teammates: CharacterBuild[] = [teammate], activeEffectIds: string[] = []) => findCapabilityProviders({
      builds: [source, ...teammates], fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId },
      activeEffectIds, sourceBuildId: source.buildId, recipientBuildId: source.buildId, gameData: db,
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { seconds, minimum: count, maximum: count, measure: "casts" } }
    })
    const refunds = (providers: ReturnType<typeof query>) => providers
      .flatMap(({ capability }) => capability.skillCast?.cooldownReductionSeconds ?? []).sort()
    for (const gender of ["male", "female"] as const) for (const constellation of [0, 1, 6]) {
      const source = build("Traveler", constellation, "electro", gender)
      expect(refunds(query(source, teammate.buildId, 10, constellation === 0 ? 1 : 2)))
        .toEqual(constellation === 0 ? [3] : [3, 4.5])
      // C1 replaces the two-amulet preparation; it does not subtract 3 + 4.5 seconds.
      expect(query(source, teammate.buildId, 6.1, 2)).toEqual([])
      const window = constellation === 0 ? 8.7 : 7.2
      expect(query(source, teammate.buildId, window, 2, [teammate, chongyun])).toEqual([])
      expect(query(source, teammate.buildId, window, 2, [teammate, chongyun],
        ["chongyun.skill.chonghuas_frost_field"]).length).toBeGreaterThan(0)
      // An owner implicitly considered off-field is not proof that a teammate picked up the amulets.
      for (const foreground of [null, source.buildId, "unknown-build"]) {
        expect(refunds(query(source, foreground, 10, 1))).toEqual([])
        expect(query(source, foreground, 10, 2)).toEqual([])
      }
      expect(refunds(query(source, null, 10, 1, []))).toEqual([])
      const unascended = { ...source, level: 20, ascension: 0, talents: { normal: 1, skill: 1, burst: 1 } }
      expect(refunds(query(unascended, teammate.buildId, 10, 1))).toEqual([])
    }
    for (const element of elements.filter(element => element !== "electro")) {
      const source = build("Traveler", 6, element)
      const providers = findCapabilityProviders({ builds: [source, teammate],
        fieldContext: { actionOwnerBuildId: source.buildId, onFieldBuildId: teammate.buildId },
        activeEffectIds: [], sourceBuildId: source.buildId, recipientBuildId: source.buildId, gameData: db,
        requirement: { kind: "skill_cast", provider: "source", recipient: "source" } })
      expect(refunds(providers)).toEqual([])
    }
  })
})
