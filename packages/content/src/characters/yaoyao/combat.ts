import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { yaoyaoConstellationProjection, yaoyaoConstellations } from "./constellations.js"
import { yaoyaoDefinition } from "./definition.js"

export const yaoyaoCombatCoverage: CharacterCombatCoverage = {
  constellations: yaoyaoConstellations,
  capabilities: [
    { id: "yaoyao.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "yaoyao.kit.healing", label: "元素战技月桂治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("yaoyao", 5),
    ...declareWeaponHitCapabilities(yaoyaoDefinition),
    declareHitCapability("yaoyao.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
    { ...declareHitCapability("yaoyao.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["dendro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Yaoyao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.510014, talentLevel: 1 },
            { expectedCoefficient: 1.008168, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "yaoyao.normal.auto.first_hit",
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
      characterId: "Yaoyao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "raphanus-sky-cluster-white-jade-radish-damage",
          id: "white-jade-radish-explosion",
          snapshotChecks: [
            { expectedCoefficient: 0.2992, talentLevel: 1 },
            { expectedCoefficient: 0.53856, talentLevel: 10 }
          ]
        }
      ],
      element: yaoyaoDefinition.element,
      evaluator: "declared_direct",
      id: "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "raphanus-sky-cluster-white-jade-radish-damage",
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
      characterId: "Yaoyao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "moonjade-descent-initial-aoe-damage",
          id: "moonjade-descent-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 1.1456, talentLevel: 1 },
            { expectedCoefficient: 2.06208, talentLevel: 10 }
          ]
        }
      ],
      element: yaoyaoDefinition.element,
      evaluator: "declared_direct",
      id: "yaoyao.burst.moonjade_descent.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "moonjade-descent-initial-aoe-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: yaoyaoConstellationProjection.actionEffects,
  characterId: "Yaoyao",
  metrics: [
    {
      characterId: "Yaoyao",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "raphanus-sky-cluster-white-jade-radish-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 165.07991, talentLevel: 1 },
          { expectedValue: 363.20334, talentLevel: 10 }
        ]
      },
      id: "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "云台团团降芦菔 / 月桂·抛掷型白玉萝卜单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "raphanus-sky-cluster-white-jade-radish-healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.017143, talentLevel: 1 },
          { expectedValue: 0.030857, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受治疗角色位于白玉萝卜炸裂范围内" }],
      scalingStat: "hp",
      sourceActionId: "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion",
      sourceHealingCapabilityId: "yaoyao.kit.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Yaoyao",
      id: "yaoyao.constellation.6.bountiful.mega_radish.active_character.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "慈惠仁心 / C6 超厉害萝卜当前场上角色治疗量",
      minimumSourceConstellation: 6,
      ratio: 0.075,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为超厉害萝卜炸裂范围内的当前场上角色" }
      ],
      scalingStat: "hp",
      sourceActionId: "yaoyao.skill.raphanus_sky_cluster.white_jade_radish.explosion",
      sourceHealingCapabilityId: "yaoyao.kit.healing",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "One first normal-attack hit, one White Jade Radish explosion, and Moonjade Descent's initial AoE are verified as attack-scaling hits. The selected support metric is one Raphanus Sky Cluster Yuegui Throwing Mode White Jade Radish heal, calculated as max HP × skill[1] plus skill[2], then source and recipient healing modifiers, for a selected recipient within the explosion area. C1 can be selected after the user confirms the on-field recipient is inside a White Jade Radish explosion; that current character gains 15% Dendro damage bonus. C3 raises Skill by three levels. From C4, a normal prepared state after Yaoyao casts Skill or Burst grants herself min(final max HP × 0.3%, 120) Elemental Mastery for eight seconds and retains it after leaving the field. C5 raises Burst by three levels. At C6, the explicit current-throw snapshot adds the distinct 75% Attack Dendro Mega Radish damage event to a White Jade Radish explosion, and its separate healing metric calculates 7.5% of Yaoyao's max HP before healing modifiers; neither infers the prior two throws or multiplies the event by the per-Yuegui maximum of two. Yuegui's nearby-HP branch only changes target selection. Starscatter's movement throws, In Others' Shoes' separate healing, energy recovery, duration totals, reactions, external infusions, character states and multi-target count remain outside these metrics.",
  label: yaoyaoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: yaoyaoConstellationProjection.talentLevelConstellationBonuses
}
