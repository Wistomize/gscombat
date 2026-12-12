import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/beidou.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Beidou_gen.json"
export const beidouShieldMetricId = "beidou.constellation.1.sea_beasts_scourge.shield"
export const beidouShieldCapabilityId = "beidou.kit.retained-shield"
const burstPrepared: CombatEffectLifecycle = { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" }, explanation: "用户确认斫雷持续窗口默认已准备，北斗退场不撤销。" }
const radiancePrepared: CombatEffectLifecycle = { kind: "all_of", alternatives: [burstPrepared, {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "capability", sourceFieldPresence: "any",
    capability: { kind: "reaction_trigger", reactionFamily: "stellar_superconduct", provider: "source", recipient: "source" } },
  explanation: "引路明星要求极星辉域；按队伍确实可触发星超导准备，普通冰雷队不能代替星反应转换资格。"
}] }

/** Owns the retained shield, cumulative talent ranks and field-qualified upgraded C6 effects. */
export const beidouConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Beidou", rank: 1 }, clauses: [{ id: "beidou.c1.sea-beasts-scourge-shield",
    summary: "施放斫雷生成16%生命上限护盾，持续15秒，对雷伤吸收250%；保护真实前台。", status: "implemented",
    evidence: [`${source}#c1`, "用户确认新增独立初始盾量指标。"], execution: {
      capabilities: [{ id: beidouShieldCapabilityId, label: "鱼龙沉四方 · 斫雷护盾保护当前场上角色", kind: "shield",
        recipient: "on_field", sourceFieldPresence: "any", sustained: true, minimumSourceConstellation: 1 }],
      references: [{ kind: "metric", metricId: beidouShieldMetricId }]
    } }] },
  { source: { characterId: "Beidou", rank: 2 }, clauses: [{ id: "beidou.c2.additional-bounces",
    summary: "斫雷闪雷能额外弹跳2个敌人。", status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "现有指标只计单次闪雷对单个目标的伤害，不把多目标弹跳数乘进单跳倍率。" }] },
  { source: { characterId: "Beidou", rank: 3 }, clauses: [{ id: "beidou.c3.skill-level",
    summary: "捉浪等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Beidou", rank: 4 }, clauses: [{ id: "beidou.c4.additional-electro-hit",
    summary: "受击后10秒内普攻附带独立20%攻击雷伤。", status: "out_of_scope", evidence: [`${source}#c4`,
      "用户确认不新增独立指标，明确记录未计入。"], reason: "独立于满格挡E与闪雷，不混入既有伤害指标。" }] },
  { source: { characterId: "Beidou", rank: 5 }, clauses: [{ id: "beidou.c5.burst-level",
    summary: "斫雷等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Beidou", rank: 6 }, clauses: [
    { id: "beidou.c6.electro-resistance", summary: "斫雷持续期间附近敌人雷抗降低15%，不要求辉映；不提高本次Q初始伤害。",
      status: "implemented", evidence: [`${source}#c6`, "https://library.keqingmains.com/characters/electro/beidou"],
      execution: { actionEffects: [{ activation: "automatic", id: "beidou.stormbreaker.c6.electro_resistance_shred",
        label: "北斗祓幽孽 · C6 斫雷持续，敌人雷元素抗性降低15%", lifecycle: burstPrepared,
        source: { characterId: "Beidou", kind: "character", minimumSourceConstellation: 6 },
        target: "enemyResistanceReduction", targetFilter: { elements: ["electro"],
          excludedActionIds: ["beidou.burst.stormbreaker.initial_aoe"] }, value: { kind: "fixed", value: 0.15 }
      }] } },
    { id: "beidou.c6.radiance-cryo-resistance", sourceSection: "upgraded",
      summary: "辉映·星超导且斫雷持续期间，附近敌人额外降低15%冰抗；普通雷抗条款仍累计生效。", status: "implemented",
      evidence: [upgradedSource, "用户确认按辉映可达资格自动准备。"], execution: { actionEffects: [{
        activation: "automatic", id: "beidou.constellation.6.radiance.cryo_resistance_shred",
        label: "北斗祓幽孽 · C6 辉映·星超导，敌人冰元素抗性降低15%", lifecycle: radiancePrepared,
        source: { characterId: "Beidou", kind: "character", minimumSourceConstellation: 6 },
        target: "enemyResistanceReduction", targetFilter: { elements: ["cryo"] }, value: { kind: "fixed", value: 0.15 }
      }] } },
    { id: "beidou.c6.radiance-foreground-mastery", sourceSection: "upgraded",
      summary: "辉映·星超导且斫雷持续期间，当前场上角色元素精通提高200，后台不受益。", status: "implemented",
      evidence: [upgradedSource, "用户确认只给真实前台。"], execution: { actionEffects: [{
        activation: "automatic", id: "beidou.constellation.6.radiance.foreground_elemental_mastery",
        label: "北斗祓幽孽 · C6 辉映·星超导，真实前台元素精通提高200", lifecycle: radiancePrepared,
        source: { characterId: "Beidou", kind: "character", minimumSourceConstellation: 6 },
        requiresRecipientOnField: true, target: "elementalMastery", value: { kind: "fixed", value: 200 }
      }] } }
  ] }
]

export const beidouConstellationProjection = projectCombatConstellations(beidouConstellations)
