import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { fischlC6CoordinatedActionId, fischlConstellations } from "./constellations.js"
import { fischlDefinition } from "./definition.js"
import { fischlSelfOrOnFieldRecipient } from "./effects.js"

const constellationExecution = projectCombatConstellations(fischlConstellations)

export const fischlCombatCoverage: CharacterCombatCoverage = {
  constellations: fischlConstellations,
  capabilities: [
    { id: "fischl.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "fischl.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 1 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("fischl", 3),
    ...declareWeaponHitCapabilities(fischlDefinition),
    declareHitCapability("fischl.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
    // Oz fires once per second: https://keqingmains.com/fischl/ (Talent Overview).
    { ...declareHitCapability("fischl.kit.sustained_skill_hits", "奥兹每秒一次战技命中", ["skill"], ["electro"], true), skillHitOpportunities: { withinSeconds: 4, count: 4, minimumSeparationSeconds: 1 } },
    ...constellationExecution.capabilities
  ],
  actions: [
    {
      characterId: "Fischl",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.44118, talentLevel: 1 },
            { expectedCoefficient: 0.8721, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "fischl.normal.auto.first_hit",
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
      characterId: "Fischl",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "nightrider-oz-level-one-attack-damage",
          id: "nightrider-oz-level-one-bolt",
          snapshotChecks: [
            { expectedCoefficient: 0.888, talentLevel: 1 },
            { expectedCoefficient: 1.5984, talentLevel: 10 }
          ]
        }
      ],
      element: fischlDefinition.element,
      evaluator: "declared_direct",
      id: "fischl.skill.nightrider.oz.level_one_bolt",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      kind: "damage",
      fieldPresence: "off_field",
      parameterReferences: [
        {
          groupId: "skill",
          id: "nightrider-oz-level-one-attack-damage",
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
      characterId: "Fischl",
      id: fischlC6CoordinatedActionId,
      kind: "damage",
      damageKind: "direct",
      evaluator: "declared_direct",
      element: fischlDefinition.element,
      talentSlot: "skill",
      fieldPresence: "any",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      damageParts: [{ id: "c6-evernight-raven-coordinated-shot",
        scalingTerms: [{ stat: "attack", fixedCoefficient: 0.3 }] }],
      timeline: { duration: 1, damageEvents: [{
        at: 0,
        id: "c6-evernight-raven-coordinated-shot",
        damagePartId: "c6-evernight-raven-coordinated-shot",
        minimumSourceConstellation: 6,
        snapshot: "cast",
        triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "source", hitKinds: ["normal"] }
      }] },
      status: "verified"
    },
    {
      characterId: "Fischl",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "midnight-phantasmagoria-initial-lightning-damage",
          id: "midnight-phantasmagoria-initial-lightning",
          snapshotChecks: [
            { expectedCoefficient: 2.08, talentLevel: 1 },
            { expectedCoefficient: 3.744, talentLevel: 10 }
          ]
        }
      ],
      element: fischlDefinition.element,
      evaluator: "declared_direct",
      id: "fischl.burst.midnight_phantasmagoria.initial_lightning",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "midnight-phantasmagoria-initial-lightning-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  characterId: "Fischl",
  actionEffects: [
    {
      activation: "active",
      condition: { kind: "hexerei_secret_rite" },
      id: "fischl.locked_passive.nocturnal_world_fantasia.after_overload.attack_percent",
      label: "魔女的前夜礼·宵世幻奏 · 奥兹在场且触发超载后攻击力提升",
      lifecycle: fischlSelfOrOnFieldRecipient,
      source: { characterId: "Fischl", kind: "character" },
      target: "attackPercent",
      value: { kind: "fixed", value: 0.225 }
    },
    {
      activation: "active",
      condition: { kind: "hexerei_secret_rite" },
      id: "fischl.locked_passive.nocturnal_world_fantasia.after_electro_charged.elemental_mastery",
      label: "魔女的前夜礼·宵世幻奏 · 奥兹在场且触发感电或月感电后元素精通提升",
      lifecycle: fischlSelfOrOnFieldRecipient,
      source: { characterId: "Fischl", kind: "character" },
      target: "elementalMastery",
      value: { kind: "fixed", value: 90 }
    },
    ...constellationExecution.actionEffects
  ],
  metrics: [
    {
      actionId: "fischl.skill.nightrider.oz.level_one_bolt",
      characterId: "Fischl",
      id: "fischl.skill.nightrider.oz.level_one_bolt",
      kind: "damage",
      label: "夜巡影翼 / 奥兹单次攻击（后台，无反应）",
      sourceActionId: "fischl.skill.nightrider.oz.level_one_bolt",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: fischlC6CoordinatedActionId,
      characterId: "Fischl",
      id: fischlC6CoordinatedActionId,
      kind: "damage",
      label: "永夜之禽 / 协同射击单次伤害（无反应）",
      minimumSourceConstellation: 6,
      sourceActionId: fischlC6CoordinatedActionId,
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Metrics keep an ordinary off-field Oz bolt separate from one C6 coordinated shot. The latter deals fixed 30% ATK skill damage using Oz's reviewed cast-stat capture and requires the actual foreground actor's normal-attack capability; talent levels do not increase its coefficient. Nocturnal World Fantasia retains its explicit reaction preparation, with base and C6 buffs affecting Fischl herself at either field position and only the actual on-field teammate. Other independent constellation hits remain inventoried separately; recurrence, target selection, and rotation timing remain unmodeled.",
  label: fischlDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
