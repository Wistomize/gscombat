import { copyFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

import { importConstellationUpgrades, loadConstellationUpgradeSupplement } from "../tools/constellations/upgrades.js"
import { hash } from "../tools/genshin-db/input.js"
import type { CharacterConstellationSupplement } from "./constellations.js"
import { GameDataRepository } from "./repository.js"

const packageRoot = fileURLToPath(new URL("..", import.meta.url))
const snapshotPath = join(packageRoot, "snapshots/7.1/game-data.sqlite")
const temporaryDirectories: string[] = []
afterEach(() => temporaryDirectories.splice(0).forEach(path => rmSync(path, { recursive: true, force: true })))

describe("upgraded constellation source supplements", () => {
  it("covers every upgradeable rank from the same pinned numerical source with separately retained originals", () => {
    using repository = new GameDataRepository(snapshotPath)
    using database = new DatabaseSync(snapshotPath, { readOnly: true })
    using previous = new DatabaseSync(join(packageRoot, "snapshots/7.0/game-data.sqlite"), { readOnly: true })
    const lock = JSON.parse(readFileSync(join(packageRoot, "sources/constellation-upgrades.lock.json"), "utf8"))
    const numericManifest = JSON.parse(String(previous.prepare("SELECT value FROM metadata WHERE key='source_manifest'").get()?.value))
    expect(lock).toMatchObject({ version: numericManifest.gameVersion, repository: numericManifest.upstreamRepository,
      commit: numericManifest.upstreamCommit })
    const expectedIds = previous.prepare("SELECT character_id, values_json FROM character_skill_parameter_groups WHERE group_id='upgradeableSkills'")
      .all().flatMap(row => (JSON.parse(String(row.values_json)) as string[])
        .filter(group => /^constellation[1-6]$/.test(group))
        .map(group => `${row.character_id}.constellation.${group.slice(-1)}`)).sort()
    const upgraded = repository.listCharacterConstellations().filter(record => record.supplements.length)
    expect(upgraded.map(record => record.id).sort()).toEqual(expectedIds)
    expect(upgraded).toHaveLength(41)
    expect(new Set(upgraded.map(record => record.characterId)).size).toBe(14)
    const originals = database.prepare("SELECT * FROM character_constellation_supplement_sources").all()
    expect(originals).toHaveLength(14)
    for (const original of originals) {
      expect(hash(String(original.content_raw))).toBe(original.sha256)
      expect(original.sha256).toBe(lock.files[String(original.path)])
    }
    for (const record of upgraded) {
      expect(record.source.repository).toBe("https://github.com/theBowja/genshin-db")
      expect(record.source.version).toBe("7.1")
      expect(record.supplements).toHaveLength(1)
      expect(record.supplements[0]).toMatchObject({ section: "upgraded", source: {
        version: lock.version, repository: lock.repository, commit: lock.commit,
        sha256: lock.files[record.supplements[0]!.source.path]
      } })
      expect(record.supplements[0]!.description.trim().length).toBeGreaterThan(0)
    }
    const mizuki = repository.getCharacterConstellations("YumemizukiMizuki")
    expect(mizuki[0]?.supplements[0]?.description).toContain("400%")
    expect(mizuki[1]?.supplements[0]?.description).toContain("20%")
    expect(mizuki[3]?.supplements[0]?.description).toContain("266%")
    expect(mizuki[5]?.supplements[0]?.description).toContain("500")
    expect(repository.getCharacterConstellations("Citlali").every(record => !record.supplements.length)).toBe(true)
    expect(repository.getCharacterConstellations("Aloy").every(record => !record.supplements.length)).toBe(true)
    Object.assign(mizuki[0]!.supplements[0]!.source, { sha256: "mutated" })
    Object.assign(mizuki[0]!.supplements[0]!, { description: "mutated" })
    ;(mizuki[0]!.supplements as CharacterConstellationSupplement[]).splice(0)
    expect(repository.getCharacterConstellations("YumemizukiMizuki")[0]?.supplements).toHaveLength(1)
    expect(repository.listCharacterConstellations().find(row => row.id === "YumemizukiMizuki.constellation.1")
      ?.supplements[0]?.source.sha256).toBe(lock.files["libs/gi/dm-localization/assets/locales/chs/char_YumemizukiMizuki_gen.json"])
  })

  it("reimports from stored source bytes without a cache, preserving all prior rows and rejecting tampering", async () => {
    const directory = mkdtempSync(join(tmpdir(), "gscombat-constellation-upgrades-"))
    temporaryDirectories.push(directory)
    const input = await loadConstellationUpgradeSupplement(packageRoot, {
      storedSnapshotPath: snapshotPath, inputRoot: join(directory, "missing-cache")
    })
    expect(input.records).toHaveLength(41)
    expect(input.documents).toHaveLength(14)
    const databasePath = join(directory, "game-data.sqlite")
    copyFileSync(snapshotPath, databasePath)
    using database = new DatabaseSync(databasePath)
    database.exec("PRAGMA foreign_keys = ON; DROP TABLE character_constellation_supplements; DROP TABLE character_constellation_supplement_sources")
    const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name!='metadata'")
      .all().map(row => String(row.name))
    const before = tables.map(name => database.prepare(`SELECT * FROM ${name}`).all())
    using withoutSupplement = new GameDataRepository(databasePath)
    expect(withoutSupplement.getCharacterConstellations("YumemizukiMizuki").every(record => !record.supplements.length)).toBe(true)
    expect(importConstellationUpgrades(database, input)).toMatchObject({ inserted: 41, changed: true })
    const afterFirst = hash(readFileSync(databasePath))
    expect(importConstellationUpgrades(database, input)).toMatchObject({ inserted: 0, changed: false })
    expect(hash(readFileSync(databasePath))).toBe(afterFirst)
    expect(tables.map(name => database.prepare(`SELECT * FROM ${name}`).all())).toEqual(before)
    expect(database.prepare("PRAGMA foreign_key_check").all()).toEqual([])
    expect(database.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok")
    const corruptSource = { ...input, documents: input.documents.map((row, index) => index ? row : { ...row, contentRaw: row.contentRaw + " " }) }
    expect(() => importConstellationUpgrades(database, corruptSource)).toThrow("Checksum mismatch")
    const corruptRecord = { ...input, records: input.records.map((row, index) => index ? row : {
      ...row, supplement: { ...row.supplement, description: "wrong" }
    }) }
    expect(() => importConstellationUpgrades(database, corruptRecord)).toThrow("Refusing to overwrite")
    expect(hash(readFileSync(databasePath))).toBe(afterFirst)
  })
})
