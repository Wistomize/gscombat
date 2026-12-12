import {
  getCombatActionDefinition,
  raidenNationalBuiltinBuild,
  type CombatActionMetadata
} from "@gscombat/content"
import type { RotationEffectWindow } from "@gscombat/calculator"
import type { CharacterBuild } from "@gscombat/contracts"
import { DEFAULT_GAME_DATA_PATH, GameDataRepository } from "@gscombat/game-data"
import { afterAll, describe, expect, it } from "vitest"

import { evaluateDeclaredDirectScenarioAction } from "../../../src/evaluators/direct.js"
import type { PreparedDeclaredDirectScenarioInput } from "../../../src/evaluators/types.js"

const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
const enemy = { defenseReduction: 0, level: 100, name: "训练木桩", resistance: 0.1 } as const
const actionId = "yanfei.normal.charged_attack.three_scarlet_seals.hydro_aura_vaporize"
const parentEventId = "charged-attack-three-scarlet-seals"

afterAll(() => gameData.close())

function requireYanfeiAction(): CombatActionMetadata {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

function createYanfeiBuild(): CharacterBuild {
  return {
    ...structuredClone(raidenNationalBuiltinBuild),
    artifacts: [],
    buildId: "action-final-crit.Yanfei",
    characterId: "Yanfei",
    constellation: 0,
    talents: { burst: 10, normal: 10, skill: 10 },
    weapon: { ascension: 6, level: 90, refinement: 1, weaponId: "ApprenticesNotes" }
  }
}

function createRejectedParentAction(path: "ordinary" | "mixed"): CombatActionMetadata {
  const action = requireYanfeiAction()
  return {
    ...action,
    timeline: {
      damageEvents: [
        {
          at: 0,
          damagePartId: parentEventId,
          id: parentEventId,
          snapshot: "hit",
          triggerCapability: {
            excludeSourceProvider: true,
            kind: "elemental_normal_hit",
            provider: "on_field",
            recipient: "source"
          }
        },
        { at: 0.2, damagePartId: parentEventId, id: "eligible-ordinary-sibling", snapshot: "hit" },
        ...(path === "mixed"
          ? [{
              at: 0.4,
              damagePartId: parentEventId,
              id: "eligible-special-sibling",
              snapshot: "hit" as const,
              specialReaction: { kind: "lunar_crystallize" as const }
            }]
          : [])
      ],
      duration: 1
    }
  }
}

describe("action-final Crit additional damage", () => {
  it.each(["ordinary", "mixed"] as const)(
    "omits the additional hit when its %s-path parent is rejected but a sibling remains",
    (path) => {
      const evaluation = evaluateDeclaredDirectScenarioAction({
        action: createRejectedParentAction(path),
        build: createYanfeiBuild(),
        buffs: [],
        enemy,
        gameData
      })

      expect(evaluation.rotation.events.some((event) => event.id.endsWith("eligible-ordinary-sibling"))).toBe(true)
      if (path === "mixed") {
        expect(evaluation.rotation.events.some((event) => event.id.endsWith("eligible-special-sibling"))).toBe(true)
      }
      expect(evaluation.rotation.events.some((event) => event.id.includes("blazing_eye"))).toBe(false)
    }
  )

  it("uses the named parent's final Crit Rate and timing without sharing its Crit roll", () => {
    const action = {
      ...requireYanfeiAction(),
      timeline: {
        damageEvents: [
          { at: 0.1, damagePartId: parentEventId, id: "earlier-sibling", snapshot: "hit" },
          { at: 0.7, damagePartId: parentEventId, id: parentEventId, snapshot: "hit" }
        ],
        duration: 1
      }
    } satisfies CombatActionMetadata
    const build = createYanfeiBuild()
    const rotationEffects: readonly RotationEffectWindow[] = [{
      end: 1,
      id: "test.parent-time-crit-rate",
      ownerId: build.buildId,
      start: 0.5,
      stats: { critRate: 0.2 }
    }]
    const input: PreparedDeclaredDirectScenarioInput = {
      action,
      build,
      buffs: [],
      enemy,
      gameData,
      rotationEffects,
      transformCriticalStats: (sample) => sample.eventId.endsWith(`.${parentEventId}`)
        ? { critDamage: sample.critDamage, critRate: sample.critRate + 0.1 }
        : sample
    }
    const evaluation = evaluateDeclaredDirectScenarioAction(input)
    const parent = evaluation.rotation.events.find((event) => event.id.endsWith(`.${parentEventId}`))
    const additional = evaluation.rotation.events.find((event) => event.id.includes("blazing_eye"))
    const parentCrit = parent?.trace.find((entry) => entry.kind === "expected_crit")
    const additionalCrit = additional?.trace.find((entry) => entry.kind === "expected_crit")
    const trigger = additional?.trace.find((entry) => entry.kind === "trigger_probability")

    expect(parent?.appliedEffectIds).toContain("test.parent-time-crit-rate")
    expect(parentCrit).toMatchObject({ kind: "expected_crit" })
    expect(additional).toMatchObject({ statSnapshotTime: 0.7, time: 0.7 })
    expect(additional?.appliedEffectIds).toContain("test.parent-time-crit-rate")
    expect(trigger?.kind === "trigger_probability" ? trigger.probability : Number.NaN)
      .toBeCloseTo(parentCrit?.kind === "expected_crit" ? parentCrit.critRate : Number.NaN)
    expect(additionalCrit?.kind === "expected_crit" ? additionalCrit.critRate : Number.NaN)
      .not.toBeCloseTo(parentCrit?.kind === "expected_crit" ? parentCrit.critRate : Number.NaN)
  })
})
