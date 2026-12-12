import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ifaDefinition } from "./definition.js"
import { ifaConstellations, ifaConstellationProjection } from "./constellations.js"
import { ifaRescueEffects } from "./effects.js"

export const ifaCombatCoverage: CharacterCombatCoverage = {
  constellations: ifaConstellations,
  capabilities: [
    { id: "ifa.kit.weapon-healing-qualification", label: "伊法前台救援射击治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("ifa", 4),
    ...declareWeaponHitCapabilities(ifaDefinition),
    declareHitCapability("ifa.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["anemo"]),
  ],
  actions: [
    {
      attackKind: "normal",
      characterId: "Ifa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.536072, talentLevel: 1 },
            { expectedCoefficient: 0.96493, talentLevel: 10 }
          ]
        }
      ],
      element: ifaDefinition.element,
      evaluator: "declared_direct",
      id: "ifa.normal.auto.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Ifa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "airborne-disease-prevention-remedy-bullet-damage",
          id: "airborne-disease-prevention-remedy-bullet",
          snapshotChecks: [
            { expectedCoefficient: 1.3336, talentLevel: 1 },
            { expectedCoefficient: 2.40048, talentLevel: 10 }
          ]
        }
      ],
      element: ifaDefinition.element,
      evaluator: "declared_direct",
      id: "ifa.skill.airborne_disease_prevention.remedy_bullet",
      attackKind: "normal",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      // Damage identity is normal; the explicit parameter reference still reads the E talent and C3 bonus.
      talentSlot: "normal"
    },
    {
      attackKind: "normal",
      characterId: "Ifa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "airborne-disease-prevention-remedy-bullet-damage",
          id: "supporting-fire-held-remedy-bullet",
          snapshotChecks: [
            { expectedCoefficient: 1.3336, talentLevel: 1 },
            { expectedCoefficient: 2.40048, talentLevel: 10 }
          ]
        }
      ],
      element: ifaDefinition.element,
      evaluator: "declared_direct",
      id: "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Ifa",
      element: ifaDefinition.element,
      id: "ifa.skill.airborne_disease_prevention.remedy_bullet.heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-healing-elemental-mastery-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Ifa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "compound-field-of-refined-medicine-initial-hit-damage",
          id: "compound-field-of-refined-medicine-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 5.0848, talentLevel: 1 },
            { expectedCoefficient: 9.15264, talentLevel: 10 }
          ]
        }
      ],
      element: ifaDefinition.element,
      evaluator: "declared_direct",
      id: "ifa.burst.compound_field_of_refined_medicine.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "compound-field-of-refined-medicine-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    ...ifaRescueEffects,
    ...ifaConstellationProjection.actionEffects,
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1 },
      id: "ifa.passive.mutual_aid_agreement.after_nightsoul_burst.elemental_mastery",
      label: "固有天赋 · 互助救援协议（夜魂迸发后10秒，元素精通提高）",
      source: { characterId: "Ifa", kind: "character", minimumSourceAscension: 4 },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 80 }
    }
  ],
  characterId: "Ifa",
  metrics: [
    {
      characterId: "Ifa",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 48.14847, talentLevel: 1 },
          { expectedValue: 105.93467, talentLevel: 10 }
        ]
      },
      id: "ifa.skill.airborne_disease_prevention.remedy_bullet.heal_tick",
      includeHealingBonus: true,
      sourceHealingCapabilityId: "ifa.kit.weapon-healing-qualification",
      kind: "healing",
      label: "空天疾护 / 秘药弹命中单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "airborne-disease-prevention-remedy-bullet-healing-elemental-mastery-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.2016, talentLevel: 1 },
          { expectedValue: 0.36288, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "elementalMastery",
      sourceActionId: "ifa.skill.airborne_disease_prevention.remedy_bullet.heal_tick",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet",
      characterId: "Ifa",
      id: "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet",
      kind: "damage",
      label: "空天疾护 / 长按援护射击秘药弹（解锁C6时含追加期望）",
      sourceActionId: "ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "援护射击为前台普攻类别伤害，读取E倍率；C6累计加入50%概率、120%攻击力的独立普攻风伤，不继承战技增伤或反应。治疗为单名队员回复，要求伊法真实前台；最终精通包含适用A4的80及默认Q后C4的100，C3累计提高E等级。A1救援要义按共享当前全队夜魂值（默认80）换算并封顶，C2从150提高至200且超过60的每点额外计4点；仅来源前台夜魂加持时，为全队相应普通/星/月反应提供各自加成。不模拟夜魂消耗、能量循环、完整轮转或探索治疗。",
  label: ifaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: ifaConstellationProjection.talentLevelConstellationBonuses
}
