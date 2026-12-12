import { bennettNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, expect, it, vi } from "vitest"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"
import * as capabilities from "../../../src/scenario/capabilities.js"
import * as sourceStats from "../../../src/evaluators/source-stats.js"
import { ConstellationExplanationCollector } from "../../../src/core/constellation-explanation.js"

const db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
afterAll(() => db.close())

function character(characterId: string, weaponId: string, constellation: number, setId?: string): CharacterBuild {
  return { ...structuredClone(bennettNationalBuiltinBuild), buildId: `equipment-observation.${characterId}`,
    characterId, constellation, talents: { normal: 10, skill: 10, burst: 10 },
    artifacts: setId ? bennettNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId })) : [],
    weapon: { weaponId, level: 90, ascension: 6, refinement: 1 } }
}

function scenario(primary: CharacterBuild, targetActionId: string, teammates: readonly CharacterBuild[] = []): EvaluationScenario {
  return { ...raidenNationalBuiltinScenario, primary, teammates: [...teammates], targetActionId, externalBuffs: [],
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: primary.buildId } }
}

/** Runs both modes through the real evaluator and checks all numeric fields and query counts. */
function observed(input: EvaluationScenario) {
  const calls = [vi.spyOn(db, "getCharacterSkillParameter"), vi.spyOn(capabilities, "findCapabilityProviders"),
    vi.spyOn(sourceStats, "resolveScenarioSourceStatMaps"), vi.spyOn(db, "getCharacter"), vi.spyOn(db, "getWeapon")]
  try {
    const plain = evaluateScenario(input, db)
    const counts = calls.map(call => call.mock.calls.length)
    calls.forEach(call => call.mockClear())
    const { constellationExplanation, ...result } = evaluateScenario(input, db, { collectConstellationExplanation: true })
    expect(result).toEqual(plain)
    expect(calls.map(call => call.mock.calls.length)).toEqual(counts)
    return { result, references: constellationExplanation!.clauses.flatMap(clause => clause.references) }
  } finally { calls.forEach(call => call.mockRestore()) }
}

/** Uses the real bounded opportunity query without inventing a damage action for background preparation. */
function expectCastCount(input: EvaluationScenario, seconds: number, count: number, refreshableMaximum?: number) {
  const providers = (minimum: number, maximum?: number) => capabilities.findCapabilityProviders({
    builds: [input.primary, ...input.teammates], sourceBuildId: input.primary.buildId,
    recipientBuildId: input.primary.buildId, gameData: db, activeEffectIds: input.conditions.activeEffectIds ?? [],
    fieldContext: { actionOwnerBuildId: input.primary.buildId, onFieldBuildId: input.conditions.onFieldBuildId ?? null },
    requirement: { kind: "skill_cast", provider: "source", recipient: "source",
      opportunityWindow: { seconds, measure: "casts", minimum,
        ...(maximum === undefined ? {} : { maximum }), ...(refreshableMaximum === undefined ? {} : { refreshableMaximum }) } }
  })
  expect(providers(count, count).length).toBeGreaterThan(0)
  expect(providers(count + 1)).toHaveLength(0)
}

it("retains talent levels only from the opportunity proof actually consumed by equipment", () => {
  const actionId = "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit"
  for (const equipped of [true, false]) {
    const primary = character("KaedeharaKazuha", "DullBlade", 6, equipped ? "PaleFlame" : undefined)
    const { references } = observed(scenario(primary, actionId))
    expect(references.find(reference => reference.kind === "talent_bonus" && reference.id === "skill"))
      .toMatchObject({ status: equipped ? "applied" : "metric_irrelevant" })
  }
  for (const constellation of [2, 3, 6]) for (const equipped of [true, false]) {
    const primary = character("Amber", equipped ? "Cloudforged" : "HuntersBow", constellation)
    const { references, result } = observed(scenario(primary, "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize"))
    expect(references.find(reference => reference.kind === "talent_bonus" && reference.id === "burst"))
      .toMatchObject({ status: constellation < 3 ? "locked" : equipped ? "applied" : "metric_irrelevant" })
    expect(result.appliedEffects.some(effect => effect.id === "weapon.cloudforged.energy-reduced.2-stack.elemental-mastery"))
      .toBe(equipped)
  }
  // The cooldown was queried, but the winning proof is Oz's independent four-hit profile, not a cast count.
  const fischl = observed(scenario(character("Fischl", "HuntersBow", 6, "PaleFlame"), "fischl.normal.auto.first_hit"))
  expect(fischl.result.appliedEffects.some(effect => effect.id === "artifact.pale-flame.4pc.skill-hit.2-stack.attack-percent"))
    .toBe(true)
  expect(fischl.references.find(reference => reference.kind === "talent_bonus" && reference.id === "skill")?.status)
    .not.toBe("applied")
})

it("retains a talent-table infusion duration only when the settled hit uses that window", () => {
  for (const constellation of [4, 5, 6]) for (const selected of [true, false]) {
    const primary = character("Chongyun", "WasterGreatsword", constellation)
    const input = scenario(primary, "chongyun.normal.auto.first_hit")
    input.conditions.activeEffectIds = selected ? ["chongyun.skill.chonghuas_frost_field"] : []
    const { references, result } = observed(input)
    expect(result.rotation.events[0]?.elementOverride?.id).toBe(selected ? "chongyun.skill.chonghuas_frost_field" : undefined)
    expect(references.find(reference => reference.kind === "talent_bonus" && reference.id === "skill"))
      .toMatchObject({ status: constellation < 5 ? "locked" : selected ? "applied" : "metric_irrelevant" })
    const unused = observed({ ...input, targetActionId: "chongyun.burst.spirit_blade_cloud_parting_star.single_blade" })
    expect(unused.references.find(reference => reference.kind === "talent_bonus" && reference.id === "skill")?.status)
      .not.toBe("applied")
  }
})

it("prepares Gorou's C1 refund once only for an identified Geo-damaging foreground teammate", () => {
  const noelle = character("Noelle", "WasterGreatsword", 0)
  const barbara = character("Barbara", "ApprenticesNotes", 0)
  const chongyun = character("Chongyun", "WasterGreatsword", 2)
  for (const constellation of [0, 1, 6]) {
    const primary = character("Gorou", "WhitelakeFrostfeather", constellation)
    const input = scenario(primary, "gorou.skill.inuzaka_all_round_defense", [noelle, barbara, chongyun])
    input.conditions.activeEffectIds = ["chongyun.skill.chonghuas_frost_field"]
    for (const foreground of [noelle.buildId, primary.buildId, barbara.buildId, undefined]) {
      if (foreground === undefined) delete input.conditions.onFieldBuildId
      else input.conditions.onFieldBuildId = foreground
      // A background Geo teammate cannot lend its hit capability to Barbara or an unknown foreground.
      expectCastCount(input, 8, constellation >= 1 && foreground === noelle.buildId ? 2 : 1)
    }
    input.conditions.onFieldBuildId = noelle.buildId
    expectCastCount(input, 8, constellation >= 1 ? 2 : 1, 3)
    expectCastCount(input, 15, 2) // 6.5 + 8.5 lands at the boundary, not 6.5 + 6.5.
    input.conditions.activeEffectIds = []
    expectCastCount(input, 8, 1)
    expectCastCount(input, 8.01, constellation >= 1 ? 2 : 1)
    expectCastCount(input, 18, 2) // One 2s refund cannot shorten the second 10s cooldown.
  }
  const primary = character("Gorou", "WhitelakeFrostfeather", 6)
  const ownDamage = observed(scenario(primary, "gorou.skill.inuzaka_all_round_defense", [noelle, chongyun]))
  expect(ownDamage.result.rotation.events).toHaveLength(1)
  expect(ownDamage.references.find(reference => reference.id.includes("gorou.c1.kit.skill-cast"))?.status)
    .not.toBe("applied")
})

it("uses Sara's one prepared refund for weapon stacks without repeating it or changing damage events", () => {
  const chongyun = character("Chongyun", "WasterGreatsword", 2)
  const actionId = "kujou_sara.skill.tengu_stormcall.ambush"
  const expectedDamage: number[] = []
  for (const constellation of [0, 1, 6]) {
    const primary = character("KujouSara", "WhitelakeFrostfeather", constellation)
    const input = scenario(primary, actionId, [chongyun])
    input.conditions.activeEffectIds = ["chongyun.skill.chonghuas_frost_field"]
    const count = constellation >= 1 ? 2 : 1
    expectCastCount(input, 8, count)
    expectCastCount(input, 8, count, 3) // The finite refund cannot indefinitely sustain three stacks.
    expectCastCount(input, 16, 2) // 7.5 + 8.5 is excluded at the exact window boundary.
    const { result, references } = observed(input)
    expect(result.appliedEffects.filter(effect => effect.id.startsWith("weapon.whitelake-frostfeather.") &&
      effect.target === "attackPercent")).toEqual([expect.objectContaining({ value: count * 0.08 })])
    expect(result.rotation.events).toHaveLength(1)
    expect(references.find(reference => reference.id.includes("kujou-sara.c1.kit.skill-cast")))
      .toMatchObject({ status: constellation >= 1 ? "applied" : "locked" })
    if (constellation <= 1) expectedDamage.push(result.actionExpectedDamage)
    input.conditions.activeEffectIds = []
    expectCastCount(input, 9, 1)
    expectCastCount(input, 9.01, count)
    expectCastCount(input, 19, 2)
    const unequipped = { ...input, primary: { ...primary, weapon: { ...primary.weapon, weaponId: "HuntersBow" } } }
    expect(observed(unequipped).references.find(reference => reference.id.includes("kujou-sara.c1.kit.skill-cast"))?.status)
      .not.toBe("applied")
    const sacrificial = { ...input, primary: { ...primary, weapon: { ...primary.weapon, weaponId: "SacrificialBow" } } }
    sacrificial.conditions = { ...input.conditions, activeEffectIds: ["chongyun.skill.chonghuas_frost_field"] }
    expectCastCount(sacrificial, 8, count + 1) // The existing single reset remains independent.
  }
  expect(expectedDamage[1]).toBeGreaterThan(expectedDamage[0]!)
})

it("uses Venti's cumulative Q reset only for equipment opportunities and the consumed stack proof", () => {
  const actionId = "venti.skill.skyward_sonnet.press"
  const capabilityId = "venti.c2.skill-reset"
  for (const constellation of [1, 2, 6]) {
    const primary = character("Venti", "WhitelakeFrostfeather", constellation)
    const stacks = constellation >= 2 ? 3 : 2
    const providers = (count: number) => capabilities.findCapabilityProviders({
      builds: [primary], sourceBuildId: primary.buildId, recipientBuildId: primary.buildId, gameData: db,
      activeEffectIds: [], fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
      requirement: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"],
        opportunityWindow: { seconds: 8, measure: "hits", minimum: count, maximum: count } }
    })
    expect(providers(stacks).length).toBeGreaterThan(0)
    expect(providers(stacks + 1)).toHaveLength(0)
    const { result, references } = observed(scenario(primary, actionId))
    expect(result.appliedEffects.filter(effect => effect.id.startsWith("weapon.whitelake-frostfeather.") &&
      effect.target === "attackPercent")).toEqual([expect.objectContaining({ value: stacks * 0.08 })])
    expect(result.rotation.events).toHaveLength(1)
    expect(references.find(reference => reference.kind === "capability" && reference.id.includes(capabilityId)))
      .toMatchObject({ status: constellation >= 2 ? "applied" : "locked" })
  }
  const unequipped = character("Venti", "HuntersBow", 2)
  expect(observed(scenario(unequipped, actionId)).references
    .find(reference => reference.id.includes(capabilityId))?.status).not.toBe("applied")
})

it("combines Yun Jin's own cooldown with Chongyun's selected field without increasing single-hit damage count", () => {
  const fieldId = "chongyun.skill.chonghuas_frost_field"
  const capabilityId = "yun-jin.c1.kit.skill-cast"
  const chongyun = character("Chongyun", "WasterGreatsword", 2)
  const expectedSkillDamage: number[] = []
  for (const [constellation, selected, count] of [[0, true, 1], [1, false, 1], [1, true, 2], [6, true, 2]] as const) {
    const primary = character("YunJin", "BeginnersProtector", constellation, "PaleFlame")
    const input = scenario(primary, "yun_jin.normal.auto.first_hit", [chongyun])
    input.conditions.activeEffectIds = selected ? [fieldId] : []
    const canCast = (source: CharacterBuild, minimum: number, maximum = minimum) => capabilities.findCapabilityProviders({
      builds: [primary, chongyun], sourceBuildId: source.buildId, recipientBuildId: source.buildId,
      activeEffectIds: input.conditions.activeEffectIds, gameData: db,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
      requirement: { kind: "skill_cast", provider: "source", recipient: "source",
        opportunityWindow: { seconds: 7, measure: "casts", minimum, maximum } }
    })
    expect(canCast(primary, count).length).toBeGreaterThan(0)
    expect(canCast(primary, count + 1)).toHaveLength(0)
    // Her C1 modifies her own cast profile, never her teammate's cooldown.
    expect(canCast(chongyun, 2)).toHaveLength(0)
    const { result, references } = observed(input)
    expect(result.appliedEffects.filter(effect => effect.id.startsWith("artifact.pale-flame.4pc.") &&
      effect.target === "attackPercent")).toEqual([expect.objectContaining({ value: count * 0.09 })])
    expect(result.rotation.events).toHaveLength(1)
    const proof = references.find(reference => reference.kind === "capability" && reference.id.includes(capabilityId))
    if (constellation === 0) expect(proof?.status).toBe("locked")
    else if (selected) expect(proof?.status).toBe("applied")
    else expect(proof?.status).not.toBe("applied")
    if (selected && constellation <= 1) expectedSkillDamage.push(
      evaluateScenario({ ...input, targetActionId: "yun_jin.skill.opening_flourish.press" }, db).actionExpectedDamage)
  }
  // Pale Flame's extra ATK does not improve the existing DEF-scaling E metric.
  expect(expectedSkillDamage).toHaveLength(2)
  expect(expectedSkillDamage[1]).toBe(expectedSkillDamage[0])
})

it("observes a consumed equipment trigger and its nested prerequisite without borrowing another owner's clauses", () => {
  const effectId = "artifact.tenacity-of-the-millelith.4pc.after-skill-hit.party-attack-percent"
  const capabilityId = "faruzan.constellation.6.prayerful_wind.pressurized_collapse.skill_hit"
  for (const constellation of [5, 6]) {
    const primary = character("Faruzan", "HuntersBow", constellation, "TenacityOfTheMillelith")
    const { result, references } = observed(scenario(primary, "faruzan.skill.wind_realm_of_nasamjnin.skill_damage"))
    expect(result.appliedEffects.some(effect => effect.id === effectId)).toBe(constellation === 6)
    expect(references.find(reference => reference.kind === "capability" && reference.id.includes(capabilityId)))
      .toMatchObject({ status: constellation === 6 ? "applied" : "locked" })
  }
  const primary = character("Fischl", "HuntersBow", 6)
  const faruzan = character("Faruzan", "HuntersBow", 6, "TenacityOfTheMillelith")
  const foreground = character("Bennett", "DullBlade", 0)
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectCapabilities")
  try {
    for (const knownForeground of [true, false]) {
      reads.mockClear()
      const input = scenario(primary, "fischl.skill.nightrider.oz.level_one_bolt", [faruzan, foreground])
      if (knownForeground) input.conditions.onFieldBuildId = foreground.buildId
      else delete input.conditions.onFieldBuildId
      const { result, references } = observed(input)
      expect(result.appliedEffects.some(effect => effect.id === effectId)).toBe(knownForeground)
      const proofs = reads.mock.calls.filter(([id]) => id === effectId).flatMap(([, , proof]) => proof)
      expect(proofs.some(read => read.capabilityId === capabilityId && read.sourceBuildId === faruzan.buildId))
        .toBe(knownForeground)
      expect(proofs.some(read => read.sourceBuildId === foreground.buildId)).toBe(knownForeground)
      expect(references.some(reference => reference.id.includes(capabilityId))).toBe(false)
    }
  } finally { reads.mockRestore() }
  const unequipped = character("Faruzan", "HuntersBow", 6)
  expect(observed(scenario(unequipped, "faruzan.skill.wind_realm_of_nasamjnin.skill_damage")).references
    .find(reference => reference.kind === "capability" && reference.id.includes(capabilityId))?.status).not.toBe("applied")
})

it("attributes consumed equipment stacks to the selected constellation cast proof, not merely a prepared kit", () => {
  for (const constellation of [3, 4]) {
    const primary = character("Chevreuse", "BeginnersProtector", constellation, "CrimsonWitchOfFlames")
    const { result, references } = observed(scenario(primary, "chevreuse.skill.short_range_rapid_interdiction_fire.press"))
    expect(result.appliedEffects.some(effect => effect.id ===
      `artifact.crimson-witch-of-flames.4pc.skill-cast.${constellation >= 4 ? 3 : 1}-stack.extra-pyro-damage-bonus`)).toBe(true)
    expect(references.filter(reference => reference.kind === "capability")).toContainEqual(expect.objectContaining({
      status: constellation >= 4 ? "applied" : "locked"
    }))
  }
  const unequipped = character("Chevreuse", "BeginnersProtector", 4)
  const unused = observed(scenario(unequipped, "chevreuse.skill.short_range_rapid_interdiction_fire.press")).references
    .filter(reference => reference.kind === "capability")
  expect(unused.length).toBeGreaterThan(0)
  expect(unused.every(reference => reference.status === "metric_irrelevant")).toBe(true)
})

it("retains the real cooldown provider through a teammate's weapon and does not borrow their clauses", () => {
  const primary = character("Chongyun", "WasterGreatsword", 2)
  const nilou = character("Nilou", "KeyOfKhajNisut", 0)
  for (const selected of [true, false]) {
    const input = scenario(primary, "chongyun.burst.spirit_blade_cloud_parting_star.single_blade", [nilou])
    input.conditions.activeEffectIds = selected ? ["chongyun.skill.chonghuas_frost_field"] : []
    const { result, references } = observed(input)
    expect(result.appliedEffects.some(effect => effect.id ===
      "weapon.key-of-khaj-nisut.grand-hymn.3-stack.party-source-final-hp-to-elemental-mastery" &&
      effect.sourceId === nilou.buildId)).toBe(true)
    expect(references.find(reference => reference.kind === "capability")?.status)
      .toBe(selected ? "applied" : "not_connected")
    expect(references.find(reference => reference.kind === "scenario_effect_option")?.status)
      .toBe(selected ? "applied" : "condition_unmet")
    expect(references.some(reference => reference.id.includes("nilou.c"))).toBe(false)
  }
})

it("records the selected reset proof in consumed ATK snapshots, not every tied cast alternative", () => {
  const primary = character("KaedeharaKazuha", "DullBlade", 6, "PaleFlame")
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectCapabilities")
  try {
    const { result, references } = observed(scenario(primary, "kaedehara_kazuha.constellation.6.crimson_momiji.anemo_normal_attack.first_hit"))
    const effectId = "artifact.pale-flame.4pc.skill-hit.2-stack.attack-percent"
    expect(result.appliedEffects.some(effect => effect.id === effectId)).toBe(true)
    expect(references.find(reference => reference.id.includes("kaedehara-kazuha.c1.skill-reset")))
      .toMatchObject({ status: "applied" })
    // The declaration puts C1 before the ordinary cast profile; tied maxima retain that first proof.
    const proofs = reads.mock.calls.filter(([id]) => id === effectId).flatMap(([, , proof]) => proof)
    expect(proofs.some(read => read.capabilityId.startsWith("kaedehara-kazuha.c1."))).toBe(true)
    expect(proofs.some(read => read.capabilityId === "kaedehara-kazuha.kit.skill-cast")).toBe(false)
  } finally { reads.mockRestore() }
})

it("retains the multi-kind witness and its nested trigger only when the artifact contribution is consumed", () => {
  const effectId = "artifact.nymphs-dream.4pc.mirrored-nymph.3-stack.attack-percent"
  const capabilityId = "baizhu.constellation.2.incisive-discernment.gossamer-sprite-splice.skill-hit"
  const actionId = "baizhu.skill.universal_diagnosis.gossamer_sprite.initial_hit"
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectCapabilities")
  try {
    for (const constellation of [1, 2, 6]) {
      reads.mockClear()
      const primary = character("Baizhu", "ApprenticesNotes", constellation, "NymphsDream")
      const { result, references } = observed(scenario(primary, actionId))
      expect(result.appliedEffects.find(effect => effect.id === effectId)).toMatchObject({ value: 0.25 })
      const proofs = reads.mock.calls.filter(([id]) => id === effectId).flatMap(([, , proof]) => proof)
      expect(proofs.some(read => read.capabilityId === capabilityId && read.sourceBuildId === primary.buildId))
        .toBe(constellation >= 2)
      // C2's skill plus native normal/charged hits already prove three kinds; don't credit every later alternative.
      expect(proofs.some(read => read.capabilityId === "baizhu.kit.skill_burst_hits")).toBe(constellation < 2)
      expect(references.find(reference => reference.kind === "capability" && reference.id.includes(capabilityId)))
        .toMatchObject({ status: constellation >= 2 ? "applied" : "locked" })
    }
    const unequipped = character("Baizhu", "ApprenticesNotes", 2)
    expect(observed(scenario(unequipped, actionId)).references
      .find(reference => reference.kind === "capability" && reference.id.includes(capabilityId))?.status).not.toBe("applied")
  } finally { reads.mockRestore() }
})

it("carries a shield's reaction and conversion prerequisites into the consumed weapon proof without extra queries", () => {
  const primary = character("Nahida", "MemoryOfDust", 0)
  const columbina = character("Columbina", "ApprenticesNotes", 1)
  const zibai = character("Zibai", "DullBlade", 0)
  const input = scenario(primary, "nahida.skill.all_schemes_to_know.press", [columbina, zibai])
  input.conditions.activeEffectIds = ["columbina.constellation.1.gravity_branch.lunar_crystallize"]
  const effectId = "weapon.memory-of-dust.golden-majesty.shielded.5-stack.attack-percent"
  const reads = vi.spyOn(ConstellationExplanationCollector.prototype, "effectCapabilities")
  try {
    const { result, references } = observed(input)
    expect(result.appliedEffects.find(effect => effect.id === effectId)).toMatchObject({ value: 0.4 })
    const proofs = reads.mock.calls.filter(([id]) => id === effectId).flatMap(([, , proof]) => proof)
    expect(proofs).toContainEqual({ sourceBuildId: columbina.buildId,
      capabilityId: "columbina.constellation.1.rain_sea_shield.prepared" })
    expect(proofs).toContainEqual({ sourceBuildId: columbina.buildId,
      capabilityId: "columbina.passive.reaction-conversion" })
    expect(proofs.some(read => read.sourceBuildId === zibai.buildId)).toBe(true)
    // A foreign dependency is preserved as evidence, but must not become the primary character's constellation.
    expect(references.some(reference => reference.id.startsWith("columbina."))).toBe(false)

    reads.mockClear()
    input.conditions.activeEffectIds = ["columbina.constellation.1.gravity_branch.lunar_bloom"]
    const unshielded = observed(input)
    expect(unshielded.result.appliedEffects.some(effect => effect.id === effectId)).toBe(false)
    expect(reads.mock.calls.filter(([id]) => id === effectId)).toHaveLength(0)
  } finally { reads.mockRestore() }
})
