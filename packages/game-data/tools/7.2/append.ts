import { equal, ok } from "node:assert/strict"
import type { DatabaseSync } from "node:sqlite"
import { REPOSITORY, hash } from "../genshin-db/input.js"
import { additions, type prepareIncrement } from "./prepare.js"
import type { GameDataSourceManifest } from "../../src/types.js"

export function verifyBaseline(bytes: Uint8Array, expected: string) {
  equal(hash(bytes), expected, "7.1 baseline checksum mismatch")
}

/** Only append to a temporary copy. Cross-version curve drift is never merged silently. */
export function appendDelta(db: DatabaseSync) {
  for (const table of ["character_level_curves", "weapon_level_curves"]) {
    const conflict = db.prepare(`SELECT * FROM increment.${table} EXCEPT SELECT * FROM main.${table} LIMIT 1`).get()
    if (conflict) throw new Error(`Unexpected curve: ${table}/${conflict.curve_id}/${conflict.level}`)
  }
  for (const table of ["characters", "character_stat_curves", "character_ascension_bonuses",
    "character_skill_parameters", "character_skill_parameter_groups", "weapons", "weapon_stat_curves",
    "weapon_ascension_bonuses", "weapon_refinement_parameters"]) {
    db.exec(`INSERT INTO main.${table} SELECT * FROM increment.${table}`)
  }
}

export function appendSnapshot(db: DatabaseSync, prepared: Awaited<ReturnType<typeof prepareIncrement>>,
  manifest: GameDataSourceManifest, provenance: object) {
  db.exec("BEGIN IMMEDIATE")
  try {
    appendDelta(db)
    const addRank = db.prepare("INSERT INTO weapon_refinement_parameters (weapon_id, parameter, refinement, value) VALUES (?,?,?,?)")
    prepared.swordRanks.forEach((row, index) => {
      for (const [key, value] of Object.entries(row)) addRank.run(additions.sword.id, key, index + 1, value)
    })
    const insert = db.prepare("INSERT INTO character_constellations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
    for (const { id, path, sha, content, ranks } of prepared.descriptions) {
      db.prepare("INSERT INTO character_constellation_sources VALUES (?,?,?)").run(path, sha, content)
      for (const { rank, values } of ranks) {
        insert.run(id + ".constellation." + rank, id, "", rank, ...values, 1, "7.2", REPOSITORY,
          manifest.upstreamCommit, path, sha)
      }
    }
    const meta = db.prepare("INSERT INTO metadata VALUES (?,?)")
    for (const path of Object.keys(additions.sources.genshinDb.files)) {
      if (path.includes("/ChineseSimplified/")) meta.run("source:7.2:" + path, JSON.stringify(prepared.inputs.get(path)))
    }
    for (const [key, value] of [["version_provenance", provenance], ["source_manifest", manifest]] as const) {
      equal(db.prepare("UPDATE metadata SET value=? WHERE key=?").run(JSON.stringify(value), key).changes, 1)
    }
    for (const [table, n] of Object.entries({ characters: 123, weapons: 254, artifact_sets: 63,
      character_constellations: 774, character_constellation_supplements: 41 })) {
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
