import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/flins.json"

/** Cumulative ranks share the ordinary ATK/EM, enemy-debuff and lunar-elevation pipelines. */
export const flinsConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Flins", rank: 1 }, clauses: [
    { id: "flins.c1.spearstorm-cooldown", summary: "北国枪阵基础冷却缩短至4秒，仍不受其他冷却效果影响。",
      status: "implemented", evidence: [source + "#c1", "用户批准仅豁免外部冷却修改与重置，自身C1按6秒×2/3。"],
      execution: { capabilities: [{
        ...declareSkillCastCapability("flins.c1.spearstorm", 7, {
          initialUses: 2, nonDamagingInitialUses: 1, cooldownMultiplier: 2 / 3, ignoreExternalCooldownModifiers: true
        }), sourceFieldPresence: "on_field", minimumSourceConstellation: 1
      }] } },
    { id: "flins.c1.lunar-energy", summary: "全队触发月感电为本人回复8能量，每5.5秒至多一次。",
      status: "out_of_scope", evidence: [source + "#c1"], reason: "不模拟能量循环，不把回能当充能效率或直接伤害。" }
  ] },
  { source: { characterId: "Flins", rank: 2 }, clauses: [
    { id: "flins.c2.independent-lunar-charged", summary: "北国枪阵后6秒内下次普攻命中，额外造成50%攻击力月感电。",
      status: "out_of_scope", evidence: [source + "#c2", "用户明确不新增该段指标。"],
      reason: "按用户决定不新增独立指标；明确未计入，也不合并到两项雷霆交响。" },
    { id: "flins.c2.electro-resistance", summary: "满辉且本人前台雷攻击命中后，敌人雷抗降低25%，持续7秒。",
      status: "implemented", evidence: [source + "#c2", "用户确认此前本人前台命中已准备，退场后窗口仍有效。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "flins.constellation.2.electro_resistance_reduction",
        label: "渡越魍魉之墙 · C2满辉本人前台雷攻击命中后（7秒内敌人雷抗降低25%）",
        source: { characterId: "Flins", kind: "character", minimumSourceConstellation: 2 },
        condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
            kind: "damage_hit", provider: "source", recipient: "source", elements: ["electro"]
          } }, explanation: "只验证菲林斯本人此前前台雷元素命中，7秒减抗窗口已准备；实际退场不清除，队友前后台可用。" },
        target: "enemyResistanceReduction", targetFilter: { elements: ["electro"] }, value: { kind: "fixed", value: 0.25 }
      }] } }
  ] },
  { source: { characterId: "Flins", rank: 3 }, clauses: [{ id: "flins.c3.burst-level",
    summary: "旧仪·夜客致访等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Flins", rank: 4 }, clauses: [
    { id: "flins.c4.mastery-conversion", summary: "A4改为攻击力10%转精通，最高220，替换原8%／160。",
      status: "implemented", evidence: [source + "#c4"], execution: { actionEffects: [{
        activation: "automatic", exclusivity: { group: "flins-attack-to-elemental-mastery", variant: "constellation-4", automaticPriority: 1 },
        id: "flins.constellation.4.whispers_of_the_spectral_flame.elemental_mastery",
        label: "荒山嘶啭之夜 · C4攻击力的10%转为元素精通（至多220点）",
        source: { characterId: "Flins", kind: "character", minimumSourceAscension: 4, minimumSourceConstellation: 4 },
        target: "elementalMastery", targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "source_final_attack", maximumValue: { kind: "fixed", value: 220 },
          multiplier: { kind: "fixed", value: 0.1 }, sourceAttackSnapshotEffectIds: ["flins.constellation.4.attack_percent"] }
      }] } },
    { id: "flins.c4.attack-percent", summary: "本人攻击力提高20%。", status: "implemented", evidence: [source + "#c4"],
      execution: { actionEffects: [{
        activation: "automatic", id: "flins.constellation.4.attack_percent", label: "荒山嘶啭之夜 · C4攻击力提升20%",
        source: { characterId: "Flins", kind: "character", minimumSourceConstellation: 4 },
        target: "attackPercent", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.2 }
      }] } }
  ] },
  { source: { characterId: "Flins", rank: 5 }, clauses: [{ id: "flins.c5.skill-level",
    summary: "古律·孤灯遗秘等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Flins", rank: 6 }, clauses: [
    { id: "flins.c6.self-lunar-elevation", summary: "本人月感电伤害擢升35%。", status: "implemented", evidence: [source + "#c6"],
      execution: { actionEffects: [{
        activation: "automatic", id: "flins.constellation.6.self_lunar_charged_elevation",
        label: "歌与亡者之舞 · C6菲林斯月感电反应伤害擢升35%",
        source: { characterId: "Flins", kind: "character", minimumSourceConstellation: 6 },
        target: "specialReactionElevation", targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["lunar_charged"] },
        value: { kind: "fixed", value: 0.35 }
      }] } },
    { id: "flins.c6.party-lunar-elevation", summary: "满辉全队月感电伤害擢升10%，本人可与35%累计。",
      status: "implemented", evidence: [source + "#c6"], execution: { actionEffects: [{
        activation: "automatic", condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
        id: "flins.constellation.6.team_lunar_charged_elevation", label: "歌与亡者之舞 · C6满辉全队月感电反应伤害擢升10%",
        source: { characterId: "Flins", kind: "character", minimumSourceConstellation: 6 },
        target: "specialReactionElevation", targetFilter: { specialReactionKinds: ["lunar_charged"] },
        value: { kind: "fixed", value: 0.1 }
      }] } }
  ] }
]

export const flinsConstellationProjection = projectCombatConstellations(flinsConstellations)
