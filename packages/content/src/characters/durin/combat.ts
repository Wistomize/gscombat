import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { durinDefinition } from "./definition.js"
import { durinConstellations, durinConstellationProjection } from "./constellations.js"
import { durinFormEffectIds, durinFormEffects, prepareDurinPyroReaction } from "./preparation.js"
import { durinDragonActions, durinDragonMetrics } from "./dragon-actions.js"

const durinWhiteFlameResistanceElements = ["anemo", "dendro", "electro", "geo", "pyro"] as const
const durinWhiteFlameResistanceElementLabels = {
  anemo: "风",
  dendro: "草",
  electro: "雷",
  geo: "岩",
  pyro: "火"
} as const

function createDurinWhiteFlameResistanceEffects(
  element: (typeof durinWhiteFlameResistanceElements)[number]
): NonNullable<CharacterCombatCoverage["actionEffects"]> {
  const baseEffectId = `durin.passive.light_spirit.white_flame_dragon.${element}_resistance_reduction`
  const elementLabel = durinWhiteFlameResistanceElementLabels[element]
  return [
    {
      activation: "automatic",
      id: baseEffectId,
      label: `光灵遵神数显现 · 白焰之龙触发后的${elementLabel}元素抗性降低`,
      requiredActiveEffectIds: [durinFormEffectIds.white],
      lifecycle: prepareDurinPyroReaction(element === "pyro" ? ["anemo", "dendro", "electro", "geo"] : [element]),
      source: { characterId: "Durin", kind: "character", minimumSourceAscension: 1 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: [element] },
      value: { kind: "fixed", value: 0.2 }
    },
    {
      activation: "automatic",
      condition: { kind: "hexerei_secret_rite" },
      id: `durin.locked_passive.sublimation_hymn.white_flame_dragon.${element}_extra_resistance_reduction`,
      label: `魔女的前夜礼·升华赞歌 · 白焰之龙${elementLabel}元素抗性额外降低`,
      requiredActiveEffectIds: [durinFormEffectIds.white],
      lifecycle: prepareDurinPyroReaction(element === "pyro" ? ["anemo", "dendro", "electro", "geo"] : [element]),
      source: { characterId: "Durin", kind: "character", minimumSourceAscension: 1 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: [element] },
      value: { kind: "fixed", value: 0.15 }
    }
  ]
}

export const durinCombatCoverage: CharacterCombatCoverage = {
  constellations: durinConstellations,
  capabilities: [
    declareSkillCastCapability("durin", 5),
    ...declareWeaponHitCapabilities(durinDefinition),
    declareHitCapability("durin.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill", "burst"], ["pyro"]),
  ],
  actions: [
    ...durinDragonActions,
    {
      characterId: "Durin",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.456505, talentLevel: 1 },
            { expectedCoefficient: 0.902394, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "durin.normal.auto.first_hit",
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
      characterId: "Durin",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "purity-transformation-damage",
          id: "purity-transformation",
          snapshotChecks: [
            { expectedCoefficient: 1.056, talentLevel: 1 },
            { expectedCoefficient: 1.9008, talentLevel: 10 }
          ]
        }
      ],
      element: durinDefinition.element,
      evaluator: "declared_direct",
      id: "durin.skill.binary_formula.purity_transformation",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "purity-transformation-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  characterId: "Durin",
  actionEffects: [
    ...durinFormEffects,
    ...durinWhiteFlameResistanceElements.flatMap(createDurinWhiteFlameResistanceEffects),
    {
      activation: "automatic",
      id: "durin.passive.light_spirit.dark_decay_dragon.vaporize_melt_bonus",
      label: "光灵遵神数显现 · 黑蚀之龙蒸发与融化伤害提升",
      requiredActiveEffectIds: [durinFormEffectIds.dark],
      source: { characterId: "Durin", kind: "character", minimumSourceAscension: 1 },
      target: "amplifyingReactionBonus",
      targetFilter: {
        amplifyingReactionKinds: ["melt_forward", "vaporize_reverse"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.4 }
    },
    {
      activation: "automatic",
      condition: { kind: "hexerei_secret_rite" },
      id: "durin.locked_passive.sublimation_hymn.dark_decay_dragon.extra_vaporize_melt_bonus",
      label: "魔女的前夜礼·升华赞歌 · 黑蚀之龙蒸发与融化伤害额外提升",
      requiredActiveEffectIds: [durinFormEffectIds.dark],
      source: { characterId: "Durin", kind: "character", minimumSourceAscension: 1 },
      target: "amplifyingReactionBonus",
      targetFilter: {
        amplifyingReactionKinds: ["melt_forward", "vaporize_reverse"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.3 }
    },
    ...durinConstellationProjection.actionEffects
  ],
  metrics: [
    ...durinDragonMetrics,
    {
      actionId: "durin.skill.binary_formula.purity_transformation",
      characterId: "Durin",
      id: "durin.skill.binary_formula.purity_transformation",
      kind: "damage",
      label: "二元式·聚分熔炼 / 转变·白化之是单次命中（无反应）",
      sourceActionId: "durin.skill.binary_formula.purity_transformation",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "单次白化E与白/黑龙后台单跳；每种龙伤提供无反应、水底蒸发、冰底融化。形态全部手选，不匹配不生成伤害。A4按最终攻击提高本体倍率（最高75%），再另加C1等基础加值；命座累计，C6减防与无视防御区分白黑形态。默认本次额度充足，不推演循环或跨动作消耗。",
  label: durinDefinition.name,
  status: "verified",
  talentLevelConstellationBonuses: durinConstellationProjection.talentLevelConstellationBonuses
}
