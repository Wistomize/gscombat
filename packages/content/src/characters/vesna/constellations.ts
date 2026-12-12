import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { declareSkillCastCapability } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { vesnaRadiance } from "./preparation.js"
import { vesnaTranspositionId } from "./transposition.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/vesna.json"

/** Six-rank ownership, without merging C6's separately operated Transposition into the existing skill. */
export const vesnaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Vesna", rank: 1 }, clauses: [{
    id: "vesna.c1.armed-stellar-bonus", status: "implemented",
    summary: "巡风列装模式下本人星扩散反应伤害提高20%；现有E/Q指标均采用本人前台列装快照。",
    evidence: [source + "#c1"], execution: { actionEffects: [{
      id: "vesna.constellation.1.stellar", label: "送冬的华宴 · 巡风列装星扩散伤害",
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceConstellation: 1 },
      requiresSourceOnField: true, target: "specialReactionDamageBonus",
      targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_swirl"] }, value: { kind: "fixed", value: 0.2 }
    }] }
  }, {
    id: "vesna.c1.skill-opportunities", status: "implemented",
    summary: "最高境界翔风剑上限由三次改为四次，且本轮首次最高境界不耗剑气。",
    evidence: [source + "#c1"], execution: { capabilities: [{
      ...declareSkillCastCapability("vesna.constellation.1", 12, { castsPerUse: 7, nonDamagingInitialUses: 0 }),
      minimumSourceConstellation: 1
    }] }
  }] },
  { source: { characterId: "Vesna", rank: 2 }, clauses: [{
    id: "vesna.c2.full-discipline", status: "implemented",
    summary: "突破一后进入列装即获得满整肃；满层时本人攻击提高40%。现有指标沿既定满六层快照，退场不保留。",
    evidence: [source + "#c2"], execution: { actionEffects: [{
      id: "vesna.constellation.2.attack", label: "迎春的轮舞 · 满整肃攻击力",
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceAscension: 1, minimumSourceConstellation: 2 },
      requiresSourceOnField: true, target: "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.4 }
    }] }
  }] },
  { source: { characterId: "Vesna", rank: 3 }, clauses: [{
    id: "vesna.c3.skill-level", status: "implemented", summary: "操典·制胜有道等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Vesna", rank: 4 }, clauses: [{
    id: "vesna.c4.composition", status: "implemented",
    summary: "突破四且辉映星扩散时，A4按实际队伍元素数获得的攻击/精通改为三倍；只追加两倍，不重复加原值。",
    evidence: [source + "#c4"], execution: { actionEffects:
      [1, 2, 3, 4].flatMap(count => [false, true].map((other): CombatActionEffect => ({
        id: `vesna.constellation.4.composition.${count}.${other}`, label: "先代的荣膺 · 冬之凯风额外两倍",
        activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceAscension: 4, minimumSourceConstellation: 4 },
        lifecycle: vesnaRadiance, condition: { kind: "team_element_count", elements: other ? ["pyro", "hydro", "electro", "geo", "dendro"] : ["cryo", "anemo"],
          minimum: count, maximum: count },
        target: other ? "elementalMastery" : "attackPercent", targetFilter: { recipientSourceRelation: "source" },
        value: { kind: "fixed", value: count * (other ? 50 : 0.12) }
      }))) }
  }] },
  { source: { characterId: "Vesna", rank: 5 }, clauses: [{
    id: "vesna.c5.burst-level", status: "implemented", summary: "致礼·献予女皇陛下等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Vesna", rank: 6 }, clauses: [{
    id: "vesna.c6.elevation", status: "implemented", summary: "本人星扩散伤害擢升20%，独立于普通增伤和反应增伤。",
    evidence: [source + "#c6"], execution: { actionEffects: [{
      id: "vesna.constellation.6.elevation", label: "不移的赤忱 · 星扩散擢升",
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceConstellation: 6 },
      target: "specialReactionElevation", targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_swirl"] },
      value: { kind: "fixed", value: 0.2 }
    }] }
  }, {
    id: "vesna.c6.transposition", status: "implemented",
    summary: "最高境界翔风剑后5秒内可另行操作变移：150%攻击风伤、200%攻击灵剑；列装中另唤风翎。",
    evidence: [source + "#c6", "用户批准独立变移合计；按列装及最高阶翔风剑后5秒窗口准备，不并入原E或Q。",
      "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Vesna/index.tsx"],
    execution: { references: [
      { kind: "metric", metricId: vesnaTranspositionId },
      ...["transposition", "ordinary-spirit-blade", "stellar-spirit-blade"].map(eventId =>
        ({ kind: "event" as const, actionId: vesnaTranspositionId, eventId }))
    ], actionEffects: [{
      id: "vesna.constellation.6.transposition.windpinion", label: "不移的赤忱 · 巡风列装内变移唤出的风翎（战技伤害）",
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceConstellation: 6 },
      requiresSourceOnField: true, target: "additionalDamageEvent",
      targetFilter: { actionIds: [vesnaTranspositionId], recipientSourceRelation: "source" },
      value: { kind: "additional_damage_event", coefficient: { kind: "fixed", value: 0 },
        sourceAttackSnapshot: "after_share", recipientFinalAttackFlatDamageMultiplier: {
          kind: "talent_parameter", parameter: { id: "windpinion", groupId: "skill", parameterIndex: 9,
            source: "talent", talentSlot: "skill" }
        }, scalingStat: "attack", talentSlot: "skill", element: "anemo", canCrit: true,
        expectedTriggerProbability: 1, reactionPolicy: "none"
      }
    }] }
  }] }
]

export const vesnaConstellationProjection = projectCombatConstellations(vesnaConstellations)
