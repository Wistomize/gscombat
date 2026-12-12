import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { sayuConstellations } from "./constellations.js"
import { sayuDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(sayuConstellations)

export const sayuCombatCoverage: CharacterCombatCoverage = {
  constellations: sayuConstellations,
  capabilities: [
    { id: "sayu.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "sayu.kit.healing", label: "元素爆发初段治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("sayu", 6),
    ...declareWeaponHitCapabilities(sayuDefinition),
    declareHitCapability("sayu.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
    { ...declareHitCapability("sayu.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["anemo"], true, "on_field"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Sayu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.7224, talentLevel: 1 },
            { expectedCoefficient: 1.428, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "sayu.normal.auto.first_hit",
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
      characterId: "Sayu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yoohoo-art-fuuin-dash-press-kick-damage",
          id: "yoohoo-art-fuuin-dash-press-kick",
          snapshotChecks: [
            { expectedCoefficient: 1.584, talentLevel: 1 },
            { expectedCoefficient: 2.8512, talentLevel: 10 }
          ]
        }
      ],
      element: sayuDefinition.element,
      evaluator: "declared_direct",
      id: "sayu.skill.yoohoo_art_fuuin_dash.press_kick",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "yoohoo-art-fuuin-dash-press-kick-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Sayu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "yoohoo-art-mujina-flurry-activation-hit-damage",
          id: "yoohoo-art-mujina-flurry-activation-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.168, talentLevel: 1 },
            { expectedCoefficient: 2.1024, talentLevel: 10 }
          ]
        }
      ],
      element: sayuDefinition.element,
      evaluator: "declared_direct",
      id: "sayu.burst.yoohoo_art_mujina_flurry.activation_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "yoohoo-art-mujina-flurry-activation-hit-damage",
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
      characterId: "Sayu",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "muji-muji-daruma-attack-damage",
          id: "muji-muji-daruma-attack",
          snapshotChecks: [
            { expectedCoefficient: 0.52, talentLevel: 1 },
            { expectedCoefficient: 0.936, talentLevel: 10 }
          ]
        }
      ],
      element: sayuDefinition.element,
      evaluator: "declared_direct",
      id: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "muji-muji-daruma-attack-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Sayu",
      element: sayuDefinition.element,
      id: "sayu.burst.yoohoo_art_mujina_flurry.cast_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "yoohoo-art-mujina-flurry-cast-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "yoohoo-art-mujina-flurry-cast-healing-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Sayu",
      element: sayuDefinition.element,
      id: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "muji-muji-daruma-healing-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "muji-muji-daruma-healing-attack-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  characterId: "Sayu",
  metrics: [
    {
      actionId: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.attack",
      characterId: "Sayu",
      id: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.attack",
      kind: "damage",
      label: "呜呼流·影貉缭乱 / 不倒貉貉单次攻击",
      sourceActionId: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.attack",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "Sayu",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "yoohoo-art-mujina-flurry-cast-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 577.3388, talentLevel: 1 },
          { expectedValue: 1270.2417, talentLevel: 10 }
        ]
      },
      id: "sayu.burst.yoohoo_art_mujina_flurry.cast_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "呜呼流·影貉缭乱 / 施放单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "yoohoo-art-mujina-flurry-cast-healing-attack-ratio",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.9216, talentLevel: 1 },
          { expectedValue: 1.65888, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为施放时的附近队伍成员" }
      ],
      scalingStat: "attack",
      sourceActionId: "sayu.burst.yoohoo_art_mujina_flurry.cast_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Sayu",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "muji-muji-daruma-healing-flat",
          parameterIndex: 4,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 500.3603, talentLevel: 1 },
          { expectedValue: 1100.8761, talentLevel: 10 }
        ]
      },
      id: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick",
      additionalScalingTerms: [{
        label: "呼呼大睡时间 · C6 不倒貉貉额外治疗（每点精通3点，最高6000）",
        maximumValue: 6000,
        minimumSourceConstellation: 6,
        ratio: 3,
        scalingStat: "elementalMastery"
      }],
      includeHealingBonus: true,
      kind: "healing",
      label: "呜呼流·影貉缭乱 / 不倒貉貉单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "muji-muji-daruma-healing-attack-ratio",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.79872, talentLevel: 1 },
          { expectedValue: 1.437696, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        {
          kind: "recipient_in_source_area",
          label: "受治疗角色为不倒貉貉范围内的当前场上角色"
        },
        {
          comparison: "at_most",
          kind: "recipient_hp_fraction",
          label: "C0 时当前场上角色生命值不高于 70%",
          threshold: 0.7,
          waivedAtSourceConstellation: 1
        }
      ],
      scalingStat: "attack",
      sourceActionId: "sayu.burst.yoohoo_art_mujina_flurry.muji_muji_daruma.heal_tick",
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  actionEffects: [...constellationExecution.actionEffects],
  detail:
    "Sayu's selected outputs use the pinned talent tables. C2 adds 3.3% only to the Damage Bonus pool of the selected press Fuufuu Whirlwind Kick; it does not change the Skill multiplier, healing, or infer hold duration. One Muji-Muji Daruma attack is Attack × burst[3]; at C6 the same base-damage hit adds min(0.002 × Sayu's final Elemental Mastery, 4) × Attack, rather than a damage-bonus multiplier or a separate hit. Burst cast healing is Attack × burst[2] plus burst[1], and one Daruma healing tick is Attack × burst[5] plus burst[4]. C6 also adds min(3 × Elemental Mastery, 6000) to that tick before source Healing Bonus and recipient Incoming Healing Bonus. At C0 the active recipient must have at most 70% HP, while C1 removes that healing gate. Rolling and infused damage, hold stacks, repeated Daruma ticks, full rotations and external timing are not inferred.",
  label: sayuDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: [...constellationExecution.talentLevelConstellationBonuses]
}
