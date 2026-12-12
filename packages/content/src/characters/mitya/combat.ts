import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { mityaActions, mityaMetrics } from "./actions.js"
import { mityaConstellations, mityaProjection } from "./constellations.js"
import { mityaDefinition } from "./definition.js"
import { steadyEffects, switchCore } from "./preparation.js"

export const mityaCombatCoverage: CharacterCombatCoverage = {
  characterId: "Mitya", label: "米提亚", status: "verified",
  detail: "重击按过载、战技按稳态，其他场景默认稳态。以消耗前满额信标结算；信标可准备极星辉域，不代替反应触发。",
  constellations: mityaConstellations, talentLevelConstellationBonuses: mityaProjection.talentLevelConstellationBonuses,
  actions: mityaActions, metrics: mityaMetrics,
  capabilities: [
    ...declareWeaponHitCapabilities(mityaDefinition), declareSkillCastCapability("mitya", 6),
    declareHitCapability("mitya.skill", "炉心持续战技命中", ["skill"], ["electro"], true),
    declareHitCapability("mitya.burst", "元素爆发命中", ["burst"], ["electro"]),
    { id: "mitya.field", label: "已用递变信标准备极星辉域", kind: "polar_star_field", recipient: "party",
      sourceFieldPresence: "any", sustained: true },
    { id: "mitya.conversion", label: "超导转星超导", kind: "reaction_conversion", recipient: "party",
      sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"] },
    { id: "mitya.direct", label: "信标直伤星超导", kind: "special_reaction_damage", recipient: "self",
      sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"] }
  ],
  actionEffects: [
    switchCore,
    ...steadyEffects({ id: "mitya.passive.beacons", label: "米提亚 · 稳态四枚信标全队精通",
      source: { kind: "character", characterId: "Mitya", minimumSourceAscension: 1 },
      activation: "automatic", target: "elementalMastery", value: { kind: "fixed", value: 120 } }),
    { id: "mitya.passive.critical", label: "米提亚 · 创造信标后自身暴击率（四层）",
      source: { kind: "character", characterId: "Mitya", minimumSourceAscension: 4 },
      activation: "automatic", target: "critRate", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.2 } },
    { id: "mitya.passive.stellar", label: "米提亚 · 精通提升队伍星超导基础伤害（最高14%）",
      source: { kind: "character", characterId: "Mitya" }, activation: "automatic",
      target: "specialReactionBaseDamageBonus", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
      value: { kind: "final_elemental_mastery", multiplier: { kind: "fixed", value: 0.00028 },
        maximumValue: { kind: "fixed", value: 0.14 } } },
    ...mityaProjection.actionEffects
  ]
}
