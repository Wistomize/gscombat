import { deepStrictEqual, equal, ok } from "node:assert/strict"
import { join } from "node:path"
import lock from "../../sources/7.3.lock.json" with { type: "json" }
import type { GiStatsDocument, StatCurveSource } from "../../src/types.js"
import { hash, loadPinnedJson, number, object, text, type JsonObject } from "../genshin-db/input.js"
import { verifySkills } from "./append.js"

const characters = [
  { id: "Anastasya", name: "安娜丝塔夏", n: 149, ele: "cryo", weapon: "bow", widths: [10, 23, 19], asc: "critDMG_",
    passiveSizes: [3, 2, 3, 1], constellationSizes: [3, 5, 0, 1, 0, 6] },
  { id: "Danica", name: "达妮卡", n: 147, ele: "electro", weapon: "claymore", widths: [11, 13, 11], asc: "atk_",
    passiveSizes: [3, 1, 2, 2], constellationSizes: [4, 5, 0, 2, 0, 9] }
] as const
const weapons = [
  { id: "Silverdawn", name: "银昼", n: 15517, stat: "critDMG_", keys: ["atk_", "stellarCritDMG_", "duration",
    "extension", "extensionLimit", "energy", "extensionCooldown", "energyCooldown"] },
  { id: "TorrentsOfSpring", name: "春潮", n: 12517, stat: "atk_",
    keys: ["duration", "conductBonus", "extraAtk_", "extraConductBonus"] },
  { id: "BlazingLionfang", name: "炎烈狮牙", n: 12438, stat: "enerRech_",
    keys: ["offFieldDuration", "atk_", "entryDamage", "cooldown", "retention"] }
] as const
const artifacts = [
  { id: "EpochalAdvent", name: "肇史之遗", n: 15049, stat: "atk_", two: 0.18 },
  { id: "EmpyreanSojourn", name: "遥天奉翠华引", n: 15050, stat: "enerRech_", two: 0.2 }
] as const
export const additions = { characters, weapons, artifacts, sources: lock.sources }
const stats = {
  hp: ["FIGHT_PROP_BASE_HP", 1], atk: ["FIGHT_PROP_BASE_ATTACK", 4], def: ["FIGHT_PROP_BASE_DEFENSE", 7],
  atk_: ["FIGHT_PROP_ATTACK_PERCENT", 6], critDMG_: ["FIGHT_PROP_CRITICAL_HURT", 22],
  enerRech_: ["FIGHT_PROP_CHARGE_EFFICIENCY", 23]
} as const
type Stat = keyof typeof stats

function records(value: unknown) {
  ok(Array.isArray(value))
  return value.map(object)
}

function values(row: JsonObject, size: number) {
  ok(Array.isArray(row.paramList) && row.paramList.length >= size)
  ok(row.paramList.slice(size).every(x => x === 0), "unmapped parameter")
  return row.paramList.slice(0, size).map(number)
}

function property(row: JsonObject, key: Stat) {
  const entry = records(row.addProps).find(x => x.propType === stats[key][0])
  ok(entry, stats[key][0])
  // Protobuf omits the default numeric value for a present, zero-valued property.
  return number(entry.value ?? 0)
}

export async function prepareIncrement(cache: string, offline: boolean) {
  const load = (pin: typeof lock.sources[keyof typeof lock.sources]) =>
    loadPinnedJson(pin, join(cache, pin.commit), offline)
  const [raw, enka] = await Promise.all([load(lock.sources.raw), load(lock.sources.enka)])
  const table = (name: string) => records(raw.get("ExcelBinOutput/" + name + "ExcelConfigData.json"))
  const catalog = (name: string) => object(enka.get("store/gi/" + name + ".json"))
  const zh = object(raw.get("TextMap/TextMap_MediumCHS.json"))
  const linked = object(raw.get("TextMap/TextMapCHS.json"))
  const label = (key: unknown) => {
    const result = text(zh[number(key)])
    ok(result.trim(), "Missing localization " + key)
    return result
  }
  const checkName = (key: unknown, expected: string) => {
    equal(label(key), expected)
    equal(object(catalog("locs")["zh-cn"])[number(key)], expected)
  }
  const evidence = new Map<string, unknown>()
  const one = (name: string, id: number, field = "id") => {
    const rows = table(name).filter(row => row[field] === id)
    equal(rows.length, 1, name + "/" + id)
    return rows[0]!
  }
  const curves = { Avatar: {} as Record<string, number[]>, Weapon: {} as Record<string, number[]> }
  function curve(kind: keyof typeof curves, key: Stat, base: unknown, rawCurve: unknown, other: JsonObject): StatCurveSource {
    const curve = text(rawCurve)
    const enkaKey = stats[key][1]
    equal(number(base), object(other.BaseProps)[enkaKey], key)
    const levels = table(kind + "Curve").map((row, i) => {
      equal(row.level, i + 1)
      const entry = records(row.curveInfos).find(info => info.type === curve)
      equal(entry?.arith, "ARITH_MULTI")
      return number(entry?.value)
    })
    equal(levels.length, 100)
    deepStrictEqual(levels, catalog("curves")[number(object(other.PropGrowCurves)[enkaKey])], curve)
    curves[kind][curve] = [0, ...levels]
    return { key, base: number(base), curve }
  }

  function promotions(kind: keyof typeof curves, id: number, keys: Stat[], other: JsonObject) {
    const field = kind === "Avatar" ? "avatarPromoteId" : "weaponPromoteId"
    const rows = table(kind + "Promote").filter(row => row[field] === id)
    deepStrictEqual(rows.map(x => x.promoteLevel ?? 0), [0, 1, 2, 3, 4, 5, 6])
    return Object.fromEntries(keys.map(key => {
      const result = rows.map(row => property(row, key))
      const reference = kind === "Avatar" ? records(other.PromoteProps).map(p => p[stats[key][1]]) : other.BasePromote
      deepStrictEqual(result, reference, id + "/" + key)
      return [key, result]
    }))
  }

  const skillParam: Record<string, Record<string, unknown>> = {}
  const descriptions: { id: string; path: string; content: string; sha: string;
    ranks: { rank: number; values: [string, string, string] }[] }[] = []
  const proud = table("ProudSkill")
  const charData = Object.fromEntries(characters.map(({ id, n, name, ele, weapon, widths, asc, passiveSizes, constellationSizes }) => {
    const avatar = one("Avatar", 10000000 + n)
    const other = object(catalog("avatars")[number(avatar.id)])
    checkName(avatar.nameTextMapHash, name)
    equal(other.NameTextMapHash, avatar.nameTextMapHash)
    equal(avatar.qualityType, "QUALITY_ORANGE")
    equal(avatar.weaponType, "WEAPON_" + weapon.toUpperCase())
    equal(avatar.weaponType, other.WeaponType)
    equal(other.Element, ele === "cryo" ? "Ice" : "Electric")
    deepStrictEqual(other.BaseProps, { 1: avatar.hpBase, 4: avatar.attackBase, 7: avatar.defenseBase, 20: 0.05, 22: 0.5 })
    const info = one("FetterInfo", number(avatar.id), "avatarId")
    const birthday = { month: number(info.infoBirthMonth), day: number(info.infoBirthDay) }
    const lvlCurves = (["hp", "atk", "def"] as const).map((key, i) => curve("Avatar", key,
      [avatar.hpBase, avatar.attackBase, avatar.defenseBase][i],
      records(avatar.propGrowCurves).find(x => x.type === stats[key][0])?.growCurve, other))
    const ascensionBonus = promotions("Avatar", number(avatar.avatarPromoteId), ["hp", "atk", "def", asc], other)
    const depot = one("AvatarSkillDepot", number(avatar.skillDepotId))
    equal(depot.id, n * 100 + 1)
    ok(Array.isArray(depot.skills) && Array.isArray(other.SkillOrder))
    const skills = [...depot.skills.filter(Boolean), depot.energySkill].map(number)
    verifySkills(skills, other.SkillOrder.map(number))
    const groups: Record<string, unknown> = {}
    skillParam[id] = groups
    for (const [i, slot] of ["auto", "skill", "burst"].entries()) {
      const skill = one("AvatarSkill", skills[i]!)
      const group = number(skill.proudSkillGroupId)
      equal(group, number(object(other.ProudMap)[skills[i]!]))
      const rows = proud.filter(x => x.proudSkillGroupId === group)
      const width = widths[i]!
      const vectors = rows.map((x, j) => {
        equal(x.level, j + 1)
        return values(x, width)
      })
      equal(vectors.length, 15)
      const labels = rows[0]!.paramDescList
      ok(Array.isArray(labels))
      const terms = labels.map(k => zh[number(k)]).filter(Boolean).map(text)
      const references = new Set(terms.flatMap(s => [...s.matchAll(/\{param(\d+):/g)].map(m => Number(m[1]))))
      deepStrictEqual([...references].sort((a,b) => a-b), Array.from({ length: width }, (_, j) => j + 1))
      groups[slot] = Array.from({ length: width }, (_, j) => vectors.map(v => v[j]!))
      evidence.set(id + "/" + slot, { group, skill: skill.id, name: label(skill.nameTextMapHash),
        description: label(skill.descTextMapHash), terms })
    }
    const openings = records(depot.inherentProudSkillOpens).filter(x => x.proudSkillGroupId)
    deepStrictEqual(openings.map(x => x.needAvatarPromoteLevel ?? 0), [1, 4, 0, 0])
    for (const [i, suffix] of [21, 22, 23, 25].entries()) {
      const group = n * 100 + suffix
      equal(openings[i]?.proudSkillGroupId, group)
      const p = proud.find(x => x.proudSkillId === group * 100 + 1)!
      const key = ["passive1", "passive2", "passive3", "passive"][i]!
      groups[key] = values(p, passiveSizes[i]!).map(v => [v])
      evidence.set(id + "/" + key, { group, name: label(p.nameTextMapHash), description: label(p.descTextMapHash) })
    }
    const talents = Array.from({ length: 6 }, (_, i) => n * 10 + i + 1)
    deepStrictEqual(depot.talents, talents)
    const ranks = talents.map((talentId, i) => {
      const row = one("AvatarTalent", talentId, "talentId")
      groups["constellation" + (i + 1)] = values(row, constellationSizes[i]!)
      const original = label(row.descTextMapHash)
      const plain = original.replace(/<[^>]*>|\{\/?LINK[^}]*\}/g, "").replaceAll("\\n", "\n")
      ok(plain.trim())
      return { rank: i + 1, values: [label(row.nameTextMapHash), plain, original] as [string, string, string] }
    })
    const content = JSON.stringify({ avatar: avatar.id, talents, ranks })
    descriptions.push({ id, content, path: "TextMap/TextMap_MediumCHS.json#avatar-" + avatar.id,
      sha: hash(content), ranks })
    return [id, { key: id, ele, rarity: 5, weaponType: weapon, region: "snezhnaya", baseStats: {}, birthday,
      lvlCurves, ascensionBonus }]
  }))
  const links = records(raw.get("ExcelBinOutput/HyperLinkNameExcelConifgData.json"))
  for (const id of [11330003, 11500004, 11490001, 11490002, 11490003, 11490004, 11470001, 11470002, 11470003, 11470004]) {
    const link = links.find(x => x.id === id)!
    evidence.set("link/" + id, { ...link, description: text(linked[number(link.descTextMapHash)]) })
  }
  const weaponData = Object.fromEntries(weapons.map(({ id, name, n, stat, keys }) => {
    const w = one("Weapon", n)
    const other = object(catalog("weapons")[n])
    checkName(w.nameTextMapHash, name)
    equal(w.nameTextMapHash, other.NameTextMapHash)
    equal(w.rankLevel, other.Rarity)
    const weaponType = n === 15517 ? "bow" : "claymore"
    equal(other.WeaponType, weaponType === "bow" ? 3 : 2)
    equal(w.weaponType, "WEAPON_" + weaponType.toUpperCase())
    const lvlCurves = (["atk", stat] as const).map(key => {
      const entry = records(w.weaponProp).find(x => x.propType === stats[key][0])!
      return curve("Weapon", key, entry.initValue, entry.type, other)
    })
    ok(Array.isArray(w.skillAffix))
    const affix = number(w.skillAffix[0])
    const ranks = table("EquipAffix").filter(x => x.id === affix)
    deepStrictEqual(ranks.map(r => r.level ?? 0), [0, 1, 2, 3, 4])
    const vectors = ranks.map(row => values(row, keys.length))
    const refinementBonus: Record<string, number[]> = Object.fromEntries(
      keys.map((k, i) => [k, vectors.map(v => v[i]!)])
    )
    if (id === "TorrentsOfSpring") {
      refinementBonus.atk_ = ranks.map(row => property(row, "atk_"))
      deepStrictEqual(refinementBonus.atk_, ranks.map((_, i) => object(object(other.RefineProps)[i])[6]))
    }
    evidence.set(id, ranks.map(row => ({ affix: row.affixId, description: label(row.descTextMapHash) })))
    return [id, { weaponType, rarity: number(w.rankLevel), lvlCurves, refinementBonus,
      ascensionBonus: promotions("Weapon", number(w.weaponPromoteId), ["atk"], other) }]
  }))
  const relics = catalog("relics")
  const artData = Object.fromEntries(artifacts.map(({ id, name, n, stat, two }) => {
    const set = one("ReliquarySet", n, "setId")
    const bonuses = table("EquipAffix").filter(x => x.id === set.equipAffixId)
    deepStrictEqual(bonuses.map(x => x.level ?? 0), [0, 1])
    deepStrictEqual(set.setNeedNum, [2, 4])
    equal(property(bonuses[0]!, stat), two)
    checkName(bonuses[0]!.nameTextMapHash, name)
    equal(Number(object(object(relics.Sets)[n]).Name), bonuses[0]!.nameTextMapHash)
    const items = table("Reliquary").filter(row => row.setId === n)
    const types = ["BRACER", "NECKLACE", "SHOES", "RING", "DRESS"]
    const slots = ["flower", "plume", "sands", "goblet", "circlet"]
    const pieces = items.map(row => {
      const piece = object(object(relics.Items)[number(row.id)])
      equal(piece.SetId, n)
      equal(row.equipType, "EQUIP_" + types[number(piece.EquipType)])
      equal(piece.Rarity, row.rankLevel)
      return { id: row.id, rarity: row.rankLevel, slot: slots[number(piece.EquipType)] }
    })
    for (const rank of [4, 5]) deepStrictEqual(new Set(pieces.filter(p => p.rarity === rank).map(p => p.slot)), new Set(slots))
    evidence.set(id, { pieces, bonuses: bonuses.map(row => ({ ...row, description: label(row.descTextMapHash) })) })
    return [id, { setNum: [2, 4], rarities: [4, 5], slots }]
  }))
  const delta: GiStatsDocument = {
    char: { data: charData, skillParam, expCurve: curves.Avatar },
    weapon: { data: weaponData, expCurve: curves.Weapon },
    art: { data: artData, main: {}, sub: {}, subRoll: {}, subRollCorrection: {} }
  }
  return { delta, evidence, descriptions }
}
