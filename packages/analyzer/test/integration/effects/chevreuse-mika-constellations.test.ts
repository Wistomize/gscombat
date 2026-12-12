import {
  auditCombatConstellations,
  getCharacterCombatDefinition,
  getCombatActionDefinition,
  raidenNationalBuiltinBuild
} from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { resolveCombatActionEffects } from "../../../src/effects/action-effects.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const mikaEffectIds = [
  "mika.passive.suppressive_barrage.maximum_detector_stacks.physical_damage_bonus",
  "mika.constellation.6.companions_counsel.extra_detector_stack.physical_damage_bonus",
  "mika.constellation.6.companions_counsel.spiritwind.physical_crit_damage"
] as const

afterAll(() => gameData.close())

function build(characterId: string, weaponId: string, constellation = 0): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    ascension: 6,
    buildId: `chevreuse-mika-constellations.${characterId}`,
    characterId,
    constellation,
    level: 90,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId }
  }
}

function requireAction(id: string) {
  const action = getCombatActionDefinition(id)
  if (!action) throw new Error(`Missing action ${id}`)
  return action
}

describe("Chevreuse and Mika constellation ownership", () => {
  it("owns all six ranks while preserving cumulative talent bonuses and explicit exclusions", () => {
    const expectedTalentBonuses = {
      Chevreuse: [
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 },
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ],
      Mika: [
        { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 },
        { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
      ]
    } as const

    for (const characterId of ["Chevreuse", "Mika"] as const) {
      const coverage = getCharacterCombatDefinition(characterId)!
      const definitions = coverage.constellations!
      const audit = auditCombatConstellations(coverage, definitions)
      expect(definitions.map((definition) => definition.source.rank)).toEqual([1, 2, 3, 4, 5, 6])
      expect(audit.errors).toEqual([])
      expect(coverage.talentLevelConstellationBonuses).toEqual(expectedTalentBonuses[characterId])
    }

    const chevreuse = getCharacterCombatDefinition("Chevreuse")!
    expect(chevreuse.constellations?.flatMap((definition) => definition.clauses)
      .filter((clause) => clause.status === "out_of_scope").map((clause) => clause.id)).toEqual(expect.arrayContaining([
      "chevreuse.c2.chained-detonations",
      "chevreuse.c6.final-party-healing"
    ]))
    const chevreuseAudit = auditCombatConstellations(chevreuse, chevreuse.constellations!)
    expect(chevreuseAudit.pending).toEqual([])
    expect(chevreuseAudit.complete).toBe(true)

    const mika = getCharacterCombatDefinition("Mika")!
    expect(auditCombatConstellations(mika, mika.constellations!).pending).toEqual([])
  })

  it("keeps Chevreuse C6 at full value and limits selected Mika effects to the actual foreground recipient", () => {
    const primary = build("Eula", "WasterGreatsword")
    const mika = build("Mika", "BeginnersProtector", 6)
    const chevreuse = build("Chevreuse", "BeginnersProtector", 6)
    const action = requireAction("eula.normal.auto.first_hit")
    const activeEffectIds = [
      ...mikaEffectIds,
      "chevreuse.constellation.in_pursuit_of_ending_evil.pyro_electro_damage_bonus"
    ]
    const resolve = (onFieldBuildId: string) => resolveCombatActionEffects({
      action,
      activeEffectIds,
      baseEnergyRecharge: 1,
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId },
      gameData,
      primary,
      primaryElement: "cryo",
      teammates: [mika, chevreuse]
    })

    const foreground = resolve(primary.buildId).appliedEffects
    expect(foreground.filter((effect) => mikaEffectIds.includes(effect.id as (typeof mikaEffectIds)[number])))
      .toEqual(expect.arrayContaining([
        expect.objectContaining({ id: mikaEffectIds[0], target: "damageBonus", value: 0.3 }),
        expect.objectContaining({ id: mikaEffectIds[1], target: "damageBonus", value: 0.1 }),
        expect.objectContaining({ id: mikaEffectIds[2], target: "critDamage", value: 0.6 })
      ]))
    expect(resolve(mika.buildId).appliedEffects.filter(
      (effect) => mikaEffectIds.includes(effect.id as (typeof mikaEffectIds)[number])
    )).toEqual([])

    const xiangling = build("Xiangling", "BeginnersProtector")
    const pyroAction = requireAction("xiangling.burst.pyronado.reverse_vaporize")
    const chevreuseEffects = resolveCombatActionEffects({
      action: pyroAction,
      activeEffectIds: ["chevreuse.constellation.in_pursuit_of_ending_evil.pyro_electro_damage_bonus"],
      baseEnergyRecharge: 1,
      enemyCount: 1,
      fieldContext: { actionOwnerBuildId: xiangling.buildId, onFieldBuildId: mika.buildId },
      gameData,
      primary: xiangling,
      primaryElement: "pyro",
      teammates: [mika, chevreuse]
    }).appliedEffects
    expect(chevreuseEffects).toContainEqual(expect.objectContaining({
      id: "chevreuse.constellation.in_pursuit_of_ending_evil.pyro_electro_damage_bonus",
      target: "damageBonus",
      value: 0.6
    }))
  })

  it("prepares Mika automatically at each ascension cap without duplicating legacy choices or granting unknown foreground", () => {
    const primary = build("Eula", "WasterGreatsword")
    for (const [ascension, constellation, bonus, crit] of [
      [0, 0, 0, 0], [1, 0, 0.3, 0], [4, 0, 0.4, 0],
      [0, 6, 0, 0.6], [1, 6, 0.4, 0.6], [4, 6, 0.5, 0.6]
    ] as const) {
      const source = { ...build("Mika", "BeginnersProtector", constellation), ascension }
      const resolve = (activeEffectIds: readonly string[], onFieldBuildId: string | null) =>
        resolveCombatActionEffects({ action: requireAction("eula.normal.auto.first_hit"), activeEffectIds,
          baseEnergyRecharge: 1, enemyCount: 1, gameData, primary, primaryElement: "cryo", teammates: [source],
          fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId } }).appliedEffects
          .filter(effect => effect.id.startsWith("mika."))
      const automatic = resolve([], primary.buildId)
      expect(automatic.filter(effect => effect.target === "damageBonus").reduce((sum, effect) => sum + effect.value, 0))
        .toBeCloseTo(bonus)
      expect(automatic.filter(effect => effect.target === "critDamage").reduce((sum, effect) => sum + effect.value, 0))
        .toBeCloseTo(crit)
      expect(resolve(mikaEffectIds, primary.buildId)).toEqual(automatic)
      expect(resolve([], source.buildId)).toEqual([])
      expect(resolve([], null)).toEqual([])
    }
  })

  it("derives Crimson Witch stacks from Chevreuse's own cumulative C4 cast opportunities without a choice", () => {
    const crimsonWitchArtifacts = raidenNationalBuiltinBuild.artifacts.map((artifact) => ({
      ...artifact,
      setId: "CrimsonWitchOfFlames"
    }))
    const resolveStackEffect = (
      constellation: number, teammates: readonly CharacterBuild[] = [], characterId = "Chevreuse"
    ) => {
      const primary = {
        ...build(characterId, "BeginnersProtector", constellation),
        artifacts: crimsonWitchArtifacts,
        buildId: `chevreuse-mika-constellations.${characterId}.c${constellation}.primary`
      }
      return resolveCombatActionEffects({
        action: requireAction(characterId === "Xiangling" ? "xiangling.skill.guoba.single_flame_breath"
          : "chevreuse.skill.short_range_rapid_interdiction_fire.press"),
        activeEffectIds: [],
        baseEnergyRecharge: 1,
        enemyCount: 1,
        fieldContext: { actionOwnerBuildId: primary.buildId, onFieldBuildId: primary.buildId },
        gameData,
        primary,
        primaryElement: "pyro",
        teammates
      }).appliedEffects.filter((effect) => effect.id.startsWith(
        "artifact.crimson-witch-of-flames.4pc.skill-cast."
      ))
    }

    for (const [constellation, expectedStackCount, expectedDamageBonus] of [
      [0, 1, 0.075],
      [3, 1, 0.075],
      [4, 3, 0.225],
      [6, 3, 0.225]
    ] as const) {
      const effects = resolveStackEffect(constellation)
      expect(effects).toHaveLength(1)
      expect(effects[0]?.id).toContain(`.${expectedStackCount}-stack.`)
      expect(effects[0]?.value).toBeCloseTo(expectedDamageBonus)
    }

    const c4Teammate = {
      ...build("Chevreuse", "BeginnersProtector", 4),
      buildId: "chevreuse-mika-constellations.Chevreuse.c4.teammate"
    }
    const xianglingWithoutC4 = resolveStackEffect(0, [], "Xiangling")
    const xianglingWithC4 = resolveStackEffect(0, [c4Teammate], "Xiangling")
    expect(xianglingWithC4).toHaveLength(1)
    expect(xianglingWithC4[0]?.id).toContain(".1-stack.")
    expect(xianglingWithC4[0]?.value).toBeCloseTo(0.075)
    expect(xianglingWithC4).toEqual(xianglingWithoutC4)
  })
})
