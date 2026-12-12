import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { monaConstellations } from "./constellations.js"
import { monaDefinition } from "./definition.js"
import { monaC1BackgroundTriggerOptionId } from "./effects.js"

const constellationExecution = projectCombatConstellations(monaConstellations)

export const monaCombatCoverage: CharacterCombatCoverage = {
  constellations: monaConstellations,
  capabilities: [
    { id: "mona.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("mona", 2),
    ...declareWeaponHitCapabilities(monaDefinition),
    declareHitCapability("mona.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
    { ...declareHitCapability("mona.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["hydro"], true, "any"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Mona",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.376, talentLevel: 1 },
            { expectedCoefficient: 0.6768, talentLevel: 10 }
          ]
        }
      ],
      element: monaDefinition.element,
      evaluator: "declared_direct",
      id: "mona.normal.auto.first_hit",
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
      characterId: "Mona",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "mirror-reflection-of-doom-continuous-damage",
          id: "phantom-continuous-damage-tick",
          snapshotChecks: [
            { expectedCoefficient: 0.32, talentLevel: 1 },
            { expectedCoefficient: 0.576, talentLevel: 10 }
          ]
        }
      ],
      element: monaDefinition.element,
      evaluator: "declared_direct",
      id: "mona.skill.mirror_reflection_of_doom.phantom.tick",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "mirror-reflection-of-doom-continuous-damage",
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
      characterId: "Mona",
      element: monaDefinition.element,
      id: "mona.burst.stellaris_phantasm.omen",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "omen-damage-bonus",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      attackKind: "charged",
      characterId: "Mona",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-damage",
          id: "c6-rhetorics-of-calamitas-charged-attack",
          snapshotChecks: [
            { expectedCoefficient: 1.4972, talentLevel: 1 },
            { expectedCoefficient: 2.69496, talentLevel: 10 }
          ]
        }
      ],
      element: monaDefinition.element,
      evaluator: "declared_direct",
      id: "mona.normal.charged_attack.c6_illusory_torrent_movement",
      intrinsicEffects: [
        {
          fixedValue: 0.6,
          kind: "flat",
          label: "厄运的修辞 · C6 虚实流动或前台附近存在星异目标的积层",
          scenarioParameterMultiplier: {
            base: 0,
            parameterId: "c6-illusory-torrent-movement-seconds",
            perParameterValue: 1
          },
          target: "damageBonus"
        }
      ],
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
          allowedValues: [0, 1, 2, 3],
          defaultValue: 0,
          id: "c6-illusory-torrent-movement-seconds",
          label: "C6 厄运的修辞：前台虚实流动或附近星异目标积层（每层重击伤害提高60%）",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 3, maximumValue: 3, minimumSourceConstellation: 6, minimumValue: 0 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "mona.locked_passive.true_origin_of_astral_steps.three_mercurial_radiance_stacks.vaporize_bonus",
      label: "魔女的前夜礼·天步真原 · 3层水星天的辉光蒸发伤害提升",
      source: { characterId: "Mona", kind: "character" },
      target: "amplifyingReactionBonus",
      targetFilter: {
        amplifyingReactionKinds: ["vaporize_forward", "vaporize_reverse"],
        recipientSourceRelation: "not_source"
      },
      value: { kind: "fixed", value: 0.15 }
    },
    {
      activation: "maximum_reachable",
      id: "mona.burst.stellaris_phantasm.omen.damage_bonus",
      label: "星命定轨 · 星异伤害加成",
      source: { characterId: "Mona", kind: "character" },
      target: "damageBonus",
      value: {
        kind: "talent_parameter",
        parameter: {
          groupId: "burst",
          id: "omen-damage-bonus",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "burst"
        }
      }
    },
    {
      activation: "automatic",
      id: "mona.passive.waterborne_destiny.energy_recharge_to_hydro_damage_bonus",
      label: "托付于命运吧 · 元素充能效率的20%转化为水元素伤害加成",
      source: { characterId: "Mona", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { elements: ["hydro"], recipientSourceRelation: "source" },
      value: {
        kind: "source_stat",
        multiplier: { kind: "fixed", value: 0.2 },
        sourceStat: "energyRecharge"
      }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Mona",
  scenarioEffectOptions: [{ id: monaC1BackgroundTriggerOptionId, label: "由后台角色触发", minimumSourceConstellation: 1 }],
  metrics: [
    {
      characterId: "Mona",
      id: "mona.burst.stellaris_phantasm.omen.damage_bonus",
      kind: "scalar",
      label: "星命定轨 / 星异伤害加成",
      ratioParameter: {
        reference: {
          groupId: "burst",
          id: "omen-damage-bonus",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.42, talentLevel: 1 },
          { expectedValue: 0.6, talentLevel: 10 }
        ]
      },
      recipientRequirements: [],
      semantic: "damage_bonus",
      sourceActionId: "mona.burst.stellaris_phantasm.omen",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    },
    {
      actionId: "mona.normal.charged_attack.c6_illusory_torrent_movement",
      characterId: "Mona",
      id: "mona.normal.charged_attack.c6_illusory_torrent_movement",
      kind: "damage",
      label: "厄运的修辞 / 单次重击（C6 可选0–3层、无反应）",
      sourceActionId: "mona.normal.charged_attack.c6_illusory_torrent_movement",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Omen remains the support metric. C1 derives the five supported Hydro-reaction bonuses from the prepared Omen target: 15% normally or 24% with the explicit historical off-field-trigger option, never inferred from current presence. C2 prepares 80 party EM after a Charged hit, retained off-field. The original C4 Omen toggle grants 15% CRIT Rate and additionally 15% CRIT DMG to Hexerei recipients. C6 retains zero-to-three prepared stacks, locked to zero below C6; Omen-target Charged hits add one more copy of talent coefficient times Mona's final ATK, doubling only that base rather than external additive terms. True Origin of Astral Steps and A4 retain their separate existing effects. Omen duration, independent automatic Charged hits, Bubble rupture, and full rotations are not inferred.",
  label: monaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
