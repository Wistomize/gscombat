import type { CharacterCombatCoverage } from "../../combat/types.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"

import { alyoshaConstellationProjection, alyoshaConstellations } from "./constellations.js"
import { alyoshaDefinition } from "./definition.js"
import { huntersPrecisionParameter } from "./parameters.js"
import { alyoshaStellarFrontierLifecycle } from "./preparation.js"

const huntersPrecisionActionId = "alyosha.skill.thunderstrike_ambush.hunters_precision"
const tugarinHealingActionId = "alyosha.passive.awakening_the_sleeping_treeline.tugarin.healing"
const stellarFrontierActionId = "alyosha.passive.stellar_frontier.stellar_superconduct_damage_bonus"

export const alyoshaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "alyosha.kit.weapon-healing-qualification", label: "图加林治疗前台", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false, minimumSourceAscension: 1 },
    declareSkillCastCapability("alyosha", 2),
    ...declareWeaponHitCapabilities(alyoshaDefinition),
    declareHitCapability("alyosha.kit.skill-burst-hits", "伏袭霆击与轰霆猎场、图加林可造成雷伤", ["skill", "burst"], ["electro"])
  ],
  actions: [
    {
      characterId: "Alyosha",
      element: alyoshaDefinition.element,
      id: huntersPrecisionActionId,
      kind: "support",
      parameterReferences: [huntersPrecisionParameter.reference],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Alyosha",
      element: alyoshaDefinition.element,
      id: tugarinHealingActionId,
      kind: "support",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "tugarin-active-character-healing-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    },
    {
      characterId: "Alyosha",
      element: alyoshaDefinition.element,
      id: stellarFrontierActionId,
      kind: "support",
      specialReaction: { kind: "stellar_superconduct" },
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "alyosha.skill.hunters_precision.attack_percent",
      label: "猎者之准 · 攻击力提升",
      requiresRecipientOnField: true,
      source: { characterId: "Alyosha", kind: "character" },
      target: "attackPercent",
      value: { kind: "talent_parameter", parameter: huntersPrecisionParameter.reference }
    },
    // 同类效果保持原来源轨迹顺序，基础层与命座第二层分别可追溯。
    ...alyoshaConstellationProjection.actionEffects.filter((effect) => effect.target !== "elementalMastery"),
    {
      activation: "automatic",
      id: "alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus",
      requiresRecipientOnField: true,
      lifecycle: alyoshaStellarFrontierLifecycle,
      label: "星赴险域 · 场上角色星超导反应伤害提升20%",
      source: { characterId: "Alyosha", kind: "character" },
      target: "specialReactionDamageBonus",
      targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
      value: { kind: "fixed", value: 0.2 }
    },
    ...alyoshaConstellationProjection.actionEffects.filter((effect) => effect.target === "elementalMastery")
  ],
  characterId: "Alyosha",
  constellations: alyoshaConstellations,
  detail:
    "保留加攻、图加林A1治疗、C4独立治疗、星赴险域及C6精通五项辅助指标。猎者之准自动准备：C0—C5一层、C6两层，仅真实前台受益；配置E10时C3起读取E13，C6两层加攻为50.032%。星赴险域还要求来源具备辉映星超导条件，合格时每层20%；C6另给真实前台100精通，三项辅助与队友伤害引用相同效果。A1要求突破一、真实前台在附近，单次治疗为120%来源最终攻击；C4独立60%攻击治疗由用户指定附近最低生命比例受益者，不依赖A1突破，不合并或推断队伍血量。来源后台不吃前台加攻，两种治疗再计算适用治疗和受疗加成。不合计个人E/Q伤害、回能、持续时间或印记时序。",
  label: alyoshaDefinition.name,
  metrics: [
    {
      characterId: "Alyosha",
      id: "alyosha.skill.hunters_precision.attack_percent",
      kind: "scalar",
      flat: 0,
      label: "猎者之准 / 攻击力提升",
      postCapActionEffectIds: ["alyosha.skill.hunters_precision.attack_percent",
        "alyosha.constellation.6.hunters_precision.second_stack.attack_percent"],
      recipientRequirements: [{ kind: "recipient_on_field", label: "猎者之准受益者为真实前台" }],
      semantic: "attack_buff",
      sourceActionId: huntersPrecisionActionId,
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      characterId: "Alyosha",
      flat: 0,
      id: "alyosha.passive.tugarin.active_character.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "图加林 / 单次当前场上角色治疗量",
      percentageParameter: {
        reference: {
          groupId: "passive1",
          id: "tugarin-active-character-healing-attack-ratio",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        },
        snapshotChecks: [{ expectedValue: 1.2, talentLevel: 1 }]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "当前场上角色位于图加林附近" }],
      scalingStat: "attack",
      sourceActionId: tugarinHealingActionId,
      sourceHealingCapabilityId: "alyosha.kit.weapon-healing-qualification",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Alyosha",
      id: "alyosha.constellation.4.tugarin.lowest_hp_party_member.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "C4 / 图加林为附近生命值比例最低队员的追加治疗量",
      minimumSourceConstellation: 4,
      ratio: 0.6,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为图加林附近生命值比例最低的队伍角色" }
      ],
      scalingStat: "attack",
      sourceActionId: tugarinHealingActionId,
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Alyosha",
      id: "alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus",
      kind: "scalar",
      flat: 0,
      label: "星赴险域 / 场上角色星超导反应伤害提升",
      postCapActionEffectIds: ["alyosha.passive.stellar_frontier.active_character.stellar_superconduct_damage_bonus",
        "alyosha.constellation.6.hunters_precision.second_stack.stellar_superconduct_damage_bonus"],
      recipientRequirements: [{ kind: "recipient_on_field", label: "星赴险域受益者为真实前台" }],
      semantic: "damage_bonus",
      sourceActionId: stellarFrontierActionId,
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      characterId: "Alyosha",
      id: "alyosha.constellation.6.hunters_precision.elemental_mastery",
      kind: "scalar",
      flat: 0,
      minimumSourceConstellation: 6,
      label: "复夺旌幡 / C6满2层元素精通提升",
      postCapActionEffectIds: ["alyosha.constellation.6.hunters_precision.elemental_mastery"],
      recipientRequirements: [{ kind: "recipient_on_field", label: "C6满层精通受益者为真实前台" }],
      semantic: "elemental_mastery_buff",
      sourceActionId: huntersPrecisionActionId,
      status: "verified",
      target: "friendly_recipient",
      unit: "elemental_mastery"
    }
  ],
  status: "draft",
  talentLevelConstellationBonuses: alyoshaConstellationProjection.talentLevelConstellationBonuses
}
