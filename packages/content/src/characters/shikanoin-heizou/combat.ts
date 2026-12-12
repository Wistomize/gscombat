import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { shikanoinHeizouDefinition } from "./definition.js"
import { shikanoinHeizouConstellations, shikanoinHeizouConstellationProjection } from "./constellations.js"

export const shikanoinHeizouCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "shikanoin-heizou.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("shikanoin-heizou", 3),
    ...declareWeaponHitCapabilities(shikanoinHeizouDefinition),
    declareHitCapability("shikanoin-heizou.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "ShikanoinHeizou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.374736, talentLevel: 1 },
            { expectedCoefficient: 0.674525, talentLevel: 10 }
          ]
        }
      ],
      element: shikanoinHeizouDefinition.element,
      evaluator: "declared_direct",
      id: "shikanoin_heizou.normal.auto.first_hit",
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
      characterId: "ShikanoinHeizou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "heartstopper-strike-tap-damage",
          id: "heartstopper-strike-tap",
          snapshotChecks: [
            { expectedCoefficient: 2.2752, talentLevel: 1 },
            { expectedCoefficient: 4.09536, talentLevel: 10 }
          ]
        }
      ],
      element: shikanoinHeizouDefinition.element,
      evaluator: "declared_direct",
      id: "shikanoin_heizou.skill.heartstopper_strike.tap",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "heartstopper-strike-tap-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "ShikanoinHeizou",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "windmuster-kick-vacuum-slug-damage",
          id: "windmuster-kick-vacuum-slug",
          snapshotChecks: [
            { expectedCoefficient: 3.14688, talentLevel: 1 },
            { expectedCoefficient: 5.664384, talentLevel: 10 }
          ]
        }
      ],
      element: shikanoinHeizouDefinition.element,
      evaluator: "declared_direct",
      id: "shikanoin_heizou.burst.windmuster_kick.vacuum_slug",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "windmuster-kick-vacuum-slug-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "ShikanoinHeizou",
      damageKind: "direct",
      damageParts: [
        {
          id: "heartstopper-strike-four-declension-conviction",
          scalingTerms: [
            {
              coefficientParameterId: "heartstopper-strike-tap-damage",
              snapshotChecks: [
                { expectedCoefficient: 2.2752, talentLevel: 1 },
                { expectedCoefficient: 4.09536, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "declension-stack-count",
              coefficientParameterId: "heartstopper-strike-declension-damage-bonus-per-stack",
              snapshotChecks: [
                { expectedCoefficient: 0.5688, talentLevel: 1 },
                { expectedCoefficient: 1.02384, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "heartstopper-strike-conviction-damage-bonus",
              snapshotChecks: [
                { expectedCoefficient: 1.1376, talentLevel: 1 },
                { expectedCoefficient: 2.04768, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: shikanoinHeizouDefinition.element,
      evaluator: "declared_direct",
      id: "shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "heartstopper-strike-tap-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "heartstopper-strike-declension-damage-bonus-per-stack",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "heartstopper-strike-conviction-damage-bonus",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scenarioParameters: [
        {
          allowedValues: [4],
          defaultValue: 4,
          id: "declension-stack-count",
          label: "变格层数（本指标固定四层）",
          maximumValue: 4,
          minimumValue: 4
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    ...shikanoinHeizouConstellationProjection.actionEffects,
    {
      id: "shikanoin_heizou.passive.penetrative_reasoning.party_mastery", activation: "automatic",
      label: "因由勘破 · 勠心拳命中后其他队友元素精通提高80点",
      source: { kind: "character", characterId: "ShikanoinHeizou", minimumSourceAscension: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"] } },
        explanation: "默认此前勠心拳已命中、10秒窗口已准备，退场保留；其他队友前后台均可受益，本人不吃。" },
      target: "elementalMastery", targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "talent_parameter", parameter: {
        id: "a4-party-mastery", groupId: "passive2", parameterIndex: 1, source: "talent", talentSlot: "passive"
      } }
    }
  ],
  characterId: "ShikanoinHeizou",
  constellations: shikanoinHeizouConstellations,
  metrics: [
    {
      actionId: "shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction",
      characterId: "ShikanoinHeizou",
      id: "shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction",
      kind: "damage",
      label: "勠心拳 / 四层变格·正论（无反应）",
      sourceActionId: "shikanoin_heizou.skill.heartstopper_strike.four_declension_conviction",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "勠心拳按四层变格与正论单次命中：最终攻击×(skill[0]+4×skill[1]+skill[2])；累计C3加级，C6仅该满层E增加16%暴击率和32%暴伤。A4默认此前E命中，80精通给予其他队友、退场保留，不给本人。C1不突破四层上限，攻速、聚怪和回能不折算单次伤害。",
  label: shikanoinHeizouDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: shikanoinHeizouConstellationProjection.talentLevelConstellationBonuses
}
