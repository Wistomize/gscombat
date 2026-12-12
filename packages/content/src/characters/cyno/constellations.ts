import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { cynoActionIds, cynoTogetherHolderLifecycle } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/cyno.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Cyno_gen.json"
const holderNormalChargedPreparation: CombatEffectLifecycle = {
  kind: "all_of", alternatives: [cynoTogetherHolderLifecycle, {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any", capability: {
      kind: "damage_hit", hitKinds: ["normal", "charged"], provider: "on_field", recipient: "on_field"
    } }, explanation: "仅偕日共升真实前台持有者本人具备普／重击命中能力时，默认五层星超导增伤已准备。"
  }]
}

/** Six ranks own the existing typed effects; source, holder and damage recipient remain distinct. */
export const cynoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Cyno", rank: 1 }, clauses: [
    { id: "cyno.c1.normal-speed", summary: "施放Q后普攻速度提高20%，裁定刷新持续时间；需要解锁落羽的裁择。",
      status: "out_of_scope", evidence: [source + "#c1"], reason: "不模拟攻击频率或持续时间，不折算单次伤害。" },
    { id: "cyno.c1.together-mastery-transfer", sourceSection: "upgraded",
      summary: "辉映星超导下进入启途誓使获得偕日共升200精通，切人转交下一名登场角色。",
      status: "implemented", evidence: [upgraded, "用户确认仅本次真实前台持有；未知前台不分配。"],
      execution: { actionEffects: [{ activation: "automatic", lifecycle: cynoTogetherHolderLifecycle,
        id: "cyno.constellation.1.ordinance_unceasing_vigil.radiance.elemental_mastery",
        label: "立仪·俯览昼冥 · C1 偕日共升（真实前台持有者元素精通提高200点）",
        source: { characterId: "Cyno", kind: "character", minimumSourceConstellation: 1 },
        target: "elementalMastery", value: { kind: "fixed", value: 200 }
      }] } }
  ] },
  { source: { characterId: "Cyno", rank: 2 }, clauses: [
    { id: "cyno.c2.electro-stacks", summary: "本人普攻命中叠满五层，雷伤提高50%，持续4秒。",
      status: "implemented", evidence: [source + "#c2", "用户确认本人普攻命中默认叠满，已获得增益退场保留。"],
      execution: { actionEffects: [{ activation: "automatic",
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
            kind: "damage_hit", hitKinds: ["normal"], provider: "source", recipient: "source"
          } }, explanation: "赛诺本人此前普攻已叠满五层，4秒增益窗口已准备；不分享给队友。" },
        id: "cyno.constellation.2.ceremony_homecoming_of_spirits.max_stacks.electro_damage_bonus",
        label: "令仪·引谒归灵 · C2 本人五层雷元素伤害加成50%",
        source: { characterId: "Cyno", kind: "character", minimumSourceConstellation: 2 },
        target: "damageBonus", targetFilter: { elements: ["electro"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.5 }
      }] } },
    { id: "cyno.c2.together-stellar-stacks", sourceSection: "upgraded",
      summary: "偕日共升持有者普／重击命中叠满五层，星超导增伤80%，随偕日共升结束。",
      status: "implemented", evidence: [upgraded, "用户确认和C1共用唯一持有者，按本人命中能力准备满层。"],
      execution: { actionEffects: [{ activation: "automatic", lifecycle: holderNormalChargedPreparation,
        id: "cyno.constellation.2.ceremony_homecoming_of_spirits.radiance.max_stacks.stellar_superconduct_damage_bonus",
        label: "令仪·引谒归灵 · C2 偕日共升持有者五层星超导增伤80%",
        source: { characterId: "Cyno", kind: "character", minimumSourceConstellation: 2 },
        target: "specialReactionDamageBonus", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 0.8 }
      }] } }
  ] },
  { source: { characterId: "Cyno", rank: 3 }, clauses: [{ id: "cyno.c3.burst-level",
    summary: "圣仪·煟煌随狼行等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Cyno", rank: 4 }, clauses: [
    { id: "cyno.c4.party-energy", summary: "启途誓使触发列明反应后其他队友回复3能量，每次Q最多五次。",
      status: "out_of_scope", evidence: [source + "#c4"], reason: "不模拟能量循环，不把回能转为充能效率或单次伤害。" },
    { id: "cyno.c4.inherited-effect-energy", sourceSection: "upgraded",
      summary: "其他偕日共升持有者触发列明反应，为赛诺回复20能量，每18秒至多一次。",
      status: "out_of_scope", evidence: [upgraded], reason: "不模拟资源及触发历史，不折算单次伤害。" }
  ] },
  { source: { characterId: "Cyno", rank: 5 }, clauses: [{ id: "cyno.c5.skill-level",
    summary: "秘仪·律渊渡魂等级提高3级，最高15级。", status: "implemented", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Cyno", rank: 6 }, clauses: [
    { id: "cyno.c6.duststalker-bolt", summary: "解锁A1后豺祭普攻触发一枚渡荒之雷；辉映持有偕日共升时替换为星偕。",
      status: "implemented", evidence: [source + "#c6", "用户确认普通／星偕互斥，保留单雷指标。"],
      execution: { references: [cynoActionIds.bolt, cynoActionIds.aggravateBolt].flatMap(actionId => [
        { kind: "metric" as const, metricId: actionId },
        { kind: "event" as const, actionId, eventId: "c6-duststalker-bolt" },
        { kind: "prepared_parameter" as const, actionId, parameterId: "prepared-duststalker-bolt-count", index: 0 },
        { kind: "scenario_parameter" as const, actionId, parameterId: "c6-duststalker-bolt-ready",
          field: "rangeBySourceConstellation" as const, index: 0 }
      ]) } },
    { id: "cyno.c6.starsame-bolt", sourceSection: "upgraded",
      summary: "辉映持有偕日共升时渡荒之雷替换为200%攻击星偕；A4的600%精通在反应增伤后加算。",
      status: "implemented", evidence: [upgraded, "用户确认突破一／四门槛、前台持有者、互斥替换和A4后置加值。"],
      execution: { references: [
        { kind: "metric", metricId: cynoActionIds.stellarBolt },
        { kind: "event", actionId: cynoActionIds.stellarBolt, eventId: "c6-stellar-duststalker-bolt" },
        { kind: "prepared_parameter", actionId: cynoActionIds.stellarBolt, parameterId: "prepared-duststalker-bolt-count", index: 0 },
        { kind: "scenario_parameter", actionId: cynoActionIds.stellarBolt, parameterId: "c6-stellar-duststalker-bolt-ready",
          field: "rangeBySourceConstellation", index: 0 }
      ] } },
    { id: "cyno.c6.charges-and-interval", summary: "豺祭每次四层、最多八层、每0.4秒至多触发一次。",
      status: "out_of_scope", evidence: [source + "#c6", upgraded],
      reason: "单雷指标默认一次触发已准备；不把层数乘为八雷，不模拟攻击频率或循环。" }
  ] }
]

export const cynoConstellationProjection = projectCombatConstellations(cynoConstellations)
