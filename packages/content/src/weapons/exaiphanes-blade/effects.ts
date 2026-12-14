import type { CombatActionEffect } from "../../combat/types.js"
import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

// 7.2: atk_ and critDMGPerResonatedElement_ × seven unlocked elements, indexed by real refinement.
export const EXAIPHANES_BLADE_ATTACK_PERCENT = [0.16, 0.20, 0.24, 0.32, 0.40] as const
export const EXAIPHANES_BLADE_RESONATED_ELEMENT_CRIT_DAMAGE = [0, 0.42, 0.42, 0.42, 0.42] as const

/** Typed Traveler-only contributions of Exaiphanes Blade. */
export const exaiphanesBladeCombatActionEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    lifecycle: prepareWeaponEffect({ kind: "damage_hit", provider: "source", recipient: "source" }, "旅行者自身命中后，按实际精炼获得攻击力加成，后台也可触发"),
    id: "weapon.exaiphanes-blade.after-hit.traveler.attack-percent",
    label: "星锋剑 · 旅行者命中后的攻击力",
    source: { kind: "weapon", weaponId: "ExaiphanesBlade" },
    target: "attackPercent",
    targetFilter: { recipientCharacterIds: ["Traveler"] },
    value: { kind: "refinement_table", values: EXAIPHANES_BLADE_ATTACK_PERCENT }
  },
  {
    activation: "automatic",
    id: "weapon.exaiphanes-blade.traveler.resonated-elements.crit-damage",
    label: "星锋剑 · 旅行者已共鸣七种元素的暴击伤害（精炼二阶起）",
    source: { kind: "weapon", weaponId: "ExaiphanesBlade" },
    target: "critDamage",
    targetFilter: { recipientCharacterIds: ["Traveler"] },
    value: { kind: "refinement_table", values: EXAIPHANES_BLADE_RESONATED_ELEMENT_CRIT_DAMAGE }
  }
]
