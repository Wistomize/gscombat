import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import type { ArtifactStat, CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCoreCombatStats } from "../../../src/core/base-stats.js"
import { evaluateCombatMetric } from "../../../src/metrics/evaluate.js"
import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const weapons = {
  bow: "HuntersBow", catalyst: "ApprenticesNotes", claymore: "WasterGreatsword",
  polearm: "BeginnersProtector", sword: "DullBlade"
} as const

afterAll(() => gameData.close())

function build(characterId: string, constellation = 0): CharacterBuild {
  const character = gameData.getCharacter(characterId)
  if (!character) throw new Error(`Missing fixture character ${characterId}`)
  const weaponId = weapons[character.weaponType as keyof typeof weapons]
  if (!weaponId) throw new Error(`Missing fixture weapon for ${characterId}`)
  return {
    ...raidenNationalBuiltinBuild,
    artifacts: [],
    ascension: 6,
    buildId: `support-regression.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function addStat(source: CharacterBuild, stat: ArtifactStat, value: number): CharacterBuild {
  return {
    ...source,
    artifacts: [{
      id: "support-regression.stat", level: 20, mainStat: { stat, value }, rarity: 5,
      setId: "GladiatorsFinale", slot: "sands", substats: []
    }]
  }
}

function support(
  metricId: string,
  source: CharacterBuild,
  recipient = source,
  teammates = recipient.buildId === source.buildId ? [] : [recipient]
) {
  return evaluateCombatMetric({
    build: source,
    context: {
      onFieldBuildId: recipient.buildId,
      recipient: {
        buildId: recipient.buildId, currentHpFraction: 0.5, incomingHealingBonus: 0.2, isWithinSourceArea: true
      },
      teammates
    },
    gameData,
    metricId
  })
}

describe("support and HP metric semantic regressions", () => {
  it("uses the actual foreground HP for Bennett C0 in damage and healing without changing C1", () => {
    const jean = build("Jean")
    const attack = resolveCoreCombatStats(jean, gameData).attack
    for (const constellation of [0, 1]) {
      const bennett = build("Bennett", constellation)
      const bonus = resolveCoreCombatStats(bennett, gameData).baseAttack *
        (gameData.getCharacterSkillParameter("Bennett", "burst", 3, 10)! + 0.2 * constellation)
      for (const hp of [0.7, 0.701]) {
        const shared = { activeEffectIds: ["bennett.burst.field"], onFieldBuildId: jean.buildId, onFieldCurrentHpFraction: hp }
        const expected = attack + (hp > 0.7 || constellation ? bonus : 0)
        const damage = evaluateScenario({ ...raidenNationalBuiltinScenario,
          primary: jean, teammates: [bennett], externalBuffs: [], targetActionId: "jean.skill.gale_blade.press",
          conditions: { ...shared, enemyCount: 1, equipmentEffectMode: "maximum_reachable" }
        }, gameData)
        const heal = evaluateCombatMetric({ build: jean, metricId: "jean.burst.dandelion_breeze.party_healing",
          gameData, context: { ...shared, teammates: [bennett], recipient: { buildId: bennett.buildId,
            currentHpFraction: 1, isWithinSourceArea: true } } })
        expect(damage.stats.effectiveAttack).toBeCloseTo(expected)
        if (heal.kind !== "healing") throw new Error("Expected Jean's healing")
        expect(heal.scalingValue).toBeCloseTo(expected)
      }
    }
  })

  it("adds Iansan A1 and Xilonen A4 to the source snapshot exactly once", () => {
    const noelle = build("Noelle")
    const iansan = build("Iansan")
    const xilonen = build("Xilonen", 4)
    const atk = resolveCoreCombatStats(iansan, gameData)
    const def = resolveCoreCombatStats(xilonen, gameData)
    const c4 = "xilonen.constellation.4.such_a_transfiguration.source_samples.normal_attack.base_damage"
    const buff = "iansan.burst.the_three_principles_of_power.kinetic_scale.high_nightsoul_attack_bonus"
    const teammates = [iansan, xilonen, build("Xingqiu")]
    for (const selected of [false, true]) {
      const activeEffectIds = selected ? [c4, "iansan.passive.enhanced_resistance_training.precise_movement.attack_percent",
        "xilonen.passive.portable_armored_sheath.after_nightsoul_burst.defense_percent"] : [c4]
      const result = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: noelle, teammates, externalBuffs: [],
        targetActionId: "noelle.burst.sweeping_time.normal_attack_combo",
        conditions: { enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: noelle.buildId, activeEffectIds }
      }, gameData)
      const value = result.appliedEffects.find(effect => effect.id === buff)?.value
      expect(value).toBeCloseTo((atk.attack + atk.baseAttack * 0.2) * 0.27)
      expect(value).toBeCloseTo(support(buff, iansan, noelle, [noelle, xilonen, teammates[2]!]).value)
      expect(result.appliedEffects.find(effect => effect.id === c4)?.value).toBeCloseTo((def.defense + def.baseDefense * 0.2) * 0.65)
    }
  })

  it("keeps Chevreuse's Overload ATK separate from her Pyro/Electro-only resistance reduction", () => {
    const source = build("Chevreuse")
    const diluc = build("Diluc")
    const fischl = build("Fischl")
    const kaeya = build("Kaeya")
    const id = "chevreuse.passive.vertical_force_coordination.attack_bonus"
    const expected = Math.min(0.4, resolveCoreCombatStats(source, gameData).hp * 0.00001)
    for (const other of [build("Amber"), kaeya]) {
      const team = [diluc, fischl, other]
      for (const recipient of [diluc, fischl]) expect(support(id, source, recipient, team).value).toBeCloseTo(expected)
      const result = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: diluc,
        teammates: [source, fischl, other], externalBuffs: [], targetActionId: "diluc.skill.searing_onslaught.third_hit.no_reaction",
        conditions: { enemyCount: 1, equipmentEffectMode: "maximum_reachable", activeEffectIds: [], onFieldBuildId: diluc.buildId }
      }, gameData)
      expect(result.appliedEffects.find(effect => effect.id === id)?.value).toBeCloseTo(expected)
      expect(result.appliedEffects.find(effect => effect.id.endsWith("vanguards_coordinated_tactics.pyro_electro_resistance_reduction"))
        ?.value ?? 0).toBeCloseTo(other === kaeya ? 0 : 0.4)
    }
    expect(support(id, source, kaeya, [kaeya, fischl]).value).toBe(0)
    expect(support(id, source, diluc).value).toBe(0)
  })

  it("includes Lauma's C2 flat term exactly once after applying the effective burst level", () => {
    for (const [suffix, multiplier] of [["bloom_related_reaction_flat_damage_addition", 5],
      ["lunar_bloom_flat_damage_addition", 4]] as const) {
      for (const rank of [1, 2, 3, 6]) {
        const source = addStat(build("Lauma", rank), "elemental_mastery", 187)
        const metric = support("lauma.burst.pale_hymn." + suffix, source, build("Nefer"), [build("Nefer"), build("Barbara")])
        if (metric.kind !== "scalar" || !metric.scalingValue) throw new Error("Expected EM scalar")
        const ratio = gameData.getCharacterSkillParameter("Lauma", "burst", multiplier === 5 ? 2 : 3, rank >= 3 ? 13 : 10)!
        expect(metric.value).toBeCloseTo(metric.scalingValue * (ratio + (rank >= 2 ? multiplier : 0)))
        expect(metric.formula.value).toBeCloseTo(metric.value)
      }
    }
  })

  it("keeps native-element, source and ascension restrictions on auxiliary shares", () => {
    const sucrose = addStat(build("Sucrose"), "elemental_mastery", 187)
    const a1 = "sucrose.passive.catalyst_conversion.elemental_mastery_share"
    const a4 = "sucrose.passive.mollis_favonius.elemental_mastery_share"
    const diluc = build("Diluc")
    const venti = build("Venti")
    const low = { level: 50, ascension: 3, talents: { normal: 1, skill: 1, burst: 1 } }
    expect(support(a1, sucrose, diluc).value).toBe(50)
    expect(support(a1, sucrose, venti, [venti, diluc]).value).toBe(0)
    expect(support(a4, sucrose, sucrose, [diluc]).value).toBe(0)
    expect(support(a4, sucrose, venti).value).toBeGreaterThan(0)
    expect(support(a4, { ...sucrose, ...low }, diluc).value).toBe(0)
    const kazuha = addStat(build("KaedeharaKazuha"), "elemental_mastery", 187)
    expect(support("kaedehara_kazuha.passive.poetics_of_fuubutsu.elemental_damage_bonus",
      { ...kazuha, ...low }, diluc).value).toBe(0)
    const iansan = { ...build("Iansan"), ...low }
    expect(support("iansan.passive.kinetic_energy_gradient_test.warming_up.heal_tick", iansan, diluc).value).toBe(0)
  })

  it("distinguishes party eligibility from recipient identity and does not let C2 Geo samples unlock healing", () => {
    const noelle = build("Noelle")
    const gorou = build("Gorou")
    expect(support("gorou.skill.field.geo_damage_bonus", gorou, noelle).value).toBe(0)
    const geoTeam = [noelle, gorou]
    for (const rank of [0, 2]) {
      const xilonen = build("Xilonen", rank)
      expect(evaluateCombatMetric({ build: xilonen, gameData, context: { teammates: geoTeam },
        metricId: "xilonen.skill.source_samples.resistance_reduction" }).value).toBeCloseTo(rank === 2 ? 0.36 : 0)
      expect(support("xilonen.burst.healing_rhythm.heal_tick", xilonen, noelle, geoTeam).value).toBe(0)
    }
    for (const [source, metricId] of [
      [gorou, "gorou.skill.field.defense_buff"],
      [build("Iansan"), "iansan.burst.the_three_principles_of_power.kinetic_scale.high_nightsoul_attack_bonus"],
      [build("Zhongli"), "zhongli.skill.jade_shield.initial_absorption"],
      [build("Jahoda"), "jahoda.burst.hidden_aces_seven_tools_of_the_hunter.robot.heal_tick"]
    ] as const) {
      const result = evaluateCombatMetric({ build: source, metricId, gameData,
        context: { teammates: [noelle], onFieldBuildId: source.buildId,
          recipient: { buildId: noelle.buildId, isWithinSourceArea: true, currentHpFraction: 0.5 } } })
      expect(result.potentialValue).toBeGreaterThan(0)
      expect(result.value).toBe(0)
    }
  })

  it("uses the same prepared branch for the two songs and the Golden Chalice team restriction for Nilou", () => {
    const hydro = build("Barbara")
    const bonus = (character: string) => ({
      ...build(character, 4),
      artifacts: raidenNationalBuiltinBuild.artifacts.map((piece, i) => ({
        ...piece, setId: ["GladiatorsFinale", "WanderersTroupe", "ViridescentVenerer", "NoblesseOblige", "MaidenBeloved"][i]!,
        mainStat: i >= 2 ? { stat: "hp_percent" as const, value: 0.466 } : piece.mainStat, substats: []
      }))
    })
    const nilou = bonus("Nilou")
    const core = "nilou.passive.dreamy_dance_of_aeons.bountiful_core_damage_bonus"
    expect(support(core, nilou, hydro, [hydro, build("Collei")]).value).toBeGreaterThan(0)
    expect(support(core, nilou, hydro, [hydro, build("Collei"), build("Diluc")]).value).toBe(0)
    const source = bonus("Vodyanitsa")
    for (const vortex of [false, true]) {
      const party = [hydro, ...(vortex ? [build("Odette"), build("Sucrose")] : [build("Kaeya")])]
      const ordinary = support("vodyanitsa.passive.song.hydro-cryo.addition", source, hydro, party)
      const stellar = support("vodyanitsa.passive.song.stellar.addition", source, hydro, party)
      expect((vortex ? ordinary : stellar).value).toBe(0)
      expect((vortex ? stellar : ordinary).value).toBeGreaterThan(0)
    }
  })

  it("uses self-recipient shared attributes for healing but keeps conversion buffs before their own share", () => {
    const iansanHealing = "iansan.passive.kinetic_energy_gradient_test.warming_up.heal_tick"
    const iansanBuff = "iansan.burst.the_three_principles_of_power.kinetic_scale.high_nightsoul_attack_bonus"
    const jean = build("Jean")
    for (const constellation of [0, 2, 3, 6]) {
      const source = build("Iansan", constellation)
      const sourceStats = resolveCoreCombatStats(source, gameData)
      const beforeShare = sourceStats.attack + sourceStats.baseAttack * 0.2
      const buff = support(iansanBuff, source, source, [jean])
      const healing = support(iansanHealing, source, source, [jean])
      const offFieldHealing = support(iansanHealing, source, jean, [jean])
      if (healing.kind !== "healing" || offFieldHealing.kind !== "healing" || buff.kind !== "scalar") {
        throw new Error("Expected healing and attack-buff results")
      }
      expect(buff.scalingValue).toBeCloseTo(beforeShare)
      expect(buff.value).toBeCloseTo(beforeShare * 0.27)
      expect(healing.scalingValue).toBeCloseTo(beforeShare + buff.value)
      expect(offFieldHealing.scalingValue).toBeCloseTo(beforeShare)
      expect(healing.value).toBeCloseTo(healing.scalingValue * healing.percentage *
        (1 + healing.healingBonus + healing.incomingHealingBonus))
    }
    for (const constellation of [0, 4, 6]) {
      const source = addStat(build("YumemizukiMizuki", constellation), "elemental_mastery", 187)
      const metricId = "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal"
      const baseMastery = resolveCoreCombatStats(source, gameData).elementalMastery
      const self = support(metricId, source, source, [jean])
      const offField = support(metricId, source, jean, [jean])
      if (self.kind !== "healing" || offField.kind !== "healing") throw new Error("Expected healing")
      expect(self.scalingValue).toBeCloseTo(baseMastery * 1.1)
      expect(offField.scalingValue).toBeCloseTo(baseMastery)
      const pyro = build("Bennett")
      const withA4 = support(metricId, source, source, [pyro])
      if (withA4.kind !== "healing") throw new Error("Expected healing")
      expect(withA4.scalingValue).toBeCloseTo((baseMastery + 100) * 1.1)
      expect(withA4.percentage).toBeCloseTo(self.percentage)
    }
  })

  it("routes selected character field states through support source qualification and cumulative buffs", () => {
    const jean = build("Jean")
    const metricId = "jean.burst.dandelion_breeze.party_healing"
    const fieldId = "bennett.burst.field"
    const jeanAttack = resolveCoreCombatStats(jean, gameData).attack
    for (const constellation of [0, 1, 4, 5, 6]) {
      const bennett = build("Bennett", constellation)
      const ratio = gameData.getCharacterSkillParameter("Bennett", "burst", 3, constellation >= 5 ? 13 : 10)!
      const expectedBuff = resolveCoreCombatStats(bennett, gameData).baseAttack *
        (ratio + (constellation >= 1 ? 0.2 : 0))
      for (const foreground of [jean, bennett, undefined]) {
        for (const selected of [false, true]) {
          const healing = evaluateCombatMetric({ build: jean, metricId, gameData, context: {
            teammates: [bennett], ...(foreground ? { onFieldBuildId: foreground.buildId } : {}),
            activeEffectIds: selected ? [fieldId] : [],
            ...(selected ? { activeEffectSourceBuildIds: { [fieldId]: bennett.buildId } } : {}),
            recipient: { buildId: bennett.buildId, currentHpFraction: 1, isWithinSourceArea: true }
          } })
          if (healing.kind !== "healing") throw new Error("Expected Jean's healing")
          expect(healing.scalingValue).toBeCloseTo(jeanAttack +
            (selected && foreground?.buildId === jean.buildId ? expectedBuff : 0))
        }
      }
    }
    const bennett = build("Bennett", 6)
    const evaluate = (activeEffectIds: string[], teammates: CharacterBuild[], sourceId?: string) =>
      evaluateCombatMetric({ build: jean, metricId, gameData, context: {
        teammates, onFieldBuildId: jean.buildId, activeEffectIds,
        ...(sourceId ? { activeEffectSourceBuildIds: { [fieldId]: sourceId } } : {}),
        recipient: { buildId: jean.buildId, currentHpFraction: 1, isWithinSourceArea: true }
      } })
    expect(() => evaluate([fieldId], [])).toThrow(/eligible character source/)
    expect(() => evaluate([fieldId], [bennett], jean.buildId)).toThrow(/eligible character source/)
    const anotherBennett = { ...build("Bennett"), buildId: "support-regression.Bennett.other" }
    expect(() => evaluate([fieldId], [bennett, anotherBennett])).toThrow(/multiple eligible character sources/)
    expect(() => evaluate([fieldId, fieldId], [bennett])).toThrow(/duplicate active effect/)
    expect(() => evaluate(["unknown.character.field"], [bennett])).toThrow(/not registered/)
    expect(() => evaluate([], [bennett], bennett.buildId)).toThrow(/no matching active effect/)
    expect(() => evaluate(["bennett.constellation.1.grand_expectation.field_attack_bonus"], [build("Bennett")]))
      .toThrow(/eligible character source/)
  })

  it("uses party base-attack shares and their cumulative talent levels in healing source panels", () => {
    const jean = build("Jean")
    const metricId = "jean.burst.dandelion_breeze.party_healing"
    const jeanAttack = resolveCoreCombatStats(jean, gameData).attack
    for (const constellation of [0, 4, 5, 6]) {
      const sara = build("KujouSara", constellation)
      const saraBaseAttack = resolveCoreCombatStats(sara, gameData).baseAttack
      const ratio = gameData.getCharacterSkillParameter("KujouSara", "skill", 1, constellation >= 5 ? 13 : 10)!
      const expectedBuff = saraBaseAttack * ratio
      const shared = support("kujou_sara.skill.tengu_stormcall.ambush.attack_buff", sara, jean, [jean])
      expect(shared.value).toBeCloseTo(expectedBuff)
      const damage = evaluateScenario({ ...raidenNationalBuiltinScenario,
        primary: jean, teammates: [sara], externalBuffs: [], targetActionId: "jean.skill.gale_blade.press",
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: jean.buildId }
      }, gameData)
      expect(damage.appliedEffects.find(effect => effect.id === "kujou_sara.skill.tengu_stormcall.ambush.attack_buff")?.value)
        .toBeCloseTo(expectedBuff)
      for (const foreground of [jean, sara]) {
        const healing = evaluateCombatMetric({ build: jean, metricId, gameData, context: {
          teammates: [sara], onFieldBuildId: foreground.buildId,
          recipient: { buildId: sara.buildId, currentHpFraction: 0.5, isWithinSourceArea: true }
        } })
        if (healing.kind !== "healing") throw new Error("Expected Jean's healing")
        expect(healing.scalingValue).toBeCloseTo(jeanAttack + expectedBuff)
        expect(healing.value).toBeCloseTo((healing.scalingValue * healing.percentage + healing.flatAmount) *
          (1 + healing.healingBonus + healing.incomingHealingBonus))
      }
      const bennett = build("Bennett", 6)
      const baseAttackBuff = support("bennett.burst.field.attack_buff", bennett, bennett, [sara])
      if (baseAttackBuff.kind !== "stat_buff") throw new Error("Expected base-attack buff")
      expect(baseAttackBuff.scalingValue).toBeCloseTo(resolveCoreCombatStats(bennett, gameData).baseAttack)
      expect(support("bennett.burst.field.heal_tick", bennett, bennett, [sara]).value)
        .toBeCloseTo(support("bennett.burst.field.heal_tick", bennett).value)
    }
  })

  it("uses existing fixed and final-attack party shares in support panels", () => {
    const jean = build("Jean")
    for (const [characterId, constellation] of [["Iansan", 0], ["Iansan", 5],
      ["Nicole", 0], ["Nicole", 2], ["Nicole", 6], ["Prune", 5], ["Prune", 6]] as const) {
      const source = build(characterId, constellation)
      const teammates = characterId === "Prune" ? [source, build("Kaeya")] : [source]
      const damage = evaluateScenario({ ...raidenNationalBuiltinScenario, primary: jean, teammates,
        targetActionId: "jean.skill.gale_blade.press", externalBuffs: [],
        conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable", onFieldBuildId: jean.buildId }
      }, gameData)
      const healing = evaluateCombatMetric({ build: jean, gameData,
        metricId: "jean.burst.dandelion_breeze.party_healing", context: {
          teammates, onFieldBuildId: jean.buildId,
          recipient: { buildId: jean.buildId, currentHpFraction: 1, isWithinSourceArea: true }
        } })
      if (healing.kind !== "healing") throw new Error("Expected Jean's healing")
      expect(healing.scalingValue, `${characterId} C${constellation}`).toBeCloseTo(damage.stats.effectiveAttack)
      if (characterId === "Prune") {
        expect(healing.scalingValue - resolveCoreCombatStats(jean, gameData).attack)
          .toBeCloseTo(constellation === 6 ? 350 : 0)
      } else {
        expect(healing.scalingValue).toBeGreaterThan(resolveCoreCombatStats(jean, gameData).attack)
      }
      if (characterId === "Iansan" || characterId === "Prune") {
        const backgroundHealing = evaluateCombatMetric({ build: jean, gameData,
          metricId: "jean.burst.dandelion_breeze.party_healing", context: {
            teammates, onFieldBuildId: source.buildId,
            recipient: { buildId: jean.buildId, currentHpFraction: 1, isWithinSourceArea: true }
          } })
        if (backgroundHealing.kind !== "healing") throw new Error("Expected Jean's healing")
        expect(backgroundHealing.scalingValue).toBeCloseTo(resolveCoreCombatStats(jean, gameData).attack)
      }
    }
  })

  it("includes only unlocked automatic source HP in support panels", () => {
    const metricId = "diona.skill.icy_paws.press.base_absorption"
    const c5 = support(metricId, build("Diona", 5))
    const c6 = support(metricId, build("Diona", 6))
    if (c5.kind !== "scalar" || c6.kind !== "scalar") throw new Error("Expected shield scalars")
    const core = resolveCoreCombatStats(build("Diona", 6), gameData)
    expect(c5.scalingValue).toBeCloseTo(core.hp)
    expect(c6.scalingValue).toBeCloseTo(core.hp + core.baseHp * 0.25)
    expect(c6.value).toBeGreaterThan(c5.value)
  })

  it("uses HP rather than attack for Diona healing and Layla burst damage", () => {
    const diona = build("Diona")
    const healId = "diona.burst.signature_mix.heal_tick"
    const healing = support(healId, diona)
    if (healing.kind !== "healing") throw new Error("Expected healing")
    expect(healing.scalingStat).toBe("hp")
    expect(healing.value).toBeCloseTo(
      (resolveCoreCombatStats(diona, gameData).hp * healing.percentage + healing.flatAmount) * 1.2
    )
    expect(support(healId, addStat(diona, "atk", 100)).value).toBeCloseTo(healing.value)
    expect(support(healId, addStat(diona, "hp", 1000)).value - healing.value)
      .toBeCloseTo(1000 * healing.percentage * 1.2)

    const scenario = {
      ...raidenNationalBuiltinScenario,
      conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" as const },
      externalBuffs: [], primary: build("Layla", 6), teammates: [],
      targetActionId: "layla.burst.dream_of_the_star_stream_shaker.starlight_slug.single_hit"
    }
    const baseline = evaluateScenario(scenario, gameData)
    expect(baseline.rotation.events[0]?.trace[0]).toMatchObject({ kind: "scaling", stat: "hp" })
    expect(evaluateScenario(scenario, gameData, { artifactStatDeltas: { atk: 100 } }).actionExpectedDamage)
      .toBeCloseTo(baseline.actionExpectedDamage)
    const extraHp = evaluateScenario(scenario, gameData, { artifactStatDeltas: { hp: 1000 } })
    expect(extraHp.actionExpectedDamage / baseline.actionExpectedDamage)
      .toBeCloseTo((baseline.stats.effectiveHp + 1000) / baseline.stats.effectiveHp)
  })

  it("adds Sayu C6 mastery healing before healing multipliers and caps only that term", () => {
    const metricId = "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick"
    for (const extraMastery of [100, 1904, 2104]) {
      const c5 = addStat(build("Sayu", 5), "elemental_mastery", extraMastery)
      const c6 = { ...c5, constellation: 6 }
      const before = support(metricId, c5)
      const after = support(metricId, c6)
      const mastery = resolveCoreCombatStats(c6, gameData).elementalMastery
      expect(after.value - before.value).toBeCloseTo(Math.min(3 * mastery, 6000) * 1.2)
      expect(after.formula.value).toBeCloseTo(after.value)
    }
  })

  it("doubles only the source recipient's snack healing after nonzero healing bonuses", () => {
    const source = addStat(build("YumemizukiMizuki", 6), "healing_bonus", 0.3)
    const metricId = "yumemizuki_mizuki.burst.anraku_secret_spring_therapy.mini_baku.snack_heal"
    const teammate = build("Fischl")
    const self = support(metricId, source, source, [teammate])
    const other = support(metricId, source, teammate, [teammate])
    if (self.kind !== "healing" || other.kind !== "healing") throw new Error("Expected healing")
    const selfBaseHealing = self.sourceValue / (1 + self.healingBonus)
    const otherBaseHealing = other.sourceValue / (1 + other.healingBonus)
    expect(self.value).toBeCloseTo(
      selfBaseHealing * (1 + self.healingBonus + self.incomingHealingBonus) * 2
    )
    expect(other.value).toBeCloseTo(
      otherBaseHealing * (1 + other.healingBonus + other.incomingHealingBonus)
    )
    // Foreground grants A4 and the non-recursive 10% share; neither changes the self-only doubling rule.
    const baseMastery = resolveCoreCombatStats(source, gameData).elementalMastery
    const masteryGain = (baseMastery + 100) * 1.1 - baseMastery
    expect(self.scalingValue).toBeCloseTo((baseMastery + 100) * 1.1)
    expect(other.scalingValue).toBeCloseTo(baseMastery)
    expect(self.scalingValue - other.scalingValue).toBeCloseTo(masteryGain, 12)
    expect(self.sourceValue - other.sourceValue).toBeCloseTo(masteryGain * self.percentage * 1.3)
    expect(self.healingBonus).toBeCloseTo(0.3)
    expect(other.healingBonus).toBeCloseTo(0.3)
    expect(self.formula.value).toBeCloseTo(self.value)
  })

  it.each([
    ["Layla", "layla.skill.nights_of_formal_focus.curtain_of_slumber.initial_absorption", 1, 1.2],
    ["Diona", "diona.skill.icy_paws.press.base_absorption", 2, 1.15]
  ] as const)("multiplies %s's complete base shield at its constellation threshold", (characterId, metricId, threshold, multiplier) => {
    const locked = support(metricId, build(characterId, threshold - 1))
    const unlocked = support(metricId, build(characterId, threshold))
    if (locked.kind !== "scalar" || unlocked.kind !== "scalar") throw new Error("Expected shield scalars")
    expect(locked.flatAmount).toBeGreaterThan(0)
    expect(unlocked.value).toBeCloseTo(locked.value * multiplier)
    expect(unlocked.formula.value).toBeCloseTo(unlocked.value)
  })
})
