import { deepStrictEqual, equal, ok } from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import type { DatabaseSync } from "node:sqlite"
import lock from "../../sources/7.2.lock.json" with { type: "json" }
import type { GiStatsDocument } from "../../src/types.js"
import { data, hash, loadPinnedJson, object, refinementNumber, text, type Mappings } from "../genshin-db/input.js"
import { normalize } from "../genshin-db/normalize.js"

export const characters = [
  { id: "Mitya", key: "mitya", avatar: 10000136, depot: 13601, sizes: [10, 7, 5],
    passives: [1362101, 1362201, 1362301, 1362501], talents: [1361, 1362, 1363, 1364, 1365, 1366] },
  { id: "Valeriy", key: "valeriy", avatar: 10000137, depot: 13701, sizes: [13, 5, 5],
    passives: [1372101, 1372201, 1372301, 1372501], talents: [1371, 1372, 1373, 1374, 1375, 1376] }
]
const weapon = { id: "StarsealedEdict", key: "starsealededict" }
const refinementNames = ["critDMG_", "eleMas", "eleMasPerStack", "stellarSuperconductCritDMG_"]
const slots = ["auto", "skill", "burst"]
const sword = { id: "ExaiphanesBlade", key: "exaiphanesblade", critPerElementFromR2: 0.06 }
export const additions = { characters, weapon, refinementNames, sword, sources: lock.sources }

// The original weapon row has no refinement columns. R1 includes duration and cooldown,
// while R2–R5 only store ATK and energy; the per-element bonus is in the reviewed wording.
function swordParameters(inputs: Map<string, unknown>) {
  const record = data(inputs, "ChineseSimplified/weapons/" + sword.key)
  equal(record.id, 11521)
  return [1, 2, 3, 4, 5].map(rank => {
    const values = object(record["r" + rank]).values
    ok(Array.isArray(values) && values.length === (rank === 1 ? 4 : 2))
    return {
      atk_: refinementNumber(values[0]),
      critDMGPerResonatedElement_: rank === 1 ? 0 : sword.critPerElementFromR2,
      energyRestored: refinementNumber(values[rank === 1 ? 2 : 1])
    }
  })
}

function mappings(inputs: Map<string, unknown>): Mappings {
  return {
    commit: lock.sources.genshinDb.commit, characters, talentOwners: characters, weapons: [weapon], artifacts: [],
    refinements: [{ ...weapon, parameters: refinementNames.map((name, index) => ({ name, index })) }],
    talents: characters.flatMap(({ id, key, sizes }) => slots.map((group, slot) => {
      const sourceGroup = "combat" + (slot + 1)
      const section = object(data(inputs, "ChineseSimplified/talents/" + key)[sourceGroup])
      const labels = object(section.attributes).labels as string[]
      return {
        owner: id, key, group, sourceGroup, status: "reviewed" as const,
        evidence: "Chinese talent labels + matching allStat_gen 7.2 level vectors",
        parameters: Array.from({ length: sizes[slot]! }, (_, index) => {
          const param = "param" + (index + 1)
          return { index, key: param, labels: labels.filter(label => label.includes("{" + param + ":")) }
        })
      }
    }))
  }
}

/** Cross-check unpadded parameter groups against the pinned original, including empty groups. */
function verifyRaw(raw: unknown, expected: unknown, label: string) {
  ok(Array.isArray(raw) && Array.isArray(expected), label)
  deepStrictEqual(raw.slice(0, expected.length), expected, label)
  ok(raw.slice(expected.length).every(value => value === 0), label)
}

export async function prepareIncrement(baseline: DatabaseSync, cache: string, offline: boolean) {
  const load = (pin: typeof lock.sources[keyof typeof lock.sources]) =>
    loadPinnedJson(pin, join(cache, pin.commit), offline)
  const [inputs, stats, raw] = await Promise.all([
    load(lock.sources.genshinDb), load(lock.sources.optimizer), load(lock.sources.raw)
  ])
  const reference = stats.get("libs/gi/stats/src/allStat_gen.json") as GiStatsDocument
  const row = (name: string, field: string, id: number) => {
    const records = raw.get("ExcelBinOutput/" + name + "ExcelConfigData.json") as Record<string, unknown>[]
    const result = records.find(record => record[field] === id)
    ok(result, "Missing " + name + " " + id)
    return result
  }
  const { document, issues } = normalize(inputs, mappings(inputs), baseline, lock.sources.genshinDb.commit)
  deepStrictEqual(issues.filter(item => !["unmapped-source-entity", "missing-inherent-stats"].includes(item.category)), [])
  const entities = { ...document.char.data }
  const skills: Record<string, Record<string, unknown>> = {}
  for (const { id, key, avatar, depot, talents, passives } of characters) {
    equal(String(data(inputs, "version/characters")[key]), "7.2")
    equal(data(inputs, "ChineseSimplified/characters/" + key).id, avatar)
    const source = reference.char.data[id]!
    const { region, baseStats: _, ...normalized } = entities[id]!
    const { baseStats, ...original } = source
    deepStrictEqual(normalized, original, id + " base stats")
    equal(region, "snezhnaya")
    entities[id] = { ...entities[id]!, baseStats: baseStats ?? {} }
    const character = row("Avatar", "id", avatar)
    equal(character.skillDepotId, depot)
    deepStrictEqual(row("AvatarSkillDepot", "id", depot).talents, talents)
    if (id === "Mitya") {
      equal(character.CBADONBPEKC, "FIGHT_PROP_ELEMENT_MASTERY")
      equal(character.AOBCHLDFLOD, 100)
      equal(baseStats?.eleMas, 100)
    }
    const groups = reference.char.skillParam[id]!
    for (const slot of slots) deepStrictEqual(document.char.skillParam[id]![slot], groups[slot], id + "/" + slot)
    for (const [i, passive] of passives.entries()) {
      const group = i === 3 ? "passive" : "passive" + (i + 1)
      verifyRaw(row("ProudSkill", "proudSkillId", passive).paramList, (groups[group] as number[][]).flat(), id + "/" + group)
    }
    for (const [i, talent] of talents.entries()) {
      const group = "constellation" + (i + 1)
      verifyRaw(row("AvatarTalent", "talentId", talent).paramList, groups[group], id + "/" + group)
    }
    skills[id] = { ...groups, ...document.char.skillParam[id] }
  }
  equal(String(data(inputs, "version/weapons")[weapon.key]), "7.2")
  const catalyst = document.weapon.data[weapon.id]!
  const other = reference.weapon.data[weapon.id]!
  for (const key of ["weaponType", "rarity", "ascensionBonus", "lvlCurves"] as const) {
    deepStrictEqual(catalyst[key], other[key], "StarsealedEdict " + key)
  }
  const refinements = catalyst.refinementBonus!
  deepStrictEqual(refinements.critDMG_, (other.refinementBonus!.critDMG_ as number[]).slice(1))
  const descriptions = characters.map(({ id, key }) => {
    const path = "src/data/ChineseSimplified/constellations/" + key + ".json"
    const bytes = readFileSync(join(cache, lock.sources.genshinDb.commit, path))
    const sha = hash(bytes)
    equal(sha, (lock.sources.genshinDb.files as Record<string, string>)[path])
    const doc = object(inputs.get(path))
    const ranks = Array.from({ length: 6 }, (_, i) => {
      const { name, description, descriptionRaw } = object(doc["c" + (i + 1)])
      const values = [text(name), text(description), text(descriptionRaw)]
      ok(values.every(v => v.trim()), path + "/c" + (i + 1))
      return { rank: i + 1, values }
    })
    return { id, path, sha, content: bytes.toString("utf8"), ranks }
  })
  const delta = { ...document, char: { ...document.char, data: entities, skillParam: skills } }
  return { delta, descriptions, inputs, swordRanks: swordParameters(inputs) }
}
