import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CombatCapabilityRequirement, CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations } from "../../combat/constellations.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ventiConstellations } from "./constellations.js"
import { ventiDefinition } from "./definition.js"

const constellationExecution = projectCombatConstellations(ventiConstellations)
// Fixed GO 98aafa1f, char_Venti_gen.json lockedPassive.description.3: both bonuses share this trigger.
const odeForegroundTriggers: readonly CombatCapabilityRequirement[] = (["swirl", "stellar_swirl"] as const)
  .map(reactionFamily => ({ kind: "reaction_trigger", reactionFamily, provider: "on_field", recipient: "on_field" }))
const odeForegroundPreparation: CombatEffectLifecycle = {
  kind: "any_of", alternatives: odeForegroundTriggers.map(capability => ({
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any", capability },
    explanation: "默认Q已存在；真实前台本人可触发扩散/星扩散才准备4秒窗口，队友代触发或仅直接星伤不满足。"
  }))
}

export const ventiCombatCoverage: CharacterCombatCoverage = {
  constellations: ventiConstellations,
  capabilities: [
    ...constellationExecution.capabilities,
    { id: "venti.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "venti.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("venti", 1),
    { id: "venti.kit.plunge-access", label: "拥抱之风创造上升气流", kind: "plunge_access", recipient: "on_field", sourceFieldPresence: "any", sustained: true, minimumSourceAscension: 1 },
    ...declareWeaponHitCapabilities(ventiDefinition),
    declareHitCapability("venti.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Venti",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "skyward-sonnet-press-damage",
          id: "skyward-sonnet-press-damage",
          snapshotChecks: [
            { expectedCoefficient: 2.76, talentLevel: 1 },
            { expectedCoefficient: 4.968, talentLevel: 10 }
          ]
        }
      ],
      element: ventiDefinition.element,
      evaluator: "declared_direct",
      id: "venti.skill.skyward_sonnet.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "skyward-sonnet-press-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [{
        id: "winds-advent-prepared", label: "风起之时已准备", defaultValue: 0,
        allowedValues: [0, 1], minimumValue: 0, maximumValue: 1,
        minimumSourceConstellationByValue: [{ minimumSourceConstellation: 2, value: 1 }]
      }],
      status: "verified",
      talentSlot: "skill",
      timeline: {
        duration: 1,
        damageEvents: [{
          id: "skyward-sonnet-press-damage", damagePartId: "skyward-sonnet-press-damage", at: 0, snapshot: "cast",
          coefficientMultiplier: { kind: "scenario_parameter_lookup", parameterId: "winds-advent-prepared",
            values: [{ parameterValue: 0, multiplier: 1 }, { parameterValue: 1, multiplier: 3 }] }
        }]
      }
    },
    {
      characterId: "Venti",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "skyward-sonnet-hold-damage",
          id: "skyward-sonnet-hold",
          snapshotChecks: [
            { expectedCoefficient: 3.8, talentLevel: 1 },
            { expectedCoefficient: 6.84, talentLevel: 10 }
          ]
        }
      ],
      element: ventiDefinition.element,
      evaluator: "declared_direct",
      id: "venti.skill.skyward_sonnet.hold",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "skyward-sonnet-hold-damage",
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
      characterId: "Venti",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "stormeye-continuous-damage",
          id: "stormeye-continuous-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.376, talentLevel: 1 },
            { expectedCoefficient: 0.6768, talentLevel: 10 }
          ]
        }
      ],
      element: ventiDefinition.element,
      evaluator: "declared_direct",
      id: "venti.burst.winds_grand_ode.stormeye.single_tick",
      kind: "damage",
      fieldPresence: "off_field",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      parameterReferences: [
        {
          groupId: "burst",
          id: "stormeye-continuous-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      preparedParameters: [{
        kind: "gated", defaultValue: 0, id: "hexerei-stormeye-strengthened",
        label: "颂时风若 · 真实前台扩散后强化暴风之眼",
        cases: odeForegroundTriggers.map(triggerCapability => ({
          condition: { kind: "hexerei_secret_rite" }, triggerCapability, value: 1
        }))
      }],
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "hexerei-stormeye-strengthened",
              values: [
                { multiplier: 1, parameterValue: 0 },
                { multiplier: 1.35, parameterValue: 1 }
              ]
            },
            damagePartId: "stormeye-continuous-damage",
            id: "stormeye-continuous-damage",
            snapshot: "cast"
          }
        ],
        duration: 1
      }
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      condition: { kind: "hexerei_secret_rite" },
      id: "venti.locked_passive.ode_to_time_winds.after_swirl.current_character_damage_bonus",
      label: "魔女的前夜礼·颂时风若 · Q期间真实前台本人扩散/星扩散后伤害提高50%（4秒窗口）",
      lifecycle: odeForegroundPreparation,
      // Fixed GO 98aafa1f, char_Venti_gen.json lockedPassive.description.3: only the actual foreground recipient.
      requiresRecipientOnField: true,
      source: { characterId: "Venti", kind: "character" },
      target: "damageBonus",
      value: { kind: "fixed", value: 0.5 }
    },
    ...constellationExecution.actionEffects
  ],
  characterId: "Venti",
  metrics: [
    {
      actionId: "venti.skill.skyward_sonnet.press",
      characterId: "Venti",
      id: "venti.skill.skyward_sonnet.press",
      kind: "damage",
      label: "高天之歌 / 点按单次命中（无反应）",
      sourceActionId: "venti.skill.skyward_sonnet.press",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "venti.burst.winds_grand_ode.stormeye.single_tick",
      characterId: "Venti",
      id: "venti.burst.winds_grand_ode.stormeye.single_tick",
      kind: "damage",
      label: "风神之诗 / 暴风之眼单跳伤害",
      sourceActionId: "venti.burst.winds_grand_ode.stormeye.single_tick",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Skyward Sonnet press and one Stormeye tick remain the selected metrics. C2 defaults to the post-Burst Winds' Advent snapshot: the press coefficient is tripled, not external flat additions. Upgraded C2 reduces Anemo/Physical RES by 24%; C4 retains 25% Anemo damage on Venti himself or the actual foreground teammate; C6 adds 100% CRIT DMG only to Venti against the selected Burst-hit target. Under Hexerei: Secret Rite, Ode to Time Winds prepares its 4-second window only when the actual foreground personally can trigger Swirl/Stellar Swirl: 50% damage bonus to that actor and 135% of Stormeye's own coefficient share the same trigger. Unknown foreground, another actor's trigger and direct stellar damage alone do not qualify. Independent arrows, absorbed ticks, cooldowns, duration and rotations remain outside these single-hit metrics.",
  label: ventiDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: constellationExecution.talentLevelConstellationBonuses
}
