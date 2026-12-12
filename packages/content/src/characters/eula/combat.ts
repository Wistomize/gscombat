import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { eulaDefinition } from "./definition.js"
import { eulaConstellationProjection, eulaConstellations } from "./constellations.js"

export const eulaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "eula.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("eula", 6),
    ...declareWeaponHitCapabilities(eulaDefinition),
    declareHitCapability("eula.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    {
      id: "eula.passive.wellspring_of_war.skill_reset", label: "战欲涌现 · 已准备E→Q→E的一次重置",
      kind: "skill_reset", minimumSourceAscension: 4, recipient: "self", sourceFieldPresence: "any", sustained: false
    },
    ...eulaConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "Eula",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "icetide-vortex-press-damage",
          id: "icetide-vortex-press-damage",
          snapshotChecks: [
            { expectedCoefficient: 1.464, talentLevel: 1 },
            { expectedCoefficient: 2.6352, talentLevel: 10 }
          ]
        }
      ],
      element: eulaDefinition.element,
      evaluator: "declared_direct",
      id: "eula.skill.icetide_vortex.press",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "icetide-vortex-press-damage",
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
      characterId: "Eula",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "glacial-illumination-initial-slash-damage",
          id: "glacial-illumination-initial-slash",
          snapshotChecks: [
            { expectedCoefficient: 2.456, talentLevel: 1 },
            { expectedCoefficient: 4.4208, talentLevel: 10 }
          ]
        }
      ],
      element: eulaDefinition.element,
      evaluator: "declared_direct",
      id: "eula.burst.glacial_illumination.initial_slash",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "glacial-illumination-initial-slash-damage",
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
      characterId: "Eula",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.897324, talentLevel: 1 },
            { expectedCoefficient: 1.77378, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "eula.normal.auto.first_hit",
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
      characterId: "Eula",
      damageKind: "direct",
      damageParts: [
        {
          id: "lightfall-sword-explosion",
          scalingTerms: [
            {
              coefficientParameterId: "lightfall-sword-base-damage",
              snapshotChecks: [
                { expectedCoefficient: 3.67048, talentLevel: 1 },
                { expectedCoefficient: 7.2556, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientMultiplierScenarioParameterId: "lightfall-sword-stack-count",
              coefficientParameterId: "lightfall-sword-damage-per-stack",
              snapshotChecks: [
                { expectedCoefficient: 0.74992, talentLevel: 1 },
                { expectedCoefficient: 1.4824, talentLevel: 10 }
              ],
              stat: "attack"
            }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "eula.burst.glacial_illumination.lightfall_sword.explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "lightfall-sword-base-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "lightfall-sword-damage-per-stack",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scenarioParameters: [
        {
          defaultValue: 0,
          id: "lightfall-sword-stack-count",
          label: "光降之剑最终实际能量层数",
          maximumValue: 30,
          minimumValue: 0,
          rangeBySourceConstellation: [
            {
              defaultValue: 5,
              maximumValue: 30,
              minimumSourceConstellation: 6,
              minimumValue: 5
            }
          ]
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Eula",
      damageKind: "direct",
      damageParts: [{
        id: "shattered-lightfall-sword-explosion", coefficientParameterId: "lightfall-sword-base-damage",
        snapshotChecks: [
          { expectedCoefficient: 3.67048, talentLevel: 1 },
          { expectedCoefficient: 7.2556, talentLevel: 10 }
        ]
      }],
      element: "physical", evaluator: "declared_direct", fieldPresence: "on_field",
      id: "eula.passive.roiling_rime.shattered_lightfall_sword.explosion", kind: "damage",
      parameterReferences: [{
        groupId: "burst", id: "lightfall-sword-base-damage", parameterIndex: 1, source: "talent", talentSlot: "burst"
      }],
      scalingStat: "attack", status: "verified", talentSlot: "burst",
      timeline: { duration: 1, damageEvents: [{
        at: 0, id: "shattered-lightfall-sword-explosion", damagePartId: "shattered-lightfall-sword-explosion",
        minimumSourceAscension: 1, snapshot: "hit",
        // SQLite Eula/passive1[0][0]: halve only Q's own base coefficient, not external flat additions.
        coefficientMultiplier: { kind: "fixed", multiplier: 0.5 }
      }] }
    }
  ],
  actionEffects: [
    ...eulaConstellationProjection.actionEffects,
    ...([{ element: "physical", parameterIndex: 3, label: "物理" },
      { element: "cryo", parameterIndex: 4, label: "冰元素" }] as const).map(({ element, parameterIndex, label }) => ({
      activation: "automatic" as const,
      id: `eula.skill.icetide_vortex.hold.${element}_resistance_reduction`,
      label: `冰潮的涡旋 · 长按消耗冷酷之心后的${label}减抗`,
      source: { characterId: "Eula", kind: "character" as const },
      lifecycle: {
        kind: "conditional" as const, preparation: "qualified" as const, retention: "retain_on_exit" as const,
        trigger: { event: "skill_cast" as const, sourceFieldPresence: "on_field" as const },
        explanation: "默认此前长按E已消耗冷酷之心，当前目标仍在7秒减抗窗口；敌方减益不随优菈退场清除，全队前后台按实际伤害元素消费。"
      },
      target: "enemyResistanceReduction" as const,
      targetFilter: { elements: [element] },
      value: { kind: "talent_parameter" as const, parameter: {
        groupId: "skill" as const, id: `icetide-vortex-${element}-resistance-reduction`,
        parameterIndex, source: "talent" as const, talentSlot: "skill" as const
      } }
    }))
  ],
  constellations: eulaConstellations,
  characterId: "Eula",
  metrics: [
    {
      actionId: "eula.burst.glacial_illumination.lightfall_sword.explosion",
      characterId: "Eula",
      id: "eula.burst.glacial_illumination.lightfall_sword.explosion",
      kind: "damage",
      label: "凝浪之光剑 / 光降之剑爆炸（物理、无反应、手填层数）",
      sourceActionId: "eula.burst.glacial_illumination.lightfall_sword.explosion",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "eula.passive.roiling_rime.shattered_lightfall_sword.explosion", characterId: "Eula",
      id: "eula.passive.roiling_rime.shattered_lightfall_sword.explosion", kind: "damage",
      label: "潮卷冰削 / 残缺光降之剑单次爆炸（物理、无反应）",
      sourceActionId: "eula.passive.roiling_rime.shattered_lightfall_sword.explosion", status: "verified", target: "enemy"
    }
  ],
  detail:
    "光降之剑大剑为有效Q的burst[1]加最终实际层数×burst[2]；C6输入5至30层，已包含初始5层和实际随机叠层，不再额外加5或乘1.5。A1残缺小剑独立以有效Q的burst[1]×50%乘最终攻击，属于物理爆发伤害、不读大剑层数，外部固定加值不乘50%，未突破一不生成。默认此前长按E已消耗冷酷之心，C1本人30%物伤及有效E物理/冰减抗仍在窗口内；退场保留，全队前后台可使用对应敌减抗，但不给消耗后的面板再加60%防御。C4仍默认关闭，只有选定目标命中前生命低于50%时为两类剑提供25%普通增伤，不加Q初始冰伤。A4突破四准备一次E→Q→E重置，仅影响装备机会；C2长按改用点按4秒，不再次缩短已有点按。C3/C5分别累计Q/E等级。不模拟切人引爆、命中叠层时序、完整循环或能量。",
  label: eulaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: eulaConstellationProjection.talentLevelConstellationBonuses
}
