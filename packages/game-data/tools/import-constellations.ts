import { writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath } from "node:url"

import { importConstellationSupplement, loadConstellationSupplement } from "./constellations/import.js"
import { importConstellationUpgrades, loadConstellationUpgradeSupplement } from "./constellations/upgrades.js"

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
// Offline by default; only an explicit --fetch-upgrades may download missing checksum-locked source files.
const supplement = loadConstellationSupplement(packageRoot, join(packageRoot, "../../.cache/genshin-db-input"))
const destination = join(packageRoot, "snapshots/7.1")
const upgrades = await loadConstellationUpgradeSupplement(packageRoot, {
  storedSnapshotPath: join(destination, "game-data.sqlite"), download: process.argv.includes("--fetch-upgrades")
})
using database = new DatabaseSync(join(destination, "game-data.sqlite"))
database.exec("PRAGMA foreign_keys = ON; BEGIN IMMEDIATE")
let baseResult: ReturnType<typeof importConstellationSupplement>
let result: ReturnType<typeof importConstellationUpgrades>
try {
  baseResult = importConstellationSupplement(database, supplement)
  result = importConstellationUpgrades(database, upgrades)
  database.exec("COMMIT")
} catch (error) {
  database.exec("ROLLBACK")
  throw error
}
if (baseResult.changed || result.changed) {
  writeFileSync(join(destination, "manifest.json"), JSON.stringify(result.manifest, null, 2) + "\n")
  writeFileSync(join(destination, "provenance.json"), JSON.stringify(result.provenance, null, 2) + "\n")
}
console.log(`Constellation descriptions: ${baseResult.inserted} added, ${supplement.records.length} verified; upgraded: ${result.inserted} added, ${upgrades.records.length} verified; numeric tables unchanged.`)
