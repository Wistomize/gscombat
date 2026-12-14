import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { describe, expect, it } from "vitest"
import { appendDelta, verifyBaseline } from "../tools/7.2/append.js"
import { hash, loadPinnedJson } from "../tools/genshin-db/input.js"

const path = (version: string) => join(import.meta.dirname, "../snapshots", version, "game-data.sqlite")

describe("7.2 incremental snapshot", () => {
  it("adds the five Exaiphanes refinements without replacing the inherited weapon record", () => {
    using db = new DatabaseSync(path("7.2"), { readOnly: true })
    const values = db.prepare("SELECT value FROM weapon_refinement_parameters WHERE weapon_id='ExaiphanesBlade' AND parameter=? ORDER BY refinement")
    const ranks = (key: string) => values.all(key).map(row => row.value)
    expect(ranks("atk_")).toEqual([0.16, 0.20, 0.24, 0.32, 0.40])
    expect(ranks("critDMGPerResonatedElement_")).toEqual([0, 0.06, 0.06, 0.06, 0.06])
    expect(ranks("energyRestored")).toEqual([3, 3, 5, 5, 5])
    const source = db.prepare("SELECT value FROM metadata WHERE key=?")
      .get("source:7.2:src/data/ChineseSimplified/weapons/exaiphanesblade.json")
    expect(JSON.parse(String(source?.value)).id).toBe(11521)
  })

  it("rejects missing, corrupt and incompatible inputs without modifying the baseline", async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "increment-")))
    try {
      const pin = { repo: "test/source", commit: "c".repeat(40), files: { "data.json": hash("{}") } }
      await expect(loadPinnedJson(pin, root, true)).rejects.toThrow("Missing offline")
      writeFileSync(join(root, "data.json"), "[]")
      await expect(loadPinnedJson(pin, root, true)).rejects.toThrow("Checksum mismatch")
      expect(() => verifyBaseline(Buffer.alloc(0), pin.files["data.json"])).toThrow("baseline checksum")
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
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it("retains every 7.1 fact and source, including upgraded constellation descriptions", () => {
    using db = new DatabaseSync(path("7.2"), { readOnly: true })
    db.prepare("ATTACH DATABASE ? AS previous").run(path("7.1"))
    for (const { name } of db.prepare("SELECT name FROM previous.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) {
      const except = name === "metadata" ? " WHERE key NOT IN ('source_manifest','version_provenance')" : ""
      expect(db.prepare(`SELECT * FROM previous.${name}${except} EXCEPT SELECT * FROM main.${name}`).all(), String(name)).toEqual([])
    }
    const count = (query: string) => db.prepare("SELECT count(*) n FROM " + query).get()?.n
    expect(count("characters")).toBe(123)
    expect(count("weapons")).toBe(254)
    expect(count("artifact_sets")).toBe(63)
    expect(count("character_constellations")).toBe(774)
    expect(count("character_constellation_supplements")).toBe(41)
    expect(count("character_constellations WHERE source_version='7.2' AND character_id IN ('Mitya','Valeriy')")).toBe(12)
    const owners = " WHERE character_id IN ('Mitya','Valeriy')"
    expect(count("character_skill_parameters" + owners + " AND skill IN ('auto','skill','burst')")).toBe(675)
    expect(count("character_skill_parameter_groups" + owners + " AND group_id LIKE 'passive%'")).toBe(8)
    expect(count("weapon_refinement_parameters WHERE weapon_id='StarsealedEdict'")).toBe(20)
    expect(db.prepare("SELECT json_extract(raw_json,'$.baseStats.eleMas') em FROM characters WHERE id='Mitya'").get()?.em).toBe(100)
    const meta = (key: string) => JSON.parse(String(db.prepare("SELECT value FROM metadata WHERE key=?").get(key)?.value))
    const provenance = meta("version_provenance")
    expect(provenance.baseline.sha256).toBe(hash(readFileSync(path("7.1"))))
    expect(meta("source_manifest").dataSha256).toBe(hash(JSON.stringify(provenance)))
    expect(db.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok")
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([])
  })
})
