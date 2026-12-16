import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
export const assets73 = [
  { kind: "characters", id: "Anastasya", element: "cryo", name: "UI_AvatarIcon_Anastasya",
    sha256: "1f886ef2ecae6e8ba6090788cc9b5939f952c9683c2a1be2b92a5dc4bea7a1c4" },
  { kind: "characters", id: "Danica", element: "electro", name: "UI_AvatarIcon_Danica",
    sha256: "16f64e1a1e3673680db1564c490fb0ab0c7a29fe623d5f58ae017e1922d65fa0" },
  { kind: "weapons", id: "Silverdawn", name: "UI_EquipIcon_Bow_Ullr",
    sha256: "26dc222254536414caa3469c29be1a6f123cf1c5459c0c6cbb27bbc698a77fc7" },
  { kind: "weapons", id: "TorrentsOfSpring", name: "UI_EquipIcon_Claymore_Anchor",
    sha256: "bcc48799a2f7945f5378863e6f4338190d35d59c90c48b35ba8b975a945653d2" },
  { kind: "weapons", id: "BlazingLionfang", name: "UI_EquipIcon_Claymore_NatlanEventVennessa",
    sha256: "dccd1da7ae443b1ccde0f4871eede0c02fd02d2dfc0957e590a0b70105fffb75" },
  { kind: "artifacts", id: "EpochalAdvent", slot: "goblet", name: "UI_RelicIcon_15049_1",
    sha256: "237a0a3e1a6fbfd9583668de81e7f808127817abe24528e8987e856a5fed6dfe" },
  { kind: "artifacts", id: "EpochalAdvent", slot: "plume", name: "UI_RelicIcon_15049_2",
    sha256: "56554ed711b5ad7af26b8e21043867f2571935d0c7a6a4696315ebdda9cf6d37" },
  { kind: "artifacts", id: "EpochalAdvent", slot: "circlet", name: "UI_RelicIcon_15049_3",
    sha256: "80ce21d7ebffd0becd0aca671ed9606741f0272b2a81ce734cd2692ffb228351" },
  { kind: "artifacts", id: "EpochalAdvent", slot: "flower", name: "UI_RelicIcon_15049_4",
    sha256: "fed989288386f6e33da600eb3f1d6a6b9f370bbebf8ec3dd6059ee578ebd617b" },
  { kind: "artifacts", id: "EpochalAdvent", slot: "sands", name: "UI_RelicIcon_15049_5",
    sha256: "91f3026e2e29ff89fc2343c8d6c46e94f2bd44de027d7914e00614913bf0eeaf" },
  { kind: "artifacts", id: "EmpyreanSojourn", slot: "goblet", name: "UI_RelicIcon_15050_1",
    sha256: "5397fa3589170fd153516447d76d3fb9993d020d937deff5b8017db681c2c03d" },
  { kind: "artifacts", id: "EmpyreanSojourn", slot: "plume", name: "UI_RelicIcon_15050_2",
    sha256: "c3c67a82d9368feceebf70929885c4f702d9132f82d13066be9f009eeba3b287" },
  { kind: "artifacts", id: "EmpyreanSojourn", slot: "circlet", name: "UI_RelicIcon_15050_3",
    sha256: "efab72c7d6139d28a476db2a18d4353e995bcd8e7e6f1811eb374aab2db0c88a" },
  { kind: "artifacts", id: "EmpyreanSojourn", slot: "flower", name: "UI_RelicIcon_15050_4",
    sha256: "a4e833c0b7e34ecbe3f0ee538511edcc37997d82be6781f62ae25096ccabdb7a" },
  { kind: "artifacts", id: "EmpyreanSojourn", slot: "sands", name: "UI_RelicIcon_15050_5",
    sha256: "0e7ec47e3e58d9c7abc3dbeac997163ae1133e869221199a21a793346f2b7982" }
] as const

/** Verify the full release (including all five slots of each set) before touching the manifest. */
export function updateVisualAssets73(): void {
  const path = join(root, "lib/visual-assets.generated.json")
  const manifest = JSON.parse(readFileSync(path, "utf8"))
  const icons = assets73.map(asset => {
    const url = `https://enka.network/ui/${asset.name}.png`
    const input = execFileSync("curl", ["-fsSL", "--retry", "2", "--max-time", "30", url])
    if (createHash("sha256").update(input).digest("hex") !== asset.sha256) throw new Error(`Source changed: ${asset.name}`)
    const size = asset.kind === "characters" ? "144" : asset.kind === "weapons" ? "96" : "80"
    const bytes = execFileSync("cwebp", ["-quiet", "-q", "82", "-resize", size, size, "-o", "-", "--", "-"], { input })
    return { asset, bytes, source: { url, sha256: asset.sha256 } }
  })
  for (const { asset, bytes } of icons) {
    const { kind, id } = asset
    const icon = `/icons/${kind}/${id}${asset.kind === "artifacts" ? "/" + asset.slot : ""}.webp`
    const target = join(root, "public", icon)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, bytes)
    if (asset.kind === "artifacts") (manifest.artifacts[id] ??= {})[asset.slot] = icon
    else manifest[kind][id] = asset.kind === "characters" ? { element: asset.element, icon } : icon
  }
  manifest.additionalSources["7.3"] = { imageOwner: "HoYoverse",
    files: Object.fromEntries(icons.map(({ asset, source }) => [asset.name, source])) }
  writeFileSync(path, JSON.stringify(manifest, null, 2) + "\n")
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) updateVisualAssets73()
