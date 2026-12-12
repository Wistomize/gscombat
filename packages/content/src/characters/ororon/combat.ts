import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { ororonDefinition } from "./definition.js"
import { ororonConstellationProjection, ororonConstellations } from "./constellations.js"

export const ororonCombatCoverage: CharacterCombatCoverage = {
  constellations: ororonConstellations,
  capabilities: [
    { id: "ororon.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("ororon", 1),
    ...declareWeaponHitCapabilities(ororonDefinition),
    declareHitCapability("ororon.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Ororon",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "nights-shade-synesthetic-gathering-damage",
          id: "nights-shade-synesthetic-gathering",
          snapshotChecks: [
            { expectedCoefficient: 1.976, talentLevel: 1 },
            { expectedCoefficient: 3.5568, talentLevel: 10 }
          ]
        }
      ],
      element: ororonDefinition.element,
      evaluator: "declared_direct",
      id: "ororon.skill.nights_shade_synesthetic_gathering",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "nights-shade-synesthetic-gathering-damage",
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
      characterId: "Ororon",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "dark-voices-echo-activation-hit-damage",
          id: "dark-voices-echo-activation-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.74384, talentLevel: 1 },
            { expectedCoefficient: 3.138912, talentLevel: 10 }
          ]
        }
      ],
      element: ororonDefinition.element,
      evaluator: "declared_direct",
      id: "ororon.burst.dark_voices_echo.activation_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "dark-voices-echo-activation-hit-damage",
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
      characterId: "Ororon",
      damageKind: "direct",
      damageParts: [
        {
          id: "super-sensory-thunderbolt",
          scalingTerms: [{ stat: "attack", minimumSourceAscension: 1,
            coefficientParameterId: "nightshade-synesthesia-super-sensory-thunderbolt-damage",
            snapshotChecks: [{ expectedCoefficient: 1.6, talentLevel: 1 }] }]
        }
      ],
      element: ororonDefinition.element,
      evaluator: "declared_direct",
      id: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
      kind: "damage",
      fieldPresence: "off_field",
      parameterReferences: [
        {
          groupId: "passive1",
          id: "nightshade-synesthesia-super-sensory-thunderbolt-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "passive"
    }
  ],
  actionEffects: ororonConstellationProjection.actionEffects,
  characterId: "Ororon",
  metrics: [
    {
      actionId: "ororon.burst.dark_voices_echo.activation_hit",
      characterId: "Ororon",
      id: "ororon.burst.dark_voices_echo.activation_hit",
      kind: "damage",
      label: "黯声回响 / 施放命中（C6自动追加一次200%显象超感伤害）",
      sourceActionId: "ororon.burst.dark_voices_echo.activation_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
      characterId: "Ororon",
      id: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
      kind: "damage",
      label: "夜翳的通感 / 显象超感单次伤害（后台，触发已准备）",
      sourceActionId: "ororon.passive.nightshade_synesthesia.super_sensory_thunderbolt",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "Maintains one prepared off-field Hypersense hit (160% Attack) and Dark Voices Echo's activation hit. C1's prepared Nighttide adds 50% damage only to Hypersense, including the C6 independent 320% Attack passive event; the burst's own hit does not inherit it. Both require ascension one. C2 uses the shared enemy count for a prepared post-burst 16% to 40% Electro bonus. C3/C5 cumulatively upgrade burst/skill. C6 automatically prepares three stacks of 30% attack for the actual foreground only, never the off-field contributor; obsolete one/two-stack choices cannot bypass this rule. The C6 extra hit remains passive Electro direct damage, not burst damage or Lunar-Charged. Energy, speed, extra multi-target bounces, Nightsoul consumption and rotation history are not folded into the single-hit metrics.",
  label: ororonDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: ororonConstellationProjection.talentLevelConstellationBonuses
}
