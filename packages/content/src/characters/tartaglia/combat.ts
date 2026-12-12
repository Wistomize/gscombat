import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { tartagliaConstellationProjection, tartagliaConstellations } from "./constellations.js"
import { tartagliaDefinition } from "./definition.js"

export const tartagliaCombatCoverage: CharacterCombatCoverage = {
  constellations: tartagliaConstellations,
  capabilities: [
    { id: "tartaglia.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "tartaglia.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 4 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("tartaglia", 13),
    ...declareWeaponHitCapabilities(tartagliaDefinition),
    declareHitCapability("tartaglia.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
    ...tartagliaConstellationProjection.capabilities
  ],
  actions: [
    {
      characterId: "Tartaglia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.4128, talentLevel: 1 },
            { expectedCoefficient: 0.816, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "tartaglia.normal.auto.first_hit",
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
      characterId: "Tartaglia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "foul-legacy-raging-tide-stance-activation-damage",
          id: "foul-legacy-raging-tide-stance-activation",
          snapshotChecks: [
            { expectedCoefficient: 0.72, talentLevel: 1 },
            { expectedCoefficient: 1.296, talentLevel: 10 }
          ]
        }
      ],
      element: tartagliaDefinition.element,
      evaluator: "declared_direct",
      id: "tartaglia.skill.foul_legacy_raging_tide.stance_activation",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "foul-legacy-raging-tide-stance-activation-damage",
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
      attackKind: "normal",
      characterId: "Tartaglia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "foul-legacy-raging-tide-melee-normal-first-hit-damage",
          id: "foul-legacy-raging-tide-melee-normal-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.38872, talentLevel: 1 },
            { expectedCoefficient: 0.7684, talentLevel: 10 }
          ]
        }
      ],
      element: tartagliaDefinition.element,
      evaluator: "declared_direct",
      id: "tartaglia.skill.foul_legacy_raging_tide.melee_normal.first_hit",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "foul-legacy-raging-tide-melee-normal-first-hit-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Tartaglia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "havoc-obliteration-melee-burst-damage",
          id: "havoc-obliteration-melee-burst",
          snapshotChecks: [
            { expectedCoefficient: 4.64, talentLevel: 1 },
            { expectedCoefficient: 8.352, talentLevel: 10 }
          ]
        }
      ],
      element: tartagliaDefinition.element,
      evaluator: "declared_direct",
      id: "tartaglia.burst.havoc_obliteration.melee_burst",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "havoc-obliteration-melee-burst-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_forward" },
      characterId: "Tartaglia",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "havoc-obliteration-melee-burst-damage",
          id: "havoc-obliteration-melee-burst",
          snapshotChecks: [
            { expectedCoefficient: 4.64, talentLevel: 1 },
            { expectedCoefficient: 8.352, talentLevel: 10 }
          ]
        }
      ],
      element: tartagliaDefinition.element,
      evaluator: "declared_direct",
      id: "tartaglia.burst.havoc_obliteration.melee_burst.pyro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "havoc-obliteration-melee-burst-damage",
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
  characterId: "Tartaglia",
  metrics: [
    {
      actionId: "tartaglia.skill.foul_legacy_raging_tide.melee_normal.first_hit",
      characterId: "Tartaglia",
      id: "tartaglia.skill.foul_legacy_raging_tide.melee_normal.first_hit",
      kind: "damage",
      label: "魔王武装·狂澜 / 近战一段（无反应）",
      sourceActionId: "tartaglia.skill.foul_legacy_raging_tide.melee_normal.first_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "tartaglia.burst.havoc_obliteration.melee_burst.pyro_aura_vaporize",
      characterId: "Tartaglia",
      id: "tartaglia.burst.havoc_obliteration.melee_burst.pyro_aura_vaporize",
      kind: "damage",
      label: "极恶技·尽灭闪 / 近战火底蒸发",
      sourceActionId: "tartaglia.burst.havoc_obliteration.melee_burst.pyro_aura_vaporize",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "近战首刀读取有效E的skill[1]，伤害类别为普攻；近战Q读取有效Q的burst[0]，蒸发指标假设目标已有火附着。"
    + "诸武精通为全队普通攻击天赋加一级，不改写配置，不提高近战首刀的E倍率。C3/C5累计提高E/Q等级。"
    + "装备施放机会沿用最短退场冷却6秒，C1缩短20%；C6默认近战Q后已退回远程，仅计一次重置。"
    + "C4独立断流斩/闪按用户决定暂未计入，不合入首刀或Q；不模拟站场时长、能量循环或多次伤害。",
  label: tartagliaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: tartagliaConstellationProjection.talentLevelConstellationBonuses,
  teamTalentLevelBonuses: [{
    id: "tartaglia.passive.master_of_weaponry.normal_level", label: "诸武精通 · 全队普通攻击等级提高1级",
    source: { characterId: "Tartaglia" }, talentSlot: "normal", value: 1
  }]
}
