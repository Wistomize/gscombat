import { readFileSync, realpathSync } from "node:fs"
import { join, resolve, sep } from "node:path"
import type { DatabaseSync } from "node:sqlite"

import {
  CHARACTER_CONSTELLATIONS_SCHEMA,
  toCharacterConstellation,
  type CharacterConstellationElement,
  type CharacterConstellationRecord,
  type CharacterConstellationRow
} from "../../src/constellations.js"
import type { GameDataSourceManifest } from "../../src/types.js"
import { COMMIT, hash, object, readJson, REPOSITORY, text, type Mappings, type SourceLock } from "../genshin-db/input.js"

export interface ConstellationSupplement {
  readonly records: readonly CharacterConstellationRecord[]
  readonly documents: readonly { readonly path: string; readonly sha256: string; readonly contentRaw: string }[]
  readonly provenance: {
    readonly formatVersion: 1
    readonly version: string
    readonly repository: string
    readonly commit: string
    readonly files: Readonly<Record<string, string>>
    readonly identities: number
    readonly records: number
    readonly recordsSha256: string
  }
}

/** Loads the complete reviewed identity inventory only from checksum-locked local source files. */
export function loadConstellationSupplement(packageRoot: string, inputRoot: string): ConstellationSupplement {
  const lock = readJson(join(packageRoot, "sources/genshin-db-evaluation.lock.json")) as SourceLock
  const mappings = readJson(join(packageRoot, "sources/genshin-db-evaluation.mappings.json")) as Mappings
  if (lock.commit !== COMMIT || mappings.commit !== COMMIT || lock.version !== "7.1") {
    throw new Error("Constellation import requires the reviewed 7.1 source lock")
  }
  const identities = mappings.characters.filter(row => row.id !== "Traveler").map(row => ({
    characterId: row.id, key: row.key, travelerElement: null as CharacterConstellationElement | null
  }))
  for (const row of mappings.talentOwners) {
    const match = /^Traveler(Anemo|Geo|Electro|Dendro|Hydro|Pyro|Cryo)[FM]$/.exec(row.id)
    if (!match) continue
    const travelerElement = match[1]!.toLowerCase() as CharacterConstellationElement
    const existing = identities.find(identity => identity.travelerElement === travelerElement)
    if (existing && existing.key !== row.key) throw new Error(`Conflicting Traveler source: ${travelerElement}`)
    if (!existing) identities.push({ characterId: "Traveler", key: row.key, travelerElement })
  }
  if (identities.length !== 127) throw new Error(`Expected 127 constellation identities, got ${identities.length}`)
  identities.sort((left, right) => `${left.characterId}.${left.travelerElement ?? ""}`
    .localeCompare(`${right.characterId}.${right.travelerElement ?? ""}`))
  const base = realpathSync(inputRoot)
  const files: Record<string, string> = {}
  const records: CharacterConstellationRecord[] = []
  const documents: { path: string; sha256: string; contentRaw: string }[] = []
  for (const identity of identities) {
    if (!/^[a-z0-9]+$/.test(identity.key)) throw new Error(`Invalid source key: ${identity.key}`)
    const path = `src/data/ChineseSimplified/constellations/${identity.key}.json`
    const expectedHash = lock.files[path]
    if (!expectedHash || !/^[a-f0-9]{64}$/.test(expectedHash)) throw new Error(`Missing source lock: ${path}`)
    const localPath = realpathSync(resolve(base, path))
    if (!localPath.startsWith(base + sep)) throw new Error(`Source path escapes cache: ${path}`)
    const bytes = readFileSync(localPath)
    if (hash(bytes) !== expectedHash) throw new Error(`Checksum mismatch: ${path}`)
    const document = object(JSON.parse(bytes.toString("utf8")))
    documents.push({ path, sha256: expectedHash, contentRaw: bytes.toString("utf8") })
    files[path] = expectedHash
    for (const rank of [1, 2, 3, 4, 5, 6] as const) {
      const entry = object(document[`c${rank}`])
      const name = text(entry.name)
      const description = text(entry.description)
      const descriptionRaw = text(entry.descriptionRaw)
      if (![name, description, descriptionRaw].every(value => value.trim().length > 0)) {
        throw new Error(`Incomplete constellation wording: ${path}/c${rank}`)
      }
      records.push({
        id: `${identity.characterId}${identity.travelerElement ? "." + identity.travelerElement : ""}.constellation.${rank}`,
        characterId: identity.characterId, travelerElement: identity.travelerElement,
        rank, name, description, descriptionRaw,
        // Game-unavailable placeholders are a reviewed identity exception, not inferred from empty numeric arrays.
        unlockable: identity.characterId !== "Aloy",
        source: { version: lock.version, repository: REPOSITORY, commit: lock.commit, path, sha256: expectedHash },
        supplements: []
      })
    }
  }
  if (new Set(records.map(record => record.id)).size !== 762 || Object.keys(files).length !== 127) {
    throw new Error("Duplicate or incomplete constellation source inventory")
  }
  return {
    records,
    documents,
    provenance: { formatVersion: 1, version: lock.version, repository: REPOSITORY, commit: lock.commit,
      files, identities: identities.length, records: records.length, recordsSha256: hash(JSON.stringify(records)) }
  }
}

/** Appends original descriptions transactionally without updating any existing numeric entity or parameter row. */
export function importConstellationSupplement(database: DatabaseSync, supplement: ConstellationSupplement) {
  const readMetadata = (key: string) => {
    const row = database.prepare("SELECT value FROM metadata WHERE key = ?").get(key)
    if (!row) throw new Error(`Game-data metadata missing: ${key}`)
    return object(JSON.parse(String(row.value)))
  }
  const manifest = readMetadata("source_manifest") as unknown as GameDataSourceManifest
  if (manifest.gameVersion !== "7.1") throw new Error("Constellation supplement only targets the maintained 7.1 snapshot")
  const provenance = { ...readMetadata("version_provenance"), constellationDescriptions: supplement.provenance }
  const updatedManifest = { ...manifest, dataSha256: hash(JSON.stringify(provenance)) }
  const characters = new Set(database.prepare("SELECT id FROM characters").all().map(row => String(row.id)))
  if (supplement.records.length !== 762 || supplement.records.some(record => !characters.has(record.characterId))) {
    throw new Error("Constellation inventory does not match the maintained character records")
  }
  let inserted = 0
  let metadataChanged = false
  database.exec("SAVEPOINT constellation_supplement")
  try {
    database.exec(CHARACTER_CONSTELLATIONS_SCHEMA)
    const findDocument = database.prepare("SELECT sha256, content_raw FROM character_constellation_sources WHERE path = ?")
    const insertDocument = database.prepare("INSERT INTO character_constellation_sources VALUES (?, ?, ?)")
    for (const document of supplement.documents) {
      if (hash(document.contentRaw) !== document.sha256) throw new Error(`Checksum mismatch: ${document.path}`)
      const previous = findDocument.get(document.path)
      if (previous) {
        if (previous.sha256 !== document.sha256 || previous.content_raw !== document.contentRaw) {
          throw new Error(`Refusing to overwrite original source: ${document.path}`)
        }
      } else insertDocument.run(document.path, document.sha256, document.contentRaw)
    }
    const find = database.prepare("SELECT * FROM character_constellations WHERE id = ?")
    const insert = database.prepare(`INSERT INTO character_constellations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    for (const record of supplement.records) {
      const previous = find.get(record.id) as unknown as CharacterConstellationRow | undefined
      if (previous) {
        if (JSON.stringify(toCharacterConstellation(previous)) !== JSON.stringify(record)) {
          throw new Error(`Refusing to overwrite existing constellation: ${record.id}`)
        }
        continue
      }
      insert.run(record.id, record.characterId, record.travelerElement ?? "", record.rank, record.name,
        record.description, record.descriptionRaw, Number(record.unlockable), record.source.version,
        record.source.repository, record.source.commit, record.source.path, record.source.sha256)
      inserted += 1
    }
    const count = database.prepare("SELECT COUNT(*) count FROM character_constellations").get()?.count
    if (count !== 762) throw new Error(`Unexpected constellation record count: ${count}`)
    const updateMetadata = database.prepare(`INSERT INTO metadata VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value WHERE metadata.value != excluded.value`)
    for (const [key, value] of [
      ["character_constellations_source", supplement.provenance],
      ["version_provenance", provenance],
      ["source_manifest", updatedManifest]
    ] as const) {
      if (Number(updateMetadata.run(key, JSON.stringify(value)).changes) > 0) metadataChanged = true
    }
    if (database.prepare("PRAGMA foreign_key_check").all().length) throw new Error("Constellation foreign-key failure")
    database.exec("RELEASE constellation_supplement")
  } catch (error) {
    database.exec("ROLLBACK TO constellation_supplement; RELEASE constellation_supplement")
    throw error
  }
  return { inserted, changed: inserted > 0 || metadataChanged, manifest: updatedManifest, provenance }
}
