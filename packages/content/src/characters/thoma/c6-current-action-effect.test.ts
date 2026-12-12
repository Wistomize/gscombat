import { describe, expect, it } from "vitest"

import {
  isCombatActionEffectApplicable,
  listActiveCombatActionEffectsForAction,
  listCombatActionEffects
} from "../../combat-action-effects.js"
import { getCombatActionDefinition } from "../../combat-registry.js"

function requireAction(actionId: string) {
  const action = getCombatActionDefinition(actionId)
  if (!action) throw new Error(`Missing declared action: ${actionId}`)
  return action
}

describe("Thoma C6 current-action effect", () => {
  it("automatically prepares shield-refresh for normal, charged, and plunge actions only", () => {
    const effectId = "thoma.constellation.6.burning_heart.normal_charged_plunge_damage_bonus"
    const normalAction = requireAction("xiangling.normal.auto.first_hit")
    const chargedAction = requireAction(
      "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize"
    )
    const plungeAction = requireAction("xiao.burst.bane_of_all_evil.high_plunge")
    const skillAction = requireAction("thoma.skill.blazing_blessing.initial_kick")
    const burstAction = requireAction("thoma.burst.crimson_ooyoroi.initial_sweep")
    const effect = listCombatActionEffects().find((candidate) => candidate.id === effectId)

    expect(effect).toMatchObject({
      activation: "automatic",
      id: effectId,
      lifecycle: { preparation: "qualified", retention: "retain_on_exit" },
      source: { characterId: "Thoma", kind: "character", minimumSourceConstellation: 6 },
      target: "damageBonus",
      targetFilter: { attackKinds: ["normal", "charged", "plunge"] },
      value: { kind: "fixed", value: 0.15 }
    })
    expect(isCombatActionEffectApplicable(effect!, normalAction)).toBe(true)
    expect(isCombatActionEffectApplicable(effect!, chargedAction)).toBe(true)
    expect(isCombatActionEffectApplicable(effect!, plungeAction)).toBe(true)
    expect(isCombatActionEffectApplicable(effect!, skillAction)).toBe(false)
    expect(isCombatActionEffectApplicable(effect!, burstAction)).toBe(false)
    expect(listActiveCombatActionEffectsForAction(normalAction)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: effectId })])
    )
    expect(listActiveCombatActionEffectsForAction(skillAction)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ id: effectId })])
    )
  })
})
