import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

// Shared by A1 and its C2 enhancement; the enemy debuff remains when Citlali leaves the field.
export const citlaliAfterFrozenOrMelt: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: {
    event: "capability",
    sourceFieldPresence: "any",
    capability: { kind: "reaction_trigger", provider: "source", recipient: "source",
      elements: ["cryo"], counterpartElements: ["hydro", "pyro"], reactionFamily: "any" }
  },
  explanation: "伊兹帕帕存在期间，队伍具备冰与水/火附着能力，按已触发冻结或融化准备；减抗留在敌人上，也作用于后台火/水伤害"
}

export const citlaliCombatEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: "citlali.passive.mamaloaco_frigid_rain.pyro_hydro_resistance_reduction",
    label: "五重天的寒雨 · 冻结或融化后火元素与水元素抗性降低20%",
    lifecycle: citlaliAfterFrozenOrMelt,
    source: { characterId: "Citlali", kind: "character", minimumSourceAscension: 1 },
    target: "enemyResistanceReduction",
    targetFilter: { elements: ["pyro", "hydro"] },
    value: { kind: "fixed", value: 0.2 }
  }
]
