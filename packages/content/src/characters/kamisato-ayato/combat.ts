import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kamisatoAyatoConstellationProjection, kamisatoAyatoConstellations } from "./constellations.js"
import { kamisatoAyatoDefinition } from "./definition.js"

export const kamisatoAyatoCombatCoverage: CharacterCombatCoverage = {
  constellations: kamisatoAyatoConstellations,
  capabilities: [
    { id: "kamisato-ayato.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "kamisato-ayato.kit.normal-infusion", label: "泷廻鉴花水元素普攻", kind: "normal_attack_infusion", elements: ["hydro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("kamisato-ayato", 7),
    ...declareWeaponHitCapabilities(kamisatoAyatoDefinition),
    declareHitCapability("kamisato-ayato.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  ],
  actions: [
    {
      characterId: "KamisatoAyato",
      damageKind: "direct",
      damageParts: [
        {
          id: "shunsuiken-first-hit",
          scalingTerms: [
            {
              coefficientParameterId: "shunsuiken-first-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.5289, talentLevel: 1 },
                { expectedCoefficient: 1.0455, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "namisen-stack-count",
              coefficientParameterId: "namisen-damage-increase-per-stack",
              snapshotChecks: [
                { expectedCoefficient: 0.005611, talentLevel: 1 },
                { expectedCoefficient: 0.011091, talentLevel: 10 }
              ],
              stat: "hp"
            }
          ]
        }
      ],
      element: kamisatoAyatoDefinition.element,
      evaluator: "declared_direct",
      id: "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit",
      attackKind: "normal",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "shunsuiken-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "namisen-damage-increase-per-stack",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [0, 1, 2, 3, 4, 5],
          defaultValue: 4,
          id: "namisen-stack-count",
          label: "当前浪闪层数",
          maximumValue: 4,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 5, maximumValue: 5, minimumSourceConstellation: 2 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: [
    { id: "kamisato_ayato.burst.suiyuu.normal_damage_bonus", label: "神里流·水囿 · 领域内真实前台普攻增伤",
      activation: "automatic", requiresRecipientOnField: true,
      source: { kind: "character", characterId: "KamisatoAyato" }, target: "damageBonus",
      targetFilter: { talentSlots: ["normal"], attackKinds: ["normal"] },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        applicability: { recipientFieldPresence: "on_field" },
        explanation: "默认已施放Q且真实前台位于领域内；绫人退场不撤去领域，但后台受益者不吃加成。" },
      value: { kind: "talent_parameter", parameter: { id: "suiyuu-normal-damage-bonus", groupId: "burst",
        parameterIndex: 1, source: "talent", talentSlot: "burst" } } },
    ...kamisatoAyatoConstellationProjection.actionEffects
  ],
  characterId: "KamisatoAyato",
  metrics: [
    {
      actionId: "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit",
      characterId: "KamisatoAyato",
      id: "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit",
      kind: "damage",
      label: "神里流·镜花 / 当前浪闪瞬水剑首段（C6自动加入两段额外瞬水剑，无反应）",
      sourceActionId: "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "瞬水剑首刀以有效E的skill[0]×攻击加skill[4]×当前浪闪层数×最终生命计算，伤害类别为普攻。"
    + "C0/C1默认四层，C2起默认五层；本人真实前台且至少三层时C2自动加50%生命。C1保留敌人半血开关。"
    + "Q领域默认已准备，按有效Q等级只给真实前台普通攻击增伤。C6默认下一次瞬水剑已准备，额外合计两段各450%攻击，"
    + "继承适用的普攻与C1加成，不加入浪闪生命项。C3/C5累计提高E/Q等级；攻速、状态持续时间不折算额外命中。",
  label: kamisatoAyatoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kamisatoAyatoConstellationProjection.talentLevelConstellationBonuses
}
