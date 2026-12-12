import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { EnvHttpProxyAgent, fetch } from "undici"

import {
  CHARACTER_CONSTELLATION_SUPPLEMENTS_SCHEMA,
  toCharacterConstellationSupplement,
  type CharacterConstellationSupplement,
  type CharacterConstellationSupplementRow
} from "../../src/constellations.js"
import type { GameDataSourceManifest } from "../../src/types.js"
import { hash, object, readJson, safePath, text } from "../genshin-db/input.js"

interface UpgradeSourceLock {
  readonly version: string
  readonly repository: string
  readonly commit: string
  readonly files: Readonly<Record<string, string>>
}

export interface ConstellationUpgradeSupplement {
  readonly records: readonly { readonly constellationId: string; readonly supplement: CharacterConstellationSupplement }[]
  readonly documents: readonly { readonly path: string; readonly sha256: string; readonly contentRaw: string }[]
  readonly provenance: UpgradeSourceLock & {
    readonly formatVersion: 1
    readonly identities: number
    readonly records: number
    readonly recordsSha256: string
  }
}

/** Retains source ordering and markup in nested localization paragraphs without interpreting mechanics. */
function originalParagraphs(value: unknown): string {
  if (typeof value === "string") return value
  if (Array.isArray(value)) return value.map(originalParagraphs).join("\n")
  return Object.values(object(value)).map(originalParagraphs).join("\n")
}

/** Loads every explicitly upgradeable constellation from the existing, pinned numerical source. */
export async function loadConstellationUpgradeSupplement(packageRoot: string, options: {
  readonly inputRoot?: string
  readonly storedSnapshotPath?: string
  readonly download?: boolean
} = {}): Promise<ConstellationUpgradeSupplement> {
  const lock = readJson(join(packageRoot, "sources/constellation-upgrades.lock.json")) as UpgradeSourceLock
  using baseline = new DatabaseSync(join(packageRoot, "snapshots/7.0/game-data.sqlite"), { readOnly: true })
  const manifest = JSON.parse(String(baseline.prepare("SELECT value FROM metadata WHERE key='source_manifest'").get()?.value))
  if (lock.version !== manifest.gameVersion || lock.repository !== manifest.upstreamRepository || lock.commit !== manifest.upstreamCommit) {
    throw new Error("Constellation upgrades must use the existing pinned numeric source")
  }
  const owners = baseline.prepare("SELECT character_id, values_json FROM character_skill_parameter_groups WHERE group_id='upgradeableSkills'")
    .all().map(row => ({ characterId: String(row.character_id),
      groups: (JSON.parse(String(row.values_json)) as unknown[]).filter((value): value is string =>
        typeof value === "string" && /^constellation[1-6]$/.test(value)) })).filter(row => row.groups.length > 0)
  if (owners.length !== 14 || Object.keys(lock.files).length !== owners.length) throw new Error("Incomplete upgrade source inventory")
  const stored = new Map<string, string>()
  if (options.storedSnapshotPath && existsSync(options.storedSnapshotPath)) {
    using previous = new DatabaseSync(options.storedSnapshotPath, { readOnly: true })
    if (previous.prepare("SELECT 1 FROM sqlite_master WHERE name='character_constellation_supplement_sources'").get()) {
      for (const row of previous.prepare("SELECT path, content_raw FROM character_constellation_supplement_sources").all()) {
        stored.set(String(row.path), String(row.content_raw))
      }
    }
  }
  const inputRoot = options.inputRoot ?? join(packageRoot, "../../.cache/constellation-upgrades")
  const dispatcher = options.download ? new EnvHttpProxyAgent() : undefined
  const documents: { path: string; sha256: string; contentRaw: string }[] = []
  const records: ConstellationUpgradeSupplement["records"][number][] = []
  try {
    for (const owner of owners) {
      if (!/^[A-Za-z]+$/.test(owner.characterId)) throw new Error(`Invalid upgrade owner: ${owner.characterId}`)
      const path = `libs/gi/dm-localization/assets/locales/chs/char_${owner.characterId}_gen.json`
      const sha256 = lock.files[path]
      if (!sha256 || !/^[a-f0-9]{64}$/.test(sha256)) throw new Error(`Missing upgrade source hash: ${path}`)
      let contentRaw = stored.get(path)
      if (contentRaw === undefined) {
        const localPath = safePath(join(inputRoot, path))
        if (existsSync(localPath)) contentRaw = readFileSync(localPath, "utf8")
        else {
          if (!dispatcher) throw new Error(`Missing offline upgrade source: ${path}`)
          const response = await fetch(`https://raw.githubusercontent.com/frzyc/genshin-optimizer/${lock.commit}/${path}`, {
            dispatcher, signal: AbortSignal.timeout(30_000)
          })
          if (!response.ok) throw new Error(`Upgrade source HTTP ${response.status}: ${path}`)
          contentRaw = await response.text()
          if (hash(contentRaw) !== sha256) throw new Error(`Checksum mismatch: ${path}`)
          mkdirSync(dirname(localPath), { recursive: true })
          writeFileSync(localPath, contentRaw, { flag: "wx" })
        }
      }
      if (hash(contentRaw) !== sha256) throw new Error(`Checksum mismatch: ${path}`)
      const document = object(JSON.parse(contentRaw))
      const upgraded = Object.keys(document).filter(key => /^constellation[1-6]$/.test(key) &&
        object(document[key]).upgradedDescription !== undefined)
      if (JSON.stringify([...upgraded].sort()) !== JSON.stringify([...owner.groups].sort())) {
        throw new Error(`Upgraded descriptions do not match numeric upgradeableSkills: ${owner.characterId}`)
      }
      documents.push({ path, sha256, contentRaw })
      for (const group of owner.groups) {
        const entry = object(document[group])
        const descriptionRaw = originalParagraphs(entry.upgradedDescription)
        const description = descriptionRaw.replace(/<br\s*\/?\s*>/gi, "\n").replace(/<[^>]+>/g, "")
        if (!description.trim()) throw new Error(`Empty upgraded description: ${owner.characterId}/${group}`)
        records.push({
          constellationId: `${owner.characterId}.constellation.${group.slice(-1)}`,
          supplement: { section: "upgraded", name: text(entry.name), description, descriptionRaw,
            source: { version: lock.version, repository: lock.repository, commit: lock.commit, path, sha256 } }
        })
      }
    }
  } finally { await dispatcher?.close() }
  if (records.length !== 41) throw new Error(`Expected 41 upgraded constellations, got ${records.length}`)
  return { records, documents, provenance: { formatVersion: 1, ...lock,
    identities: owners.length, records: records.length, recordsSha256: hash(JSON.stringify(records)) } }
}

/** Appends upgraded text separately, preserving all normal wording, numerical facts and source identities. */
export function importConstellationUpgrades(database: DatabaseSync, input: ConstellationUpgradeSupplement) {
  const readMetadata = (key: string) => object(JSON.parse(String(database.prepare("SELECT value FROM metadata WHERE key=?").get(key)?.value)))
  const manifest = readMetadata("source_manifest") as unknown as GameDataSourceManifest
  if (manifest.gameVersion !== "7.1") throw new Error("Constellation upgrades only target the maintained 7.1 snapshot")
  const provenance = { ...readMetadata("version_provenance"), constellationUpgrades: input.provenance }
  const updatedManifest = { ...manifest, dataSha256: hash(JSON.stringify(provenance)) }
  let inserted = 0
  let changed = false
  database.exec("SAVEPOINT constellation_upgrades")
  try {
    database.exec(CHARACTER_CONSTELLATION_SUPPLEMENTS_SCHEMA)
    const source = database.prepare("SELECT * FROM character_constellation_supplement_sources WHERE path=?")
    const insertSource = database.prepare("INSERT INTO character_constellation_supplement_sources VALUES (?, ?, ?)")
    for (const document of input.documents) {
      if (hash(document.contentRaw) !== document.sha256) throw new Error(`Checksum mismatch: ${document.path}`)
      const previous = source.get(document.path)
      if (previous && (previous.sha256 !== document.sha256 || previous.content_raw !== document.contentRaw)) {
        throw new Error(`Refusing to overwrite upgraded source: ${document.path}`)
      }
      if (!previous) { insertSource.run(document.path, document.sha256, document.contentRaw); changed = true }
    }
    const find = database.prepare("SELECT * FROM character_constellation_supplements WHERE constellation_id=? AND section=?")
    const insert = database.prepare("INSERT INTO character_constellation_supplements VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    for (const { constellationId, supplement } of input.records) {
      const previous = find.get(constellationId, supplement.section) as unknown as CharacterConstellationSupplementRow | undefined
      if (previous) {
        if (JSON.stringify(toCharacterConstellationSupplement(previous)) !== JSON.stringify(supplement)) {
          throw new Error(`Refusing to overwrite upgraded constellation: ${constellationId}`)
        }
        continue
      }
      const { source } = supplement
      insert.run(constellationId, supplement.section, supplement.name, supplement.description, supplement.descriptionRaw,
        source.version, source.repository, source.commit, source.path, source.sha256)
      inserted += 1
    }
    if (database.prepare("SELECT count(*) count FROM character_constellation_supplements").get()?.count !== 41) {
      throw new Error("Incomplete upgraded constellation inventory")
    }
    const update = database.prepare(`INSERT INTO metadata VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value
      WHERE metadata.value!=excluded.value`)
    for (const [key, value] of [["character_constellation_upgrades_source", input.provenance],
      ["version_provenance", provenance], ["source_manifest", updatedManifest]] as const) {
      if (Number(update.run(key, JSON.stringify(value)).changes) > 0) changed = true
    }
    if (database.prepare("PRAGMA foreign_key_check").all().length) throw new Error("Upgraded constellation foreign-key failure")
    database.exec("RELEASE constellation_upgrades")
  } catch (error) {
    database.exec("ROLLBACK TO constellation_upgrades; RELEASE constellation_upgrades")
    throw error
  }
  return { inserted, changed: changed || inserted > 0, manifest: updatedManifest, provenance }
}
