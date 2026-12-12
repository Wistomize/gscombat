import {
  declareHitCapability,
  declareSkillCastCapability,
  declareWeaponHitCapabilities,
  type CombatEffectLifecycle
} from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatHealingSourceBonus } from "../../combat/types.js"

import { c6HealingWindow, sigewinneConstellationProjection, sigewinneConstellations } from "./constellations.js"
import { sigewinneDefinition } from "./definition.js"

const properRestSelfLifecycle: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  explanation: "希格雯已施放元素战技，十八秒内应有适当的休憩使自身水元素伤害提高；离场不会提前移除该效果。"
}

const properRestOffFieldTeammateLifecycle: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  applicability: { recipientFieldPresence: "off_field", recipientSourceRelation: "not_source" },
  explanation: "希格雯施放元素战技后，效果只作用于实际位于后台的其他队员战技伤害。"
}

const detailedDiagnosis: CombatHealingSourceBonus = {
  label: "细致入微的诊疗 · 仅本人当前生命之契每1000点提高3%治疗加成",
  minimumSourceAscension: 4,
  sourceStatScaling: {
    scalingStat: "hp",
    sourceMultiplier: { label: "两滴已拾取且未清除的本人生命之契（最终生命的20%）", value: 0.2 },
    ratio: 0.03 / 1000,
    maximumValue: 0.3
  }
}

export const sigewinneCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "sigewinne.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 1 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "sigewinne.kit.bond-of-life-gain", label: "拾取自身源水之滴获得生命之契", kind: "bond_of_life_gain", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    { id: "sigewinne.kit.healing", label: "弹跳水疗法治疗队友并在结束时自疗", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("sigewinne", 7),
    ...declareWeaponHitCapabilities(sigewinneDefinition),
    declareHitCapability("sigewinne.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
    { ...declareHitCapability("sigewinne.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["hydro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
    ...sigewinneConstellationProjection.capabilities,
  ],
  actions: [
    {
      characterId: "Sigewinne",
      element: sigewinneDefinition.element,
      id: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "rebound-hydrotherapy-bubble-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "rebound-hydrotherapy-bubble-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Sigewinne",
      element: sigewinneDefinition.element,
      id: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "rebound-hydrotherapy-ending-self-healing-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Sigewinne",
      element: sigewinneDefinition.element,
      id: "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield",
      kind: "support",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Sigewinne",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.526139, talentLevel: 1 },
            { expectedCoefficient: 1.040043, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "sigewinne.normal.auto.first_hit",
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
      characterId: "Sigewinne",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "super-saturated-syringing-spout-damage",
          id: "super-saturated-syringing-spout",
          snapshotChecks: [
            { expectedCoefficient: 0.117708, talentLevel: 1 },
            { expectedCoefficient: 0.211874, talentLevel: 10 }
          ]
        }
      ],
      element: sigewinneDefinition.element,
      evaluator: "declared_direct",
      id: "sigewinne.burst.super_saturated_syringing.single_spout",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "super-saturated-syringing-spout-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "sigewinne.passive.proper_rest.self_hydro_damage_bonus",
      label: "应有适当的休憩 · 施放弹跳水疗法后18秒内自身水元素伤害提高8%",
      lifecycle: properRestSelfLifecycle,
      source: { characterId: "Sigewinne", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: { elements: ["hydro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.08 }
    },
    {
      activation: "automatic",
      id: "sigewinne.passive.proper_rest.off_field_teammate_skill_base_damage_flat",
      label: "应有适当的休憩 · 静养计数（后台队友战技基础伤害增加超过30000生命值部分的8%，至多2800）",
      lifecycle: properRestOffFieldTeammateLifecycle,
      source: { characterId: "Sigewinne", kind: "character", minimumSourceAscension: 1 },
      target: "baseDamageFlat",
      hitQuota: { count: 10, groupId: "sigewinne.convalescence" },
      targetFilter: { recipientSourceRelation: "not_source", talentSlots: ["skill"] },
      value: {
        kind: "final_hp",
        maximumValue: { kind: "fixed", value: 2800 },
        multiplier: { kind: "fixed", value: 0.08 },
        offset: -30000
      }
    },
    ...sigewinneConstellationProjection.actionEffects
  ],
  characterId: "Sigewinne",
  constellations: sigewinneConstellations,
  scenarioEffectOptions: [c6HealingWindow],
  metrics: [
    {
      characterId: "Sigewinne",
      flatParameter: {
        reference: {
          groupId: "skill",
          id: "rebound-hydrotherapy-bubble-healing-flat",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 269.6314, talentLevel: 1 },
          { expectedValue: 593.2341, talentLevel: 10 }
        ]
      },
      id: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick",
      includeHealingBonus: true,
      kind: "healing",
      label: "弹跳水疗法 / 激愈水球单跳队员治疗量（基础档）",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "rebound-hydrotherapy-bubble-healing-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.028, talentLevel: 1 },
          { expectedValue: 0.0504, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色位于激愈水球单次弹跳后的附近范围内" },
        { kind: "recipient_source_relation", label: "受治疗角色不是希格雯本人", relation: "not_source" }
      ],
      scalingStat: "hp",
      sourceActionId: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.teammate_heal_tick",
      sourceHealingCapabilityId: "sigewinne.kit.healing",
      sourceHealingBonuses: [detailedDiagnosis],
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Sigewinne",
      id: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal",
      includeHealingBonus: true,
      kind: "healing",
      label: "弹跳水疗法 / 激愈水球弹跳结束时希格雯自身治疗量",
      percentageParameter: {
        reference: {
          groupId: "skill",
          id: "rebound-hydrotherapy-ending-self-healing-ratio",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.5, talentLevel: 1 },
          { expectedValue: 0.5, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_source_relation", label: "受治疗角色必须是希格雯本人", relation: "source" }
      ],
      scalingStat: "hp",
      sourceActionId: "sigewinne.skill.rebound_hydrotherapy.bouncing_bubble.ending_self_heal",
      sourceHealingCapabilityId: "sigewinne.kit.healing",
      sourceHealingBonuses: [detailedDiagnosis],
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Sigewinne",
      id: "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield",
      kind: "scalar",
      label: "最仁慈的精灵，可否化解仇敌 / C2 施放期间自身护盾通用基础吸收量（水元素伤害吸收量为250%）",
      minimumSourceConstellation: 2,
      ratio: 0.3,
      recipientRequirements: [
        { kind: "recipient_source_relation", label: "护盾受益者必须是希格雯本人", relation: "source" }
      ],
      scalingStat: "hp",
      semantic: "shield",
      sourceActionId: "sigewinne.constellation.2.can_the_merciful_spirit_defeat_its_foes.casting_self_shield",
      status: "verified",
      target: "friendly_recipient",
      unit: "hp"
    },
    {
      actionId: "sigewinne.burst.super_saturated_syringing.single_spout",
      characterId: "Sigewinne",
      id: "sigewinne.burst.super_saturated_syringing.single_spout",
      kind: "damage",
      label: "过饱和心意注射 / 单次喷流伤害（无反应）",
      sourceActionId: "sigewinne.burst.super_saturated_syringing.single_spout",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected Sigewinne outputs keep four independent events explicit. One basic-tier Bouncing Bubble heal for a nearby teammate uses max HP × skill[1] + skill[2], excludes Sigewinne herself, and does not multiply by charge tier, bubble size, or bounce count. The separate ending self-heal is exactly 50% of Sigewinne's max HP and only accepts Sigewinne as recipient. Both then apply one additive source Healing Bonus plus recipient Incoming Healing Bonus pool; C3 raises Skill parameters. A4 uses the user-approved pre-heal snapshot with two own Sourcewater Droplets collected and uncleared: 20% final HP as own Bond of Life, granting 3% Healing Bonus per 1000 Bond, capped at 30%. No teammate Bond or previous healing history is inferred; the ending metric reports healing capacity, not net HP restored after clearing Bond. The C2 self-shield is 30% of max HP before Sigewinne's own Shield Strength and reports generic absorption; its 250% Hydro-damage absorption property is descriptive, and the shield is not retained after casting. The Burst metric is one Super Saturated Syringing spout using burst[0]; C5 raises that coefficient. Proper Rest grants her 8% Hydro damage; each eligible Convalescence count adds min(max(HP-30000,0)×8%,2800) to another actual off-field character's Skill base damage, and C1 adds a separate 2% term capped at 700. Each selected metric starts with ten charges shared by A1 and C1; only its eligible off-field teammate Skill hits spend one charge each. C1 bounce replenishment is not prepaid or simulated. C2's 35% Hydro resistance reduction remains selectable. One C6 Burst-only option, off by default, enables both CRIT Rate and CRIT DMG when Sigewinne healed in the past 15 seconds. C1 bounce totals, C4 duration and complete rotations remain outside these metrics.",
  label: sigewinneDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: sigewinneConstellationProjection.talentLevelConstellationBonuses
}
