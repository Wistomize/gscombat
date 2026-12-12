import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionStatEffect } from "../../combat/types.js"
import { detonation, overflow, overload } from "./actions.js"

const switchId = "mitya.core.overload"
const group = "mitya.core"
const fixedForms = [overload, overflow, detonation]
const steady = { group, variant: "steady" }
const overloaded = { group, variant: "overload" }
const defaultSteady: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified_or_selected", retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  defaultCapability: { kind: "skill_cast", provider: "source", recipient: "source" },
  manualAlternatives: [switchId], explanation: "已施放战技，未切换时按稳态炉心准备。"
}

export const switchCore: CombatActionStatEffect = {
  activation: "active", selectionMode: "optional", id: switchId, label: "米提亚 · 切换过载炉心（默认稳态）",
  source: { kind: "character", characterId: "Mitya" }, exclusivity: overloaded,
  target: "elementalMastery", targetFilter: { excludedActionIds: fixedForms }, value: { kind: "fixed", value: 0 }
}

/** Dedicated actions fix the form; other actions (including C4) take the same source-owned choice. */
export function steadyEffects(effect: CombatActionStatEffect): readonly CombatActionStatEffect[] {
  return [
    { ...effect, id: effect.id + ".skill", targetFilter: { ...effect.targetFilter, actionIds: [overflow, detonation] } },
    { ...effect, exclusivity: steady, lifecycle: defaultSteady,
      targetFilter: { ...effect.targetFilter, excludedActionIds: fixedForms } }
  ]
}

export function overloadEffects(effect: CombatActionStatEffect): readonly CombatActionStatEffect[] {
  return [
    { ...effect, id: effect.id + ".charged", targetFilter: { actionIds: [overload] } },
    { ...effect, exclusivity: overloaded, requiredActiveEffectIds: [switchId],
      targetFilter: { excludedActionIds: fixedForms } }
  ]
}
