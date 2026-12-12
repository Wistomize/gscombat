import type { CombatActionEffect } from "../../combat/types.js"

/** A1 prepares the source's panel, also when another character receives her A4 share. */
export const rosariaBackstrikeEffect: CombatActionEffect = {
    activation: "active", id: "rosaria.passive.regina_probationum.backstrike.crit_rate",
    label: "聆听忏悔的幽影 · 已从背后命中（自身暴击率提高12%）",
    source: { kind: "character", characterId: "Rosaria", minimumSourceAscension: 1 },
    target: "critRate", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.12 }
}

/** A1 is optional; A4 shares panel critical rate, not conditional hit critical rate. */
export const rosariaPassiveEffects: readonly CombatActionEffect[] = [
  rosariaBackstrikeEffect,
  { activation: "automatic", id: "rosaria.passive.shadow_samaritan.party_crit_rate",
    label: "暗中支援的黯色 · 已施放终命的圣礼（自身面板暴击率的15%，最多15%）",
    source: { kind: "character", characterId: "Rosaria", minimumSourceAscension: 4 },
    target: "critRate", targetFilter: { recipientSourceRelation: "not_source" },
    value: { kind: "source_panel_crit_rate", multiplier: { kind: "fixed", value: 0.15 }, maximumValue: { kind: "fixed", value: 0.15 } } }
]
