import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { lisaDefinition } from "./definition.js"
import { lisaConstellationProjection, lisaConstellations } from "./constellations.js"

export const lisaCombatCoverage: CharacterCombatCoverage = {
  constellations: lisaConstellations,
  capabilities: [
    { id: "lisa.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("lisa", 6),
    ...declareWeaponHitCapabilities(lisaDefinition),
    declareHitCapability("lisa.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Lisa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "violet-arc-point-press-damage",
          id: "violet-arc-point-press",
          snapshotChecks: [
            { expectedCoefficient: 0.8, talentLevel: 1 },
            { expectedCoefficient: 1.44, talentLevel: 10 }
          ]
        }
      ],
      element: lisaDefinition.element,
      evaluator: "declared_direct",
      id: "lisa.skill.violet_arc.point_press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "violet-arc-point-press-damage",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Lisa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "violet-arc-held-three-conductive-stacks-damage",
          id: "violet-arc-held-three-conductive-stacks",
          snapshotChecks: [
            { expectedCoefficient: 4.872, talentLevel: 1 },
            { expectedCoefficient: 8.7696, talentLevel: 10 }
          ]
        }
      ],
      element: lisaDefinition.element,
      evaluator: "declared_direct",
      id: "lisa.skill.violet_arc.held_three_conductive_stacks",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "violet-arc-held-three-conductive-stacks-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    ...lisaConstellationProjection.actionEffects,
    {
      activation: "automatic", id: "lisa.passive.static_electricity.enemy_defense_reduction",
      label: "静电场力 · A4 蔷薇的雷光已命中，敌人防御力降低15%",
      source: { characterId: "Lisa", kind: "character", minimumSourceAscension: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认Q命中后的10秒减防已准备；敌方减益允许前后台伤害使用。" },
      target: "enemyDefenseReduction", value: { kind: "fixed", value: 0.15 }
    }
  ],
  characterId: "Lisa",
  metrics: [
    {
      actionId: "lisa.skill.violet_arc.held_three_conductive_stacks",
      characterId: "Lisa",
      id: "lisa.skill.violet_arc.held_three_conductive_stacks",
      kind: "damage",
      label: "苍雷 / 长按三层引雷伤害（无反应）",
      sourceActionId: "lisa.skill.violet_arc.held_three_conductive_stacks",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Maintains one no-reaction Violet Arc held hit with exactly three Conductive stacks, using skill[3] (487.2% at level 1, 876.96% at level 10) and cumulative C5 skill levels. C2 supplies 25% personal defense only during the held action; C6 prepares the same three stacks rather than multiplying them again. A4's prepared burst hit reduces enemy defense by 15% for all applicable foreground/background damage. The lower-level tap action uses skill[5] (80%/144%). Energy, interruption resistance, multiple-target lightning counts and rotation history are not single-hit damage multipliers; the six ranks record these boundaries.",
  label: lisaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: lisaConstellationProjection.talentLevelConstellationBonuses
}
