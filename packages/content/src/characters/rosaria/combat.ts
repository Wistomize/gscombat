import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { rosariaDefinition } from "./definition.js"
import { rosariaConstellations, rosariaConstellationProjection } from "./constellations.js"
import { rosariaBackstrikeEffect, rosariaPassiveEffects } from "./effects.js"

export const rosariaCombatCoverage: CharacterCombatCoverage = {
  constellations: rosariaConstellations,
  // Source preparation remains selectable when another character receives A4; it never buffs that recipient directly.
  scenarioEffectOptions: [{ id: rosariaBackstrikeEffect.id, label: rosariaBackstrikeEffect.label }],
  capabilities: [
    { id: "rosaria.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("rosaria", 2),
    ...declareWeaponHitCapabilities(rosariaDefinition),
    declareHitCapability("rosaria.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      attackKind: "normal",
      characterId: "Rosaria",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.5246, talentLevel: 1 },
            { expectedCoefficient: 1.037, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "rosaria.normal.auto.first_hit",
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
      characterId: "Rosaria",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ravaging-confession-damage",
          id: "ravaging-confession",
          snapshotChecks: [
            { expectedCoefficient: 0.584, talentLevel: 1 },
            { expectedCoefficient: 1.0512, talentLevel: 10 }
          ]
        }
      ],
      element: rosariaDefinition.element,
      evaluator: "declared_direct",
      id: "rosaria.skill.ravaging_confession",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "ravaging-confession-damage",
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
      characterId: "Rosaria",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "rites-of-termination-first-hit-damage",
          id: "rites-of-termination-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.04, talentLevel: 1 },
            { expectedCoefficient: 1.872, talentLevel: 10 }
          ]
        }
      ],
      element: rosariaDefinition.element,
      evaluator: "declared_direct",
      id: "rosaria.burst.rites_of_termination.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "rites-of-termination-first-hit-damage",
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
      characterId: "Rosaria",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "ravaging-confession-second-hit-damage",
          id: "ravaging-confession-second-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.36, talentLevel: 1 },
            { expectedCoefficient: 2.448, talentLevel: 10 }
          ]
        }
      ],
      element: rosariaDefinition.element,
      evaluator: "declared_direct",
      id: "rosaria.skill.ravaging_confession.second_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "ravaging-confession-second-hit-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [...rosariaPassiveEffects, ...rosariaConstellationProjection.actionEffects],
  characterId: "Rosaria",
  metrics: [
    {
      actionId: "rosaria.skill.ravaging_confession.second_hit",
      characterId: "Rosaria",
      id: "rosaria.skill.ravaging_confession.second_hit",
      kind: "damage",
      label: "噬罪的告解 / 第二段伤害（无反应）",
      sourceActionId: "rosaria.skill.ravaging_confession.second_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected core metric remains Ravaging Confession's second Cryo hit, separate from its first hit. C3/C5 talent levels accumulate once. A1 backstrike is optional and defaults off; A4 assumes the burst is prepared and shares 15% of panel critical rate, capped at 15 percentage points, excluding hit-only critical bonuses and self sharing. C1 normal damage assumes its post-critical window is prepared and never buffs E/Q. C6 Physical resistance reduction retains its existing selected state and persists off field. Burst duration, attack speed and energy are not converted into single-hit damage or a rotation total.",
  label: rosariaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: rosariaConstellationProjection.talentLevelConstellationBonuses
}
