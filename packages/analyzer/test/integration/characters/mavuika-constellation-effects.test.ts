import { getCombatActionDefinition, listCombatMetrics, xianglingNationalBuiltinBuild } from "@gscombat/content"
import type { CharacterBuild, EvaluationScenario } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateScenario } from "../../../src/scenario/evaluate.js"

const actionId = "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize"
const c2BaseAttackEffectId = "mavuika.constellation.2.the-ashen-price.nightsoul-blessing.base-attack"
const c2SunfellSliceEffectId = "mavuika.constellation.2.the-ashen-price.flamestrider.sunfell-slice.base-damage"
const c4DamageBonusEffectId = "mavuika.constellation.4.the-leaders-resolve.kiongozi.damage-bonus"
const a4DamageBonusEffectId = "mavuika.passive.kiongozi.after_burst.on_field_damage_bonus"
const c2RingDefenseEffectId = "mavuika.constellation.2.the-ashen-price.scorching-ring.enemy-defense-reduction"
const c6DefenseReductionEffectId =
  "mavuika.constellation.6.humanitys-name-unfettered.flamestrider.ring.enemy-defense-reduction"
const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)

afterAll(() => gameData.close())

function createMavuikaBuild(constellation: number): CharacterBuild {
  return {
    ...xianglingNationalBuiltinBuild,
    artifacts: xianglingNationalBuiltinBuild.artifacts.map((artifact) => ({
      ...artifact,
      setId: "TestNoArtifactSet"
    })),
    buildId: `test.mavuika.c${constellation}`,
    characterId: "Mavuika",
    constellation,
    label: `玛薇卡 C${constellation} 命座集成测试配置`,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "FavoniusGreatsword" }
  }
}

function createScenario(constellation: number): EvaluationScenario {
  return {
    conditions: { activeEffectIds: [], enemyCount: 1, equipmentEffectMode: "maximum_reachable" },
    enemy: { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 },
    externalBuffs: [],
    gameDataVersion: gameData.getManifest().gameVersion,
    primary: createMavuikaBuild(constellation),
    targetActionId: actionId,
    teammates: []
  }
}

describe("Mavuika constellation effects", () => {
  it.each(["flamestrider_crash", "scorching_ring"])("keeps %s legacy no-reaction aliases equal to the canonical metric", (kind) => {
    const prefix = `mavuika.constellation.6.humanitys_name_unfettered.${kind}`
    const canonical = evaluateScenario({ ...createScenario(6), targetActionId: `${prefix}.none` }, gameData)
    expect(canonical.actionExpectedDamage).toBeGreaterThan(0)
    for (const reaction of ["vaporize", "melt"]) {
      const legacy = evaluateScenario({ ...createScenario(6), targetActionId: `${prefix}.${reaction}.no_reaction` }, gameData)
      expect(legacy.actionExpectedDamage).toBeCloseTo(canonical.actionExpectedDamage, 8)
    }
    expect(listCombatMetrics().filter((metric) => metric.id.startsWith(prefix)).map((metric) => metric.id).sort())
      .toEqual([`${prefix}.melt`, `${prefix}.none`, `${prefix}.vaporize`])
  })

  it("applies C2 as true base Attack plus the Sunfell Slice Attack term, and inherits both at C6", () => {
    const c0 = evaluateScenario(createScenario(0), gameData)
    const c2 = evaluateScenario(createScenario(2), gameData)
    const c6 = evaluateScenario(createScenario(6), gameData)

    expect(c2.stats.baseAttack - c0.stats.baseAttack).toBeCloseTo(200)
    expect(c2.stats.effectiveAttack - c0.stats.effectiveAttack).toBeCloseTo(200 * (1 + c2.stats.attackPercent))
    expect(c2.appliedEffects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: c2BaseAttackEffectId, target: "baseAttackFlat", value: 200 }),
        expect.objectContaining({ id: c2SunfellSliceEffectId, target: "matchedActionAdditiveDamageTerm", value: 1.2 })
      ])
    )
    expect(c2.rotation.events[0]?.trace).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: "scaling_terms",
          terms: expect.arrayContaining([
            expect.objectContaining({ coefficient: 1.2, label: expect.stringContaining("C2") })
          ])
        })
      ])
    )
    expect(c2.actionExpectedDamage).toBeGreaterThan(c0.actionExpectedDamage)
    expect(c6.appliedEffects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: c2BaseAttackEffectId }),
        expect.objectContaining({ id: c2SunfellSliceEffectId })
      ])
    )
  })

  it("keeps C3 and C5 talent levels scoped, applies C4's extra 10%, and applies C6 Ring Defense reduction", () => {
    const c2 = evaluateScenario(createScenario(2), gameData)
    const c3 = evaluateScenario(createScenario(3), gameData)
    const c4 = evaluateScenario(createScenario(4), gameData)
    const c5 = evaluateScenario(createScenario(5), gameData)
    const c6 = evaluateScenario(createScenario(6), gameData)

    expect(c3.appliedEffects).toEqual(
      expect.arrayContaining([expect.objectContaining({ target: "talentLevel", value: 3 })])
    )
    expect(c3.actionExpectedDamage).toBeGreaterThan(c2.actionExpectedDamage)
    expect(c4.stats.damageBonus - c3.stats.damageBonus).toBeCloseTo(0.1)
    expect(c4.appliedEffects).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: c4DamageBonusEffectId, target: "damageBonus", value: 0.1 })])
    )
    expect(c5.actionExpectedDamage).toBeCloseTo(c4.actionExpectedDamage)
    expect(c6.appliedEffects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: c6DefenseReductionEffectId, target: "enemyDefenseReduction", value: 0.2 })
      ])
    )
    expect(c6.actionExpectedDamage).toBeGreaterThan(c5.actionExpectedDamage)
    expect(c6.rotation.events).toHaveLength(c5.rotation.events.length)
  })

  it("routes retained A4/C4 only to the foreground and keeps ring/riding enemy Defense reduction disjoint", () => {
    const foreground: CharacterBuild = { ...createMavuikaBuild(0), characterId: "Keqing", buildId: "mavuika-team.keqing",
      weapon: { weaponId: "FavoniusSword", level: 90, ascension: 6, refinement: 1 } }
    const background: CharacterBuild = { ...foreground, characterId: "Yelan", buildId: "mavuika-team.yelan",
      weapon: { weaponId: "FavoniusWarbow", level: 90, ascension: 6, refinement: 1 } }
    for (const constellation of [0, 2, 4, 6]) for (const position of ["foreground", "background-unknown", "background-riding"] as const) {
      const source = createMavuikaBuild(constellation)
      const onFieldBuildId = position === "foreground" ? foreground.buildId
        : position === "background-riding" ? source.buildId : undefined
      const result = evaluateScenario({ ...createScenario(constellation),
        primary: position === "foreground" ? foreground : background,
        teammates: [source, ...(position === "foreground" ? [] : [foreground])],
        targetActionId: position === "foreground" ? "keqing.skill.stellar_restoration.recast_slash"
          : "yelan.burst.exquisite_throw.single_wave",
        conditions: { ...createScenario(constellation).conditions, ...(onFieldBuildId ? { onFieldBuildId } : {}) }
      }, gameData)
      const effects = result.appliedEffects
      const bonuses = effects.filter((effect) => [a4DamageBonusEffectId, c4DamageBonusEffectId].includes(effect.id))
      expect(bonuses.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(
        position === "foreground" ? 0.4 + (constellation >= 4 ? 0.1 : 0) : 0)
      const defense = effects.filter((effect) => [c2RingDefenseEffectId, c6DefenseReductionEffectId].includes(effect.id))
      const hasDefenseReduction = position === "background-riding" ? constellation === 6 : constellation >= 2
      expect(defense).toHaveLength(hasDefenseReduction ? 1 : 0)
      expect(defense.reduce((sum, effect) => sum + effect.value, 0)).toBe(hasDefenseReduction ? 0.2 : 0)
      if (hasDefenseReduction) expect(defense[0]?.id).toBe(
        position === "background-riding" ? c6DefenseReductionEffectId : c2RingDefenseEffectId)
      expect(effects.some((effect) => effect.id === c2BaseAttackEffectId)).toBe(false)
    }

    const locked = { ...createMavuikaBuild(4), ascension: 3, level: 60, talents: { normal: 6, skill: 6, burst: 6 } }
    const beforeA4 = evaluateScenario({ ...createScenario(4), primary: foreground, teammates: [locked],
      targetActionId: "keqing.skill.stellar_restoration.recast_slash" }, gameData)
    expect(beforeA4.appliedEffects.some((effect) => [a4DamageBonusEffectId, c4DamageBonusEffectId].includes(effect.id))).toBe(false)
  })

  it("keeps the 200% background crash and 500% foreground riding hit as separate single events", () => {
    const baseAttack = evaluateScenario(createScenario(0), gameData).stats.baseAttack
    for (const [kind, coefficient, presence, damageEffectId] of [
      ["flamestrider_crash", 2, "off_field", "mavuika.constellation.6.humanitys-name-unfettered.ring.flamestrider-crash.damage"],
      ["scorching_ring", 5, "on_field", "mavuika.constellation.6.humanitys-name-unfettered.flamestrider.scorching-ring.damage"]
    ] as const) {
      const targetActionId = `mavuika.constellation.6.humanitys_name_unfettered.${kind}.none`
      const result = evaluateScenario({ ...createScenario(6), targetActionId }, gameData)
      expect(getCombatActionDefinition(targetActionId)?.fieldPresence).toBe(presence)
      expect(result.rotation.events).toHaveLength(1)
      expect(result.stats.baseAttack - baseAttack).toBeCloseTo(200)
      expect(result.appliedEffects).toContainEqual(expect.objectContaining({ id: damageEffectId,
        target: "matchedActionAdditiveDamageTerm", value: coefficient }))
      const kiongozi = result.appliedEffects.filter((effect) => [a4DamageBonusEffectId, c4DamageBonusEffectId].includes(effect.id))
      expect(kiongozi.reduce((sum, effect) => sum + effect.value, 0)).toBeCloseTo(presence === "on_field" ? 0.5 : 0)
      const defense = result.appliedEffects.filter((effect) => [c2RingDefenseEffectId, c6DefenseReductionEffectId].includes(effect.id))
      expect(defense).toHaveLength(1)
      expect(defense[0]).toEqual(expect.objectContaining({ value: 0.2,
        id: presence === "on_field" ? c6DefenseReductionEffectId : c2RingDefenseEffectId }))
    }
  })

  it("retains manual Fighting Spirit's 20–40% intrinsic A4 without adding the shared 40% a second time", () => {
    for (const constellation of [0, 4]) {
      const base = createScenario(constellation)
      const lower = evaluateScenario({ ...base, conditions: { ...base.conditions,
        actionParameters: { "fighting-spirit": 100 } } }, gameData)
      const full = evaluateScenario(base, gameData)
      expect(full.stats.damageBonus - lower.stats.damageBonus).toBeCloseTo(0.2)
      for (const result of [lower, full]) {
        expect(result.appliedEffects.some((effect) => effect.id === a4DamageBonusEffectId)).toBe(false)
        expect(result.appliedEffects.filter((effect) => effect.id === c4DamageBonusEffectId))
          .toHaveLength(constellation >= 4 ? 1 : 0)
      }
    }
  })

  it("does not assume Nightsoul Base Attack or either form's Defense reduction for raw normal/E initial hits", () => {
    for (const targetActionId of ["mavuika.normal.auto.first_hit", "mavuika.skill.the_named_moment.initial_hit"]) {
      const base = evaluateScenario({ ...createScenario(0), targetActionId }, gameData)
      for (const constellation of [2, 6]) {
        const result = evaluateScenario({ ...createScenario(constellation), targetActionId }, gameData)
        expect(result.stats.baseAttack).toBe(base.stats.baseAttack)
        expect(result.appliedEffects.some((effect) => [c2BaseAttackEffectId, c2RingDefenseEffectId,
          c6DefenseReductionEffectId, c2SunfellSliceEffectId].includes(effect.id))).toBe(false)
      }
    }
  })
})
