import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/varesa.json"
export const varesaHighPlungeActionId = "varesa.normal.fiery_passion.high_plunge.follow_up_strike"
export const varesaFieryKickActionId = "varesa.burst.guardian_of_the_sacred_mountain.fiery_passion.kick"
export const varesaVolcanoActionId = "varesa.burst.guardian_of_the_sacred_mountain.apex_drive.volcano"

/** Owns cumulative ranks; the two C4 preparations are disjoint single-action snapshots. */
export const varesaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Varesa", rank: 1 }, clauses: [{
    id: "varesa.c1.volcano-rainbow-plunge", status: "implemented",
    summary: "突破一后，大火山狂雷怒卷也获得虹色坠击，坠地同段额外180%攻击；不与已有虹色坠击重复相加。",
    evidence: [source + "#c1",
      "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Varesa/index.tsx"],
    execution: { references: [{ kind: "scaling_term", actionId: varesaVolcanoActionId,
      damagePartId: "apex-drive-volcano-impact", index: 1 }] }
  }, {
    id: "varesa.c1.ordinary-plunge-and-travel", status: "out_of_scope",
    summary: "普通状态虹色坠击同样改为180%攻击；突驰烈进的夜魂/燃素消耗降低30%。",
    evidence: [source + "#c1"],
    reason: "本批未新增普通状态下落指标；已有炽热激情下落的A1本就是180%，C1不能重复增加。移动资源不折算单次伤害。"
  }] },
  { source: { characterId: "Varesa", rank: 2 }, clauses: [{
    id: "varesa.c2.apex-access-energy-interruption", status: "out_of_scope",
    summary: "任意状态下落后均可进入极限驱动、提高抗打断；坠地命中恢复11.5能量。",
    evidence: [source + "#c2"],
    reason: "当前大火山默认先完成炽热激情下落，C0即可准备；C2扩大进入机会，不把抗打断/回能转换成倍率或额外大火山次数。"
  }] },
  { source: { characterId: "Varesa", rank: 3 }, clauses: [{
    id: "varesa.c3.burst-level", status: "implemented", summary: "闪烈降临！等级提高3级，最高15级；包括读Q等级的大火山。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Varesa", rank: 4 }, clauses: [{
    id: "varesa.c4.prepared-impact-or-enhanced-burst", status: "implemented",
    summary: "普通Q后的下一次坠地加min(500%最终攻击,20000)基础伤害；炽热激情/极限驱动Q本次改为100%增伤。",
    evidence: [source + "#c4", "用户确认高空下落默认普通Q已准备；两种强化Q只用100%增伤分支，不同时准备两份C4。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "varesa.constellation.4.ordinary_burst.next_plunge.base_damage",
      label: "直面前路的勇气 · C4 精进勇猛（500%最终攻击，上限20000）",
      requiresSourceOnField: true,
      source: { characterId: "Varesa", kind: "character", minimumSourceConstellation: 4 },
      target: "baseDamageFlat",
      targetFilter: { actionIds: [varesaHighPlungeActionId], recipientSourceRelation: "source" },
      value: { kind: "source_final_attack", sourceAttackSnapshot: "after_share",
        multiplier: { kind: "fixed", value: 5 }, maximumValue: { kind: "fixed", value: 20000 } }
    }, {
      activation: "automatic", id: "varesa.constellation.4.enhanced_burst.damage_bonus",
      label: "直面前路的勇气 · C4 炽热激情/极限驱动本次闪烈降临增伤100%",
      requiresSourceOnField: true,
      source: { characterId: "Varesa", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus",
      targetFilter: { actionIds: [varesaFieryKickActionId, varesaVolcanoActionId], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 1 }
    }] }
  }] },
  { source: { characterId: "Varesa", rank: 5 }, clauses: [{
    id: "varesa.c5.normal-level", status: "implemented", summary: "普通攻击·角力搏摔等级提高3级，最高15级；不提高读Q的大火山倍率。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Varesa", rank: 6 }, clauses: [{
    id: "varesa.c6.plunge-burst-crit", status: "implemented",
    summary: "本人下落攻击与闪烈降临暴击率提高10%、暴击伤害提高100%，不要求先进入极限驱动。",
    evidence: [source + "#c6"],
    execution: { actionEffects: [{
      activation: "automatic", id: "varesa.constellation.6.righteous_hero.apex_drive.plunge_and_burst_crit_rate",
      label: "正义英雄的凯旋 · C6 下落攻击与闪烈降临暴击率+10%",
      source: { characterId: "Varesa", kind: "character", minimumSourceConstellation: 6 },
      target: "critRate", critRateScope: "hit",
      targetFilter: { recipientSourceRelation: "source", talentSlots: ["plunge", "burst"] },
      value: { kind: "fixed", value: 0.1 }
    }, {
      activation: "automatic", id: "varesa.constellation.6.righteous_hero.apex_drive.plunge_and_burst_crit_damage",
      label: "正义英雄的凯旋 · C6 下落攻击与闪烈降临暴击伤害+100%",
      source: { characterId: "Varesa", kind: "character", minimumSourceConstellation: 6 },
      target: "critDamage", targetFilter: { recipientSourceRelation: "source", talentSlots: ["plunge", "burst"] },
      value: { kind: "fixed", value: 1 }
    }] }
  }, {
    id: "varesa.c6.resource-recovery", status: "out_of_scope",
    summary: "进入极限驱动恢复30能量；长按E或突驰烈进中点按E恢复夜魂至上限。",
    evidence: [source + "#c6"], reason: "当前单次状态已准备；不推演资源循环，不凭恢复资源增加攻击次数。"
  }] }
]

export const varesaConstellationProjection = projectCombatConstellations(varesaConstellations)
