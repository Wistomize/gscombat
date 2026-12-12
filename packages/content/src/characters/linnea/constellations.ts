import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

import {
  linneaConstellation4DefenseEffectIds,
  linneaConstellation4DefenseSnapshotEffectIds,
  linneaSkillActionIds
} from "./effects.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/linnea.json"
const test = "packages/analyzer/test/integration/linnea-constellations.test.ts"

const actualForegroundDuringLunarCage: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "while_applicable",
  trigger: { event: "none", sourceFieldPresence: "any" },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "按已触发月笼谐奏且仍处于5秒持续期求值；只作用于配置中的实际当前场上角色"
}

const chronicleEffects: readonly CombatActionEffect[] = [
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.1.chronicle.party_lunar_crystallize.flat_damage_addition",
    label: "未完成的分类 · C1 队友月结晶消耗1层历览编录（75%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 1 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: { recipientSourceRelation: "not_source", specialReactionKinds: ["lunar_crystallize"] },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 0.75 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  },
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.1.chronicle.enhanced_hammer.flat_damage_addition",
    label: "未完成的分类 · C1 加力重锤消耗1层历览编录（75%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 1 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: {
      actionIds: [linneaSkillActionIds.enhancedHammer],
      recipientSourceRelation: "source",
      specialReactionKinds: ["lunar_crystallize"]
    },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 0.75 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  },
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.1.chronicle.million_ton_hammer.flat_damage_addition",
    label: "未完成的分类 · C1 百万吨重锤消耗5层历览编录（750%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 1 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: {
      actionIds: [linneaSkillActionIds.millionTonHammer],
      recipientSourceRelation: "source",
      specialReactionKinds: ["lunar_crystallize"]
    },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 7.5 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  }
]

const c2Effects: readonly CombatActionEffect[] = [
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.2.lunar_cage_chord.hydro_geo_crit_damage",
    label: "喜或悲的谕告 · C2 月笼谐奏后水元素与岩元素角色暴击伤害提高40%",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 2 },
    target: "critDamage",
    targetFilter: { recipientNativeElements: ["hydro", "geo"] },
    value: { kind: "fixed", value: 0.4 }
  },
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.2.million_ton_hammer.crit_damage",
    label: "喜或悲的谕告 · C2 百万吨重锤暴击伤害额外提高150%",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 2 },
    target: "critDamage",
    targetFilter: {
      actionIds: [linneaSkillActionIds.millionTonHammer],
      elements: ["geo"],
      recipientSourceRelation: "source"
    },
    value: { kind: "fixed", value: 1.5 }
  }
]

const c4Effects: readonly CombatActionEffect[] = [
  {
    activation: "automatic",
    id: linneaConstellation4DefenseEffectIds.self,
    label: "专家的直感觉 · C4 月笼谐奏后莉奈娅防御力提高25%",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 4 },
    target: "defensePercent",
    targetFilter: { recipientSourceRelation: "source" },
    value: { kind: "fixed", value: 0.25 }
  },
  {
    activation: "automatic",
    id: linneaConstellation4DefenseEffectIds.onField,
    label: "专家的直感觉 · C4 月笼谐奏后实际当前场上角色防御力提高25%",
    lifecycle: actualForegroundDuringLunarCage,
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 4 },
    target: "defensePercent",
    value: { kind: "fixed", value: 0.25 }
  }
]

const c6ChronicleEffects: readonly CombatActionEffect[] = [
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.6.chronicle.party_lunar_crystallize.extra_flat_damage_addition",
    label: "黄金猎犬之梦 · C6 队友历览编录伤害提升至原本150%（额外37.5%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: { recipientSourceRelation: "not_source", specialReactionKinds: ["lunar_crystallize"] },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 0.375 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  },
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.6.chronicle.enhanced_hammer.extra_flat_damage_addition",
    label: "黄金猎犬之梦 · C6 加力重锤历览编录额外提升（37.5%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: {
      actionIds: [linneaSkillActionIds.enhancedHammer],
      recipientSourceRelation: "source",
      specialReactionKinds: ["lunar_crystallize"]
    },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 0.375 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  },
  {
    activation: "maximum_reachable",
    id: "linnea.constellation.6.chronicle.million_ton_hammer.extra_flat_damage_addition",
    label: "黄金猎犬之梦 · C6 百万吨重锤历览编录额外提升（375%莉奈娅防御力）",
    source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 6 },
    target: "specialReactionFlatDamageAddition",
    targetFilter: {
      actionIds: [linneaSkillActionIds.millionTonHammer],
      recipientSourceRelation: "source",
      specialReactionKinds: ["lunar_crystallize"]
    },
    value: {
      kind: "source_final_defense",
      multiplier: { kind: "fixed", value: 3.75 },
      sourceDefenseSnapshotEffectIds: linneaConstellation4DefenseSnapshotEffectIds
    }
  }
]

const c6Elevation: CombatActionEffect = {
  activation: "maximum_reachable",
  condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
  id: "linnea.constellation.6.full_moonsign.lunar_crystallize_elevation",
  label: "黄金猎犬之梦 · C6 满辉月结晶反应伤害擢升25%",
  source: { characterId: "Linnea", kind: "character", minimumSourceConstellation: 6 },
  target: "specialReactionElevation",
  targetFilter: { specialReactionKinds: ["lunar_crystallize"] },
  value: { kind: "fixed", value: 0.25 }
}

/** Owns Linnea's cumulative constellation clauses without turning Chronicle duration or consumption into a rotation. */
export const linneaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Linnea", rank: 1 },
    clauses: [
      {
        id: "linnea.c1.chronicle.single-lunar-crystallize-additions",
        summary: "历览编录为队友或加力重锤的单次月结晶增加75%莉奈娅最终防御力；百万吨重锤按最多5层增加750%。",
        evidence: [`${source}#c1`, "固定参数 constellation1[3]=0.75、[4]=5、[5]=1.5。", test],
        status: "implemented",
        execution: { actionEffects: chronicleEffects }
      },
      {
        id: "linnea.c1.chronicle-duration-and-ledger",
        summary: "施放战技或触发月笼谐奏获得6层历览编录，持续10秒，至多18层；月结晶按次消耗。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前单次指标只按本次仍有足够历览编录求值，不建立10秒内跨动作的获得、叠加与消耗账本。"
      }
    ]
  },
  {
    source: { characterId: "Linnea", rank: 2 },
    clauses: [
      {
        id: "linnea.c2.lunar-cage-chord.critical-damage",
        summary: "月笼谐奏后8秒，水与岩角色暴击伤害提高40%；百万吨重锤额外提高150%暴击伤害。",
        evidence: [`${source}#c2`, "固定参数 constellation2[0]=0.4、[2]=1.5。", test],
        status: "implemented",
        execution: { actionEffects: c2Effects }
      },
      {
        id: "linnea.c2.full-moonsign.lunar-cage-trigger-and-element-attribution",
        summary: "满辉时加力重锤或百万吨重锤触发月笼谐奏，并视为水、岩角色均施加元素。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "当前按月笼谐奏后的单次最大可达状态求值，不模拟反应触发历史或元素施加归属。"
      }
    ]
  },
  {
    source: { characterId: "Linnea", rank: 3 },
    clauses: [{
      id: "linnea.c3.skill-level",
      summary: "对策·露米呀吼吼！的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c3`, test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Linnea", rank: 4 },
    clauses: [{
      id: "linnea.c4.lunar-cage-chord.defense",
      summary: "月笼谐奏后5秒，莉奈娅与实际当前场上角色分别提高25%防御力；莉奈娅在场时叠加为50%。",
      evidence: [`${source}#c4`, "固定参数 constellation4[1]=0.25、[2]=0.25。", test],
      status: "implemented",
      execution: { actionEffects: c4Effects }
    }]
  },
  {
    source: { characterId: "Linnea", rank: 5 },
    clauses: [{
      id: "linnea.c5.burst-level",
      summary: "备忘·绝境生存指南的技能等级提高3级，至多提升至15级。",
      evidence: [`${source}#c5`, test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Linnea", rank: 6 },
    clauses: [
      {
        id: "linnea.c6.chronicle-damage-increase",
        summary: "历览编录伤害提升变为原本150%，即单层75%增加至112.5%，百万吨5层750%增加至1125%莉奈娅最终防御力。",
        evidence: [`${source}#c6`, "固定参数 constellation6[2]=0.75，作为C1贡献的额外50%。", test],
        status: "implemented",
        execution: { actionEffects: c6ChronicleEffects }
      },
      {
        id: "linnea.c6.chronicle-maximum-stacks-and-double-consumption",
        summary: "施放战技或触发月笼谐奏直接获得最大层数，消耗时使用原本2倍层数。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "当前单次指标已按本次可消耗的最大有效层数求值，不建立跨动作层数账本或由双倍消耗推导额外次数。"
      },
      {
        id: "linnea.c6.full-moonsign.lunar-crystallize-elevation",
        summary: "月兆·满辉时，附近全队造成的月结晶反应伤害擢升25%。",
        evidence: [`${source}#c6`, "固定参数 constellation6[0]=0.25；只在真实队伍派生满辉时应用。", test],
        status: "implemented",
        execution: { actionEffects: [c6Elevation] }
      }
    ]
  }
]

export const linneaConstellationProjection = projectCombatConstellations(linneaConstellations)
