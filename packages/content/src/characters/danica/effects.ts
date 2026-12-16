import { polarStarField } from "../../combat/polar-star-field.js"
import type { CombatActionStatEffect } from "../../combat/types.js"
import { parameter, rite, sweep } from "./actions.js"

const source = { kind: "character", characterId: "Danica" } as const
const stellar = { specialReactionKinds: ["stellar_superconduct"] } as const
const guardWindow = { excludedActionIds: [sweep, rite] }
const cleaning = { ...stellar, recipientSourceRelation: "source", actionIds: [sweep] } as const

/** Both the ratio and its cap double at C1. Each contribution reads the same unshared attack. */
export function guardBuff(c1: boolean): CombatActionStatEffect {
  return {
    id: c1 ? "danica.c1.share" : "danica.burst.share", activation: "automatic",
    label: c1 ? "御前护卫 · C1 额外加攻" : "御前护卫 · 净世卫仪全队加攻", lifecycle: polarStarField(),
    source: { ...source, ...(c1 ? { minimumSourceConstellation: 1 } : {}) },
    target: "flatAttack", targetFilter: guardWindow,
    value: { kind: "source_final_attack", sourceAttackSnapshot: "before_share",
      multiplier: { kind: "talent_parameter", parameter: parameter("burst", 6) },
      maximumValue: { kind: "talent_parameter", parameter: parameter("burst", 7) } }
  }
}

export const basic: CombatActionStatEffect[] = [
  guardBuff(false),
  { id: "danica.a1.electro", label: "准雷定锚 · 降低雷抗", activation: "automatic",
    source: { ...source, minimumSourceAscension: 1 }, target: "enemyResistanceReduction",
    targetFilter: { elements: ["electro"] }, value: { kind: "fixed", value: 0.15 } },
  ...(["cryo", "electro"] as const).map((element): CombatActionStatEffect => ({
    id: "danica.a1.radiance." + element, label: "准雷定锚 · 辉映降低" + (element === "cryo" ? "冰" : "雷") + "抗",
    activation: "automatic", source: { ...source, minimumSourceAscension: 1 }, lifecycle: polarStarField(),
    target: "enemyResistanceReduction", targetFilter: { elements: [element] },
    value: { kind: "fixed", value: element === "cryo" ? 0.3 : 0.15 }
  })),
  { id: "danica.a4.guard", label: "御前护卫 · 达妮卡自身攻击力", activation: "automatic",
    source: { ...source, minimumSourceAscension: 4 }, target: "attackPercent",
    targetFilter: { recipientSourceRelation: "source", excludedActionIds: [sweep] }, value: { kind: "fixed", value: 0.2 } },
  { id: "danica.blessing", label: "达妮卡 · 星耀祝礼（最高14%）", activation: "automatic",
    source, target: "specialReactionBaseDamageBonus", targetFilter: stellar,
    value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
      multiplier: { kind: "fixed", value: 0.00007 }, maximumValue: { kind: "fixed", value: 0.14 } } },
  { id: "danica.burst.sweep", label: "净世卫仪 · 清扫者荡除之志本体强化", source,
    activation: "automatic", lifecycle: polarStarField(), target: "specialReactionBaseDamageMultiplier",
    targetFilter: cleaning, value: { kind: "talent_parameter", parameter: parameter("burst", 8),
      constellationMultiplierBonuses: [{ minimumSourceConstellation: 1, value: 1.2 }] } }
]

export const hymn = [false, true].map((double): CombatActionStatEffect => ({
  id: double ? "danica.c2.cleaning" : "danica.c2.hymn", label: double ? "祝歌 · 清扫者两层" : "祝歌 · 一层",
  source: { ...source, minimumSourceConstellation: 2 }, activation: "automatic",
  target: "specialReactionFlatDamageAddition", specialReactionFlatDamageHitLimit: double ? 5 : 10,
  targetFilter: { ...(double ? cleaning : { ...stellar, excludedActionIds: [sweep] }), directSpecialReactionOnly: true },
  value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
    multiplier: { kind: "fixed", value: double ? 5 : 0.8 } }
}))

const c6 = { ...source, minimumSourceConstellation: 6 }
export const upgrades: CombatActionStatEffect[] = [
  { id: "danica.c6.elevation", label: "准雷定锚 · C6 星超导擢升", activation: "automatic", source: c6,
    target: "specialReactionElevation", targetFilter: stellar, value: { kind: "fixed", value: 0.15 } },
  { id: "danica.c6.guard", label: "御前护卫 · C6 前台星超导增伤", activation: "automatic", source: c6,
    target: "specialReactionDamageBonus", requiresRecipientOnField: true, targetFilter: { ...stellar, ...guardWindow },
    value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
      multiplier: { kind: "fixed", value: 0.0001 }, maximumValue: { kind: "fixed", value: 0.4 } } },
  ...(["critRate", "critDamage"] as const).map((target): CombatActionStatEffect => ({
    id: "danica.c6." + target, label: "清扫者 · C6 荡除之志" + (target === "critRate" ? "暴击率" : "暴击伤害"),
    activation: "automatic", source: c6, target, targetFilter: cleaning,
    value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
      multiplier: { kind: "fixed", value: target === "critRate" ? 0.00005 : 0.0005 },
      maximumValue: { kind: "fixed", value: target === "critRate" ? 0.1 : 1 } }
  }))
]
