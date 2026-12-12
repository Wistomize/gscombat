import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/gaming.json"

/** Owns cumulative damage ranks and the user-approved prepared-overheal attack window. */
export const gamingConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Gaming", rank: 1 }, clauses: [{
    id: "gaming.c1.reunion-healing", status: "out_of_scope",
    summary: "璨焰金猊舞的猊兽·文仔成功与嘉明会合时，将为嘉明恢复15%生命值。",
    evidence: [source + "#c1", "用户确认本批只管增伤、不扩治疗相关指标；原有自疗能力仍保留。"],
    reason: "不新增会合自疗量或将15%生命混入伤害；原有Q/A1自疗能力仍可为装备提供资格。"
  }] },
  { source: { characterId: "Gaming", rank: 2 }, clauses: [{
    id: "gaming.c2.prepared-overheal-attack", status: "implemented",
    summary: "嘉明受到治疗时，若此次治疗回复量溢出，嘉明的攻击力将提升20%，持续5秒。",
    evidence: [source + "#c2", "用户确认攻击力默认开启；当前快照按此前治疗溢出、5秒窗口已准备。"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "gaming.constellation.2.plum_blossom_step.overheal.attack_percent",
          label: "步踏梅花 · C2 治疗量溢出后（嘉明攻击力提高20%，5秒）",
          source: { characterId: "Gaming", kind: "character", minimumSourceConstellation: 2 },
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
              kind: "healing", provider: "source", recipient: "source" } },
            explanation: "用户确认此前治疗溢出已准备；只给本人20%攻击，5秒内退场保留，不模拟溢出量。" },
          target: "attackPercent",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.2 }
        }
      ]
    }
  }] },
  { source: { characterId: "Gaming", rank: 3 }, clauses: [{
    id: "gaming.c3.skill-level", status: "implemented",
    summary: "瑞兽登高楼的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c3"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Gaming", rank: 4 }, clauses: [{
    id: "gaming.c4.energy", status: "out_of_scope",
    summary: "瑞兽登高楼的下落攻击·踏云献瑞命中敌人时，将为嘉明恢复2点元素能量。该效果每0.2秒至多触发一次。",
    evidence: [source + "#c4"],
    reason: "直接回能不等于充能效率，不改变指定单次下落伤害；不模拟能量和攻击频率。"
  }] },
  { source: { characterId: "Gaming", rank: 5 }, clauses: [{
    id: "gaming.c5.burst-level", status: "implemented",
    summary: "璨焰金猊舞的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c5"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Gaming", rank: 6 }, clauses: [{
    id: "gaming.c6.plunge-hit-crit", status: "implemented",
    summary: "踏云献瑞的暴击率提高20%、暴击伤害提高40%，不作为可分享面板。",
    evidence: [source + "#c6"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "gaming.constellation.6.charmed_cloudstrider.crit_damage",
          label: "C6 · 踏云献瑞暴击伤害 +40%",
          source: { characterId: "Gaming", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage",
          targetFilter: {
            actionIds: ["gaming.skill.bestial_ascent.plunging_attack_charmed_cloudstrider"],
            attackKinds: ["plunge"]
          },
          value: { kind: "fixed", value: 0.4 }
        },
        {
          activation: "automatic",
          id: "gaming.constellation.6.charmed_cloudstrider.crit_rate",
          label: "C6 · 踏云献瑞暴击率 +20%",
          source: { characterId: "Gaming", kind: "character", minimumSourceConstellation: 6 },
          target: "critRate", critRateScope: "hit",
          targetFilter: {
            actionIds: ["gaming.skill.bestial_ascent.plunging_attack_charmed_cloudstrider"],
            attackKinds: ["plunge"]
          },
          value: { kind: "fixed", value: 0.2 }
        }
      ]
    }
  }, { id: "gaming.c6.radius", status: "out_of_scope", summary: "踏云献瑞攻击范围提高。",
    evidence: [source + "#c6"], reason: "只计算一个目标，不把范围增加当伤害倍率或命中次数。"
  }] }
]

export const gamingConstellationProjection = projectCombatConstellations(gamingConstellations)
