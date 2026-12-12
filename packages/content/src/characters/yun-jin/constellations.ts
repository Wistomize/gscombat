import { declareSkillCastCapability } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yunjin.json"

const c2NormalDamageEffectId = "yun_jin.constellation.2.myriad_mise_en_scene.normal_attack_damage_bonus"
const c4DefenseEffectId = "yun_jin.constellation.4.ascend_cloud_hanger.crystallize.defense_percent"
const c6AttackSpeedMetricId =
  "yun_jin.constellation.6.decorous_harmony.flying_cloud_flag_formation.normal_attack_speed_bonus"

/** Owns Yun Jin's six ranks, including the reviewed party-composition preparation for C4. */
export const yunJinConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "YunJin", rank: 1 },
    clauses: [{
      id: "yun-jin.c1.skill-cooldown",
      summary: "旋云开相的冷却时间减少18%。",
      evidence: [`${source}#c1`, "YunJin/skill/5 = 9", "YunJin/constellation1/0 = 0.18",
        "用户2026-11-11批准接入原装备施放机会，保留装备各自窗口及外部减冷却组合，不新增开关。",
        "packages/analyzer/test/integration/analysis/constellation-equipment-observation.test.ts"],
      status: "implemented",
      execution: { capabilities: [{
        ...declareSkillCastCapability("yun-jin.c1", 5, { cooldownMultiplier: 0.82 }),
        label: "C1 · 旋云开相冷却缩短18%（装备施放机会）", minimumSourceConstellation: 1
      }] }
    }]
  },
  {
    source: { characterId: "YunJin", rank: 2 },
    clauses: [{
      id: "yun-jin.c2.after-burst.normal-attack-damage",
      summary: "施放破嶂见旌仪后，附近全队普通攻击伤害提高15%，持续12秒。",
      evidence: [`${source}#c2`, "YunJin/constellation2 = [0.15, 12]",
        "packages/analyzer/test/integration/characters/yun-jin-c2-current-action-effect.test.ts"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "active",
          id: c2NormalDamageEffectId,
          label: "诸般切末 · C2 施放破嶂见旌仪后普通攻击伤害加成（12秒）",
          source: { characterId: "YunJin", kind: "character", minimumSourceConstellation: 2 },
          target: "damageBonus",
          targetFilter: { attackKinds: ["normal"] },
          value: { kind: "fixed", value: 0.15 }
        }]
      }
    }]
  },
  {
    source: { characterId: "YunJin", rank: 3 },
    clauses: [{
      id: "yun-jin.c3.burst-level",
      summary: "破嶂见旌仪的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "packages/content/src/characters/yun-jin/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "YunJin", rank: 4 },
    clauses: [{
      id: "yun-jin.c4.after-crystallize.self-defense",
      summary: "云堇触发结晶或月结晶后，自身防御力提高20%，持续12秒；退场后保留。",
      evidence: [`${source}#c4`, "YunJin/constellation4 = [0.2, 12]",
        "packages/analyzer/test/integration/characters/yun-jin-cumulative-constellations.test.ts"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "automatic",
          id: c4DefenseEffectId,
          label: "昇堂吊云 · C4 队伍有火／水／雷／冰角色时默认已触发结晶或月结晶（自身防御力提高20%）",
          lifecycle: {
            kind: "any_of",
            alternatives: [
              { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "none", sourceFieldPresence: "any" }, applicability: { teamElements: ["pyro"] },
                explanation: "用户确认：队伍有火元素队友时，默认云堇已触发结晶或月结晶；离场保留12秒防御增益。" },
              { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "none", sourceFieldPresence: "any" }, applicability: { teamElements: ["hydro"] },
                explanation: "用户确认：队伍有水元素队友时，默认云堇已触发结晶或月结晶；离场保留12秒防御增益。" },
              { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "none", sourceFieldPresence: "any" }, applicability: { teamElements: ["electro"] },
                explanation: "用户确认：队伍有雷元素队友时，默认云堇已触发结晶或月结晶；离场保留12秒防御增益。" },
              { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
                trigger: { event: "none", sourceFieldPresence: "any" }, applicability: { teamElements: ["cryo"] },
                explanation: "用户确认：队伍有冰元素队友时，默认云堇已触发结晶或月结晶；离场保留12秒防御增益。" }
            ]
          },
          source: { characterId: "YunJin", kind: "character", minimumSourceConstellation: 4 },
          target: "defensePercent",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.2 }
        }]
      }
    }]
  },
  {
    source: { characterId: "YunJin", rank: 5 },
    clauses: [{
      id: "yun-jin.c5.skill-level",
      summary: "旋云开相的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "packages/content/src/characters/yun-jin/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "YunJin", rank: 6 },
    clauses: [{
      id: "yun-jin.c6.flag-formation.normal-attack-speed",
      summary: "处于飞云旗阵状态的角色，普通攻击速度提高12%。",
      evidence: [`${source}#c6`, "YunJin/constellation6/0 = 0.12"],
      status: "implemented",
      execution: { references: [
        { kind: "metric", metricId: c6AttackSpeedMetricId },
        { kind: "metric_term", metricId: c6AttackSpeedMetricId, field: "ratioConstellationBonuses", index: 0 }
      ] }
    }]
  }
]
