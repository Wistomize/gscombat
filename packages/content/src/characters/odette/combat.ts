import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { odetteDamageActions, odetteDamageMetrics } from "./actions.js"
import { odetteConstellationProjection, odetteConstellations } from "./constellations.js"
import { odetteDefinition } from "./definition.js"
import { odetteEffectIds } from "./ids.js"
import { odetteBurstPreparedLifecycle, odetteSplendorHolderLifecycle, odetteSplendorValues, odetteStellarDamageCapabilities } from "./preparation.js"

export { odetteDamageActionIds, odetteEffectIds } from "./ids.js"

export const odetteCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("odette", 12, { castsPerUse: 2 }),
    { id: "odette.passive.reaction-conversion", label: "固有祝赐：队伍特殊反应转换",
      kind: "reaction_conversion", recipient: "party", sourceFieldPresence: "any", sustained: true,
      specialReactions: ["stellar_superconduct", "stellar_swirl"] },
    ...odetteStellarDamageCapabilities,
    ...declareWeaponHitCapabilities(odetteDefinition),
    // Sustained Reflection hits, not merely the two E casts, can prepare three stacks.
    // Evidence: https://meropide.com/chs/characters/奥黛塔/theorycraft/ (白湖冬羽叠层说明).
    { ...declareHitCapability("odette.kit.sustained_skill_hits", "独舞倒影持续后台战技命中", ["skill"], ["cryo"], true),
      skillHitOpportunities: { withinSeconds: 7, count: 3, minimumSeparationSeconds: 0.3 } },
    declareHitCapability("odette.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill"], ["cryo"])
  ],
  actions: [
    ...odetteDamageActions,
    {
      characterId: "Odette", element: odetteDefinition.element,
      id: "odette.passive.spring_rite.marvelous_splendor.attack_buff", kind: "support",
      status: "verified", talentSlot: "passive"
    },
    {
      characterId: "Odette", element: odetteDefinition.element,
      id: "odette.burst.presto_bluebird_finale.snow_swan_dream", kind: "support",
      parameterReferences: [{
        groupId: "burst", id: "snow-swan-dream-stellar-reaction-damage-bonus", parameterIndex: 2,
        source: "talent", talentSlot: "burst"
      }],
      status: "verified", talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable", id: "odette.passive.stellar_benediction.silver_dawn_dance.base_damage_bonus",
      label: "星耀祝礼·银晓之舞 · 基于奥黛塔攻击力提升星超导/星扩散基础伤害（最高14%）",
      source: { characterId: "Odette", kind: "character" }, target: "specialReactionBaseDamageBonus",
      targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: { kind: "source_final_attack", maximumValue: { kind: "fixed", value: 0.14 },
        multiplier: { kind: "fixed", value: 0.00007 } }
    },
    {
      activation: "automatic", id: "odette.passive.spring_rite.marvelous_splendor.stellar_damage_bonus",
      label: "获选者的春祭 · 持有4层华彩使星烁反应伤害提升60%",
      lifecycle: odetteSplendorHolderLifecycle,
      source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1 },
      target: "specialReactionDamageBonus",
      targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: { kind: "fixed", value: odetteSplendorValues.baseDamageBonus }
    },
    {
      activation: "maximum_reachable", id: "odette.passive.pathetique.base_damage_multiplier",
      label: "赤忱者的悲歌 · 本人直接星伤：超过1000点攻击力的部分提升原本伤害（最高30%）",
      source: { characterId: "Odette", kind: "character", minimumSourceAscension: 4 },
      target: "specialReactionBaseDamageMultiplier",
      targetFilter: { recipientSourceRelation: "source", directSpecialReactionOnly: true,
        specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: { kind: "source_final_attack", maximumValue: { kind: "fixed", value: 0.3 },
        multiplier: { kind: "fixed", value: 0.00015 }, offset: -1000 }
    },
    {
      activation: "automatic", id: "odette.burst.snow_swan_dream.self_stellar_damage_bonus",
      label: "疾板·苍羽一梦 · 雪鹄之梦提升奥黛塔星烁反应伤害", lifecycle: odetteBurstPreparedLifecycle,
      source: { characterId: "Odette", kind: "character" }, target: "specialReactionDamageBonus",
      targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
      value: { kind: "talent_parameter", parameter: {
        groupId: "burst", id: "snow-swan-dream-stellar-reaction-damage-bonus", parameterIndex: 2,
        source: "talent", talentSlot: "burst"
      } }
    },
    ...odetteConstellationProjection.actionEffects
  ],
  constellations: odetteConstellations,
  characterId: "Odette",
  detail: "五个指标保持不变：两种终奏、两种C4独立后台协同单次、C2华彩攻击辅助值。"
    + "按实际攻击/反应能力自动选择辉映，星超导优先；仅星扩散可达时选星扩散；无辉映终奏仍为星超导。"
    + "所选指标与自动分支不匹配时整段不生成，包括C1追加段和外部固定加值；不是零基础仍吃加值。"
    + "突破一华彩按唯一真实前台判断：本人前台仅本人4层、C1起6层；本人后台默认转移完成，其他所有队友4/6层，"
    + "本人C0至C5为0层、C6保留6层。未知前台不推断转移。各受益者共用此资格计算星伤、C2攻击与C6持有者擢升。"
    + "Q默认已准备，按累计有效等级本人完整、C4其他队友一半。C1追加以独立伤害类别结算，不继承终奏战技身份。"
    + "C4协同为独立passive伤害，不吃E/Q专属增伤；无辉映的原生终奏提供带类型的星超导触发能力。"
    + "C4不依赖Q或特定前台触发者，由队伍合法星伤（含已准备终奏）触发，不能由C4自身循环证明；只算一次，不估算3.5秒循环。"
    + "A4仅加本人直接星伤基础倍率，不加反应型全队加权贡献；C6本人另20%擢升仍单独保留。",
  label: odetteDefinition.name,
  metrics: [
    ...odetteDamageMetrics,
    {
      characterId: "Odette", id: odetteEffectIds.splendorAttack, kind: "scalar", minimumSourceConstellation: 2,
      label: "华彩 / C2受益角色攻击力提升", ratio: 0,
      postCapActionEffectIds: [odetteEffectIds.splendorAttack, odetteEffectIds.retainedSplendorAttack],
      recipientRequirements: [], semantic: "attack_buff",
      sourceActionId: "odette.passive.spring_rite.marvelous_splendor.attack_buff",
      status: "verified", target: "friendly_recipient", unit: "ratio"
    }
  ],
  scenarioEffectOptions: [],
  status: "draft",
  talentLevelConstellationBonuses: odetteConstellationProjection.talentLevelConstellationBonuses
}
