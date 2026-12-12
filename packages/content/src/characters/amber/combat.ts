import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { amberDefinition } from "./definition.js"
import { amberConstellations, amberConstellationProjection } from "./constellations.js"

export const amberCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "amber.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "amber.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 1 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("amber", 3),
    ...amberConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(amberDefinition),
    declareHitCapability("amber.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Amber",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.3612, talentLevel: 1 },
            { expectedCoefficient: 0.714, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "amber.normal.auto.first_hit",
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
      characterId: "Amber",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "baron-bunny-explosion-damage",
          id: "baron-bunny-explosion",
          snapshotChecks: [
            { expectedCoefficient: 1.232, talentLevel: 1 },
            { expectedCoefficient: 2.2176, talentLevel: 10 }
          ]
        }
      ],
      element: "pyro",
      evaluator: "declared_direct",
      id: "amber.skill.explosive_puppet.baron_bunny.explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "baron-bunny-explosion-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      attackKind: "charged",
      characterId: "Amber",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "fully-charged-aimed-shot-damage",
          id: "fully-charged-aimed-shot",
          snapshotChecks: [
            { expectedCoefficient: 1.24, talentLevel: 1 },
            { expectedCoefficient: 2.232, talentLevel: 10 }
          ]
        }
      ],
      element: amberDefinition.element,
      evaluator: "declared_direct",
      id: "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize",
      aimedArrowDamagePartIds: ["fully-charged-aimed-shot"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "fully-charged-aimed-shot-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      attackKind: "charged",
      characterId: "Amber",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "fully-charged-aimed-shot-damage",
          id: "fully-charged-aimed-shot",
          snapshotChecks: [
            { expectedCoefficient: 1.24, talentLevel: 1 },
            { expectedCoefficient: 2.232, talentLevel: 10 }
          ]
        }
      ],
      element: amberDefinition.element,
      evaluator: "declared_direct",
      id: "amber.normal.sharpshooter.fully_charged.cryo_aura_melt",
      aimedArrowDamagePartIds: ["fully-charged-aimed-shot"],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "fully-charged-aimed-shot-damage",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    }
  ],
  constellations: amberConstellations,
  actionEffects: [
    ...amberConstellationProjection.actionEffects,
    { activation: "active", id: "amber.passive.precise_shot.prior_weak_point.attack_percent",
      label: "压制射击 · 此前瞄准命中弱点（本人攻击力提高15%，10秒）",
      source: { characterId: "Amber", kind: "character", minimumSourceAscension: 4 }, target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.15 }
    }
  ],
  characterId: "Amber",
  metrics: [
    {
      actionId: "amber.skill.explosive_puppet.baron_bunny.explosion",
      characterId: "Amber",
      id: "amber.skill.explosive_puppet.baron_bunny.explosion",
      kind: "damage",
      label: "爆弹玩偶 / 兔兔伯爵单次爆炸伤害（无反应）",
      sourceActionId: "amber.skill.explosive_puppet.baron_bunny.explosion",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize",
      characterId: "Amber",
      id: "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize",
      kind: "damage",
      label: "神射手 / 满蓄力箭·水底蒸发",
      sourceActionId: "amber.normal.sharpshooter.fully_charged.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "amber.normal.sharpshooter.fully_charged.cryo_aura_melt",
      characterId: "Amber",
      id: "amber.normal.sharpshooter.fully_charged.cryo_aura_melt",
      kind: "damage",
      label: "神射手 / 满蓄力箭·冰底融化",
      sourceActionId: "amber.normal.sharpshooter.fully_charged.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Baron Bunny uses Attack × skill[1]; the main fully charged aimed arrow uses Attack × auto[6], with separate Vaporize and Melt alternatives. C1's extra arrow is explicitly not included by user decision. C2 retains the selected manual-foot-detonation state: +200% ordinary Damage Bonus to that Bunny only. C4 supplies two skill charges and a 0.8 cooldown multiplier to equipment preparation, never additional damage events. C6 assumes Fiery Rain's ten-second +15% party Attack window is prepared, including off-field recipients. A4 optionally assumes a prior aimed weak-point hit and adds +15% Attack to Amber only after ascension four; the current arrow still uses configured expected crit. Movement speed, Fiery Rain damage and full rotations are not modeled.",
  label: amberDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: amberConstellationProjection.talentLevelConstellationBonuses
}
