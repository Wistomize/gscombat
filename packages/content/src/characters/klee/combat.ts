import { kleeC4ActionId, kleeConstellations, kleeConstellationProjection } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kleeDefinition } from "./definition.js"

export const kleeCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "klee.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("klee", 5, {"initialUses":2}),
    ...declareWeaponHitCapabilities(kleeDefinition),
    declareHitCapability("klee.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
  ],
  actions: [
    {
      characterId: "Klee",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.7216, talentLevel: 1 },
            { expectedCoefficient: 1.29888, talentLevel: 10 }
          ]
        }
      ],
      element: kleeDefinition.element,
      evaluator: "declared_direct",
      id: "klee.normal.auto.first_hit",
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
      characterId: "Klee",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "jumpy-dumpty-damage",
          id: "jumpy-dumpty-single-bounce",
          snapshotChecks: [
            { expectedCoefficient: 0.952, talentLevel: 1 },
            { expectedCoefficient: 1.7136, talentLevel: 10 }
          ]
        }
      ],
      element: kleeDefinition.element,
      evaluator: "declared_direct",
      id: "klee.skill.jumpy_dumpty.single_bounce",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "jumpy-dumpty-damage",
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
      attackKind: "charged",
      characterId: "Klee",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-damage",
          id: "charged-attack",
          snapshotChecks: [
            { expectedCoefficient: 1.5736, talentLevel: 1 },
            { expectedCoefficient: 2.83248, talentLevel: 10 }
          ]
        }
      ],
      element: kleeDefinition.element,
      evaluator: "declared_direct",
      id: "klee.normal.charged_attack.single_hit",
      kind: "damage",
      legacyAutomaticEffectIds: ["klee.locked_passive.spark_magic.three_boom_badges.original_damage_multiplier"],
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-damage",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1, 2, 3],
          defaultValue: 3,
          id: "boom-badge-count",
          effectiveWhen: { condition: { kind: "hexerei_secret_rite" } },
          label: "轰轰勋章数量",
          maximumValue: 3,
          minimumValue: 0
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "boom-badge-count",
              values: [
                { multiplier: 1, parameterValue: 0 },
                { multiplier: 1.15, parameterValue: 1 },
                { multiplier: 1.3, parameterValue: 2 },
                { multiplier: 1.5, parameterValue: 3 }
              ]
            },
            damagePartId: "charged-attack",
            elementalApplication: { icd: { kind: "none" } },
            id: "charged-attack",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Klee", damageKind: "direct", element: "pyro", evaluator: "declared_direct",
      fieldPresence: "on_field", id: kleeC4ActionId, kind: "damage", talentSlot: "passive", status: "verified",
      damageParts: [{ id: "sparkly-explosion", scalingTerms: [{ fixedCoefficient: 5.55, stat: "attack" }] }],
      timeline: { duration: 1, damageEvents: [{ at: 0, id: "sparkly-explosion", damagePartId: "sparkly-explosion",
        minimumSourceConstellation: 4, snapshot: "hit" }] }
    }
  ],
  constellations: kleeConstellations,
  characterId: "Klee",
  actionEffects: [
    {
      activation: "automatic", id: "klee.passive.pounding_surprise.explosive_spark.charged_damage_bonus",
      label: "砰砰礼物 · 默认已有爆裂火花，重击伤害提高50%",
      source: { characterId: "Klee", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus", targetFilter: { attackKinds: ["charged"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.5 }
    },
    ...kleeConstellationProjection.actionEffects
  ],
  metrics: [
    {
      actionId: "klee.normal.charged_attack.single_hit",
      characterId: "Klee",
      id: "klee.normal.charged_attack.single_hit",
      kind: "damage",
      label: "砰砰礼物 / 重击单次命中·水底蒸发",
      sourceActionId: "klee.normal.charged_attack.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: kleeC4ActionId, characterId: "Klee", id: kleeC4ActionId, kind: "damage",
      label: "一触即发 / 前台Q结束爆炸单次伤害（无反应）", minimumSourceConstellation: 4,
      sourceActionId: kleeC4ActionId, status: "verified", target: "enemy"
    }
  ],
  detail:
    "重击默认爆裂火花已准备，突破一后增加50%普通增伤；轰轰勋章未填默认3枚，手填按0～3枚，非双魔导本次按0枚生效，保存值不变。C1默认此前火花触发，本人攻击提高60%；C2默认此前E命中，敌人减防23%，全队前后台可用，均不要求双魔导。C4新增本人前台Q自然结束的独立555%攻击爆炸，另加100%普通增伤，不属于E/Q或重击。C6沿用Q后窗口：本人50%火伤、其他队友10%。A1/C6普攻触发的追加嘭嘭轰击及C1随机火花未计入，不合计随机次数或循环。",
  label: kleeDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kleeConstellationProjection.talentLevelConstellationBonuses
}
