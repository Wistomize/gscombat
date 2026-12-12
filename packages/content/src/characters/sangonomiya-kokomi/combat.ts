import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import {
  sangonomiyaKokomiConstellationProjection,
  sangonomiyaKokomiConstellations
} from "./constellations.js"
import { sangonomiyaKokomiDefinition } from "./definition.js"

const burstAttackHealingCapabilityId =
  "sangonomiya-kokomi.kit.ceremonial-garment.attack-hit-party-healing"

export const sangonomiyaKokomiCombatCoverage: CharacterCombatCoverage = {
  constellations: sangonomiyaKokomiConstellations,
  capabilities: [
    { id: "sangonomiya-kokomi.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "sangonomiya-kokomi.kit.healing", label: "化海月治疗当前场上角色", kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: false },
    { id: burstAttackHealingCapabilityId, label: "珊瑚宫心海前台普攻或重击命中时治疗附近队伍成员", kind: "healing",
      recipient: "party", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("sangonomiya-kokomi", 4),
    ...declareWeaponHitCapabilities(sangonomiyaKokomiDefinition),
    declareHitCapability("sangonomiya-kokomi.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
    { ...declareHitCapability("sangonomiya-kokomi.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["hydro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
    ...sangonomiyaKokomiConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "SangonomiyaKokomi",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.68376, talentLevel: 1 },
            { expectedCoefficient: 1.230768, talentLevel: 10 }
          ]
        }
      ],
      element: sangonomiyaKokomiDefinition.element,
      evaluator: "declared_direct",
      id: "sangonomiya_kokomi.normal.auto.first_hit",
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
      attackKind: "normal",
      characterId: "SangonomiyaKokomi",
      damageKind: "direct",
      damageParts: [
        {
          id: "ceremonial-garment-final-normal-hit",
          scalingTerms: [
            {
              coefficientParameterId: "normal-attack-final-hit-damage",
              snapshotChecks: [
                { expectedCoefficient: 0.943056, talentLevel: 1 },
                { expectedCoefficient: 1.697501, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "ceremonial-garment-normal-attack-hp-damage-bonus",
              snapshotChecks: [
                { expectedCoefficient: 0.0484, talentLevel: 1 },
                { expectedCoefficient: 0.08712, talentLevel: 10 }
              ],
              stat: "hp"
            },
            {
              coefficientMultiplierStat: "healingBonus",
              fixedCoefficient: 0.15,
              minimumSourceAscension: 4,
              stat: "hp"
            }
          ]
        }
      ],
      deterministicSnapshotCapabilities: ["after_primary_burst"],
      element: sangonomiyaKokomiDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-final-hit-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "burst",
          id: "ceremonial-garment-normal-attack-hp-damage-bonus",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "SangonomiyaKokomi",
      element: sangonomiyaKokomiDefinition.element,
      id: "sangonomiya_kokomi.skill.kurages_oath.bake_kurage",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "bake-kurage-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "bake-kurage-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "SangonomiyaKokomi",
      element: sangonomiyaKokomiDefinition.element,
      id: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal_charged.healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "ceremonial-garment-normal-charged-healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "ceremonial-garment-normal-charged-healing-flat",
          parameterIndex: 2,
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
      activation: "automatic",
      id: "sangonomiya_kokomi.passive.flawless_strategy.crit_rate",
      label: "庙算无遗 · 暴击率降低100%",
      source: { characterId: "SangonomiyaKokomi", kind: "character" },
      target: "critRate",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: -1 }
    },
    ...sangonomiyaKokomiConstellationProjection.actionEffects
  ],
  characterId: "SangonomiyaKokomi",
  metrics: [
    {
      actionId: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
      characterId: "SangonomiyaKokomi",
      id: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
      kind: "damage",
      label: "海人化羽 / 仪来羽衣普通攻击末段与决水于溪游鱼合计（无反应）",
      sourceActionId: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal.final_hit",
      status: "verified",
      target: "enemy"
    },
    {
      characterId: "SangonomiyaKokomi",
      conditionalScalingBonuses: [
        {
          label: "命之座·海人化羽 / 低生命值额外治疗",
          minimumSourceConstellation: 2,
          ratio: 0.045,
          recipientRequirement: {
            comparison: "at_most",
            kind: "recipient_hp_fraction",
            label: "受治疗角色当前生命值不高于 50%",
            threshold: 0.5
          }
        }
      ],
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "bake-kurage-healing-flat",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 423.7063, talentLevel: 1 },
          { expectedValue: 932.22455, talentLevel: 10 }
        ]
      },
      id: "sangonomiya_kokomi.skill.kurages_oath.bake_kurage.heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "海月之誓 / 化海月单跳治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "bake-kurage-healing-percentage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.044, talentLevel: 1 },
          { expectedValue: 0.0792, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{ kind: "recipient_in_source_area", label: "受治疗角色位于化海月范围内" }],
      scalingStat: "hp",
      sourceActionId: "sangonomiya_kokomi.skill.kurages_oath.bake_kurage",
      sourceHealingCapabilityId: "sangonomiya-kokomi.kit.healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "SangonomiyaKokomi",
      conditionalScalingBonuses: [
        {
          label: "命之座·波起云海 / 低生命值额外治疗",
          minimumSourceConstellation: 2,
          ratio: 0.006,
          recipientRequirement: {
            comparison: "at_most",
            kind: "recipient_hp_fraction",
            label: "受治疗角色当前生命值不高于 50%",
            threshold: 0.5
          }
        }
      ],
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "ceremonial-garment-normal-charged-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 77.03738, talentLevel: 1 },
          { expectedValue: 169.49507, talentLevel: 10 }
        ]
      },
      id: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal_charged.healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "海人化羽 / 普通攻击或重击单次治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "ceremonial-garment-normal-charged-healing-percentage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.00808, talentLevel: 1 },
          { expectedValue: 0.014544, talentLevel: 10 }
        ]
      },
      recipientRequirements: [{
        kind: "recipient_in_source_area",
        label: "受治疗角色为普通攻击或重击命中时附近的队伍成员"
      }],
      scalingStat: "hp",
      sourceActionId: "sangonomiya_kokomi.burst.nereids_ascension.ceremonial_garment.normal_charged.healing",
      sourceHealingCapabilityId: burstAttackHealingCapabilityId,
      status: "verified",
      target: "friendly_recipient"
    }
  ],
  sourceHealingBonuses: [{ label: "庙算无遗 / 治疗加成", value: 0.25 }],
  detail:
    "The selected Ceremonial Garment damage metric combines the final Normal Attack hit with its C1 fish when unlocked. The hit uses Normal Attack talent damage plus Burst max-HP damage, while Song of Pearls adds 15% of Kokomi's resolved Healing Bonus to that max-HP coefficient; the fish is an independent 30% max-HP Hydro event and does not inherit Normal Attack-only effects. Flawless Strategy contributes one shared 25% Healing Bonus and subtracts 100% Crit Rate after all Crit sources join the same pool. One Normal or Charged Attack heal uses max HP × burst[1] plus burst[2], with C2 adding 0.6% max HP for a recipient at or below 50% HP; one Bake-Kurage tick retains its corresponding 4.5% C2 term. C3 and C5 raise the Burst and Skill tables respectively. C6 remains an explicit four-second Hydro-damage snapshot after healing a recipient at or above 80% HP. Attack speed, Energy restoration, repeated hits, reactions, duration and full rotations are not inferred.",
  label: sangonomiyaKokomiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: sangonomiyaKokomiConstellationProjection.talentLevelConstellationBonuses
}
