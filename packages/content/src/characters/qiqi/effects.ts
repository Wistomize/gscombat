import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

// 七宝奉真、冰寒蚀骨、起死回骸：https://meropide.com/chs/characters/七七/
// 辉映互斥，星超导优先。寒病鬼差/Q 按已准备处理，不把七七提到实际前台。
const superconduct: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "any", capability: {
    kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct"
  } },
  explanation: "队伍具备星超导转换及冰雷附着能力，默认处于极域力场、辉映·星超导已准备"
}
const swirl: CombatEffectLifecycle = {
  kind: "all_of", alternatives: [
    { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_swirl"
      } }, explanation: "队伍具备星扩散转换及风冰附着能力，默认已触发星扩散并处于8秒辉映窗口" },
    { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "reaction_trigger", provider: "party", recipient: "source", reactionFamily: "stellar_superconduct", present: false
      } }, explanation: "星超导不可达时采用辉映·星扩散，两个辉映分支不叠加" }
  ]
}
const radiance: CombatEffectLifecycle = { kind: "any_of", alternatives: [superconduct, swirl] }

export const qiqiCombatEffects: readonly CombatActionEffect[] = [
  {
    activation: "automatic", lifecycle: superconduct,
    id: "qiqi.locked_passive.superconduct_damage_bonus",
    label: "七宝奉真 · 辉映·星超导（寒病鬼差期间全队超导反应伤害提高50%）",
    source: { characterId: "Qiqi", kind: "character" }, target: "reactionDamageBonus",
    targetFilter: { reactionKinds: ["superconduct"] }, value: { kind: "fixed", value: 0.5 }
  },
  {
    activation: "automatic", lifecycle: superconduct,
    id: "qiqi.locked_passive.stellar_superconduct_damage_bonus",
    label: "七宝奉真 · 辉映·星超导（寒病鬼差期间全队星超导伤害提高50%）",
    source: { characterId: "Qiqi", kind: "character" }, target: "specialReactionDamageBonus",
    targetFilter: { specialReactionKinds: ["stellar_superconduct"] }, value: { kind: "fixed", value: 0.5 }
  },
  {
    activation: "automatic", lifecycle: swirl,
    id: "qiqi.locked_passive.cryo_swirl_damage_bonus",
    label: "七宝奉真 · 辉映·星扩散（寒病鬼差期间全队冰元素扩散伤害提高50%）",
    source: { characterId: "Qiqi", kind: "character" }, target: "reactionDamageBonus",
    targetFilter: { reactionKinds: ["swirl"], elements: ["cryo"] }, value: { kind: "fixed", value: 0.5 }
  },
  {
    activation: "automatic", lifecycle: swirl,
    id: "qiqi.locked_passive.stellar_swirl_damage_bonus",
    label: "七宝奉真 · 辉映·星扩散（寒病鬼差期间全队星扩散伤害提高50%）",
    source: { characterId: "Qiqi", kind: "character" }, target: "specialReactionDamageBonus",
    targetFilter: { specialReactionKinds: ["stellar_swirl"] }, value: { kind: "fixed", value: 0.5 }
  },
  {
    activation: "automatic", lifecycle: radiance,
    id: "qiqi.constellation.2.radiance.attack_percent",
    label: "冰寒蚀骨 · C2 辉映期间七七自身攻击力提高50%",
    source: { characterId: "Qiqi", kind: "character", minimumSourceConstellation: 2 }, target: "attackPercent",
    targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.5 }
  },
  {
    activation: "automatic", lifecycle: radiance, requiresRecipientOnField: true,
    // Preserve the published ID; the effect now supports both direct Stellar kinds.
    id: "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage",
    label: "起死回骸 · C6 洞玄（Q后4次：其他前台角色直伤星反应后置加算七七攻击力的600%）",
    source: { characterId: "Qiqi", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionFlatDamageAddition", specialReactionFlatDamageHitLimit: 4,
    targetFilter: { recipientSourceRelation: "not_source", directSpecialReactionOnly: true,
      specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
    value: { kind: "source_final_attack", multiplier: { kind: "fixed", value: 6 },
      sourceAttackSnapshotEffectIds: ["qiqi.constellation.2.radiance.attack_percent"] }
  }
]
