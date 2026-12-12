import type { CombatCapability } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/faruzan.json"

const c6AnemoCritDamageEffectId = "faruzan.constellation.6.prayerful_wind.anemo_crit_damage"

const c6PressurizedCollapseCapability: CombatCapability = {
  elements: ["anemo"],
  hitKinds: ["skill"],
  id: "faruzan.constellation.6.prayerful_wind.pressurized_collapse.skill_hit",
  kind: "damage_hit",
  label: "妙道合真 · C6 祈风之赐已准备，真实前台伤害命中触发风压坍陷（全队共享3秒间隔）",
  minimumSourceConstellation: 6,
  recipient: "self",
  sourceFieldPresence: "any",
  sustained: true,
  triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "source" }
}

/** Owns Faruzan's cumulative clauses and qualifies C6 equipment triggers through the actual foreground. */
export const faruzanConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Faruzan", rank: 1 },
    clauses: [{
      id: "faruzan.c1.hurricane-arrow.second-shot",
      summary: "一次疾风示现期间，蓄力完毕的瞄准射击至多可释放2枚飓烈箭。",
      evidence: [`${source}#c1`, "Faruzan/constellation1/0 = 1"],
      status: "unimplemented",
      reason: "用户确认本批不新增第二枚飓烈箭伤害指标，明确保留未计入；当前也没有对应飓烈箭及其风压坍陷动作，不能把战技初始命中乘2，也不能把它声明为两次战技施放。"
    }]
  },
  {
    source: { characterId: "Faruzan", rank: 2 },
    clauses: [{
      id: "faruzan.c2.polyhedron.duration",
      summary: "抟风秘道的赫耀多方面体存在时间延长6秒。",
      evidence: [`${source}#c2`, "Faruzan/constellation2/0 = 6"],
      status: "out_of_scope",
      reason: "持续时间不改变当前单次风伤加成、减抗或伤害数值，当前不模拟完整循环。"
    }]
  },
  {
    source: { characterId: "Faruzan", rank: 3 },
    clauses: [{
      id: "faruzan.c3.skill-level",
      summary: "非想风天的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, "packages/content/src/characters/faruzan/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Faruzan", rank: 4 },
    clauses: [{
      id: "faruzan.c4.pressurized-collapse.energy",
      summary: "风压坍陷风涡命中一名敌人恢复2点能量，每额外命中一名再恢复0.5点，一次至多恢复4点。",
      evidence: [`${source}#c4`, "Faruzan/constellation4 = [2, 0.5, 2]"],
      status: "out_of_scope",
      reason: "元素能量恢复与命中敌人数不写入单次伤害或充能效率，也不模拟循环。"
    }]
  },
  {
    source: { characterId: "Faruzan", rank: 5 },
    clauses: [{
      id: "faruzan.c5.burst-level",
      summary: "抟风秘道的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, "packages/content/src/characters/faruzan/combat.ts"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Faruzan", rank: 6 },
    clauses: [
      {
        id: "faruzan.c6.prayerful-wind.anemo-critical-damage",
        summary: "受祈风之赐影响的角色造成风元素伤害时，暴击伤害提高40%。",
        evidence: [`${source}#c6`, "Faruzan/constellation6/0 = 0.4"],
        status: "implemented",
        execution: {
          actionEffects: [{
            activation: "active",
            id: c6AnemoCritDamageEffectId,
            label: "C6 · 当前动作受祈风之赐影响：风元素暴击伤害 +40%",
            source: { characterId: "Faruzan", kind: "character", minimumSourceConstellation: 6 },
            target: "critDamage",
            targetFilter: { elements: ["anemo"] },
            value: { kind: "fixed", value: 0.4 }
          }]
        }
      },
      {
        id: "faruzan.c6.active-recipient.pressurized-collapse-capability",
        summary: "受祈风之赐影响的当前场上角色造成伤害时施加风压坍陷；全队共享3秒触发间隔。",
        evidence: [`${source}#c6`, "Faruzan/constellation6/1 = 3",
          "用户确认祈风之赐默认准备，以真实前台伤害命中能力证明触发；未知前台不推断。"],
        status: "implemented",
        execution: { capabilities: [c6PressurizedCollapseCapability] }
      },
      {
        id: "faruzan.c6.pressurized-collapse.damage",
        summary: "上述触发会造成一次按非想风天倍率结算的风压坍陷战技伤害。",
        evidence: [`${source}#c6`, "Faruzan/skill/1 = 风压坍陷伤害倍率"],
        status: "out_of_scope",
        reason: "用户已明确本批不新增风压坍陷伤害指标；该次独立伤害不计入现有指标。"
      }
    ]
  }
]
