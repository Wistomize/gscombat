import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

import { importConstellationSupplement, loadConstellationSupplement } from "../tools/constellations/import.js"
import { hash } from "../tools/genshin-db/input.js"
import type { CharacterConstellationRecord } from "./constellations.js"
import { GameDataRepository } from "./repository.js"

const packageRoot = fileURLToPath(new URL("..", import.meta.url))
const snapshotPath = join(packageRoot, "snapshots/7.1/game-data.sqlite")
const temporaryDirectories: string[] = []
afterEach(() => temporaryDirectories.splice(0).forEach(path => rmSync(path, { recursive: true, force: true })))

describe("complete constellation descriptions", () => {
  it("provides all six ranks, canonical Traveler forms and exact checksum-locked original wording", () => {
    using repository = new GameDataRepository(snapshotPath)
    using database = new DatabaseSync(snapshotPath, { readOnly: true })
    const records = repository.listCharacterConstellations()
    expect(records).toHaveLength(762)
    expect(new Set(records.map(row => row.id)).size).toBe(762)
    const identities = new Map<string, number[]>()
    const lock = JSON.parse(readFileSync(join(packageRoot, "sources/genshin-db-evaluation.lock.json"), "utf8"))
    const originals = database.prepare("SELECT * FROM character_constellation_sources").all()
    expect(originals).toHaveLength(127)
    const documents = new Map(originals.map(source => {
      expect(hash(String(source.content_raw))).toBe(source.sha256)
      expect(source.sha256).toBe(lock.files[String(source.path)])
      return [source.path, JSON.parse(String(source.content_raw))]
    }))
    for (const record of records) {
      const identity = `${record.characterId}.${record.travelerElement ?? ""}`
      identities.set(identity, [...(identities.get(identity) ?? []), record.rank])
      expect(record.source).toMatchObject({ version: "7.1", repository: "https://github.com/theBowja/genshin-db",
        commit: lock.commit, sha256: lock.files[record.source.path] })
      expect(record).toMatchObject(documents.get(record.source.path)[`c${record.rank}`])
      expect(record.unlockable).toBe(record.characterId !== "Aloy")
    }
    expect(identities.size).toBe(127)
    for (const ranks of identities.values()) expect(ranks).toEqual([1, 2, 3, 4, 5, 6])
    expect(repository.getCharacterConstellations("Citlali")[1]?.description).toContain("125")
    expect(repository.getCharacterConstellations("Vesna")[0]?.name).toBe("送冬的华宴")
    expect(repository.getCharacterConstellations("Traveler", "cryo")[0]?.id).toBe("Traveler.cryo.constellation.1")
    expect(repository.getCharacterConstellations("Traveler", "cryo")[0]?.source.path).toContain("travelercryo")
    expect(repository.getCharacterConstellations("Traveler", "hydro")[0]?.source.path).toContain("travelerhydro")
    expect(repository.getCharacterConstellations("Traveler")).toEqual([])
    expect(repository.getCharacterConstellations("Citlali", "cryo")).toEqual([])
    expect(repository.getCharacterConstellations("Unknown")).toEqual([])
    const provenance = JSON.parse(String(database.prepare("SELECT value FROM metadata WHERE key='version_provenance'").get()?.value))
    expect(provenance.baseline.source.gameVersion).toBe("7.0")
    expect(provenance.baseline.source.upstreamRepository).toBe("https://github.com/frzyc/genshin-optimizer")
    expect(provenance.additions.commit).toBe(lock.commit)
    expect(provenance.constellationDescriptions).toMatchObject({ formatVersion: 1, identities: 127, records: 762 })
  })

  it("imports offline idempotently, rejects tampered sources and preserves every existing numeric row", () => {
    const directory = mkdtempSync(join(tmpdir(), "gscombat-constellations-"))
    temporaryDirectories.push(directory)
    const databasePath = join(directory, "game-data.sqlite")
    const inputs = join(directory, "input")
    copyFileSync(snapshotPath, databasePath)
    using database = new DatabaseSync(databasePath)
    database.exec("PRAGMA foreign_keys = ON")
    for (const source of database.prepare("SELECT * FROM character_constellation_sources").all()) {
      const path = join(inputs, String(source.path))
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, String(source.content_raw))
    }
    database.exec("DROP TABLE character_constellation_supplements; DROP TABLE character_constellation_supplement_sources")
    database.exec("DROP TABLE character_constellations; DROP TABLE character_constellation_sources")
    const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name!='metadata'")
      .all().map(row => String(row.name))
    const before = tables.map(name => database.prepare(`SELECT * FROM ${name}`).all())
    const supplement = loadConstellationSupplement(packageRoot, inputs)
    expect(importConstellationSupplement(database, supplement).inserted).toBe(762)
    const afterFirst = hash(readFileSync(databasePath))
    expect(importConstellationSupplement(database, supplement)).toMatchObject({ inserted: 0, changed: false })
    expect(hash(readFileSync(databasePath))).toBe(afterFirst)
    expect(tables.map(name => database.prepare(`SELECT * FROM ${name}`).all())).toEqual(before)
    expect(database.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok")

    const changed = { ...supplement, records: supplement.records.map((row, index) => index === 0 ? { ...row, name: "wrong" } : row) }
    expect(() => importConstellationSupplement(database, changed)).toThrow("Refusing to overwrite")
    expect(hash(readFileSync(databasePath))).toBe(afterFirst)
    const source = supplement.documents[0]!
    writeFileSync(join(inputs, source.path), source.contentRaw + " ")
    expect(() => loadConstellationSupplement(packageRoot, inputs)).toThrow("Checksum mismatch")
    expect(hash(readFileSync(databasePath))).toBe(afterFirst)
  })

  it("isolates returned records and supports older snapshots without the text extension", () => {
    using repository = new GameDataRepository(snapshotPath)
    const returned = repository.getCharacterConstellations("Citlali")
    const first = returned[0]!
    const name = first.name
    const sha256 = first.source.sha256
    Object.assign(first, { name: "mutated" })
    Object.assign(first.source, { sha256: "mutated" })
    ;(returned as CharacterConstellationRecord[]).splice(1)
    expect(repository.getCharacterConstellations("Citlali")).toHaveLength(6)
    expect(repository.getCharacterConstellations("Citlali")[0]).toMatchObject({ name, source: { sha256 } })
    const all = repository.listCharacterConstellations()
    Object.assign(all.find(row => row.id === "Citlali.constellation.1")!.source, { sha256: "also-mutated" })
    expect(repository.getCharacterConstellations("Citlali")[0]?.source.sha256).toBe(sha256)
    for (const version of ["6.7", "7.0"]) {
      using previous = new GameDataRepository(join(packageRoot, `snapshots/${version}/game-data.sqlite`))
      expect(previous.getCharacterConstellations("Citlali")).toEqual([])
      expect(previous.listCharacterConstellations()).toEqual([])
      expect(previous.getCharacterSkillParameterValue("Citlali", "constellation1", [0])).toBe(2)
    }
  })
})
