import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kamisatoayaka.json"
const chargedActionId = "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack"
const cuttingActionId = "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting"
const bloomActionId = "kamisato_ayaka.burst.kamisato_art_soumetsu.bloom"

/** Owns cumulative ranks, prepared enemy defense reduction and independently gated small burst events. */
export const kamisatoAyakaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "KamisatoAyaka", rank: 1 }, clauses: [{ id: "kamisato_ayaka.c1.cryo-hit-skill-cooldown",
    summary: "普通攻击或重击造成冰伤时，有50%概率使冰华冷却缩短0.3秒，每0.1秒最多触发一次。",
    status: "unimplemented", evidence: [`${source}#c1`, "用户确认本批暂不计入概率命中减冷却，保留缺项。"],
    reason: "按用户决定暂不计入：尚未建模符合类别与元素的命中次数、触发概率和减冷却时点，装备施放机会也未计入此收益；不得以固定冷却倍率或无条件额外一次战技近似。"
  }] },
  { source: { characterId: "KamisatoAyaka", rank: 2 }, clauses: [{ id: "kamisato_ayaka.c2.additional-frostflake-seki-no-to",
    summary: "施放霜灭时额外释放两股小型霜见雪关扉，各自造成原本20%的伤害。",
    status: "implemented", evidence: [`${source}#c2`, "自有固定SQLite：KamisatoAyaka/constellation2[0]=0.2；小股事件使用固定系数0.2，不暴露场景参数或可调档位。",
      "用户确认两个Q指标均合计主股和两股小雪关扉、默认命中同一目标；各小股自身天赋倍率乘0.2，外部基础加值独立结算，不合计19次切割。"],
    execution: { references: [
      { kind: "event", actionId: cuttingActionId, eventId: "c2-small-frostflake-cutting-one" },
      { kind: "event", actionId: cuttingActionId, eventId: "c2-small-frostflake-cutting-two" },
      { kind: "event", actionId: bloomActionId, eventId: "c2-small-frostflake-bloom-one" },
      { kind: "event", actionId: bloomActionId, eventId: "c2-small-frostflake-bloom-two" }
    ] }
  }] },
  { source: { characterId: "KamisatoAyaka", rank: 3 }, clauses: [{ id: "kamisato_ayaka.c3.burst-level",
    summary: "神里流·霜灭等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "KamisatoAyaka", rank: 4 }, clauses: [{ id: "kamisato_ayaka.c4.enemy-defense-reduction",
    summary: "敌人受到霜见雪关扉伤害后，防御力降低30%，持续6秒。",
    status: "implemented", evidence: [`${source}#c4`,
      "用户确认默认目标此前已受霜灭命中、6秒减防窗口已准备；敌方减防供全队前后台使用，不回溯本次首次触发命中。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "kamisato_ayaka.constellation.4.soumetsu.enemy_defense_reduction",
      label: "盈缺流返 · C4 此前霜灭已命中，目标防御力降低30%",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["burst"], elements: ["cryo"] } },
        explanation: "默认目标此前已受到霜见雪关扉伤害，当前处于6秒减防窗口；对全队前后台有效，不把本次首次触发伤害回溯为已减防。"
      },
      source: { characterId: "KamisatoAyaka", kind: "character", minimumSourceConstellation: 4 },
      target: "enemyDefenseReduction",
      value: { kind: "fixed", value: 0.3 }
    }] }
  }] },
  { source: { characterId: "KamisatoAyaka", rank: 5 }, clauses: [{ id: "kamisato_ayaka.c5.skill-level",
    summary: "神里流·冰华等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "KamisatoAyaka", rank: 6 }, clauses: [{ id: "kamisato_ayaka.c6.dance-of-suigetsu-charged-attack",
    summary: "每10秒获得薄冰舞踏，重击伤害提高298%；重击命中0.5秒后清除并重新计时。",
    status: "implemented", evidence: [`${source}#c6`,
      "保留已准备薄冰舞踏的本人前台冰附魔重击三段合计；298%位于普通增伤区，A1/A4改由本人共享声明提供且只计一次，三段均在首次命中后0.5秒内。"],
    execution: {
      actionEffects: [{
        activation: "automatic",
        id: "kamisato_ayaka.constellation.6.dance_of_suigetsu.charged_attack.damage_bonus",
        label: "间水月 · C6 薄冰舞踏使下一次重击伤害提高298%",
        source: { characterId: "KamisatoAyaka", kind: "character", minimumSourceConstellation: 6 },
        requiresSourceOnField: true,
        target: "damageBonus",
        targetFilter: {
          actionIds: ["kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack"],
          attackKinds: ["charged"],
          recipientSourceRelation: "source"
        },
        value: { kind: "fixed", value: 2.98 }
      }],
      references: [
        { kind: "scenario_parameter", actionId: chargedActionId, parameterId: "c6-dance-of-suigetsu-charged-attack-current",
          field: "rangeBySourceConstellation", index: 0 },
        { kind: "event", actionId: chargedActionId, eventId: "c6-dance-of-suigetsu-charged-attack-hit-one" },
        { kind: "event", actionId: chargedActionId, eventId: "c6-dance-of-suigetsu-charged-attack-hit-two" },
        { kind: "event", actionId: chargedActionId, eventId: "c6-dance-of-suigetsu-charged-attack-hit-three" },
        { kind: "metric", metricId: chargedActionId }
      ]
    }
  }] }
]

export const kamisatoAyakaConstellationProjection = projectCombatConstellations(kamisatoAyakaConstellations)
