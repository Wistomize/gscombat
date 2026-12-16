import type { CombatActionEffect } from "../../combat/types.js"

export const empyreanSojournCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "artifact.empyrean-sojourn.2pc.recharge", label: "遥天奉翠华引 · 二件套", activation: "automatic",
    source: { kind: "artifact_set", minimumPieces: 2, setId: "EmpyreanSojourn" },
    target: "energyRecharge", value: { kind: "fixed", value: 0.2 } },
  { id: "artifact.empyrean-sojourn.4pc.bonus", label: "遥天奉翠华引 · 战技与爆发增伤", activation: "automatic",
    source: { kind: "artifact_set", minimumPieces: 4, setId: "EmpyreanSojourn" },
    lifecycle: { kind: "constant" }, target: "damageBonus", targetFilter: { talentSlots: ["skill", "burst"] }, value: { kind: "fixed", value: 0.25 } }
]
