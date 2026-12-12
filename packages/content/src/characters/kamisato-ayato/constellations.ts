import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kamisatoayato.json"

/** Owns cumulative ranks and the Shunsuiken event's inherited effects. */
export const kamisatoAyatoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "KamisatoAyato", rank: 1 }, clauses: [{
    id: "kamisato-ayato.c1.low-enemy-health-shunsuiken",
    summary: "目标生命不高于50%时瞬水剑伤害提高40%，包括C6额外瞬水剑。", status: "implemented",
    evidence: [source + "#c1"],
    execution: { actionEffects: [
        {
          activation: "active",
          id: "kamisato_ayato.constellation.1.kyoika_fushi.low_hp_target.shunsuiken.damage_bonus",
          label: "镜华风姿 · C1 敌人生命值不高于50%（瞬水剑伤害提高40%）",
          source: { characterId: "KamisatoAyato", kind: "character", minimumSourceConstellation: 1 },
          target: "damageBonus",
          targetFilter: {
            actionIds: ["kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit"],
            recipientSourceRelation: "source"
          },
          value: { kind: "fixed", value: 0.4 }
        }
    ] }
  }] },
  { source: { characterId: "KamisatoAyato", rank: 2 }, clauses: [{
    id: "kamisato-ayato.c2.namisen-and-max-hp",
    summary: "浪闪上限提高至5层，至少3层且本人前台时生命上限提高50%。", status: "implemented",
    evidence: [source + "#c2"],
    execution: { actionEffects: [
        {
          activation: "automatic",
          id: "kamisato_ayato.constellation.2.world_source.namisen_three_stacks.hp_percent",
          label: "世有源泉 · C2 当前浪闪至少3层（生命值上限提高50%）",
          source: { characterId: "KamisatoAyato", kind: "character", minimumSourceConstellation: 2 },
          target: "hpPercent",
          requiresSourceOnField: true,
          targetFilter: {
            actionIds: ["kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit"],
            recipientSourceRelation: "source"
          },
          value: { kind: "action_parameter_lookup", parameterId: "namisen-stack-count",
            values: [0, 0, 0, 0.5, 0.5, 0.5].map((value, parameterValue) => ({ parameterValue, value })) }
        }
    ],
      references: [{ kind: "scenario_parameter", actionId: "kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit",
          parameterId: "namisen-stack-count", field: "rangeBySourceConstellation", index: 0 }] }
  }] },
  { source: { characterId: "KamisatoAyato", rank: 3 }, clauses: [{
    id: "kamisato-ayato.c3.skill-level",
    summary: "神里流·镜花等级提高3级，最高15级。", status: "implemented",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "KamisatoAyato", rank: 4 }, clauses: [{
    id: "kamisato-ayato.c4.party-normal-attack-speed",
    summary: "施放神里流·水囿后，附近全队普通攻击攻速提高15%，持续15秒。", status: "out_of_scope",
    evidence: [source + "#c4"],
    reason: "攻速不改变当前瞬水剑单次伤害；本批不扩独立攻速指标，不换算为额外命中。",
  }] },
  { source: { characterId: "KamisatoAyato", rank: 5 }, clauses: [{
    id: "kamisato-ayato.c5.burst-level",
    summary: "神里流·水囿等级提高3级，最高15级。", status: "implemented",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "KamisatoAyato", rank: 6 }, clauses: [{
    id: "kamisato-ayato.c6.boundless-origin",
    summary: "镜花后的下一次瞬水剑命中触发两次各450%攻击的额外瞬水剑，不受浪闪增益。", status: "implemented",
    evidence: [source + "#c6"],
    execution: { actionEffects: [
        {
          activation: "maximum_reachable",
          requiresSourceOnField: true,
          id: "kamisato_ayato.constellation.6.boundless_origin.first_extra_shunsuiken_strike",
          label: "滥觞无底 · C6 镜花后的下一次瞬水剑命中（第一段额外瞬水剑，450%攻击力）",
          source: { characterId: "KamisatoAyato", kind: "character", minimumSourceConstellation: 6 },
          target: "additionalDamageEvent",
          targetFilter: {
            actionIds: ["kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit"],
            recipientSourceRelation: "source"
          },
          value: {
            inheritedActionEffectIds: [
              "kamisato_ayato.constellation.1.kyoika_fushi.low_hp_target.shunsuiken.damage_bonus",
              "kamisato_ayato.constellation.2.world_source.namisen_three_stacks.hp_percent"
            ],
            attackKind: "normal",
            canCrit: true,
            coefficient: { kind: "fixed", value: 4.5 },
            element: "hydro",
            expectedTriggerProbability: 1,
            kind: "additional_damage_event",
            reactionPolicy: "none",
            scalingStat: "attack",
            talentSlot: "normal"
          }
        },
        {
          activation: "maximum_reachable",
          requiresSourceOnField: true,
          id: "kamisato_ayato.constellation.6.boundless_origin.second_extra_shunsuiken_strike",
          label: "滥觞无底 · C6 镜花后的下一次瞬水剑命中（第二段额外瞬水剑，450%攻击力）",
          source: { characterId: "KamisatoAyato", kind: "character", minimumSourceConstellation: 6 },
          target: "additionalDamageEvent",
          targetFilter: {
            actionIds: ["kamisato_ayato.skill.kamisato_art_kyouka.shunsuiken.first_hit"],
            recipientSourceRelation: "source"
          },
          value: {
            inheritedActionEffectIds: [
              "kamisato_ayato.constellation.1.kyoika_fushi.low_hp_target.shunsuiken.damage_bonus",
              "kamisato_ayato.constellation.2.world_source.namisen_three_stacks.hp_percent"
            ],
            attackKind: "normal",
            canCrit: true,
            coefficient: { kind: "fixed", value: 4.5 },
            element: "hydro",
            expectedTriggerProbability: 1,
            kind: "additional_damage_event",
            reactionPolicy: "none",
            scalingStat: "attack",
            talentSlot: "normal"
          }
        }
    ] }
  }] },
]

export const kamisatoAyatoConstellationProjection = projectCombatConstellations(kamisatoAyatoConstellations)
