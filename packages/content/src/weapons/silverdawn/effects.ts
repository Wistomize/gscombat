import type { CombatActionEffect } from "../../combat/types.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

const source = { kind: "weapon", weaponId: "Silverdawn" } as const
const lifecycle: CombatEffectLifecycle = { kind: "any_of", alternatives: [
  prepareWeaponEffect({ kind: "skill_cast", provider: "source", recipient: "source" }, "默认已施放元素战技"),
  prepareWeaponEffect({ kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["burst"] }, "可施放伤害型元素爆发")
] }
const value = { kind: "refinement_table", values: [0.4, 0.52, 0.64, 0.76, 0.88] } as const

export const silverdawnCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "weapon.silverdawn.attack", label: "银昼 · 施放战技或爆发后攻击力", activation: "automatic",
    source, lifecycle, target: "attackPercent", value },
  { id: "weapon.silverdawn.critical", label: "银昼 · 星烁反应暴击伤害", activation: "automatic",
    source, lifecycle, target: "critDamage", targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] }, value }
]
