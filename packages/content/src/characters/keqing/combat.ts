import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { keqingConstellationProjection, keqingConstellations } from "./constellations.js"
import { keqingDefinition } from "./definition.js"

const jadeStellarPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  explanation: "默认已施放天街巡游且处于8秒玉衡之贵窗口；施放时即生效，包含本次Q初始伤害，只提高本人属性，退场保留。"
}

export const keqingCombatCoverage: CharacterCombatCoverage = {
  constellations: keqingConstellations,
  capabilities: [
    { id: "keqing.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "keqing.kit.normal-infusion", label: "星斗归位雷附魔普攻重击", kind: "normal_attack_infusion", elements: ["electro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true, minimumSourceAscension: 1 },
    declareSkillCastCapability("keqing", 3, {"castsPerUse":2}),
    ...declareWeaponHitCapabilities(keqingDefinition),
    declareHitCapability("keqing.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Keqing",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "stellar-restoration-stiletto-damage",
          id: "stellar-restoration-stiletto-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.504, talentLevel: 1 },
            { expectedCoefficient: 0.9072, talentLevel: 10 }
          ]
        }
      ],
      element: keqingDefinition.element,
      evaluator: "declared_direct",
      id: "keqing.skill.stellar_restoration.stiletto_damage",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "stellar-restoration-stiletto-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      timeline: {
        damageEvents: [
          {
            at: 0,
            damagePartId: "stellar-restoration-stiletto-damage",
            elementalApplication: { icd: { kind: "none" } },
            id: "stellar-restoration-stiletto-damage",
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    },
    {
      characterId: "Keqing",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "stellar-restoration-recast-slash-damage",
          id: "stellar-restoration-recast-slash",
          snapshotChecks: [
            { expectedCoefficient: 1.68, talentLevel: 1 },
            { expectedCoefficient: 3.024, talentLevel: 10 }
          ]
        }
      ],
      element: keqingDefinition.element,
      evaluator: "declared_direct",
      id: "keqing.skill.stellar_restoration.recast_slash",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "stellar-restoration-recast-slash-damage",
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
      characterId: "Keqing",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "starward-sword-initial-hit-damage",
          id: "starward-sword-initial-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.88, talentLevel: 1 },
            { expectedCoefficient: 1.584, talentLevel: 10 }
          ]
        }
      ],
      element: keqingDefinition.element,
      evaluator: "declared_direct",
      id: "keqing.burst.starward_sword.initial_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "starward-sword-initial-hit-damage",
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
  actionEffects: [
    {
      activation: "automatic",
      id: "keqing.passive.aristocratic_dignity.crit_rate",
      label: "玉衡之贵 · 施放天街巡游后暴击率提高15%（8秒）",
      lifecycle: jadeStellarPreparation,
      source: { characterId: "Keqing", kind: "character", minimumSourceAscension: 4 },
      target: "critRate",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.15 }
    },
    {
      activation: "automatic",
      id: "keqing.passive.aristocratic_dignity.energy_recharge",
      label: "玉衡之贵 · 施放天街巡游后元素充能效率提高15%（8秒）",
      lifecycle: jadeStellarPreparation,
      source: { characterId: "Keqing", kind: "character", minimumSourceAscension: 4 },
      target: "energyRecharge",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.15 }
    },
    ...keqingConstellationProjection.actionEffects
  ],
  characterId: "Keqing",
  metrics: [
    {
      actionId: "keqing.skill.stellar_restoration.recast_slash",
      characterId: "Keqing",
      id: "keqing.skill.stellar_restoration.recast_slash",
      kind: "damage",
      label: "星斗归位 / 回刺斩（无反应）",
      sourceActionId: "keqing.skill.stellar_restoration.recast_slash",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "星斗归位回刺斩指标只计算已放置雷楔后的单次斩击，使用最终攻击×skill[1]；Lv1为168%，Lv10为302.4%，C5累计提高E等级。雷楔初次命中与Q初段仍保留原底层动作，不合成循环。突破四后玉衡之贵默认Q窗口已准备，施放时即获得本人15%暴击率与15%充能，Q当次初段同样受益；暴击率属于面板属性而非目标限定命中暴击。C4仅在当前队伍具备刻晴本人雷元素攻击触发反应的能力时，自动准备10秒25%攻击增益，不借用队友的反应资格。C6廉贞默认普攻、重击、战技、爆发四类独立窗口均已准备，本人雷伤增加24%；C3/C5累计加级，旧显式效果ID不重复叠加。已获得的自身增益退场保留，不给队友或改变实际前台。C1起点与终点的独立50%攻击雷伤按用户决定不计入，不新增指标、不合入回刺斩，也不赋予战技伤害身份；C2概率产球不折算为单次伤害。主指标保持无反应，既有雷附魔能力不代表新增普通攻击或雷暴连斩指标。",
  label: keqingDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: keqingConstellationProjection.talentLevelConstellationBonuses
}
