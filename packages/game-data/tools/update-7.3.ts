import { deepStrictEqual, equal } from "node:assert/strict"
import { copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { DatabaseSync } from "node:sqlite"
import lock from "../sources/7.3.lock.json" with { type: "json" }
import { createGameDataSnapshot } from "../src/snapshot.js"
import { additions, prepareIncrement } from "./7.3/prepare.js"
import { appendSnapshot, verifyBaseline } from "./7.3/append.js"
import { hash, object, readJson } from "./genshin-db/input.js"

const root = resolve(import.meta.dirname, "..")
const previous = join(root, "snapshots/7.2")
const baseline = join(previous, "game-data.sqlite")
const destination = join(root, "snapshots/7.3")
verifyBaseline(readFileSync(baseline))
using database = new DatabaseSync(baseline, { readOnly: true })
const meta = (key: string) => JSON.parse(String(database.prepare("SELECT value FROM metadata WHERE key=?").get(key)?.value))
const source = meta("source_manifest")
deepStrictEqual(source, readJson(join(previous, "manifest.json")))
equal(object(source).dataSha256, hash(JSON.stringify(meta("version_provenance"))))
deepStrictEqual(meta("version_provenance"), readJson(join(previous, "provenance.json")))
const prepared = await prepareIncrement(join(root, "../../.cache/game-data"), process.argv.includes("--offline"))
const provenance = {
  gameVersion: "7.3", baseline: { path: "../7.2/game-data.sqlite", sha256: lock.baselineSha256, source },
  additions, constellationDescriptions: prepared.descriptions.map(({ path, sha }) => ({ path, sha256: sha })),
  evidence: [...prepared.evidence.keys()]
}
const manifest = {
  schemaVersion: 2, gameVersion: "7.3", dataSha256: hash(JSON.stringify(provenance)),
  dataUrl: "https://github.com/Wistomize/gscombat/blob/main/packages/game-data/snapshots/7.3/provenance.json",
  upstreamCommit: lock.sources.raw.commit, upstreamCommittedAt: lock.sources.raw.committedAt,
  upstreamRepository: "https://github.com/" + lock.sources.raw.repo, upstreamLicense: "NOASSERTION"
}
const tmp = mkdtempSync(join(root, "snapshots/.pending-7.3-"))
try {
  const increment = join(tmp, "increment.sqlite")
  const candidate = join(tmp, "game-data.sqlite")
  createGameDataSnapshot({ databasePath: increment, document: prepared.delta, manifest })
  copyFileSync(baseline, candidate)
  {
    using db = new DatabaseSync(candidate)
    db.prepare("ATTACH DATABASE ? AS increment").run(increment)
    appendSnapshot(db, prepared, manifest, provenance)
  }
  rmSync(increment)
  if (existsSync(destination)) {
    deepStrictEqual(readJson(join(destination, "manifest.json")), manifest)
    deepStrictEqual(readJson(join(destination, "provenance.json")), provenance)
    renameSync(candidate, join(destination, "game-data.sqlite"))
  } else {
    writeFileSync(join(tmp, "provenance.json"), JSON.stringify(provenance, null, 2) + "\n")
    writeFileSync(join(tmp, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
    renameSync(tmp, destination)
  }
  console.log("7.3 verified: 2 characters, 3 weapons, 2 artifact sets; preserved the 7.2 baseline.")
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
