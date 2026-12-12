import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { lynetteDefinition } from "./definition.js"
import { lynetteC6Infusion, lynetteConstellations, lynetteConstellationProjection } from "./constellations.js"

export const lynetteCombatCoverage: CharacterCombatCoverage = {
  constellations: lynetteConstellations,
  capabilities: [
    { id: "lynette.kit.healing", label: "元素战技命中后自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("lynette", 5),
    ...lynetteConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(lynetteDefinition),
    declareHitCapability("lynette.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Lynette",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.430817, talentLevel: 1 },
            { expectedCoefficient: 0.851615, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "lynette.normal.auto.first_hit",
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
      talentSlot: "normal",
      timeline: { duration: 1, damageEvents: [{ id: "normal-attack-first-hit", at: 0,
        damagePartId: "normal-attack-first-hit", snapshot: "hit", elementOverrideTarget: "normal_attack" }] }
    },
    {
      characterId: "Lynette",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "enigmatic-feint-enigma-thrust-damage",
          id: "enigmatic-feint-enigma-thrust",
          snapshotChecks: [
            { expectedCoefficient: 2.68, talentLevel: 1 },
            { expectedCoefficient: 4.824, talentLevel: 10 }
          ]
        }
      ],
      element: lynetteDefinition.element,
      evaluator: "declared_direct",
      id: "lynette.skill.enigmatic_feint.enigma_thrust",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "enigmatic-feint-enigma-thrust-damage",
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
      characterId: "Lynette",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "magic-trick-astonishing-shift-initial-aoe-damage",
          id: "magic-trick-astonishing-shift-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.832, talentLevel: 1 },
            { expectedCoefficient: 1.4976, talentLevel: 10 }
          ]
        }
      ],
      element: lynetteDefinition.element,
      evaluator: "declared_direct",
      id: "lynette.burst.magic_trick_astonishing_shift.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "magic-trick-astonishing-shift-initial-aoe-damage",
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
  effects: [lynetteC6Infusion],
  actionEffects: [
    ...lynetteConstellationProjection.actionEffects,
    ...[1, 2, 3, 4].map((count) => ({
      activation: "automatic" as const,
      condition: { kind: "team_unique_element_count" as const, minimum: count },
      id: `lynette.passive.sophisticated_synergy.unique_element_${count}.attack_percent`,
      label: `固有天赋 · 巧施协同（Q已准备，第${count}种元素${count === 1 ? "提供8%" : "再提供4%"}全队攻击）`,
      source: { characterId: "Lynette", kind: "character" as const, minimumSourceAscension: 1 },
      target: "attackPercent" as const, value: { kind: "fixed" as const, value: count === 1 ? 0.08 : 0.04 },
      lifecycle: { kind: "conditional" as const, preparation: "qualified" as const, retention: "retain_on_exit" as const,
        trigger: { event: "burst_cast" as const, sourceFieldPresence: "on_field" as const },
        explanation: "默认Q后全队攻击增益已准备；后台受益，不模拟十秒内的循环" }
    }))
  ],
  characterId: "Lynette",
  metrics: [
    {
      actionId: "lynette.skill.enigmatic_feint.enigma_thrust",
      characterId: "Lynette",
      id: "lynette.skill.enigmatic_feint.enigma_thrust",
      kind: "damage",
      label: "谜影障身法 / 谜影突刺（无反应）",
      sourceActionId: "lynette.skill.enigmatic_feint.enigma_thrust",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One Enigma Thrust remains the selected no-reaction Anemo metric. A1 defaults Q to prepared and grants the whole party 8/12/16/20% ATK for 1/2/3/4 distinct elements. C6 defaults the six-second E window to prepared: only Lynette gains 20% Anemo DMG, and her own foreground normal attack can receive Anemo infusion. C3/C5 talent levels and C4 skill charges remain cumulative. The verified first normal hit and Q initial hit are not new selected metrics. Competing infusion priority, converted-shot metrics, A4 post-conversion timing and rotation remain outside this slice.",
  label: lynetteDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: lynetteConstellationProjection.talentLevelConstellationBonuses
}
