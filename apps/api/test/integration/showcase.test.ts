import { describe, expect, it, vi } from "vitest"

import { evaluateScenario } from "@gscombat/analyzer"
import { raidenNationalBuiltinBuild, raidenNationalBuiltinScenario } from "@gscombat/content"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { buildApp } from "../../src/app.js"
import { EnkaShowcaseClient, normalizeEnkaShowcase } from "../../src/services/showcase/client.js"
import { showcaseArtifactMetadata, showcaseCharacterMetadata, showcaseWeaponMetadata } from "../../src/services/showcase/metadata.js"

const artifactSlots = [
  ["EQUIP_BRACER", "FIGHT_PROP_HP", 4780, 94513],
  ["EQUIP_NECKLACE", "FIGHT_PROP_ATTACK", 311, 94523],
  ["EQUIP_SHOES", "FIGHT_PROP_CHARGE_EFFICIENCY", 51.8, 94533],
  ["EQUIP_RING", "FIGHT_PROP_ELEC_ADD_HURT", 46.6, 94543],
  ["EQUIP_DRESS", "FIGHT_PROP_CRITICAL", 31.1, 94553]
] as const

it("classifies only the external showcase boundary and keeps internal failures private", async () => {
  const diagnostic = vi.spyOn(process.stderr, "write").mockImplementation(() => true)
  const timeout = vi.spyOn(AbortSignal, "timeout")
  const cases = [
    [async () => new Response(null, { status: 404 }), 404, "showcase_not_found"],
    [async () => new Response(null, { status: 429 }), 503, "showcase_unavailable"],
    [async () => new Response(null, { status: 503 }), 503, "showcase_unavailable"],
    [async () => new Response(null, { status: 500 }), 502, "showcase_upstream_error"],
    [async () => { throw new TypeError("private-network-url") }, 502, "showcase_upstream_error"],
    [async () => { throw new DOMException("private-timeout", "TimeoutError") }, 504, "showcase_timeout"],
    [async () => new Response("<html>private-proxy</html>"), 502, "showcase_upstream_error"],
    [async () => new Response('{"avatarInfoList":false}'), 502, "showcase_upstream_error"],
    [async () => new Response('{"ttl":"private-ttl"}'), 502, "showcase_upstream_error"]
  ] as const
  try {
    for (const [fetch, status, code] of cases) {
      const app = buildApp({ showcaseImporter: new EnkaShowcaseClient({ fetch }) })
      try {
        const response = await app.inject({ method: "POST", url: "/v1/showcase/import", body: { uid: "249548209" } })
        expect(response.statusCode, response.body).toBe(status)
        expect(response.json()).toMatchObject({ code, message: expect.any(String) })
        expect(response.body).not.toMatch(/private-|249548209/)
      } finally { await app.close() }
    }
    expect(timeout.mock.calls.every(([duration]) => duration === 12_000)).toBe(true)
    const empty = new EnkaShowcaseClient({ fetch: async () => new Response('{"avatarInfoList":[],"ttl":60}') })
    expect(await empty.importBuilds("249548209", "7.1")).toMatchObject({ builds: [], skipped: [], ttl: 60 })
    const called = vi.fn(async () => new Response("{}"))
    const configured = buildApp({ showcaseImporter: new EnkaShowcaseClient({ baseUrl: "not-a-url", fetch: called }) })
    try {
      const response = await configured.inject({ method: "POST", url: "/v1/showcase/import", body: { uid: "249548209" } })
      expect(response.statusCode).toBe(500)
      expect(response.json().code).toBe("internal_error")
      expect(called).not.toHaveBeenCalled()
    } finally { await configured.close() }
    const internal = buildApp({ showcaseImporter: { importBuilds: async () => { throw new Error("private-normalization-program-error") } } })
    try {
      const response = await internal.inject({ method: "POST", url: "/v1/showcase/import", body: { uid: "249548209" } })
      expect(response.statusCode).toBe(500)
      expect(response.json().code).toBe("internal_error")
    } finally { await internal.close() }
    expect(diagnostic.mock.calls.map(call => String(call[0])).join("")).not.toMatch(/private-|249548209/)
  } finally { diagnostic.mockRestore(); timeout.mockRestore() }
})

function createArtifactEquips() {
  return artifactSlots.map(([equipType, mainPropId, propValue, itemId]) => ({
    flat: {
      equipType,
      itemType: "ITEM_RELIQUARY",
      rankLevel: 5,
      reliquaryMainstat: { mainPropId, propValue },
      reliquarySubstats: [
        { appendPropId: "FIGHT_PROP_CRITICAL_HURT", statValue: 14 },
        { appendPropId: "FIGHT_PROP_ATTACK_PERCENT", propValue: 9.9 }
      ]
    },
    itemId,
    reliquary: { level: 21 }
  }))
}

describe("Enka showcase normalization", () => {
  it("normalizes a complete supported Raiden build and percentage units", () => {
    const payload = {
      avatarInfoList: [
        {
          avatarId: 10000052,
          equipList: [
            {
              flat: { itemType: "ITEM_WEAPON" },
              itemId: 13509,
              weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
            },
            ...createArtifactEquips()
          ],
          propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
          skillLevelMap: { 10521: 6, 10522: 9, 10525: 10 },
          talentIdList: [1, 2]
        }
      ],
      playerInfo: { nickname: "旅行者" },
      ttl: 60
    }

    const result = normalizeEnkaShowcase(payload, "123456789", "6.7", "2026-07-20T00:00:00.000Z")

    expect(result).toMatchObject({ nickname: "旅行者", ttl: 60, uid: "123456789" })
    expect(result.builds).toHaveLength(1)
    expect(result.builds[0]).toMatchObject({
      characterId: "RaidenShogun",
      constellation: 2,
      talents: { burst: 10, normal: 6, skill: 9 },
      weapon: { refinement: 1, weaponId: "EngulfingLightning" }
    })
    expect(result.builds[0]?.artifacts[2]?.mainStat.value).toBeCloseTo(0.518)
    expect(result.builds[0]?.artifacts[0]?.substats[0]?.value).toBeCloseTo(0.14)
  })

  it("normalizes every maintained non-Traveler character without a showcase whitelist", () => {
    const characters = showcaseCharacterMetadata.filter((entry) => entry.characterId !== "Traveler")
    const avatarInfoList = characters.map((character) => {
      const weapon = showcaseWeaponMetadata.find((entry) => character.characterId === "Mitya"
        ? entry.itemId === 14525 : entry.weaponType === character.weaponType)
      if (!weapon) throw new Error(`Missing test weapon for ${character.weaponType}`)
      return {
        avatarId: character.avatarId,
        equipList: [
          {
            flat: { itemType: "ITEM_WEAPON" },
            itemId: weapon.itemId,
            weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
          },
          ...createArtifactEquips()
        ],
        propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
        skillLevelMap: Object.fromEntries(character.skillIds.map((skillId, index) => [skillId, 8 + index])),
        talentIdList: []
      }
    })

    const result = normalizeEnkaShowcase({ avatarInfoList, ttl: 60 }, "123456789", "7.3")

    expect(result.builds).toHaveLength(124)
    for (const [id, avatarId, skillIds] of [
      ["Anastasya", 10000149, [11491, 11492, 11495]], ["Danica", 10000147, [11471, 11472, 11475]],
      ["Mitya", 10000136, [11361, 11362, 11364]], ["Valeriy", 10000137, [30601, 30602, 30605]]
    ] as const) {
      expect(characters.find(entry => entry.characterId === id)).toMatchObject({ avatarId, skillIds })
      expect(result.builds.find(build => build.characterId === id)).toMatchObject({
        talents: { normal: 8, skill: 9, burst: 10 },
        ...(id === "Mitya" ? { weapon: { weaponId: "StarsealedEdict", refinement: 1 } } : {})
      })
    }
    expect(new Set(result.builds.map((build) => build.characterId))).toEqual(
      new Set(characters.map((character) => character.characterId))
    )
  })

  it("covers all incremental set items including the nonstandard 23871–23880 block", () => {
    for (const [setId, first] of [["EpochalAdvent", 23861], ["EmpyreanSojourn", 23871]] as const) {
      const ids = showcaseArtifactMetadata.filter(entry => entry.setId === setId).map(entry => entry.itemId)
      expect(ids).toHaveLength(30)
      expect(ids).toEqual(expect.arrayContaining(Array.from({ length: 10 }, (_, i) => first + i)))
    }
    for (const [itemId, weaponId] of [[15517, "Silverdawn"], [12517, "TorrentsOfSpring"], [12438, "BlazingLionfang"]]) {
      expect(showcaseWeaponMetadata.find(entry => entry.itemId === itemId)?.weaponId).toBe(weaponId)
    }
  })

  it("matches imported 7.3 builds and manually configured damage with C3/C5 unlocked", () => {
    using db = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
    const cases = [
      [10000149, "Anastasya", 15517, "Silverdawn", 49503, "EpochalAdvent", "anastasya.normal.glory"],
      [10000147, "Danica", 12517, "TorrentsOfSpring", 50503, "EmpyreanSojourn", "danica.burst.rite"]
    ] as const
    const avatarInfoList = cases.map(([avatarId, , itemId, , base]) => ({
      avatarId, propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
      talentIdList: [1, 2, 3, 4, 5],
      skillLevelMap: Object.fromEntries([1, 2, 5].map((suffix, i) => [(avatarId % 1000) * 10 + 10000 + suffix, 8 + i])),
      equipList: [
        { flat: { itemType: "ITEM_WEAPON" }, itemId, weapon: { affixMap: { 1: 2 }, level: 90, promoteLevel: 6 } },
        ...createArtifactEquips().map((piece, i) => ({ ...piece, itemId: base + (i + 1) * 10 }))
      ]
    }))
    const imported = normalizeEnkaShowcase({ avatarInfoList, ttl: 60 }, "123456789", "7.3").builds
    const manual = cases.map(([, characterId, , weaponId, , setId]) => ({
      ...structuredClone(raidenNationalBuiltinBuild), characterId, buildId: "manual." + characterId,
      weapon: { weaponId, refinement: 3, level: 90, ascension: 6 }, talents: { normal: 8, skill: 9, burst: 10 },
      level: 90, ascension: 6, constellation: 5,
      artifacts: raidenNationalBuiltinBuild.artifacts.map(piece => ({ ...piece, setId,
        substats: [{ stat: "crit_damage" as const, value: 0.14 }, { stat: "atk_percent" as const, value: 0.099 }] }))
    }))
    for (const [, id, , , , setId, targetActionId] of cases) {
      const fromShowcase = imported.find(b => b.characterId === id)!
      expect(fromShowcase.artifacts.map(a => a.setId)).toEqual(Array(5).fill(setId))
      const damage = (party: typeof imported) => evaluateScenario({
        ...raidenNationalBuiltinScenario, primary: party.find(b => b.characterId === id)!,
        teammates: party.filter(b => b.characterId !== id), externalBuffs: [], targetActionId,
        conditions: { activeEffectIds: [], enemyCount: 1 }
      }, db).actionExpectedDamage
      expect(damage(imported)).toBeCloseTo(damage(manual), 6)
    }
  })

  it("resolves Traveler gender, element, and talent IDs from skillDepotId", () => {
    const traveler = showcaseCharacterMetadata.find((entry) => entry.lookupId === "10000005-508")
    const weapon = showcaseWeaponMetadata.find((entry) => entry.weaponType === "sword")
    const skillDepotId = traveler?.skillDepotId
    if (!traveler || !weapon || skillDepotId === undefined) {
      throw new Error("Missing generated Traveler showcase fixture")
    }
    const result = normalizeEnkaShowcase(
      {
        avatarInfoList: [
          {
            avatarId: traveler.avatarId,
            equipList: [
              {
                flat: { itemType: "ITEM_WEAPON" },
                itemId: weapon.itemId,
                weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
              },
              ...createArtifactEquips()
            ],
            propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
            skillDepotId,
            skillLevelMap: Object.fromEntries(traveler.skillIds.map((skillId, index) => [skillId, 8 + index])),
            talentIdList: []
          }
        ]
      },
      "123456789",
      "6.7"
    )

    expect(result.builds[0]).toMatchObject({
      characterId: "Traveler",
      talents: { burst: 10, normal: 8, skill: 9 },
      variant: { element: "pyro", gender: "male", kind: "traveler" }
    })
  })

  it("imports builds with partial equipped artifact collections", () => {
    const gorou = showcaseCharacterMetadata.find((entry) => entry.avatarId === 10000055)
    const weapon = showcaseWeaponMetadata.find((entry) => entry.weaponType === gorou?.weaponType)
    if (!gorou || !weapon) throw new Error("Missing generated Gorou showcase fixture")

    const result = normalizeEnkaShowcase(
      {
        avatarInfoList: [
          {
            avatarId: 10000052,
            equipList: [
              {
                flat: { itemType: "ITEM_WEAPON" },
                itemId: 13509,
                weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
              },
              ...createArtifactEquips()
            ],
            propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
            skillLevelMap: { 10521: 6, 10522: 9, 10525: 10 },
            talentIdList: []
          },
          {
            avatarId: gorou.avatarId,
            equipList: [
              {
                flat: { itemType: "ITEM_WEAPON" },
                itemId: weapon.itemId,
                weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
              },
              ...createArtifactEquips().slice(0, 4)
            ]
          }
        ]
      },
      "249548209",
      "6.7"
    )

    expect(result.builds).toHaveLength(2)
    expect(result.builds[0]?.characterId).toBe("RaidenShogun")
    expect(result.builds[1]).toMatchObject({ characterId: "Gorou" })
    expect(result.builds[1]?.artifacts).toHaveLength(4)
    expect(result.skipped).toEqual([])
  })

  it("imports builds with no equipped artifacts", () => {
    const gorou = showcaseCharacterMetadata.find((entry) => entry.avatarId === 10000055)
    const weapon = showcaseWeaponMetadata.find((entry) => entry.weaponType === gorou?.weaponType)
    if (!gorou || !weapon) throw new Error("Missing generated Gorou showcase fixture")

    const result = normalizeEnkaShowcase(
      {
        avatarInfoList: [
          {
            avatarId: gorou.avatarId,
            equipList: [
              {
                flat: { itemType: "ITEM_WEAPON" },
                itemId: weapon.itemId,
                weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
              }
            ]
          }
        ]
      },
      "249548209",
      "6.7"
    )

    expect(result.builds).toHaveLength(1)
    expect(result.builds[0]).toMatchObject({ characterId: "Gorou" })
    expect(result.builds[0]?.artifacts).toEqual([])
    expect(result.skipped).toEqual([])
  })

  it("summarizes unsupported avatars without leaking their upstream identifiers", () => {
    const result = normalizeEnkaShowcase({ avatarInfoList: [{ avatarId: 19999999 }] }, "123456789", "6.7")

    expect(result).toMatchObject({ builds: [], skipped: [{ count: 1, reason: "unsupported_character" }] })
  })

  it("returns 200 from the import endpoint when Enka includes a partial artifact collection", async () => {
    const gorou = showcaseCharacterMetadata.find((entry) => entry.avatarId === 10000055)
    const bow = showcaseWeaponMetadata.find((entry) => entry.weaponType === gorou?.weaponType)
    if (!gorou || !bow) throw new Error("Missing generated Gorou showcase fixture")
    const payload = {
      avatarInfoList: [
        {
          avatarId: 10000052,
          equipList: [
            {
              flat: { itemType: "ITEM_WEAPON" },
              itemId: 13509,
              weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
            },
            ...createArtifactEquips()
          ],
          propMap: { 1002: { val: "6" }, 4001: { val: "90" } },
          skillLevelMap: { 10521: 6, 10522: 9, 10525: 10 },
          talentIdList: []
        },
        {
          avatarId: gorou.avatarId,
          equipList: [
            {
              flat: { itemType: "ITEM_WEAPON" },
              itemId: bow.itemId,
              weapon: { affixMap: { 1: 0 }, level: 90, promoteLevel: 6 }
            },
            ...createArtifactEquips().slice(0, 4)
          ]
        }
      ],
      ttl: 60
    }
    const app = buildApp({
      showcaseImporter: new EnkaShowcaseClient({
        baseUrl: "https://enka.example/api/uid",
        fetch: async () => new Response(JSON.stringify(payload), { status: 200 })
      })
    })

    try {
      const response = await app.inject({
        method: "POST",
        payload: { uid: "249548209" },
        url: "/v1/showcase/import"
      })

      expect(response.statusCode).toBe(200)
      expect(response.json()).toMatchObject({
        builds: [{ characterId: "RaidenShogun" }, { artifacts: [{}, {}, {}, {}], characterId: "Gorou" }],
        skipped: [],
        ttl: 60,
        uid: "249548209"
      })
    } finally {
      await app.close()
    }
  })
})
