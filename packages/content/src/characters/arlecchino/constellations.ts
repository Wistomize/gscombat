import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/arlecchino.json"

export const arlecchinoBloodfireActionId = "arlecchino.constellation.2.balemoon_bloodfire"

/** Owns cumulative ranks, the single-hit Bond terms, and independent Bloodfire eligibility. */
export const arlecchinoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Arlecchino", rank: 1 }, clauses: [{
    id: "arlecchino.c1.masque-bond-term", status: "implemented",
    summary: "红死之宴提升进一步提高100%，即在原生命之契系数中加1，不是把最终伤害翻倍。",
    evidence: [source + "#c1"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "arlecchino.constellation.1.all_reprisals_and_arrears_are_mine_to_bear.masque.bond_bonus",
          label: "「所有的仇与债皆由我偿…」· C1 红死之宴生命之契倍率提高100%",
          source: { characterId: "Arlecchino", kind: "character", minimumSourceConstellation: 1 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: {
            recipientSourceRelation: "source",
            actionIds: [
              "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.hydro_aura_vaporize",
              "arlecchino.normal.masque_of_the_red_death.first_hit.full_bond.cryo_aura_melt"
            ]
          },
          value: {
            coefficient: { kind: "fixed", value: 1 },
            coefficientMultiplierScenarioParameterId: "bond-of-life-percent",
            coefficientMultiplierScenarioParameterScale: 0.01,
            kind: "matched_action_additive_damage_term",
            scalingStat: "attack"
          }
        }
      ]
    }
  }, { id: "arlecchino.c1.interruption-resistance", status: "out_of_scope",
    summary: "红死之宴期间普/重击抗打断能力提高。", evidence: [source + "#c1"],
    reason: "抗打断不改变指定单次命中的伤害，不折算额外攻击次数。"
  }] },
  { source: { characterId: "Arlecchino", rank: 2 }, clauses: [
    { id: "arlecchino.c2.bloodfire", status: "implemented",
      summary: "突破一后回收血偿勒令·结造成一次900%攻击火伤，10秒冷却；默认回收及冷却已准备。",
      evidence: [source + "#c2", "自有7.1库constellation2[0]=9；用户批准独立指标，不合入普攻/Q。",
        "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Arlecchino/index.tsx"],
      execution: { references: [
        { kind: "metric", metricId: arlecchinoBloodfireActionId },
        { kind: "event", actionId: arlecchinoBloodfireActionId, eventId: "balemoon-bloodfire" }
      ] }
    },
    { id: "arlecchino.c2.mark-and-self-resistance", status: "out_of_scope",
      summary: "勒令施加即为结；回收后本人全抗提高20%，持续15秒。", evidence: [source + "#c2"],
      reason: "直接输入命中前生命之契，不自动重复增加130%生命之契；不模拟成熟时序或承受伤害，本人全抗不当作敌人减抗。"
    }
  ] },
  { source: { characterId: "Arlecchino", rank: 3 }, clauses: [{
    id: "arlecchino.c3.normal-level", status: "implemented",
    summary: "普通攻击·斩首之邀的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c3"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Arlecchino", rank: 4 }, clauses: [{
    id: "arlecchino.c4.burst-cooldown-energy", status: "out_of_scope",
    summary: "阿蕾奇诺成功回收血偿勒令时，厄月将升的冷却时间缩短2秒，并为她恢复15点元素能量，此效果每10秒至多触发一次。",
    evidence: [source + "#c4"],
    reason: "只改变Q冷却和直接回能，不等于充能效率或本次伤害；不模拟爆发循环，也不能误加为E冷却缩短。"
  }] },
  { source: { characterId: "Arlecchino", rank: 5 }, clauses: [{
    id: "arlecchino.c5.burst-level", status: "implemented",
    summary: "厄月将升的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c5"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Arlecchino", rank: 6 }, clauses: [{
    id: "arlecchino.c6.bond-base-and-hit-crit", status: "implemented",
    summary: "厄月将升造成的伤害提高，提升值相当于阿蕾奇诺的攻击力乘以当前生命之契百分比的700%。\n施放万相化灰后的20秒内，阿蕾奇诺的普通攻击与元素爆发的暴击率提升10%、暴击伤害提升70%。该效果每15秒至多触发一次。",
    evidence: [source + "#c6"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "arlecchino.constellation.6.from_henceforth_we_shall_delight_in_new_life.burst.bond_base_damage",
          label: "「自此以后，我们将共飨新生。」· C6 厄月将升追加生命之契700%攻击力倍率",
          source: { characterId: "Arlecchino", kind: "character", minimumSourceConstellation: 6 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: { actionIds: ["arlecchino.burst.balemoon_rising.aoe"], recipientSourceRelation: "source" },
          value: {
            coefficient: { kind: "fixed", value: 7 },
            coefficientMultiplierScenarioParameterId: "bond-of-life-percent",
            coefficientMultiplierScenarioParameterScale: 0.01,
            kind: "matched_action_additive_damage_term",
            scalingStat: "attack"
          }
        },
        {
          activation: "maximum_reachable",
          id: "arlecchino.constellation.6.from_henceforth_we_shall_delight_in_new_life.after_skill.normal_burst.crit_rate",
          label: "「自此以后，我们将共飨新生。」· C6 施放万相化灰后普通攻击与元素爆发暴击率提升10%",
          source: { characterId: "Arlecchino", kind: "character", minimumSourceConstellation: 6 },
          target: "critRate", critRateScope: "hit",
          targetFilter: { recipientSourceRelation: "source", talentSlots: ["normal", "burst"] },
          value: { kind: "fixed", value: 0.1 }
        },
        {
          activation: "maximum_reachable",
          id: "arlecchino.constellation.6.from_henceforth_we_shall_delight_in_new_life.after_skill.normal_burst.crit_damage",
          label: "「自此以后，我们将共飨新生。」· C6 施放万相化灰后普通攻击与元素爆发暴击伤害提升70%",
          source: { characterId: "Arlecchino", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage",
          targetFilter: { recipientSourceRelation: "source", talentSlots: ["normal", "burst"] },
          value: { kind: "fixed", value: 0.7 }
        }
      ]
    }
  }] }
]

export const arlecchinoConstellationProjection = projectCombatConstellations(arlecchinoConstellations)
