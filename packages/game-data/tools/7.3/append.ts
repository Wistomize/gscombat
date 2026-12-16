import { deepStrictEqual, equal, ok } from "node:assert/strict"
import type { DatabaseSync } from "node:sqlite"
import { hash } from "../genshin-db/input.js"
import lock from "../../sources/7.3.lock.json" with { type: "json" }
import { appendDelta } from "../7.2/append.js"
import type { prepareIncrement } from "./prepare.js"
import type { GameDataSourceManifest } from "../../src/types.js"

export { appendDelta }

export function verifyBaseline(bytes: Uint8Array) {
  equal(hash(bytes), lock.baselineSha256, "7.2 baseline checksum mismatch")
}

export function verifySkills(actual: readonly number[], expected: readonly number[]) {
  deepStrictEqual(actual, expected, "Unexpected skill order")
}

export function appendSnapshot(db: DatabaseSync, prepared: Awaited<ReturnType<typeof prepareIncrement>>,
  manifest: GameDataSourceManifest, provenance: object) {
  db.exec("BEGIN IMMEDIATE")
  try {
    appendDelta(db)
    db.exec("INSERT INTO main.artifact_sets SELECT * FROM increment.artifact_sets")
    const insert = db.prepare("INSERT INTO character_constellations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
    for (const { id, path, sha, content, ranks } of prepared.descriptions) {
      db.prepare("INSERT INTO character_constellation_sources VALUES (?,?,?)").run(path, sha, content)
      for (const { rank, values } of ranks) {
        insert.run(id + ".constellation." + rank, id, "", rank, ...values, 1, "7.3", manifest.upstreamRepository,
          manifest.upstreamCommit, path, sha)
      }
    }
    const meta = db.prepare("INSERT INTO metadata VALUES (?,?)")
    for (const [key, value] of prepared.evidence) meta.run("source:7.3:" + key, JSON.stringify(value))
    for (const [key, value] of [["version_provenance", provenance], ["source_manifest", manifest]] as const) {
      equal(db.prepare("UPDATE metadata SET value=? WHERE key=?").run(JSON.stringify(value), key).changes, 1)
    }
    for (const [table, n] of Object.entries({ characters: 125, weapons: 257, artifact_sets: 65,
      character_constellations: 786, character_constellation_supplements: 41 })) {
      equal(db.prepare("SELECT COUNT(*) n FROM " + table).get()?.n, n, table)
    }
    equal(db.prepare("PRAGMA main.integrity_check").get()?.integrity_check, "ok")
    ok(!db.prepare("PRAGMA main.foreign_key_check").get())
    db.exec("COMMIT")
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}
