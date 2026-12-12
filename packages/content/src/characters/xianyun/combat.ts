import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { xianyunConstellationProjection, xianyunConstellations } from "./constellations.js"
import { xianyunDefinition } from "./definition.js"

export const xianyunCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "xianyun.kit.healing", label: "元素爆发治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("xianyun", 4),
    ...xianyunConstellationProjection.capabilities,
    { id: "xianyun.kit.plunge-access", label: "竹星协助当前前台提高跳跃能力", kind: "plunge_access", recipient: "on_field", sourceFieldPresence: "any", sustained: true },
    ...declareWeaponHitCapabilities(xianyunDefinition),
    declareHitCapability("xianyun.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Xianyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.403024, talentLevel: 1 },
            { expectedCoefficient: 0.725443, talentLevel: 10 }
          ]
        }
      ],
      element: xianyunDefinition.element,
      evaluator: "declared_direct",
      id: "xianyun.normal.auto.first_hit",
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
      characterId: "Xianyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "white-clouds-at-dawn-skill-damage",
          id: "white-clouds-at-dawn-first-skyladder",
          snapshotChecks: [
            { expectedCoefficient: 0.248, talentLevel: 1 },
            { expectedCoefficient: 0.4464, talentLevel: 10 }
          ]
        }
      ],
      element: xianyunDefinition.element,
      evaluator: "declared_direct",
      id: "xianyun.skill.white_clouds_at_dawn.first_skyladder",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "white-clouds-at-dawn-skill-damage",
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
      attackKind: "plunge",
      plungeImpactDamagePartIds: ["third-skyladder-driftcloud-wave"],
      characterId: "Xianyun",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "white-clouds-at-dawn-third-skyladder-driftcloud-wave-damage",
          id: "third-skyladder-driftcloud-wave",
          snapshotChecks: [
            { expectedCoefficient: 3.376, talentLevel: 1 },
            { expectedCoefficient: 6.0768, talentLevel: 10 }
          ]
        }
      ],
      element: xianyunDefinition.element,
      evaluator: "declared_direct",
      id: "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "white-clouds-at-dawn-third-skyladder-driftcloud-wave-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Xianyun",
      element: xianyunDefinition.element,
      id: "xianyun.burst.stars_gather_at_dusk.instant_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "stars-gather-at-dusk-instant-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "stars-gather-at-dusk-instant-healing-attack-ratio",
          parameterIndex: 3,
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
      exclusivity: { group: "xianyun-consider-the-adeptus-plunge-base-damage", variant: "base" },
      id: "xianyun.passive.consider_the_adeptus_in_her_realm.plunge_base_damage",
      label: "细想应是洞中仙 · 下落攻击坠地冲击基础伤害提升",
      requiresRecipientOnField: true,
      source: { characterId: "Xianyun", kind: "character", minimumSourceAscension: 4 },
      target: "baseDamageFlat",
      targetFilter: { attackKinds: ["plunge"], plungeImpactOnly: true },
      value: {
        kind: "source_final_attack",
        maximumValue: { kind: "fixed", value: 9000 },
        multiplier: { kind: "fixed", value: 2 }
      }
    },
    ...xianyunConstellationProjection.actionEffects
  ],
  characterId: "Xianyun",
  constellations: xianyunConstellations,
  metrics: [
    {
      characterId: "Xianyun",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "stars-gather-at-dusk-instant-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 577.7816, talentLevel: 1 },
          { expectedValue: 1271.216, talentLevel: 10 }
        ]
      },
      id: "xianyun.burst.stars_gather_at_dusk.instant_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "暮集竹星 / 施放单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "stars-gather-at-dusk-instant-healing-attack-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.9216, talentLevel: 1 },
          { expectedValue: 1.65888, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为施放时队伍中的附近角色" }
      ],
      scalingStat: "attack",
      sourceActionId: "xianyun.burst.stars_gather_at_dusk.instant_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Xianyun",
      id: "xianyun.constellation.4.white-clouds-at-dawn.third-skyladder.party-healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "奥妙烹黍珠 / C4 三次步天梯冲击波命中后单名队员治疗量",
      minimumSourceConstellation: 4,
      ratio: 1.5,
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为冲击波命中时附近的队伍角色" }
      ],
      scalingStat: "attack",
      sourceActionId: "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave",
      sourceHealingCapabilityId: "xianyun.constellation.4.mystery-millet-gourmet.party-healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      actionId: "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave",
      characterId: "Xianyun",
      id: "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave",
      kind: "damage",
      label: "朝起鹤云 / 三次步天梯后的闲云冲击波（无反应）",
      sourceActionId: "xianyun.skill.white_clouds_at_dawn.third_skyladder.driftcloud_wave",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected Xianyun profile reports Stars Gather at Dusk's cast heal, one three-Skyladder Driftcloud Wave, and the independent C4 heal triggered when that wave hits. The burst heal is Xianyun's Attack × burst[3] + burst[2]; the C4 heal is 150% of final Attack for one selected nearby teammate. Both then apply source Healing Bonus and recipient Incoming Healing Bonus, but they remain separate metrics. C3 adds three Burst levels. The Driftcloud Wave uses skill[3] and Plunging Attack classification. Consider, the Adeptus in Her Realm contributes 200% of Xianyun's final Attack capped at 9,000, while C2 replaces it with 400% capped at 18,000 and includes C2's 20% self Attack snapshot after Skyladder. Because the C4 metric sources the three-Skyladder action, its final Attack uses that same cumulative C2 snapshot; the burst heal does not assume a prior Skill. C5 raises the Skill coefficient, and C6 automatically adds the full three-Skyladder 70% Crit DMG to this selected wave. C6's cooldown bypass changes how many waves fit into sixteen seconds rather than the value of this one hit. One first normal hit and one first Skyladder remain verified lower-level actions. Starwicker periodic healing/coordinated damage, C4's one/two-Skyladder heal tiers, complete eight-use cadence, target count, reactions, external effects, and rotation behavior remain outside these metrics.",
  label: xianyunDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: xianyunConstellationProjection.talentLevelConstellationBonuses
}
