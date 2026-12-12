import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/ineffa.json"
const formulas =
  "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Ineffa/index.tsx"
const test = "packages/analyzer/test/integration/ineffa-constellations.test.ts"
const c2ActionId = "ineffa.constellation.2.punishment_edict.lunar_charged"
const c6ActionId = "ineffa.constellation.6.a_dawning_morn_for_you.additional_lunar_charged"

/** Owns Ineffa's cumulative constellations without merging independent Lunar-Charged events. */
export const ineffaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Ineffa", rank: 1 },
    clauses: [{
      id: "ineffa.c1.carrier-flow-party-lunar-charged-bonus",
      summary: "展开光流屏障后，全队获得20秒载流复合；每100点伊涅芙攻击力提高2.5%月感电反应伤害，上限50%。",
      evidence: [`${source}#c1`, `${formulas}#L127-L143`, "自有SQLite constellation1=[0.025,0.5,20]。", test],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "maximum_reachable",
          id: "ineffa.constellation.1.lunar_charged_damage_bonus",
          label: "循环整流引擎 · C1展开光流屏障后全队月感电反应伤害提升",
          source: { characterId: "Ineffa", kind: "character", minimumSourceConstellation: 1 },
          target: "specialReactionDamageBonus",
          targetFilter: { specialReactionKinds: ["lunar_charged"] },
          value: {
            kind: "source_final_attack",
            maximumValue: { kind: "fixed", value: 0.5 },
            multiplier: { kind: "fixed", value: 0.00025 }
          }
        }]
      }
    }]
  },
  {
    source: { characterId: "Ineffa", rank: 2 },
    clauses: [
      {
        id: "ineffa.c2.punishment-edict-independent-lunar-charged",
        summary: "元素爆发命中一名敌人施加惩戒敕谕，短暂间隔后或该敌人被击败时，独立造成300%伊涅芙攻击力的月感电伤害。",
        evidence: [`${source}#c2`, `${formulas}#L179-L185`, "自有SQLite constellation2[0]=3；用户确认新增独立单次指标。", test],
        status: "implemented",
        execution: { references: [
          { kind: "metric", metricId: c2ActionId },
          { kind: "event", actionId: c2ActionId, eventId: "punishment-edict-lunar-charged" },
          { kind: "scaling_term", actionId: c2ActionId, damagePartId: "punishment-edict-lunar-charged", index: 0 }
        ] }
      },
      {
        id: "ineffa.c2.burst-optical-flow-shield",
        summary: "施放元素爆发时也为附近的当前场上角色赋予光流屏障，吸收量仍读取同一战技护盾公式。",
        evidence: [`${source}#c2`, "复用已有护盾指标，新增获取途径不叠加两份护盾吸收量。", test],
        status: "implemented",
        execution: {
          capabilities: [{
            id: "ineffa.constellation.2.burst-optical-flow-shield",
            label: "C2元素爆发展开光流屏障保护实际前台角色",
            kind: "shield",
            minimumSourceConstellation: 2,
            recipient: "on_field",
            sourceFieldPresence: "any",
            sustained: true
          }]
        }
      }
    ]
  },
  {
    source: { characterId: "Ineffa", rank: 3 },
    clauses: [{
      id: "ineffa.c3.skill-level",
      summary: "涤净模式·稳态载频等级提高3级，至多15级；战技伤害与光流屏障吸收量同时读取有效等级。",
      evidence: [`${source}#c3`, test],
      status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Ineffa", rank: 4 },
    clauses: [{
      id: "ineffa.c4.lunar-charged-energy-restoration",
      summary: "己方角色触发月感电时，伊涅芙恢复5点元素能量，每4秒至多一次。",
      evidence: [`${source}#c4`, "自有SQLite constellation4=[5,4]。"],
      status: "out_of_scope",
      reason: "固定回能影响循环资源，不是元素充能效率或当前单次伤害增益；不推断触发次数与循环总量。"
    }]
  },
  {
    source: { characterId: "Ineffa", rank: 5 },
    clauses: [{
      id: "ineffa.c5.burst-level",
      summary: "至高律令·全域扫灭等级提高3级，至多15级；不提高固定倍率的独立月感电。",
      evidence: [`${source}#c5`, test],
      status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }]
  },
  {
    source: { characterId: "Ineffa", rank: 6 },
    clauses: [
      {
        id: "ineffa.c6.thundercloud-independent-lunar-charged",
        summary: "本人处于载流复合时，附近雷暴云雷击后造成135%最终攻击力的独立月感电；前后台皆可触发。",
        evidence: [`${source}#c6`, `${formulas}#L186-L192`, "自有SQLite constellation6[0]=1.35，直接作为自身基础倍率。", test],
        status: "implemented",
        execution: { references: [
          { kind: "metric", metricId: c6ActionId },
          { kind: "event", actionId: c6ActionId, eventId: "a-dawning-morn-for-you-lunar-charged" },
          { kind: "scaling_term", actionId: c6ActionId, damagePartId: "a-dawning-morn-for-you-lunar-charged", index: 0 },
          { kind: "scenario_parameter", actionId: c6ActionId, parameterId: "c6-carrier-flow-composite-ready",
            field: "rangeBySourceConstellation", index: 0 }
        ] }
      },
      {
        id: "ineffa.c6.trigger-cooldown",
        summary: "额外月感电每3.5秒至多触发一次。",
        evidence: [`${source}#c6`, "沿用已维护独立指标的单次触发已准备口径。"],
        status: "out_of_scope",
        reason: "保留一次独立触发，不用3.5秒冷却推断多次命中或完整循环伤害。"
      }
    ]
  }
]

export const ineffaConstellationProjection = projectCombatConstellations(ineffaConstellations)
