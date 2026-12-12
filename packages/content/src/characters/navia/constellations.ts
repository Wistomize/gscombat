import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/navia.json"

/** One consumed-shrapnel snapshot owns E bonuses; the C2 cannon has its own burst identity. */
export const naviaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Navia", rank: 1 }, clauses: [{
    id: "navia.c1.burst-cooldown-and-energy", status: "out_of_scope",
    summary: "施放E每消耗一枚弹片回复3点能量、减少Q冷却1秒，最高9点和3秒。",
    evidence: [source + "#c1"], reason: "能量和爆发冷却不改变当前单次伤害，不修改战技施放次数或推算循环。"
  }] },
  { source: { characterId: "Navia", rank: 2 }, clauses: [
    { id: "navia.c2.shrapnel-crit-rate", status: "implemented",
      summary: "本次E每消耗一枚弹片提高12%暴击，最高36%。", evidence: [source + "#c2"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "navia.constellation.2.the_presidents_pursuit_of_victory.three_shrapnel.crit_rate",
        label: "总指挥的乘胜追击 · C2 每枚实际弹片提高12%暴击率（最多36%，仅E本体）",
        source: { characterId: "Navia", kind: "character", minimumSourceConstellation: 2 },
        target: "critRate", critRateScope: "hit",
        targetFilter: { actionIds: ["navia.skill.ceremonial_crystalshot"], eventIds: ["ceremonial-crystalshot"],
          recipientSourceRelation: "source" },
        value: { kind: "action_parameter_lookup", parameterId: "crystal-shrapnel-count",
          values: [0, 0.12, 0.24, 0.36, 0.36, 0.36, 0.36].map((value, parameterValue) => ({ parameterValue, value })) }
      }] } },
    { id: "navia.c2.support-cannonfire", status: "implemented",
      summary: "E命中后在敌人附近降下一次Q支援炮击，一次E至多一次，属于爆发伤害。", evidence: [source + "#c2"],
      execution: { actionEffects: [{
        activation: "automatic", id: "navia.constellation.2.support_cannonfire",
        label: "总指挥的乘胜追击 · C2 本次E命中后的额外支援炮击（爆发伤害）",
        source: { characterId: "Navia", kind: "character", minimumSourceConstellation: 2 },
        target: "additionalDamageEvent",
        targetFilter: { actionIds: ["navia.skill.ceremonial_crystalshot"], recipientSourceRelation: "source" },
        value: { kind: "additional_damage_event", coefficient: { kind: "fixed", value: 0 },
          sourceAttackSnapshot: "after_share", recipientFinalAttackFlatDamageMultiplier: {
            kind: "talent_parameter", parameter: { id: "c2-support-cannonfire", groupId: "burst",
              parameterIndex: 1, source: "talent", talentSlot: "burst" }
          },
          scalingStat: "attack", talentSlot: "burst", element: "geo", canCrit: true,
          expectedTriggerProbability: 1, reactionPolicy: "none"
        }
      }] } }
  ] },
  { source: { characterId: "Navia", rank: 3 }, clauses: [{
    id: "navia.c3.skill-level", status: "implemented", summary: "典仪式晶火等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Navia", rank: 4 }, clauses: [{
    id: "navia.c4.geo-resistance", status: "implemented",
    summary: "如霰澄天的鸣礼命中后，敌人岩抗降低20%，持续8秒。", evidence: [source + "#c4"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "navia.burst.c4.geo_resistance_shred",
      label: "铭誓者的绝不姑息 · C4 此前如霰澄天的鸣礼命中，岩抗降低20%（8秒）",
      source: { characterId: "Navia", kind: "character", minimumSourceConstellation: 4 },
      target: "enemyResistanceReduction",
      targetFilter: { elements: ["geo"] },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        explanation: "用户确认此前Q已命中、8秒减抗窗口已准备；敌人减益可用于全队前后台，不把本次触发反推到同一击。" },
      value: { kind: "fixed", value: 0.2 }
    }] }
  }] },
  { source: { characterId: "Navia", rank: 5 }, clauses: [{
    id: "navia.c5.burst-level", status: "implemented", summary: "如霰澄天的鸣礼等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Navia", rank: 6 }, clauses: [
    { id: "navia.c6.excess-shrapnel-crit-damage", status: "implemented",
      summary: "E消耗弹片超过三枚时，每枚超出部分使本次E暴伤提高45%。", evidence: [source + "#c6"],
      execution: { actionEffects: ["one", "two", "three"].map((variant, index) => ({
          // Keep saved legacy IDs resolvable; automatic priority applies this shared lookup only once.
          activation: "automatic",
          exclusivity: { group: "navia-c6-excess-crystal-shrapnel", variant, automaticPriority: index },
          id: `navia.constellation.6.flexible_finesse.${variant}_excess_crystal_shrapnel.crit_damage`,
          label: "刺玫会长的灵活手腕 · C6 实际弹片超过3枚，每枚提高45%暴伤",
          source: { characterId: "Navia", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage",
          targetFilter: { actionIds: ["navia.skill.ceremonial_crystalshot"], eventIds: ["ceremonial-crystalshot"],
            recipientSourceRelation: "source" },
          value: { kind: "action_parameter_lookup", parameterId: "crystal-shrapnel-count",
            values: [0, 0, 0, 0, 0.45, 0.9, 1.35].map((value, parameterValue) => ({ parameterValue, value })) }
        })) } },
    { id: "navia.c6.shrapnel-refund", status: "out_of_scope",
      summary: "E施放后返还超过三枚的弹片。", evidence: [source + "#c6"],
      reason: "返还影响后续资源而不是本次消耗量；不把六枚伤害改为三枚，不推导后续施放次数。" }
  ] }
]

export const naviaConstellationProjection = projectCombatConstellations(naviaConstellations)
