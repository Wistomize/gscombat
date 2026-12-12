import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { closeRange, order, parameter, shell, shield, valeriyActions } from "./actions.js"
import { valeriyConstellations, valeriyProjection } from "./constellations.js"
import { valeriyDefinition } from "./definition.js"
import { baseOrder, extraPotential } from "./order.js"

export const valeriyCombatCoverage: CharacterCombatCoverage = {
  characterId: "Valeriy", label: "瓦列里", status: "verified",
  detail: "攻斥指令按满势能、15层准备；当前特殊重击不追溯刚获得的指令。C6默认此前重弹已命中。仅计初始护盾。",
  constellations: valeriyConstellations, talentLevelConstellationBonuses: valeriyProjection.talentLevelConstellationBonuses,
  capabilities: [
    ...declareWeaponHitCapabilities(valeriyDefinition), declareSkillCastCapability("valeriy", 4),
    declareHitCapability("valeriy.skill", "战技命中", ["skill"], ["electro"]),
    declareHitCapability("valeriy.charged", "臼炮直射", ["charged"], ["electro"]),
    declareHitCapability("valeriy.shell", "雷霰重弹", ["burst"], ["electro"], true),
    { id: "valeriy.shield", label: "蓄雷护盾", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true }
  ],
  actions: valeriyActions, actionEffects: [...baseOrder, ...valeriyProjection.actionEffects],
  metrics: [
    { id: order, sourceActionId: order, characterId: "Valeriy", kind: "scalar", status: "verified",
      label: "近卫战法·盾剑攻斥 / 攻斥指令单次加值（满势能）", semantic: "elemental_flat_damage_bonus",
      target: "friendly_recipient", recipientRequirements: [{ kind: "recipient_on_field", label: "受益者为当前场上角色" }],
      affectedElement: "electro", appliesTo: ["normal", "charged", "plunge", "skill", "burst"],
      unit: "damage", scalingStat: "attack", sourceAttackSnapshot: "after_share", ratio: 0,
      postCapActionEffectIds: [...baseOrder, ...extraPotential].map(effect => effect.id) },
    { id: shield, sourceActionId: shield, characterId: "Valeriy", kind: "scalar", status: "verified",
      label: "攻势防御·堡垒骤进 / 蓄雷护盾初始吸收量（对雷伤250%）", semantic: "shield",
      target: "friendly_recipient", recipientRequirements: [], scalingStat: "attack", unit: "hp",
      sourceShieldCapabilityId: "valeriy.shield",
      ratioParameter: { reference: parameter("shield-ratio", "skill", 1),
        snapshotChecks: [{ talentLevel: 1, expectedValue: 2.08896 }, { talentLevel: 10, expectedValue: 3.760128 }] },
      flatParameter: { reference: parameter("shield-flat", "skill", 2),
        snapshotChecks: [{ talentLevel: 1, expectedValue: 1309.6384 }, { talentLevel: 10, expectedValue: 2881.4229 }] } },
    ...[closeRange, shell].map(id => ({ id, sourceActionId: id, actionId: id, characterId: "Valeriy",
      label: id === closeRange ? "臼炮直射·抵近轰击 / 特殊重击单次伤害" : "火力焦点·雷霰急袭 / 雷霰重弹单跳（后台）",
      target: "enemy" as const, kind: "damage" as const, status: "verified" as const }))
  ]
}
