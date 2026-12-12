import { describe, expect, it } from "vitest"
import { createCatalogResponse } from "@gscombat/content/catalog"
import {
  getCombatActionDefinition, listCharacterScenarioEffectOptionsForAction, raidenNationalBuiltinScenario
} from "@gscombat/content"

import { getMaximumReachableConditions } from "../../features/calculation-setup/model"
import { webCatalog } from "../../lib/catalog"

describe("startup catalog", () => {
  it("stays within the server-rendered page budget and excludes lazy action effects", () => {
    expect(webCatalog).toEqual(createCatalogResponse())
    expect(Buffer.byteLength(JSON.stringify(webCatalog), "utf8")).toBeLessThan(300_000)
    expect(
      webCatalog.characters.every((character) =>
        character.primaryActions.every((action) => !("scenarioEffects" in action))
      )
    ).toBe(true)
  })

  it("keeps Mona's constellation-gated trigger unchecked until the player explicitly selects it", () => {
    const id = "mona.constellation.1.prophecy_of_submersion.triggered_off_field"
    const action = getCombatActionDefinition("raiden.burst.initial_slash")!
    const option = listCharacterScenarioEffectOptionsForAction(action).find((candidate) => candidate.id === id)!
    expect(option.source).toMatchObject({ characterId: "Mona", minimumSourceConstellation: 1 })
    const primary = raidenNationalBuiltinScenario.primary
    for (const constellation of [0, 1, 6]) {
      const mona = { ...primary, buildId: "web.mona.background-trigger", characterId: "Mona", constellation,
        weapon: { weaponId: "ApprenticesNotes", refinement: 1, level: 90, ascension: 6 } }
      // The HTTP catalog matrix verifies this source gate; the consumer receives only eligible options.
      const options = constellation === 0 ? [] : [option]
      const initial = getMaximumReachableConditions(raidenNationalBuiltinScenario.conditions, options, primary, [mona], [])
      expect(initial.activeEffectIds).not.toContain(id)
      expect(initial.activeEffectSourceBuildIds).toBeUndefined()
      const selected = getMaximumReachableConditions(initial, options, primary, [mona], [id])
      expect(selected.activeEffectIds).toEqual(constellation === 0 ? [] : [id])
      expect(selected.activeEffectSourceBuildIds).toEqual(constellation === 0 ? undefined : { [id]: mona.buildId })
    }
  })
})
