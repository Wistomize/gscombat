import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { odetteDamageActionIds, odetteEffectIds } from "./ids.js"
import {
  odetteBurstPreparedLifecycle, odetteC6SplendorHolderLifecycle, odetteRadianceLifecycle,
  odetteRetainedSplendorLifecycle, odetteSplendorHolderLifecycle, odetteSplendorValues
} from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/odette.json"
const tooltipSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/tooltips_gen.json"
const categorySource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Odette/index.tsx"

/** Ranks own approved static preparation, cumulative gates and independent damage identities. */
export const odetteConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Odette", rank: 1 }, clauses: [
    { id: "odette.c1.coda-additional-stellar-hit",
      summary: "终奏结束后独立追加300%攻击星超导伤害；仅辉映星扩散时改为450%攻击星扩散伤害。",
      status: "implemented", evidence: [`${source}#c1`, `${tooltipSource}#11500004`, categorySource,
        "SQLite constellation1[3..4]=3/4.5；GO将终奏标skill、追加段不标技能类别。用户批准追加段独立passive身份；未宣称游戏逐项装备实测。"],
      execution: { references: [
        { kind: "event", actionId: odetteDamageActionIds.codaStellarSuperconduct, eventId: "c1-additional-hit" },
        { kind: "scaling_term", actionId: odetteDamageActionIds.codaStellarSuperconduct, damagePartId: "c1-additional-hit", index: 0 },
        { kind: "event", actionId: odetteDamageActionIds.codaStellarSwirl, eventId: "c1-additional-hit" },
        { kind: "scaling_term", actionId: odetteDamageActionIds.codaStellarSwirl, damagePartId: "c1-additional-hit", index: 0 }
      ] }
    },
    { id: "odette.c1.additional-splendor-stacks",
      summary: "突破一召唤倒影额外获得2层华彩；前台仅本人6层、后台默认转移完成，所有其他队友6层。",
      status: "implemented", evidence: [`${source}#c1`, `${tooltipSource}#11500003`,
        "用户批准稳定阶段：本人真实前台尚未转移，实际后台已完成转移；未知前台不猜转移。每秒速率不改变完成后的层数。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "odette.constellation.1.marvelous_splendor.additional_stellar_damage_bonus",
        label: "不曾起舞的清晨，她望向倒影 · C1持有额外2层华彩，星烁反应增伤30%",
        lifecycle: odetteSplendorHolderLifecycle,
        source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 1 },
        target: "specialReactionDamageBonus",
        targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
        value: { kind: "fixed", value: odetteSplendorValues.additionalC1DamageBonus }
      }] }
    },
    { id: "odette.c1.splendor-transfer-rate",
      summary: "后台转移华彩的速度由每秒1层提高至2层。",
      status: "out_of_scope", evidence: [`${source}#c1`, `${tooltipSource}#11500003`],
      reason: "转移完成的静态归属已由华彩条款实现；当前单次指标不模拟每秒转移过程，不因加速重复增加最终层数。"
    }
  ] },
  { source: { characterId: "Odette", rank: 2 }, clauses: [
    { id: "odette.c2.splendor-attack-percent",
      summary: "每层华彩提高实际持有者7%攻击力；累计C1六层为42%，与华彩资格共用。",
      status: "implemented", evidence: [`${source}#c2`, `${tooltipSource}#11500003`,
        "SQLite constellation2[0]=0.07；辅助值直接引用实际效果，未突破一、未持有或前台未知时不给固定42%。"],
      execution: {
        actionEffects: [{
          activation: "automatic", id: odetteEffectIds.splendorAttack,
          label: "她想，我要见证雪鹄未见之梦 · C2持有6层华彩，攻击力提升42%",
          lifecycle: odetteSplendorHolderLifecycle,
          source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 2 },
          target: "attackPercent", value: { kind: "fixed", value: odetteSplendorValues.fullAttackBonus }
        }],
        references: [{ kind: "metric", metricId: odetteEffectIds.splendorAttack }]
      }
    },
    { id: "odette.c2.radiance-resistance-reduction",
      summary: "倒影已准备且辉映星超导时降低20%冰/雷抗；仅辉映星扩散可达时降低20%冰/风抗。",
      status: "implemented", evidence: [`${source}#c2`, `${tooltipSource}#11500004`,
        "辉映按队伍实际能力、星超导优先；无辉映不减抗；兼容旧ID但不允许手选覆盖自动分支。"],
      execution: { actionEffects: [
        {
          activation: "automatic", id: odetteEffectIds.stellarConductRadiance,
          label: "辉映·星超导 · C2降低附近敌人20%冰/雷元素抗性",
          lifecycle: odetteRadianceLifecycle("stellar_superconduct"),
          source: { characterId: "Odette", kind: "character", minimumSourceConstellation: 2 },
          target: "enemyResistanceReduction", targetFilter: { elements: ["cryo", "electro"] },
          value: { kind: "fixed", value: 0.2 }
        },
        {
          activation: "automatic", id: odetteEffectIds.stellarSwirlRadiance,
          label: "辉映·星扩散 · C2降低附近敌人20%冰/风元素抗性",
          lifecycle: odetteRadianceLifecycle("stellar_swirl"),
          source: { characterId: "Odette", kind: "character", minimumSourceConstellation: 2 },
          target: "enemyResistanceReduction", targetFilter: { elements: ["cryo", "anemo"] },
          value: { kind: "fixed", value: 0.2 }
        }
      ] }
    }
  ] },
  { source: { characterId: "Odette", rank: 3 }, clauses: [
    { id: "odette.c3.skill-level", summary: "柔板·幻灵夜舞等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c3`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
    }
  ] },
  { source: { characterId: "Odette", rank: 4 }, clauses: [
    { id: "odette.c4.snow-swan-dream-party-bonus",
      summary: "雪鹄之梦默认已准备，其他所有队友获得本人有效Q加成的一半，前后台保留。",
      status: "implemented", evidence: [`${source}#c4`, "SQLite constellation4[3]=0.5；使用累计C5后的burst[2]。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "odette.constellation.4.snow_swan_dream.party_stellar_damage_bonus",
        label: "向上，坠往恍惚、燃烧的蓝空 · C4其他队友获得雪鹄之梦50%的星烁反应增伤",
        lifecycle: odetteBurstPreparedLifecycle,
        source: { characterId: "Odette", kind: "character", minimumSourceConstellation: 4 },
        target: "specialReactionDamageBonus",
        targetFilter: { recipientSourceRelation: "not_source", specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
        value: { kind: "talent_parameter", multiplier: 0.5, parameter: {
          groupId: "burst", id: "snow-swan-dream-stellar-reaction-damage-bonus", parameterIndex: 2,
          source: "talent", talentSlot: "burst"
        } }
      }] }
    },
    { id: "odette.c4.coordinated-stellar-hit",
      summary: "队伍合法星伤触发独立66%攻击星超导／99%攻击星扩散协同单次，3.5秒冷却不折算循环。",
      status: "implemented", evidence: [`${source}#c4`, `${tooltipSource}#11500002`, categorySource,
        "SQLite constellation4[0..2]=0.66/0.99/3.5；原文此外为独立触发，不要求Q或前台触发者。",
        "后台指标复用独立终奏准备或辉映倒影星伤能力，不以C4自身递归证明；GO不标E/Q类别，用户批准独立passive。"],
      execution: { references: [
        { kind: "metric", metricId: odetteDamageActionIds.c4CoordinatedStellarSuperconduct },
        { kind: "event", actionId: odetteDamageActionIds.c4CoordinatedStellarSuperconduct, eventId: "coordinated-hit" },
        { kind: "scaling_term", actionId: odetteDamageActionIds.c4CoordinatedStellarSuperconduct,
          damagePartId: `${odetteDamageActionIds.c4CoordinatedStellarSuperconduct}.coordinated-hit`, index: 0 },
        { kind: "metric", metricId: odetteDamageActionIds.c4CoordinatedStellarSwirl },
        { kind: "event", actionId: odetteDamageActionIds.c4CoordinatedStellarSwirl, eventId: "coordinated-hit" },
        { kind: "scaling_term", actionId: odetteDamageActionIds.c4CoordinatedStellarSwirl,
          damagePartId: `${odetteDamageActionIds.c4CoordinatedStellarSwirl}.coordinated-hit`, index: 0 }
      ] }
    }
  ] },
  { source: { characterId: "Odette", rank: 5 }, clauses: [
    { id: "odette.c5.burst-level", summary: "疾板·苍羽一梦等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
    }
  ] },
  { source: { characterId: "Odette", rank: 6 }, clauses: [
    { id: "odette.c6.splendor-transfer-without-source-loss",
      summary: "突破一已解锁且本人实际后台转移完成时，自己仍保留6层华彩：90%星伤与累计C2的42%攻击。",
      status: "implemented", evidence: [`${source}#c6`, `${tooltipSource}#11500003`,
        "本人前台由通常华彩声明处理；后台由本条保留声明处理，两者互斥；未知前台不推断转移。"],
      execution: { actionEffects: [
        {
          activation: "automatic", id: "odette.constellation.6.marvelous_splendor.retained_stellar_damage_bonus",
          label: "伸出手，触及苍穹永恒的面容 · C6后台保留6层华彩，星烁反应增伤90%",
          lifecycle: odetteRetainedSplendorLifecycle,
          source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
          target: "specialReactionDamageBonus",
          targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
          value: { kind: "fixed", value: odetteSplendorValues.fullDamageBonus }
        },
        {
          activation: "automatic", id: odetteEffectIds.retainedSplendorAttack,
          label: "伸出手，触及苍穹永恒的面容 · C6后台保留6层华彩，累计C2攻击提升42%",
          lifecycle: odetteRetainedSplendorLifecycle,
          source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
          target: "attackPercent", value: { kind: "fixed", value: odetteSplendorValues.fullAttackBonus }
        }
      ] }
    },
    { id: "odette.c6.splendor-stellar-elevation",
      summary: "实际持有华彩的角色造成星烁反应伤害擢升25%，与华彩转移和保留资格一致。",
      status: "implemented", evidence: [`${source}#c6`, "SQLite constellation6[0]=0.25。"],
      execution: { actionEffects: [{
        activation: "automatic", id: "odette.constellation.6.marvelous_splendor.party_stellar_elevation",
        label: "伸出手，触及苍穹永恒的面容 · C6华彩持有者星烁反应伤害擢升25%",
        lifecycle: odetteC6SplendorHolderLifecycle,
        source: { characterId: "Odette", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
        target: "specialReactionElevation",
        targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
        value: { kind: "fixed", value: 0.25 }
      }] }
    },
    { id: "odette.c6.own-stellar-elevation",
      summary: "奥黛塔自身星烁反应伤害额外擢升20%，不与持有华彩的25%混为一条。",
      status: "implemented", evidence: [`${source}#c6`, "SQLite constellation6[1]=0.2。"],
      execution: { actionEffects: [{
        activation: "maximum_reachable", id: "odette.constellation.6.self_stellar_elevation",
        label: "伸出手，触及苍穹永恒的面容 · C6奥黛塔星烁反应伤害额外擢升20%",
        source: { characterId: "Odette", kind: "character", minimumSourceConstellation: 6 },
        target: "specialReactionElevation",
        targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct", "stellar_swirl"] },
        value: { kind: "fixed", value: 0.2 }
      }] }
    }
  ] }
]

export const odetteConstellationProjection = projectCombatConstellations(odetteConstellations)
