import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { jeanConstellations } from "./constellations.js"
import { jeanDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(jeanConstellations)

export const jeanCombatCoverage: CharacterCombatCoverage = {
  constellations: jeanConstellations,
  capabilities: [
    { id: "jean.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "jean.kit.healing", label: "元素爆发初段治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("jean", 3),
    ...declareWeaponHitCapabilities(jeanDefinition),
    declareHitCapability("jean.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Jean",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dandelion-breeze-initial-hit-damage",
          id: "dandelion-breeze-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 4.248, talentLevel: 1 },
            { expectedCoefficient: 7.6464, talentLevel: 10 }
          ]
        }
      ],
      element: jeanDefinition.element,
      evaluator: "declared_direct",
      id: "jean.burst.dandelion_breeze.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dandelion-breeze-initial-hit-damage",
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
      characterId: "Jean",
      element: jeanDefinition.element,
      id: "jean.burst.dandelion_breeze.party_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dandelion-breeze-party-healing-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "dandelion-breeze-party-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Jean",
      element: jeanDefinition.element,
      id: "jean.burst.dandelion_breeze.field_heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dandelion-breeze-field-heal-attack-ratio",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "dandelion-breeze-field-heal-flat",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Jean",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "gale-blade-press-damage",
          id: "gale-blade-press",
          snapshotChecks: [
            { expectedCoefficient: 2.92, talentLevel: 1 },
            { expectedCoefficient: 5.256, talentLevel: 10 }
          ]
        }
      ],
      element: jeanDefinition.element,
      evaluator: "declared_direct",
      id: "jean.skill.gale_blade.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "gale-blade-press-damage",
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
      characterId: "Jean",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.48332, talentLevel: 1 },
            { expectedCoefficient: 0.9554, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "jean.normal.auto.first_hit",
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
    }
  ],
  actionEffects: [...constellationExecution.actionEffects],
  characterId: "Jean",
  metrics: [
    {
      characterId: "Jean",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "dandelion-breeze-party-healing-flat",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1540.3248, talentLevel: 1 },
          { expectedValue: 3388.9717, talentLevel: 10 }
        ]
      },
      id: "jean.burst.dandelion_breeze.party_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "蒲公英之风 / 施放全队单名成员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "dandelion-breeze-party-healing-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 2.512, talentLevel: 1 },
          { expectedValue: 4.5216, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      scalingStat: "attack",
      sourceActionId: "jean.burst.dandelion_breeze.party_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Jean",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "dandelion-breeze-field-heal-flat",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 154.03249, talentLevel: 1 },
          { expectedValue: 338.89716, talentLevel: 10 }
        ]
      },
      id: "jean.burst.dandelion_breeze.field_heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "蒲公英之风 / 蒲公英领域单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "dandelion-breeze-field-heal-attack-ratio",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.2512, talentLevel: 1 },
          { expectedValue: 0.45216, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受治疗角色位于蒲公英领域内" }],
      scalingStat: "attack",
      sourceActionId: "jean.burst.dandelion_breeze.field_heal_tick",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  detail:
    "Dandelion Breeze's initial hit, one initial Gale Blade press hit, and one uninfused normal first hit remain verified lower-level baseline actions, but none is selected as Jean's support output. The selected cast-healing metric applies separately to each party member with no range or current-HP requirement: Jean's final Attack × burst[2] + burst[3], then multiplied by (1 + Jean's Healing Bonus + the selected recipient's Incoming Healing Bonus); burst[2] is 2.512 at Talent Level 1 and 4.5216 at Level 10, while burst[3] is 1540.3248 and 3388.9717. The selected field metric is one healing tick for a recipient inside Dandelion Field: Jean's final Attack × burst[4] + burst[5], then the same healing modifiers; burst[4] is 0.2512 and 0.45216, while burst[5] is 154.03249 and 338.89716. Applicable equipment and party effects enter these source stats and recipient modifiers through the shared evaluators; they are not excluded from healing. C3 adds three Burst levels to both metrics, and C5 adds three Skill levels to the maintained Gale Blade press action. C4's Anemo resistance reduction is an explicit current-action snapshot for an Anemo action while the Dandelion Field exists; it does not infer Burst casting, field creation, duration, or timing. C1's long-hold damage bonus is not applied to the maintained press action. C2's Attack Speed and Movement Speed require particle and timing simulation, while C6's Dandelion Field incoming-damage reduction is mitigation; none is converted into damage or healing. The metrics emit no damage or reaction event and exclude party-size aggregation, field duration and tick count, entry-and-exit damage, self-cleansing, normal-attack healing, passive energy restoration, and external infusions. These exclusions do not disable applicable cumulative constellations or shared stat effects.",
  label: jeanDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: [...constellationExecution.talentLevelConstellationBonuses]
}
