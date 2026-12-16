import type { CombatActionEffect } from "../../combat/types.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

const source = { kind: "artifact_set", minimumPieces: 4, setId: "EpochalAdvent" } as const
const lifecycle: CombatEffectLifecycle = { kind: "any_of", alternatives: [
  prepareWeaponEffect({ kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["normal", "burst"] },
    "可普攻或施放伤害型爆发，按已取得星火，退场保留"),
  prepareWeaponEffect({ kind: "skill_cast", provider: "source", recipient: "source" }, "可施放战技，星火带至后台")
] }

export const epochalAdventCombatActionEffects: readonly CombatActionEffect[] = [
  { id: "artifact.epochal-advent.2pc.attack", label: "肇史之遗 · 二件套", activation: "automatic",
    source: { ...source, minimumPieces: 2 }, target: "attackPercent", value: { kind: "fixed", value: 0.18 } },
  { id: "artifact.epochal-advent.4pc.ice", label: "肇史之遗 · 星火冰伤暴击率", activation: "automatic",
    source, lifecycle, target: "critRate", targetFilter: { elements: ["cryo"] }, value: { kind: "fixed", value: 0.2 } },
  { id: "artifact.epochal-advent.4pc.stellar", label: "肇史之遗 · 冰元素星烁额外暴击率", activation: "automatic",
    source, lifecycle, target: "critRate", targetFilter: { elements: ["cryo"], specialReactionKinds: ["stellar_swirl", "stellar_superconduct"] },
    value: { kind: "fixed", value: 0.2 } }
]
