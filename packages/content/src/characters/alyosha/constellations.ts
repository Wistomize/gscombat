import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { huntersPrecisionParameter } from "./parameters.js"
import { alyoshaStellarFrontierLifecycle } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/alyosha.json"
/** 累计命座使用已确认的自动满层与真实前台口径，辅助指标引用同一执行。 */
export const alyoshaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Alyosha", rank: 1 }, clauses: [{
    id: "alyosha.c1.energy", status: "out_of_scope",
    summary: "附近队伍角色触发雷元素相关反应后为本人恢复15能量，每18秒至多一次。",
    evidence: [source + "#c1"], reason: "回能与循环不折算为充能效率或额外伤害次数。"
  }] },
  { source: { characterId: "Alyosha", rank: 2 }, clauses: [{
    id: "alyosha.c2.duration-and-marks", status: "out_of_scope",
    summary: "Q持续时间延长6秒；图加林每次攻击前施加一个弋猎印记，但该施加效果不会激活已有印记。",
    evidence: [source + "#c2"], reason: "当前辅助指标报告单次增益/治疗，不将持续时间、上标次数或触发频率合成单次数值。"
  }] },
  { source: { characterId: "Alyosha", rank: 3 }, clauses: [{
    id: "alyosha.c3.skill-level", status: "implemented",
    summary: "伏袭霆击等级提高3级，最高15级；猎者之准读取累计有效E等级。",
    evidence: [source + "#c3", "配置E10在C3及以上读取E13，单层25.016%，不再读取E10的21.2%。"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Alyosha", rank: 4 }, clauses: [{
    id: "alyosha.c4.lowest-hp-healing", status: "implemented",
    summary: "图加林攻击时，另为附近生命值比例最低的队伍角色治疗60%本人攻击；已有独立治疗指标。",
    evidence: [source + "#c4", "保留独立60%来源最终攻击治疗，由用户指定附近最低生命比例受益者，不与前台A1合并或猜测队伍血量。"],
    execution: { references: [{ kind: "metric", metricId: "alyosha.constellation.4.tugarin.lowest_hp_party_member.healing" }] }
  }] },
  { source: { characterId: "Alyosha", rank: 5 }, clauses: [{
    id: "alyosha.c5.burst-level", status: "implemented",
    summary: "守猎进踞等级提高3级，最高15级，不提高按固定比例计算的天赋/C4治疗。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Alyosha", rank: 6 }, clauses: [{
    id: "alyosha.c6.hunters-precision", status: "implemented",
    summary: "猎者之准默认满两层；真实前台获得两份有效E加攻及100精通，辉映星超导可达时两份星赴险域共40%。",
    evidence: [source + "#c6", "2026-10-30用户确认自动满层且仅真实前台受益，三项辅助引用同一正式效果；不保留手选层数。"],
    execution: {
      actionEffects: [{
        activation: "automatic",
        id: "alyosha.constellation.6.hunters_precision.second_stack.attack_percent",
        label: "复夺旌幡 · C6猎者之准第2层攻击力提升",
        requiresRecipientOnField: true,
        source: { characterId: "Alyosha", kind: "character", minimumSourceConstellation: 6 },
        target: "attackPercent",
        value: { kind: "talent_parameter", parameter: huntersPrecisionParameter.reference }
      }, {
        activation: "automatic",
        id: "alyosha.constellation.6.hunters_precision.second_stack.stellar_superconduct_damage_bonus",
        label: "复夺旌幡 · C6猎者之准第2层星超导反应伤害提升20%",
        requiresRecipientOnField: true,
        lifecycle: alyoshaStellarFrontierLifecycle,
        source: { characterId: "Alyosha", kind: "character", minimumSourceConstellation: 6 },
        target: "specialReactionDamageBonus",
        targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 0.2 }
      }, {
        activation: "automatic",
        id: "alyosha.constellation.6.hunters_precision.elemental_mastery",
        label: "复夺旌幡 · C6满2层猎者之准使元素精通提升100点",
        requiresRecipientOnField: true,
        source: { characterId: "Alyosha", kind: "character", minimumSourceConstellation: 6 },
        target: "elementalMastery",
        value: { kind: "fixed", value: 100 }
      }],
      references: [
        { kind: "metric", metricId: "alyosha.constellation.6.hunters_precision.elemental_mastery" }
      ]
    }
  }] }
]

export const alyoshaConstellationProjection = projectCombatConstellations(alyoshaConstellations)
