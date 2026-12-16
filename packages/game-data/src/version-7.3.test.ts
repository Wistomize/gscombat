import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { describe, expect, it } from "vitest"
import { appendDelta, verifyBaseline, verifySkills } from "../tools/7.3/append.js"
import { hash, loadPinnedJson } from "../tools/genshin-db/input.js"

const path = (version: string) => join(import.meta.dirname, "../snapshots", version, "game-data.sqlite")

describe("7.3 incremental snapshot", () => {
  it("rejects missing, corrupt and incompatible inputs without modifying the baseline", async () => {
    const before = hash(readFileSync(path("7.2")))
    const pointer = readFileSync(join(import.meta.dirname, "../sources/current.json"), "utf8")
    const root = realpathSync(mkdtempSync(join(tmpdir(), "increment-")))
    try {
      const pin = { repo: "test/source", commit: "c".repeat(40), files: { "data.json": hash("{}") } }
      await expect(loadPinnedJson(pin, root, true)).rejects.toThrow("Missing offline")
      writeFileSync(join(root, "data.json"), "[]")
      await expect(loadPinnedJson(pin, root, true)).rejects.toThrow("Checksum mismatch")
      expect(() => verifyBaseline(Buffer.alloc(0))).toThrow("baseline checksum")
      using db = new DatabaseSync(":memory:")
      db.exec("ATTACH DATABASE ':memory:' AS increment")
      for (const prefix of ["main", "increment"]) {
        for (const kind of ["character", "weapon"]) {
          db.exec(`CREATE TABLE ${prefix}.${kind}_level_curves(curve_id,level,multiplier)`)
        }
        db.exec(`CREATE TABLE ${prefix}.characters(id PRIMARY KEY); INSERT INTO ${prefix}.characters VALUES ('X')`)
      }
      db.exec("INSERT INTO main.character_level_curves VALUES ('hp',1,1)")
      db.exec("INSERT INTO increment.character_level_curves VALUES ('hp',1,2)")
      expect(() => appendDelta(db)).toThrow("Unexpected curve")
      db.exec("UPDATE increment.character_level_curves SET multiplier=1")
      expect(() => appendDelta(db)).toThrow(/UNIQUE/)
      expect(db.prepare("SELECT * FROM main.characters").all()).toEqual([{ id: "X" }])
      expect(() => verifySkills([11471, 11475, 11472], [11471, 11472, 11475])).toThrow("skill order")
      expect(hash(readFileSync(path("7.2")))).toBe(before)
      expect(readFileSync(join(import.meta.dirname, "../sources/current.json"), "utf8")).toBe(pointer)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it("retains every 7.2 fact and source, including upgraded constellation descriptions", () => {
    using db = new DatabaseSync(path("7.3"), { readOnly: true })
    db.prepare("ATTACH DATABASE ? AS previous").run(path("7.2"))
    for (const { name } of db.prepare("SELECT name FROM previous.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) {
      const except = name === "metadata" ? " WHERE key NOT IN ('source_manifest','version_provenance')" : ""
      expect(db.prepare(`SELECT * FROM previous.${name}${except} EXCEPT SELECT * FROM main.${name}`).all(), String(name)).toEqual([])
    }
    const count = (query: string) => db.prepare("SELECT count(*) n FROM " + query).get()?.n
    expect(count("characters")).toBe(125)
    expect(count("weapons")).toBe(257)
    expect(count("artifact_sets")).toBe(65)
    expect(count("character_constellations")).toBe(786)
    expect(count("character_constellation_supplements")).toBe(41)
    expect(count("character_constellations WHERE source_version='7.3' AND character_id IN ('Anastasya','Danica')")).toBe(12)
    const owners = " WHERE character_id IN ('Anastasya','Danica')"
    expect(count("character_skill_parameters" + owners + " AND skill IN ('auto','skill','burst')")).toBe(1305)
    expect(count("character_skill_parameter_groups" + owners + " AND group_id LIKE 'passive%'")).toBe(8)
    expect(count("weapon_refinement_parameters WHERE weapon_id='ExaiphanesBlade'")).toBe(15)
    for (const id of ["TorrentsOfSpring", "BlazingLionfang", "Silverdawn"]) {
      expect(db.prepare("SELECT count(DISTINCT refinement) n FROM weapon_refinement_parameters WHERE weapon_id=?").get(id)?.n).toBe(5)
    }
    for (const id of ["EpochalAdvent", "EmpyreanSojourn"]) {
      expect(db.prepare("SELECT set_bonuses_json FROM artifact_sets WHERE id=?").get(id)?.set_bonuses_json).toBe("[2,4]")
    }
    expect(db.prepare("SELECT value FROM character_skill_parameters WHERE character_id='Danica' AND skill='skill' AND parameter_index=5 AND talent_level=10").get()?.value).toBe(3220.4138)
    const meta = (key: string) => JSON.parse(String(db.prepare("SELECT value FROM metadata WHERE key=?").get(key)?.value))
    const provenance = meta("version_provenance")
    expect(provenance.baseline.sha256).toBe(hash(readFileSync(path("7.2"))))
    expect(meta("source_manifest").dataSha256).toBe(hash(JSON.stringify(provenance)))
    expect(db.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok")
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([])
  })
})
