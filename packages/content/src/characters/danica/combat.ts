import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { actions, metrics, parameter, share, shield, sweep } from "./actions.js"
import { constellations, projection } from "./constellations.js"
import { danicaDefinition } from "./definition.js"
import { basic } from "./effects.js"

const common = { characterId: "Danica", target: "friendly_recipient", kind: "scalar", scalingStat: "attack",
  status: "verified", recipientRequirements: [] } as const
export const danicaCombatCoverage: CharacterCombatCoverage = {
  characterId: "Danica", label: "达妮卡", status: "verified",
  detail: "默认御前护卫，荡除之志按清扫者，净世卫仪本体不追溯其强化。祝歌按每名受益者十层准备。",
  actions, constellations, talentLevelConstellationBonuses: projection.talentLevelConstellationBonuses,
  capabilities: [
    ...declareWeaponHitCapabilities(danicaDefinition), declareSkillCastCapability("danica", 12),
    declareHitCapability("danica.skill", "涤尘准锚命中", ["skill"], ["electro"]),
    declareHitCapability("danica.normal", "挥舞准雷定锚", ["normal"], ["electro"], true, "on_field"),
    declareHitCapability("danica.burst", "净世卫仪", ["burst"], ["electro"]),
    { ...declareHitCapability("danica.anchor", "准雷定锚协同攻击", ["skill"], ["electro"], true, "off_field"),
      triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "on_field",
        excludeSourceProvider: true, elements: ["cryo", "electro"] } },
    { id: "danica.conversion", label: "超导转星超导", kind: "reaction_conversion", recipient: "party",
      sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"] },
    { id: "danica.direct", label: "特殊战技星超导", kind: "special_reaction_damage", recipient: "self",
      sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_superconduct"] },
    { id: "danica.guard.shield", label: "御前护卫 · 御卫护盾", kind: "shield", shieldAction: { except: sweep },
      recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...projection.capabilities
  ],
  actionEffects: [...basic, ...projection.actionEffects],
  metrics: [
    { ...common, id: shield, sourceActionId: shield, label: "御卫护盾 / 初始吸收量（对雷伤250%）",
      unit: "hp", semantic: "shield", sourceShieldCapabilityId: "danica.guard.shield",
      ratioParameter: { reference: parameter("skill", 5),
        snapshotChecks: [{ talentLevel: 1, expectedValue: 2.33472 }, { talentLevel: 10, expectedValue: 4.202496 }] },
      flatParameter: { reference: parameter("skill", 6),
        snapshotChecks: [{ talentLevel: 1, expectedValue: 1463.7135 }, { talentLevel: 10, expectedValue: 3220.4138 }] } },
    { ...common, id: share, sourceActionId: share, label: "净世卫仪 / 御前护卫全队加攻", semantic: "attack_buff",
      ratio: 0, unit: "attack", sourceAttackSnapshot: "before_share",
      postCapActionEffectIds: ["danica.burst.share", "danica.c1.share"] },
    ...metrics
  ]
}
