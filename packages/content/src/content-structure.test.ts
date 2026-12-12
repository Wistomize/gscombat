import { readFileSync, readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import { artifactSetInventory, weaponInventory } from "./equipment-inventory.js"
import { characterCatalogPresentation } from "./registry/character-catalog.generated.js"
import { characterCombatCoverageRegistry } from "./registry/character-combat.generated.js"
import { reviewedEquipmentCoverageRegistry } from "./registry/equipment-coverage.generated.js"
import { reviewedMultiScalingEvidenceRecords } from "./registry/reviewed-multi-scaling-evidence.generated.js"

const sourceRoot = dirname(fileURLToPath(import.meta.url))

function listDirectories(path: string): readonly string[] {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right))
}

function toKebabCase(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
}

describe("Content entity-directory architecture", () => {
  it("keeps every character definition, combat declaration, and public entity entry together", () => {
    const characterRoot = join(sourceRoot, "characters")
    const slugs = listDirectories(characterRoot)
    const registeredCharacterIds = new Set(characterCombatCoverageRegistry.map((coverage) => coverage.characterId))
    expect(slugs).toHaveLength(registeredCharacterIds.size)
    expect(characterCatalogPresentation).toHaveLength(characterCombatCoverageRegistry.length)
    for (const slug of slugs) {
      const files = readdirSync(join(characterRoot, slug))
      expect(files, slug).toEqual(expect.arrayContaining(["combat.ts", "definition.ts", "index.ts"]))
    }
  })

  it("maps the complete equipment inventory one-to-one onto uniform entity directories", () => {
    const expectations = [
      {
        directory: "weapons",
        ids: weaponInventory.map((weapon) => weapon.id)
      },
      {
        directory: "artifacts",
        ids: artifactSetInventory.map((artifactSet) => artifactSet.id)
      }
    ] as const
    for (const expectation of expectations) {
      const root = join(sourceRoot, expectation.directory)
      const expectedSlugs = expectation.ids.map(toKebabCase).sort((left, right) => left.localeCompare(right))
      expect(listDirectories(root)).toEqual(expectedSlugs)
      for (const slug of expectedSlugs) {
        expect(readdirSync(join(root, slug)), `${expectation.directory}/${slug}`).toEqual(
          expect.arrayContaining(["coverage.ts", "effects.ts", "index.ts"])
        )
      }
    }

    const inventoryIds = [...weaponInventory.map((weapon) => weapon.id), ...artifactSetInventory.map((set) => set.id)]
    expect(reviewedEquipmentCoverageRegistry.map((entry) => entry.equipmentId).sort()).toEqual(inventoryIds.sort())
  })

  it("publishes generated aggregates without returning to entity wildcard exports", () => {
    expect(reviewedMultiScalingEvidenceRecords).toHaveLength(113)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("mitya."))
      .map(record => [record.actionId, record.terms[0].stat, record.terms[0].parameterIndex ?? record.terms[0].fixedCoefficient]))
      .toEqual([
        ["mitya.normal.overload.stellar_superconduct", "elementalMastery", 9],
        ["mitya.skill.steady.overflow", "elementalMastery", 3],
        ["mitya.skill.steady.detonation", "elementalMastery", 4],
        ["mitya.constellation.4.discharge", "elementalMastery", 3]
      ])
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId ===
      "fischl.constellation.6.evernight_raven.coordinated_shot"))
      .toEqual([expect.objectContaining({ damagePartId: "c6-evernight-raven-coordinated-shot", terms: [
        expect.objectContaining({ fixedCoefficient: 0.3, stat: "attack" })
      ] })])
    expect(reviewedMultiScalingEvidenceRecords.find(record => record.actionId ===
      "traveler.cryo.burst.ice_forged_edge.full_cold_radiance.stellar_superconduct"))
      .toMatchObject({ damagePartId: "ice-spear", terms: [
        { groupId: "burst", parameterIndex: 7, stat: "attack" },
        { groupId: "burst", parameterIndex: 8, stat: "attack", coefficientMultiplierScenarioParameterId: "cold-radiance-stacks" }
      ] })
    expect(reviewedMultiScalingEvidenceRecords.find(record => record.actionId === "klee.constellation.4.sparkly_explosion"))
      .toMatchObject({ damagePartId: "sparkly-explosion", terms: [{ stat: "attack", fixedCoefficient: 5.55 }] })
    expect(reviewedMultiScalingEvidenceRecords.find(record => record.actionId === "lohen.constellation.2.blade.single_hit"))
      .toMatchObject({ damagePartId: "blade", terms: [{ stat: "attack", fixedCoefficient: 5 }] })
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId === "vesna.constellation.6.soaring_blade.transposition")
      .map(record => ({ part: record.damagePartId, terms: record.terms.map(term => ({ stat: term.stat, coefficient: term.fixedCoefficient })) })))
      .toEqual([{ part: "transposition", terms: [{ stat: "attack", coefficient: 1.5 }] },
        { part: "spirit-blade", terms: [{ stat: "attack", coefficient: 2 }] }])
    expect(reviewedMultiScalingEvidenceRecords.find(record => record.actionId ===
      "varesa.burst.guardian_of_the_sacred_mountain.apex_drive.volcano")?.terms).toHaveLength(2)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("dehya."))
      .map(record => record.damagePartId).sort()).toEqual(["fiery-sanctum", "flame-manes-fist"])
    expect(reviewedMultiScalingEvidenceRecords.find(record => record.actionId === "arlecchino.constellation.2.balemoon_bloodfire"))
      .toMatchObject({ terms: [{ fixedCoefficient: 9, stat: "attack" }] })
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("chiori."))
      .map(record => record.damagePartId).sort()).toEqual([
      "coordinated-upward-sweep", "hiyoku-twin-blades", "kinu", "tamoto-attack"
    ])
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("neuvillette.")))
      .toEqual([expect.objectContaining({ damagePartId: "wrathful-recompense-waterfall",
        terms: [expect.objectContaining({ stat: "hp", fixedCoefficient: 0.1 })] })])
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("clorinde."))
      .map(record => record.damagePartId).sort()).toEqual([
      "c1-nightvigil-shade", "c1-nightvigil-shade", "c6-glimbright-shade", "impale-the-night-pact", "night-vigil-normal-attack"
    ])
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("odette.")))
      .toHaveLength(6)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("sandrone.")))
      .toHaveLength(4)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("skirk.")))
      .toHaveLength(6)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("wriothesley."))
      .map(record => record.actionId).sort()).toEqual([
      "wriothesley.normal.luster_vaulting_fist.stellar_superconduct",
      "wriothesley.normal.repelling_fists.fifth_hit.stellar_superconduct",
      "wriothesley.normal.repelling_fists.third_hit.stellar_superconduct"
    ])
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId.startsWith("xingqiu.skill.fatal_rainscreen")))
      .toHaveLength(4)
    expect(reviewedMultiScalingEvidenceRecords.filter(record => record.actionId === "yelan.burst.exquisite_throw.single_wave")
      .map(record => record.damagePartId)).toEqual(["exquisite-throw", "c2-additional-water-arrow"])
    expect(reviewedMultiScalingEvidenceRecords).toEqual(expect.arrayContaining([
      expect.objectContaining({
        actionId: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
        damagePartId: "super-sensory-thunderbolt",
        terms: [expect.objectContaining({
          coefficientParameterId: "nightshade-synesthesia-super-sensory-thunderbolt-damage",
          groupId: "passive1", parameterIndex: 1, minimumSourceAscension: 1, stat: "attack"
        })]
      }),
      expect.objectContaining({
        actionId: "kachina.constellation.6.this_time_ive_gotta_win.shield_destroyed.geo_damage",
        damagePartId: "c6-shield-destroyed-geo-damage-proxy",
        terms: [expect.objectContaining({ fixedCoefficient: 0, stat: "defense" })]
      }),
      expect.objectContaining({
        actionId: "collei.constellation.6.forest_of_falling_arrows.mini_cuilein_anbar.spread",
        damagePartId: "c6-mini-cuilein-anbar",
        terms: [expect.objectContaining({ fixedCoefficient: 2, minimumSourceConstellation: 6, stat: "attack" })]
      }),
      expect.objectContaining({
        actionId: "ineffa.constellation.2.punishment_edict.lunar_charged",
        terms: [expect.objectContaining({ fixedCoefficient: 3, minimumSourceConstellation: 2, stat: "attack" })]
      }),
      expect.objectContaining({
        actionId: "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged",
        terms: [expect.objectContaining({ fixedCoefficient: 1.35, minimumSourceConstellation: 6, stat: "attack" })]
      }),
      expect.objectContaining({
        actionId: "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.frostgrove_sanctuary.lunar_bloom",
        terms: [expect.objectContaining({ fixedCoefficient: 1.85, minimumSourceConstellation: 6, stat: "elementalMastery" })]
      }),
      expect.objectContaining({
        actionId: "lauma.constellation.6.i_offer_blood_and_tears_to_the_moonlight.normal_attack_conversion.lunar_bloom",
        terms: [expect.objectContaining({ fixedCoefficient: 1.5, minimumSourceConstellation: 6, stat: "elementalMastery" })]
      }),
      expect.objectContaining({
        actionId: "odette.skill.adagio_coda_at_dawn.final_hit.stellar_superconduct",
        damagePartId: "c1-additional-hit",
        terms: [expect.objectContaining({ fixedCoefficient: 3, minimumSourceConstellation: 1, stat: "attack" })]
      }),
      expect.objectContaining({
        actionId: "odette.skill.adagio_coda_at_dawn.final_hit.stellar_swirl",
        damagePartId: "c1-additional-hit",
        terms: [expect.objectContaining({ fixedCoefficient: 4.5, minimumSourceConstellation: 1, stat: "attack" })]
      }),
      expect.objectContaining({
        actionId: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
        damagePartId: "ceremonial-garment-final-normal-hit",
        terms: expect.arrayContaining([
          expect.objectContaining({ coefficientMultiplierStat: "healingBonus", fixedCoefficient: 0.15, stat: "hp" })
        ])
      })
    ]))
    const rootIndex = readFileSync(join(sourceRoot, "index.ts"), "utf8")
    expect(rootIndex).not.toMatch(/export \* from "\.\/(?:artifacts|weapons)\//)
    expect(rootIndex).not.toMatch(/export \* from "\.\/characters\/[^\"]+\//)
    expect(rootIndex).not.toContain("./artifacts/")
    expect(rootIndex).not.toContain("./weapons/")
  })
})
