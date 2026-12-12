import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { chascaConstellationProjection, chascaConstellations } from "./constellations.js"
import { chascaDefinition } from "./definition.js"

export const chascaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "chasca.kit.burst-energy-spend", label: "元素爆发扣能准备（冷却读取固定数据）", kind: "energy_spend",
      energySpend: { burstCooldownParameterIndex: 3 }, recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("chasca", 5),
    ...declareWeaponHitCapabilities(chascaDefinition),
    declareHitCapability("chasca.kit.skill_burst_hits", "灵缰共鸣初始战技与爆发命中准备", ["skill", "burst"], ["anemo"]),
  ],
  actions: [
    {
      characterId: "Chasca",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.480078, talentLevel: 1 },
            { expectedCoefficient: 0.948991, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "chasca.normal.auto.first_hit",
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
      characterId: "Chasca",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "spirit-reins-shadow-hunt-resonance-damage",
          id: "resonance-aoe",
          snapshotChecks: [
            { expectedCoefficient: 0.6, talentLevel: 1 },
            { expectedCoefficient: 1.08, talentLevel: 10 }
          ]
        }
      ],
      element: chascaDefinition.element,
      evaluator: "declared_direct",
      id: "chasca.skill.spirit_reins_shadow_hunt.resonance.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "spirit-reins-shadow-hunt-resonance-damage",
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
  characterId: "Chasca",
  constellations: chascaConstellations,
  metrics: [
    {
      actionId: "chasca.skill.spirit_reins_shadow_hunt.resonance.initial_hit",
      characterId: "Chasca",
      id: "chasca.skill.spirit_reins_shadow_hunt.resonance.initial_hit",
      kind: "damage",
      label: "灵缰追影 / 共鸣单次命中（无反应）",
      sourceActionId: "chasca.skill.spirit_reins_shadow_hunt.resonance.initial_hit",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "当前展示灵缰追影施放时的共鸣初始风伤，不预设反应；倍率读取skill[0]及累计有效E等级，1级60%、10级108%，C3加级正常计入。底层另保留普攻首段。按用户决定暂缓随机装填、附灵转化与多重瞄准子弹指标；C1/C2/C4/C6相关子弹效果明确未计入，不误加到共鸣初段。C5的Q加级由统一天赋链路保留，但当前没有Q伤害指标；不推算蓄力、回能、飞行资源与整轮次数。",
  label: chascaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: chascaConstellationProjection.talentLevelConstellationBonuses
}
