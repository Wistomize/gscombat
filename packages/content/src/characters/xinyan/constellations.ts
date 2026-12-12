import { declareHitCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/xinyan.json"
const c6Action = "xinyan.constellation.6.rockin_in_a_flame.charged_attack.looping_hit"

/** Owns cumulative talents, the C2 shield capability and the existing physical charged hit. */
export const xinyanConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Xinyan", rank: 1 }, clauses: [{ id: "xinyan.c1.attack-speed",
    summary: "暴击后5秒内普攻及重击攻速提高12%，每5秒一次。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "用户确认不把攻速折算为单次伤害，不新增攻速指标。" }] },
  { source: { characterId: "Xinyan", rank: 2 }, clauses: [
    { id: "xinyan.c2.burst-physical-critical-rate", summary: "叛逆刮弦物理伤害暴击率提高100%。", status: "implemented",
      evidence: [`${source}#c2`], execution: { actionEffects: [{
        activation: "automatic", id: "xinyan.constellation.2.impromptu_opening.initial_strum.crit_rate",
        label: "C2 · 开场即兴段：叛逆刮弦初段物理伤害暴击率 +100%",
        source: { characterId: "Xinyan", kind: "character", minimumSourceConstellation: 2 },
        target: "critRate", critRateScope: "hit",
        targetFilter: { actionIds: ["xinyan.burst.riff_revolution.initial_strum"], elements: ["physical"],
          recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 1 }
      }] } },
    { id: "xinyan.c2.level-three-shield", summary: "施放Q时形成三级护盾·舞遍节拍。", status: "implemented",
      evidence: [`${source}#c2`, "沿用三级盾基础量及可持续战技命中能力，不把Q提供的盾再累计为第二份盾量。"],
      execution: { capabilities: [{
        ...declareHitCapability("xinyan.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true, "any"),
        id: "xinyan.kit.constellation-sustained-skill-hits",
        skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 }, minimumSourceConstellation: 2
      }] } }
  ] },
  { source: { characterId: "Xinyan", rank: 3 }, clauses: [{ id: "xinyan.c3.skill-level",
    summary: "热情拂扫等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Xinyan", rank: 4 }, clauses: [{ id: "xinyan.c4.physical-resistance-reduction",
    summary: "热情拂扫挥舞命中后，敌人物理抗性降低15%，持续12秒。", status: "implemented",
    evidence: [`${source}#c4`, "用户确认E命中后的敌方减益默认已准备，前后台物伤均可使用。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "xinyan.constellation.4.wildfire_rhythm.sweeping_fervor.physical_resistance_reduction",
      label: "节奏的传染 · C4 热情拂扫已命中，敌人物理抗性降低15%",
      source: { characterId: "Xinyan", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认挥舞已命中，12秒减抗已准备；不限制受益伤害的前后台位置。" },
      target: "enemyResistanceReduction", targetFilter: { elements: ["physical"] }, value: { kind: "fixed", value: 0.15 }
    }] } }] },
  { source: { characterId: "Xinyan", rank: 5 }, clauses: [{ id: "xinyan.c5.burst-level",
    summary: "叛逆刮弦等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Xinyan", rank: 6 }, clauses: [
    { id: "xinyan.c6.charged-defense-conversion", summary: "进行重击时基于最终防御的50%获得攻击力加成。",
      status: "implemented", evidence: [`${source}#c6`],
      execution: { actionEffects: [{
        activation: "automatic", id: "xinyan.constellation.6.rockin_in_a_flame.charged_attack.defense_to_flat_attack",
        label: "地狱里摇摆 · C6 重击时基于50%防御力获得攻击力加成",
        source: { characterId: "Xinyan", kind: "character", minimumSourceConstellation: 6 },
        target: "flatAttack", targetFilter: { actionIds: [c6Action], recipientSourceRelation: "source" },
        value: { kind: "source_final_defense", multiplier: { kind: "fixed", value: 0.5 } }
      }], references: [
        { kind: "scenario_parameter", actionId: c6Action, parameterId: "c6-charged-attack-current", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: c6Action }
      ] } },
    { id: "xinyan.c6.stamina-reduction", summary: "重击体力消耗降低30%。", status: "out_of_scope",
      evidence: [`${source}#c6`], reason: "体耗不改变当前单次伤害，不模拟连续重击时长。" }
  ] }
]

export const xinyanConstellationProjection = projectCombatConstellations(xinyanConstellations)
