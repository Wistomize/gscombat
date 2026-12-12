import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { polarStarField } from "../../combat/polar-star-field.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

const source = { kind: "weapon", weaponId: "StarsealedEdict" } as const
const cast = prepareWeaponEffect({ kind: "skill_cast", provider: "source", recipient: "source" },
  "装备者可施放战技，按已经施放且增益尚在准备；退场保留")
const reaction = prepareWeaponEffect({ kind: "reaction_trigger", reactionFamily: "any", provider: "party", recipient: "source" },
  "队伍具备实际反应条件，默认三层，装备者在后台也能触发")
const stacked: CombatEffectLifecycle = { kind: "all_of", alternatives: [cast, reaction] }

export const starsealedEdictCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "weapon.starsealed-edict.critical", label: "秘星典谕 · 常驻暴击伤害", activation: "automatic", source,
    target: "critDamage", value: { kind: "refinement_table", values: [0.24, 0.3, 0.36, 0.42, 0.48] } },
  { id: "weapon.starsealed-edict.skill", label: "秘星典谕 · 施放战技后精通", activation: "automatic", source,
    lifecycle: cast, target: "elementalMastery", value: { kind: "refinement_table", values: [48, 60, 72, 84, 96] } },
  { id: "weapon.starsealed-edict.stacks", label: "秘星典谕 · 队伍反应精通（三层）", activation: "automatic", source,
    lifecycle: stacked, target: "elementalMastery",
    value: { kind: "refinement_table", values: [24, 30, 36, 42, 48].map(value => value * 3) } },
  { id: "weapon.starsealed-edict.radiance", label: "秘星典谕 · 辉映星超导暴击伤害（三层）", activation: "automatic", source,
    lifecycle: { kind: "all_of", alternatives: [stacked, polarStarField()] },
    target: "critDamage", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
    value: { kind: "refinement_table", values: [0.12, 0.15, 0.18, 0.21, 0.24].map(value => value * 3) } }
]
