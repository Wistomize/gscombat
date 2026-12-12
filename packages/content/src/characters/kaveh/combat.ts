import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities, whileSourceOnField } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kavehConstellations, kavehConstellationProjection } from "./constellations.js"
import { kavehDefinition } from "./definition.js"

export const kavehCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("kaveh", 1),
    ...declareWeaponHitCapabilities(kavehDefinition),
    { id: "kaveh.kit.normal-infusion", label: "繁绘隅穹期间草元素普攻重击", kind: "normal_attack_infusion",
      elements: ["dendro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareHitCapability("kaveh.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
  ],
  actions: [
    {
      characterId: "Kaveh",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "painted-dome-damage",
          id: "painted-dome",
          snapshotChecks: [
            { expectedCoefficient: 2.04, talentLevel: 1 },
            { expectedCoefficient: 3.672, talentLevel: 10 }
          ]
        }
      ],
      element: kavehDefinition.element,
      evaluator: "declared_direct",
      id: "kaveh.skill.painted_dome",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "painted-dome-damage",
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
      characterId: "Kaveh",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "painted-dome-initial-hit-damage",
          id: "painted-dome-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.6, talentLevel: 1 },
            { expectedCoefficient: 2.88, talentLevel: 10 }
          ]
        }
      ],
      element: kavehDefinition.element,
      evaluator: "declared_direct",
      id: "kaveh.burst.painted_dome.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "painted-dome-initial-hit-damage",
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
      characterId: "Kaveh",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "painted-dome-normal-attack-first-hit-damage",
          id: "painted-dome-normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.761857, talentLevel: 1 },
            { expectedCoefficient: 1.505996, talentLevel: 10 }
          ]
        }
      ],
      element: kavehDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "kaveh.burst.painted_dome.normal_attack.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "painted-dome-normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: [
    ...kavehConstellationProjection.actionEffects,
    { activation: "automatic", id: "kaveh.passive.a_craftsman_curious_conceptions.full_stack.elemental_mastery",
      label: "工艺家的奇想 · A4 前台繁绘隅穹期间满4层（精通提高100点）",
      source: { characterId: "Kaveh", kind: "character", minimumSourceAscension: 4 },
      lifecycle: whileSourceOnField("用户确认本人前台Q期间此前命中已叠满四层；Q结束或退场时精通移除。"),
      target: "elementalMastery", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "talent_parameter", multiplier: 4, parameter: {
        groupId: "passive2", id: "a4-elemental-mastery-per-stack", parameterIndex: 1, source: "talent", talentSlot: "passive"
      } }
    }
  ],
  characterId: "Kaveh",
  constellations: kavehConstellations,
  metrics: [
    {
      actionId: "kaveh.burst.painted_dome.normal_attack.first_hit",
      characterId: "Kaveh",
      id: "kaveh.burst.painted_dome.normal_attack.first_hit",
      kind: "damage",
      label: "繁绘隅穹状态普攻一段（无反应）",
      sourceActionId: "kaveh.burst.painted_dome.normal_attack.first_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The maintained metric is one on-field Dendro Normal Attack during Painted Dome. At ascension four, four prior attack stacks automatically grant 100 EM only while Kaveh remains on field; Q and its infusion end on exit. C6 adds one independently evaluated 61.8% Attack Light of Pairidaeza with the three-second trigger ready, never a fabricated core detonation. C1 automatically prepares the three-second 25% incoming-healing window for Kaveh himself, including healing from teammates. The user declined an independent A1 core-hit self-healing metric; it is not included. Burst and C4 Dendro-Core damage bonuses are not misapplied to this normal hit or to all direct Lunar-Bloom damage. Core ownership, core counts, attack frequency and rotations remain unmodeled.",
  label: kavehDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kavehConstellationProjection.talentLevelConstellationBonuses
}
