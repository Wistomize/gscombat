import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { emilieClearDewActionId, emilieConstellations, emilieConstellationProjection } from "./constellations.js"
import { emilieDefinition } from "./definition.js"

export const emilieCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    ...emilieConstellationProjection.capabilities,
    declareSkillCastCapability("emilie", 6),
    ...declareWeaponHitCapabilities(emilieDefinition),
    declareHitCapability("emilie.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
    { ...declareHitCapability("emilie.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["dendro"], true, "any"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.485608, talentLevel: 1 },
            { expectedCoefficient: 0.959922, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "emilie.normal.auto.first_hit",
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
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "extraction-of-lacelight-skill-damage",
          id: "extraction-of-lacelight-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.4708, talentLevel: 1 },
            { expectedCoefficient: 0.84744, talentLevel: 10 }
          ]
        }
      ],
      element: emilieDefinition.element,
      evaluator: "declared_direct",
      id: "emilie.skill.extraction_of_lacelight.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "extraction-of-lacelight-skill-damage",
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
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lumidouce-case-level-two-attack-damage",
          id: "lumidouce-case-level-two-attack",
          snapshotChecks: [
            { expectedCoefficient: 0.84, talentLevel: 1 },
            { expectedCoefficient: 1.512, talentLevel: 10 }
          ]
        }
      ],
      element: emilieDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "off_field",
      id: "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "lumidouce-case-level-two-attack-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "lumidouce-case-level-two-attack",
            hitCount: 2,
            id: "lumidouce-case-level-two-attack-pair",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Emilie", damageKind: "direct", element: "dendro", evaluator: "declared_direct",
      fieldPresence: "off_field", id: emilieClearDewActionId, kind: "damage", talentSlot: "passive",
      scalingStat: "attack", status: "verified",
      damageParts: [{ id: "cleardew-cologne", coefficientParameterId: "cleardew-attack-ratio",
        snapshotChecks: [{ expectedCoefficient: 6, talentLevel: 1 }] }],
      parameterReferences: [{ groupId: "passive1", id: "cleardew-attack-ratio", parameterIndex: 0,
        source: "talent", talentSlot: "passive" }],
      timeline: { duration: 1, damageEvents: [{ at: 0, id: "cleardew-cologne", damagePartId: "cleardew-cologne",
        minimumSourceAscension: 1, snapshot: "hit" }] }
    },
    {
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "lumidouce-case-stage-three-attack-damage",
          id: "lumidouce-case-stage-three-attack",
          snapshotChecks: [
            { expectedCoefficient: 2.172, talentLevel: 1 },
            { expectedCoefficient: 3.9096, talentLevel: 10 }
          ]
        }
      ],
      element: emilieDefinition.element,
      evaluator: "declared_direct",
      id: "emilie.burst.aromatic_explication.lumidouce_case.stage_three_attack.single_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "lumidouce-case-stage-three-attack-damage",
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
      attackKind: "normal",
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "c6-lingering-fragrance-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.485608, talentLevel: 1 },
            { expectedCoefficient: 0.959922, talentLevel: 10 }
          ]
        }
      ],
      element: emilieDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit",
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
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-lingering-fragrance-normal-attack-current",
          label: "C6 茉洁香迹：香迹留驻期间普通攻击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-lingering-fragrance-normal-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-lingering-fragrance-normal-attack-first-hit",
            id: "c6-lingering-fragrance-normal-attack-first-hit",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      attackKind: "charged",
      characterId: "Emilie",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-damage",
          id: "c6-lingering-fragrance-charged-attack",
          snapshotChecks: [
            { expectedCoefficient: 0.91332, talentLevel: 1 },
            { expectedCoefficient: 1.8054, talentLevel: 10 }
          ]
        }
      ],
      element: emilieDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.charged_attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-damage",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-lingering-fragrance-charged-attack-current",
          label: "C6 茉洁香迹：香迹留驻期间重击",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-lingering-fragrance-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-lingering-fragrance-charged-attack",
            id: "c6-lingering-fragrance-charged-attack",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "emilie.passive.rectification.burning_target.damage_bonus",
      label: "固有天赋 · 精馏：本次攻击的目标处于燃烧状态（每1000攻击力增伤15%，最高36%）",
      source: { characterId: "Emilie", kind: "character", minimumSourceAscension: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "while_applicable",
        trigger: { event: "capability", sourceFieldPresence: "any", capability: {
          kind: "damage_hit", provider: "party", recipient: "source", elements: ["pyro"]
        } },
        explanation: "用户确认队伍具备火攻击能力时默认燃烧已准备；只给本人，后台仍可受益，无火攻击能力不凭空加成。" },
      target: "damageBonus",
      targetFilter: {
        recipientSourceRelation: "source"
      },
      value: {
        kind: "source_final_attack",
        sourceAttackSnapshot: "after_share",
        maximumValue: {
          kind: "talent_parameter",
          parameter: {
            groupId: "passive2",
            id: "a4-maximum-burning-damage-bonus",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "passive"
          }
        },
        multiplier: {
          kind: "talent_parameter",
          multiplier: 0.001,
          parameter: {
            groupId: "passive2",
            id: "a4-burning-damage-bonus-per-1000-attack",
            parameterIndex: 0,
            source: "talent",
            talentSlot: "passive"
          }
        }
      }
    },
    ...emilieConstellationProjection.actionEffects
  ],
  characterId: "Emilie",
  constellations: emilieConstellations,
  metrics: [
    {
      actionId: "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack",
      characterId: "Emilie",
      id: "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack",
      kind: "damage",
      label: "撷萃调香 / 柔灯之匣·二阶攻击（后台，两次命中，无反应）",
      sourceActionId: "emilie.skill.extraction_of_lacelight.lumidouce_case.level_two.attack",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: emilieClearDewActionId, characterId: "Emilie", id: emilieClearDewActionId,
      kind: "damage", label: "余薰 / 清露香氛单次伤害（后台，无反应）",
      sourceActionId: emilieClearDewActionId, status: "verified", target: "enemy"
    },
    {
      actionId: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit",
      characterId: "Emilie",
      id: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "茉洁香迹 / C6 香迹留驻普通攻击首段（草元素、300%攻击力加算、无反应）",
      sourceActionId: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.charged_attack",
      characterId: "Emilie",
      id: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.charged_attack",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "茉洁香迹 / C6 香迹留驻重击（草元素、300%攻击力加算、无反应）",
      sourceActionId: "emilie.constellation.6.marcotte_sillage.lingering_fragrance.charged_attack",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Four maintained metrics: one prepared Level-2 case attack with two skill hits off field; one independent off-field Clear Dew hit using passive1[0] = 600% Attack at ascension one; and two C6 on-field Dendro-infused normal/charged hits with the same-hit 300% Attack addition. Clear Dew is passive damage, not skill or burst damage. C1 grants 20% only to E and Clear Dew; C2 automatically prepares 30% enemy Dendro resistance reduction for the whole party. A4 uses one shared final-Attack conversion after applicable ATK shares, min(ATK / 1000 × 15%, 36%), only when the party has Pyro attack capability. Without that capability A4 is absent, including from old explicit selections. The Level-2 case and Clear Dew read current off-field stats, not a foreground cast snapshot. The selected Level-2/collected-scent state is the metric precondition, not a simulation of scent timing. C3/C5 increase their own talent tables cumulatively, never the fixed Clear Dew coefficient. No Burning reaction damage, repeated scents, full rotations or Spiritbreath Thorn are added.",
  label: emilieDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: emilieConstellationProjection.talentLevelConstellationBonuses
}
