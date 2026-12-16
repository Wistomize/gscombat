import type { CombatActionEffect } from "../../combat/types.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

const source = { kind: "weapon", weaponId: "TorrentsOfSpring" } as const
const party = { ...source, holder: "party_member", resolveOneMatchingPartySource: true } as const
const attack = { kind: "refinement_table", values: [0.16, 0.2, 0.24, 0.28, 0.32] } as const
const conduct = { kind: "refinement_table", values: [0.2, 0.25, 0.3, 0.35, 0.4] } as const
const targetFilter = { specialReactionKinds: ["stellar_superconduct"] } as const
const electro = prepareWeaponEffect({ kind: "damage_hit", elements: ["electro"], provider: "source", recipient: "source" },
  "装备者可造成雷伤，退场保留")
const enhanced: CombatEffectLifecycle = { kind: "all_of", alternatives: [electro, {
  kind: "any_of", alternatives: [
    prepareWeaponEffect({ kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "source",
      recipient: "source" }, "装备者可触发星超导反应"),
    prepareWeaponEffect({ kind: "special_reaction_damage", specialReactions: ["stellar_superconduct"],
      provider: "source", recipient: "source" }, "装备者能直接造成星超导伤害")
  ]
}] }

export const torrentsOfSpringCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "weapon.torrents-of-spring.attack", label: "春潮 · 常驻攻击力", activation: "automatic",
    source, target: "attackPercent", value: attack },
  { id: "weapon.torrents-of-spring.extra", label: "春潮 · 星超导额外攻击力", activation: "automatic",
    source, lifecycle: enhanced, target: "attackPercent", value: attack },
  { id: "weapon.torrents-of-spring.first", label: "春潮 · 雷伤命中后前台星超导增伤", activation: "automatic",
    source: party, requiresRecipientOnField: true, lifecycle: electro, target: "specialReactionDamageBonus", targetFilter, value: conduct },
  { id: "weapon.torrents-of-spring.second", label: "春潮 · 星超导后前台额外增伤", activation: "automatic",
    source: party, requiresRecipientOnField: true, lifecycle: enhanced, target: "specialReactionDamageBonus", targetFilter, value: conduct }
]
