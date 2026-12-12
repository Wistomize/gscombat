import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { preparePruneRallyReaction } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/prune.json"

/** Six cumulative ranks, with approved preparation and an explicit exclusion for the unselected C4 bounce. */
export const pruneConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Prune", rank: 1 }, clauses: [{
    id: "prune.c1.energy", status: "out_of_scope",
    summary: "转化后的狩灾誓锤命中恢复2点元素能量，每1.8秒至多一次。",
    evidence: [source + "#c1"], reason: "回能不折算为充能效率、额外技能次数或单次伤害。"
  }] },
  { source: { characterId: "Prune", rank: 2 }, clauses: [{
    id: "prune.c2.hunting-attack", status: "implemented",
    summary: "寻猎期间先提高10%攻击，诱巫饵铃/转化锤每次命中再加5%，合计最多40%；重放Q清除旧效果。",
    evidence: [source + "#c2", "用户批准默认Q已进入寻猎并叠满40%，本人前后台保留。"],
    execution: { actionEffects: [{
      id: "prune.constellation.2.hunting.attack_percent", label: "整理杂乱的包袱，元素妙力果然 · C2寻猎满层攻击力",
      activation: "automatic", source: { kind: "character", characterId: "Prune", minimumSourceConstellation: 2 },
      target: "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.4 }
    }] }
  }] },
  { source: { characterId: "Prune", rank: 3 }, clauses: [{
    id: "prune.c3.burst-level", status: "implemented", summary: "铃鸣·狩魔之刻等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Prune", rank: 4 }, clauses: [{
    id: "prune.c4.converted-hammer-bounce", status: "out_of_scope",
    summary: "转化狩灾誓锤命中后再次弹起，造成80%攻击力的对应元素伤害。",
    evidence: [source + "#c4"], reason: "用户明确本批不新增弹跳伤害指标，不混入振铃鼓舞辅助增伤，明确未计入。"
  }] },
  { source: { characterId: "Prune", rank: 5 }, clauses: [{
    id: "prune.c5.skill-level", status: "implemented", summary: "叮铃铃·猎魔之音等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Prune", rank: 6 }, clauses: [{
    id: "prune.c6.hunting-duration", status: "out_of_scope", summary: "诱巫饵铃的寻猎模式延长4秒。",
    evidence: [source + "#c6"], reason: "延长持续时间不增加单次指标的段数，不推演完整循环。"
  }, {
    id: "prune.c6.rally-reaction-attack", status: "implemented",
    summary: "受振铃鼓舞角色触发反应后，布伦妮本人及当前场上其他受鼓舞角色获得350攻击，持续5秒。",
    evidence: [source + "#c6", "用户已批准按实际触发能力及唯一真实前台自动准备。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "prune.constellation.6.story_ending.resonant_ringing.reaction_triggered.flat_attack",
      label: "故事结尾在这儿，念给伙伴听完 · C6 振铃鼓舞角色触发反应后（自身与附近当前场上其他受振铃鼓舞角色攻击力+350，5秒）",
      source: { characterId: "Prune", kind: "character", minimumSourceConstellation: 6, minimumSourceAscension: 4 },
      lifecycle: { kind: "all_of", alternatives: [
        preparePruneRallyReaction({ kind: "reaction_trigger", reactionFamily: "any", provider: "party",
          recipient: "source", excludeSourceProvider: true }),
        { kind: "any_of", alternatives: [{
          kind: "conditional", preparation: "qualified", retention: "while_applicable",
          trigger: { event: "none", sourceFieldPresence: "any" },
          applicability: { recipientSourceRelation: "source" }, explanation: "布伦妮本人前后台均可获得一次350攻击"
        }, {
          kind: "conditional", preparation: "qualified", retention: "while_applicable",
          trigger: { event: "none", sourceFieldPresence: "any" },
          applicability: { recipientSourceRelation: "not_source", recipientFieldPresence: "on_field" },
          explanation: "其他受鼓舞队友只有真实前台获得350攻击，未知前台不分配"
        }] }
      ] },
      target: "flatAttack",
      value: { kind: "fixed", value: 350 }
    }] }
  }] }
]

export const pruneConstellationProjection = projectCombatConstellations(pruneConstellations)
