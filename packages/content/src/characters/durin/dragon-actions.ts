import type { CombatActionMetadata, CombatDamageMetricDefinition } from "../../combat/types.js"
import { durinFormEffectIds } from "./preparation.js"

const dragons = [
  { form: "white", id: "white_flame_dragon", label: "白焰之龙", parameterIndex: 6, level1: 0.9464, level10: 1.70352 },
  { form: "dark", id: "dark_decay_dragon", label: "黑蚀之龙", parameterIndex: 7, level1: 1.2984, level10: 2.33712 }
] as const
const reactions = [
  { suffix: "", label: "无反应" },
  { suffix: ".hydro_aura_vaporize", label: "水底蒸发", kind: "vaporize_reverse" },
  { suffix: ".cryo_aura_melt", label: "冰底融化", kind: "melt_forward" }
] as const

/** One background dragon hit; the manually selected form gates the whole hit, not just its bonuses. */
export const durinDragonActions: readonly CombatActionMetadata[] = dragons.flatMap(dragon => reactions.map(reaction => ({
  id: `durin.burst.${dragon.id}.single_hit${reaction.suffix}`, characterId: "Durin", kind: "damage", status: "verified",
  fieldPresence: "off_field", talentSlot: "burst", element: "pyro", damageKind: "direct", evaluator: "declared_direct",
  scalingStat: "attack",
  ...("kind" in reaction ? { amplifyingReaction: { kind: reaction.kind, bonus: 0 } } : {}),
  damageParts: [{ id: dragon.id, coefficientParameterId: "dragon-damage",
    snapshotChecks: [{ talentLevel: 1, expectedCoefficient: dragon.level1 }, { talentLevel: 10, expectedCoefficient: dragon.level10 }] }],
  parameterReferences: [{ id: "dragon-damage", groupId: "burst", parameterIndex: dragon.parameterIndex,
    source: "talent", talentSlot: "burst" }],
  timeline: { duration: 1, damageEvents: [{
    id: dragon.id, damagePartId: dragon.id, at: 0, snapshot: "hit",
    requiredActiveEffectIds: [durinFormEffectIds[dragon.form]],
    coefficientMultiplier: { kind: "source_final_attack_bonus", bonusPerAttack: 0.0003, maximumBonus: 0.75,
      minimumSourceAscension: 4 }
  }] }
})))

export const durinDragonMetrics: readonly CombatDamageMetricDefinition[] = dragons.flatMap(dragon => reactions.map(reaction => ({
  id: `durin.burst.${dragon.id}.single_hit${reaction.suffix}`,
  actionId: `durin.burst.${dragon.id}.single_hit${reaction.suffix}`,
  sourceActionId: `durin.burst.${dragon.id}.single_hit${reaction.suffix}`,
  characterId: "Durin", kind: "damage", status: "verified", target: "enemy",
  label: `${dragon.label} / 单跳伤害（后台） · ${reaction.label}`
})))
