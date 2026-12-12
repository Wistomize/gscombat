import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { freminetDefinition } from "./definition.js"
import { freminetConstellationProjection, freminetConstellations } from "./constellations.js"

export const freminetCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("freminet", 11),
    ...declareWeaponHitCapabilities(freminetDefinition),
    declareHitCapability("freminet.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
    {
      id: "freminet.burst.shadowhunters_ambush.skill-cast", label: "猎影潜袭 · 前台潜猎期间战技冷却缩短70%",
      kind: "skill_cast", recipient: "self", sourceFieldPresence: "on_field", sustained: false,
      skillCast: { cooldownParameterIndex: 11, cooldownMultiplier: 0.3 }
    },
    {
      id: "freminet.burst.shadowhunters_ambush.skill_reset", label: "猎影潜袭 · 本人前台已准备一次Q重置E",
      kind: "skill_reset", recipient: "self", sourceFieldPresence: "on_field", sustained: false
    }
  ],
  actions: [
    {
      characterId: "Freminet",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.842379, talentLevel: 1 },
            { expectedCoefficient: 1.665167, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "freminet.normal.auto.first_hit",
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
      characterId: "Freminet",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "pressurized-floe-upward-attack-damage",
          id: "pressurized-floe-upward-attack",
          snapshotChecks: [
            { expectedCoefficient: 0.8304, talentLevel: 1 },
            { expectedCoefficient: 1.49472, talentLevel: 10 }
          ]
        }
      ],
      element: freminetDefinition.element,
      evaluator: "declared_direct",
      id: "freminet.skill.pressurized_floe.upward_attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "pressurized-floe-upward-attack-damage",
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
      characterId: "Freminet",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "pressurized-floe-level-4-physical-damage",
          id: "pressurized-floe-level-4-physical",
          snapshotChecks: [
            { expectedCoefficient: 2.4344, talentLevel: 1 },
            { expectedCoefficient: 4.38192, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "freminet.skill.pressurized_floe.level_4.physical_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "pressurized-floe-level-4-physical-damage",
          parameterIndex: 10,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    ...freminetConstellationProjection.actionEffects,
    {
      activation: "automatic",
      id: "freminet.passive.parallel_condensers.shatter.pressurized_floe.damage_bonus",
      label: "并流式冷凝机关 · 此前已碎冰（高压粉碎伤害提高40%）",
      source: { characterId: "Freminet", kind: "character", minimumSourceAscension: 4 },
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
          kind: "reaction_trigger", reactionFamily: "any", provider: "source", recipient: "source",
          elements: ["cryo"], counterpartElements: ["hydro"]
        } },
        explanation: "按用户批准，具备水队友配合时默认此前已碎冰并处于5秒增益窗口；不判断敌人可冻结性、不读取当前冻结开关。只提高本人高压粉碎，不提高上挑或普攻，退场保留。"
      },
      target: "damageBonus",
      targetFilter: { actionIds: ["freminet.skill.pressurized_floe.level_4.physical_damage"], recipientSourceRelation: "source" },
      value: { kind: "talent_parameter", parameter: {
        groupId: "passive2", id: "parallel-condensers-pressure-damage-bonus", parameterIndex: 0,
        source: "talent", talentSlot: "passive"
      } }
    }
  ],
  constellations: freminetConstellations,
  characterId: "Freminet",
  metrics: [
    {
      actionId: "freminet.skill.pressurized_floe.level_4.physical_damage",
      characterId: "Freminet",
      id: "freminet.skill.pressurized_floe.level_4.physical_damage",
      kind: "damage",
      label: "浮冰增压 / 四阶压力物理命中（无反应）",
      sourceActionId: "freminet.skill.pressurized_floe.level_4.physical_damage",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "四阶高压粉碎为单次物理战技伤害，读取有效E的skill[10]；C1仅此命中增加15%暴击，不进入可分享面板。本人冰附着与水/雷队友有条件触发列明反应时，默认此前已叠满，C4本人18%攻击、C6本人36%暴伤自动准备并退场保留；只有火队友融化或队友独立反应不满足。突破四且有水队友时按用户口径默认此前已碎冰，高压粉碎获得40%普通增伤，不依赖当前冻结开关，不加上挑/N1。Q潜猎仅本人真实前台默认已准备，skill[11]10秒冷却乘0.3并计一次Q重置，仅用于装备机会；后台/未知前台回基础10秒、无Q重置。Q对霜寒的两倍倍率不加四阶，A1低于四阶的减冷却不叠入。C3加普攻、C5加E；C2回能不折算伤害。不新增低阶或霜寒指标，不推算叠压、反应时序及完整循环。",
  label: freminetDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: freminetConstellationProjection.talentLevelConstellationBonuses
}
