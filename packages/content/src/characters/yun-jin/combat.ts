import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage, CombatActionStatEffect } from "../../combat/types.js"

import { yunJinConstellations } from "./constellations.js"
import { yunJinDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(yunJinConstellations)
const flagEffectId = "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase"
const flagHitQuota = { count: 30, groupId: "yun_jin.flying_cloud_flag_formation" }
// Incremental tiers reuse the shared distinct-element condition; totals match YunJin/passive2[0..3].
const breakingConventionsEffects: readonly CombatActionStatEffect[] = [0.025, 0.025, 0.025, 0.04].map((increment, index) => ({
  activation: "maximum_reachable",
  condition: { kind: "team_unique_element_count", minimum: index + 1 },
  id: `yun_jin.passive.breaking_conventions.unique_element_${index + 1}.base_damage_increase`,
  label: `莫从恒蹊 · 第${index + 1}种队伍元素（额外${increment * 100}%防御力的普攻基础加值）`,
  hitQuota: flagHitQuota,
  source: { characterId: "YunJin", kind: "character", minimumSourceAscension: 4 },
  target: "baseDamageFlat",
  targetFilter: { attackKinds: ["normal"] },
  value: { kind: "source_final_defense", multiplier: { kind: "fixed", value: increment } }
}))

export const yunJinCombatCoverage: CharacterCombatCoverage = {
  constellations: yunJinConstellations,
  capabilities: [
    { id: "yun-jin.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("yun-jin", 5),
    ...constellationExecution.capabilities,
    ...declareWeaponHitCapabilities(yunJinDefinition),
    declareHitCapability("yun-jin.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["geo"]),
  ],
  actions: [
    {
      characterId: "YunJin",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "cliffbreakers-banner-initial-hit-damage",
          id: "cliffbreakers-banner-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 2.44, talentLevel: 1 },
            { expectedCoefficient: 4.392, talentLevel: 10 }
          ]
        }
      ],
      element: yunJinDefinition.element,
      evaluator: "declared_direct",
      id: "yun_jin.burst.cliffbreakers_banner.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "cliffbreakers-banner-initial-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "YunJin",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "opening-flourish-press-damage",
          id: "opening-flourish-press",
          snapshotChecks: [
            { expectedCoefficient: 1.4912, talentLevel: 1 },
            { expectedCoefficient: 2.68416, talentLevel: 10 }
          ]
        }
      ],
      element: yunJinDefinition.element,
      evaluator: "declared_direct",
      id: "yun_jin.skill.opening_flourish.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "opening-flourish-press-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "defense",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "YunJin",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.40506, talentLevel: 1 },
            { expectedCoefficient: 0.8007, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "yun_jin.normal.auto.first_hit",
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
      characterId: "YunJin",
      element: yunJinDefinition.element,
      id: "yun_jin.burst.flying_cloud_flag_formation",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "normal-attack-flat-damage-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      id: flagEffectId,
      label: "飞云旗阵 · 普通攻击基础伤害提升",
      hitQuota: flagHitQuota,
      source: { characterId: "YunJin", kind: "character" },
      target: "baseDamageFlat",
      targetFilter: { attackKinds: ["normal"] },
      value: {
        kind: "source_final_defense",
        multiplier: {
          kind: "talent_parameter",
          parameter: {
            groupId: "burst",
            id: "normal-attack-flat-damage-ratio",
            parameterIndex: 1,
            source: "talent",
            talentSlot: "burst"
          }
        }
      }
    },
    ...breakingConventionsEffects,
    ...constellationExecution.actionEffects
  ],
  characterId: "YunJin",
  metrics: [
    {
      characterId: "YunJin",
      id: "yun_jin.burst.flying_cloud_flag_formation.base_damage_increase",
      kind: "scalar",
      label: "飞云旗阵 / 单次普通攻击基础增伤值",
      ratio: 0,
      postCapActionEffectIds: [flagEffectId, ...breakingConventionsEffects.map(effect => effect.id)],
      recipientRequirements: [],
      scalingStat: "defense",
      semantic: "normal_attack_flat_damage_bonus",
      sourceActionId: "yun_jin.burst.flying_cloud_flag_formation",
      status: "verified",
      target: "friendly_recipient",
      unit: "damage"
    },
    {
      characterId: "YunJin",
      id: "yun_jin.constellation.6.decorous_harmony.flying_cloud_flag_formation.normal_attack_speed_bonus",
      kind: "scalar",
      minimumSourceConstellation: 6,
      label: "庄谐并举 / 飞云旗阵普通攻击速度提升",
      ratio: 0,
      ratioConstellationBonuses: [{ minimumConstellation: 6, value: 0.12 }],
      recipientRequirements: [],
      semantic: "attack_speed_bonus",
      sourceActionId: "yun_jin.burst.flying_cloud_flag_formation",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "One uninfused normal first hit is verified as baseline Physical damage. Flying Cloud Flag Formation reports one Normal Attack's source-DEF-scaled base-damage increase and inherits C3 Burst levels. Its support scalar references the same Q and A4 effects as damage: A4 adds 2.5/5/7.5/11.5% source final DEF for 1/2/3/4 distinct configured party elements, only after ascension four. Q and A4 share one recipient-local pool of 30 flag charges; each eligible Normal Attack hit consumes one charge within this single-target action, without removing later hits. C2 remains an explicit post-Burst snapshot that grants 15% Normal Attack Damage Bonus. At C4+, a party containing any Pyro, Hydro, Electro or Cryo teammate automatically prepares the reviewed Crystallize or Lunar-Crystallize state: Yun Jin gains 20% Defense for 12 seconds, retains it after leaving the field, and the higher source Defense flows into her own Skill/Burst damage and Flying Cloud Flag Formation. Pure Geo, Anemo and Dendro teams do not prepare it. C6 separately exposes 12% Normal Attack Speed as a support scalar, never as a damage multiplier or rotation estimate.",
  label: yunJinDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
