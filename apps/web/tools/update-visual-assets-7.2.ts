import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
// AvatarExcelConfigData and genshin-db image/weapons: see 7.2 source evidence.
export const assets72 = [
  { kind: "characters", id: "Mitya", name: "UI_AvatarIcon_Mitya",
    sha256: "85a2fc599123a0a45e2c338b5823128043ec7aebf587a724825e37807fbf5058" },
  { kind: "characters", id: "Valeriy", name: "UI_AvatarIcon_Valeriy",
    sha256: "743d39d021a501e516a30389f269642f2ffc670e3fe1dca70acec10002cae106" },
  { kind: "weapons", id: "StarsealedEdict", name: "UI_EquipIcon_Catalyst_Chernaya",
    sha256: "f7ad1564f3d22625ebdb62a303b8523d4d1f6eaaf7b87af20ff0d5df9967370f" }
] as const

/** Check all source bytes before publishing this incremental icon set. */
export function updateVisualAssets72(): void {
  const path = join(root, "lib/visual-assets.generated.json")
  const manifest = JSON.parse(readFileSync(path, "utf8"))
  const icons = assets72.map(({ id, name, sha256, kind }) => {
    const url = `https://enka.network/ui/${name}.png`
    const input = execFileSync("curl", ["-fsSL", "--retry", "2", "--max-time", "30", url])
    if (createHash("sha256").update(input).digest("hex") !== sha256) throw new Error(`Source changed: ${id}`)
    const size = kind === "characters" ? "144" : "96"
    const bytes = execFileSync("cwebp", ["-quiet", "-q", "82", "-resize", size, size, "-o", "-", "--", "-"], { input })
    return { id, kind, bytes, source: { url, sha256 } }
  })
  for (const { id, kind, bytes } of icons) {
    const icon = `/icons/${kind}/${id}.webp`
    writeFileSync(join(root, "public", icon), bytes)
    manifest[kind][id] = kind === "characters" ? { element: "electro", icon } : icon
  }
  manifest.additionalSources["7.2"] = { imageOwner: "HoYoverse",
    files: Object.fromEntries(icons.map(({ id, source }) => [id, source])) }
  writeFileSync(path, JSON.stringify(manifest, null, 2) + "\n")
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) updateVisualAssets72()
