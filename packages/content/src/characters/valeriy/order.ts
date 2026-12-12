import { polarStarField } from "../../combat/polar-star-field.js"
import type { CombatActionStatEffect } from "../../combat/types.js"
import { closeRange, parameter } from "./actions.js"

const quota = 15
const ordinary = { elements: ["electro"], talentSlots: ["normal", "skill", "burst"],
  excludedActionIds: [closeRange] } as const

/** The base, A4 and C4 increments are additive. All three spend the same eligible hits. */
function instruction(stellar: boolean, part: "talent" | "a4" | "c4"): CombatActionStatEffect {
  const extra = part === "c4"
  const id = `valeriy.order.${stellar ? "stellar" : "ordinary"}.${part}`
  const points = extra ? 30 : 100
  return {
    id, activation: "automatic", requiresRecipientOnField: true, lifecycle: polarStarField(stellar),
    label: `攻斥指令 · ${stellar ? "雷元素直伤星超导" : "普通雷伤"} · ${part === "talent" ? "天赋" : (extra ? "C4 额外30点势能" : "突破四 100点势能")}`,
    source: { kind: "character", characterId: "Valeriy", ...(part !== "talent" ? { minimumSourceAscension: 4 } : {}),
      ...(extra ? { minimumSourceConstellation: 4 } : {}) },
    ...(stellar ? {
      target: "specialReactionFlatDamageAddition", specialReactionFlatDamageHitLimit: quota,
      targetFilter: { ...ordinary, directSpecialReactionOnly: true, specialReactionKinds: ["stellar_superconduct"] }
    } : {
      target: "baseDamageFlat", targetFilter: ordinary, hitQuota: { count: quota, groupId: "valeriy.order" }
    }),
    value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
      multiplier: part === "talent"
        ? { kind: "talent_parameter", parameter: parameter(id, "normal", stellar ? 7 : 6) }
        : { kind: "fixed", value: points * (stellar ? 0.009 : 0.003) } }
  }
}

export const baseOrder = [false, true].flatMap(stellar => [instruction(stellar, "talent"), instruction(stellar, "a4")])
export const extraPotential = [false, true].map(stellar => instruction(stellar, "c4"))
