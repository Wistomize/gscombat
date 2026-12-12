import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kiraraConstellationProjection, kiraraConstellations } from "./constellations.js"
import { kiraraDefinition } from "./definition.js"

export const kiraraCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("kirara", 9),
    { id: "kirara.kit.retained-shield", label: "安全运输护盾保护当前场上角色", kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(kiraraDefinition),
    declareHitCapability("kirara.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
  ],
  actions: [
    {
      characterId: "Kirara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "meow-teorite-kick-tail-swipe-damage",
          id: "meow-teorite-kick-tail-swipe-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.04, talentLevel: 1 },
            { expectedCoefficient: 1.872, talentLevel: 10 }
          ]
        }
      ],
      element: kiraraDefinition.element,
      evaluator: "declared_direct",
      id: "kirara.skill.meow_teorite_kick.tail_swipe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "meow-teorite-kick-tail-swipe-damage",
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
      characterId: "Kirara",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "secret-art-surprise-dispatch-initial-hit-damage",
          id: "secret-art-surprise-dispatch-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 5.7024, talentLevel: 1 },
            { expectedCoefficient: 10.26432, talentLevel: 10 }
          ]
        }
      ],
      element: kiraraDefinition.element,
      evaluator: "declared_direct",
      id: "kirara.burst.secret_art_surprise_dispatch.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "secret-art-surprise-dispatch-initial-hit-damage",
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
      characterId: "Kirara",
      element: kiraraDefinition.element,
      id: "kirara.skill.meow_teorite_kick.curio_shield",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "curio-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "curio-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: kiraraConstellationProjection.actionEffects,
  characterId: "Kirara",
  constellations: kiraraConstellations,
  metrics: [
    {
      characterId: "Kirara",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "curio-shield-flat-absorption",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 962.2313, talentLevel: 1 },
          { expectedValue: 2117.0693, talentLevel: 10 }
        ]
      },
      id: "kirara.skill.meow_teorite_kick.curio_shield.initial_absorption",
      kind: "scalar",
      label: "呜喵町飞足 / 安全运输护盾初始吸收量（非草元素伤害）",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "curio-shield-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.1, talentLevel: 1 },
          { expectedValue: 0.18, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "hp",
      sourceShieldCapabilityId: "kirara.kit.retained-shield",
      semantic: "shield",
      sourceActionId: "kirara.skill.meow_teorite_kick.curio_shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    }
  ],
  detail:
    "The selected metric is one initial Shield of Safe Transport's non-Dendro absorption: max HP × skill[1] + skill[2], then recipient Shield Strength. C3/C5 cumulatively add three Skill/Burst levels. C6 defaults to the approved prepared Skill/Burst window and automatically grants 12% damage bonus for all seven elements to on/off-field party members, including Kirara; Physical is excluded. Tail Swipe and Burst initial-hit actions remain lower-level declarations, not selected damage metrics. C1's extra cardamoms, C2's separate co-op shield and C4's coordinated damage are explicitly out of scope and never inflate initial absorption. Stacked shields, the 250% Dendro absorption branch, passive HP-based damage, collisions and rotation timing remain unmodeled.",
  label: kiraraDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kiraraConstellationProjection.talentLevelConstellationBonuses
}
