import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/kinich.json"
const cannon = "kinich.skill.scalespiker_cannon.single_hit"
const firstCannonBonus = "kinich.constellation.2.tiger_beetles_palm.first_scalespiker_cannon.damage_bonus"

/** Owns cumulative effects for one prepared first cannon and one background dragon breath. */
export const kinichConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Kinich", rank: 1 }, clauses: [{
    id: "kinich.c1.cannon-crit-damage", status: "implemented", summary: "迴猎贯鳞炮暴击伤害提高100%。",
    evidence: [source + "#c1"],
    execution: { actionEffects: [{
      activation: "automatic", id: "kinich.constellation.1.parrots_beak.scalespiker_cannon.crit_damage",
      label: "七鹦之喙 · C1 迴猎贯鳞炮暴击伤害提高100%",
      source: { characterId: "Kinich", kind: "character", minimumSourceConstellation: 1 },
      target: "critDamage", targetFilter: { actionIds: [cannon], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 1 }
    }] }
  }, {
    id: "kinich.c1.movement", status: "out_of_scope", summary: "空中摆荡落地后移动速度提高30%，持续6秒。",
    evidence: [source + "#c1"], reason: "移动速度不折算进单次炮击或龙息伤害。"
  }] },
  { source: { characterId: "Kinich", rank: 2 }, clauses: [{
    id: "kinich.c2.resistance-and-first-cannon", status: "implemented",
    summary: "战技命中后敌人草抗降低30%，持续6秒；每次夜魂加持首炮增伤100%。",
    evidence: [source + "#c2", "用户确认此前环绕射击已命中，本次为本轮首发贯鳞炮；减抗窗口退场保留。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "kinich.scalespiker_cannon.c2.dendro_resistance_shred",
      label: "星虎之掌 · C2 此前战技已命中（草元素抗性降低30%）",
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field", capability: {
          kind: "damage_hit", hitKinds: ["skill"], provider: "source", recipient: "source"
        } },
        explanation: "此前本人前台环绕射击已命中，6秒减抗窗口已准备；不要求受益者在前台。" },
      source: { characterId: "Kinich", kind: "character", minimumSourceConstellation: 2 },
      target: "enemyResistanceReduction", targetFilter: { elements: ["dendro"] },
      value: { kind: "fixed", value: 0.3 }
    }, {
      activation: "automatic", id: firstCannonBonus, requiresSourceOnField: true,
      label: "星虎之掌 · C2 本轮首发迴猎贯鳞炮（伤害提高100%）",
      source: { characterId: "Kinich", kind: "character", minimumSourceConstellation: 2 },
      target: "damageBonus", targetFilter: { actionIds: [cannon], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 1 }
    }] }
  }, {
    id: "kinich.c2.area", status: "out_of_scope", summary: "首炮影响范围扩大。",
    evidence: [source + "#c2"], reason: "范围不作为额外命中次数或对单倍率。"
  }] },
  { source: { characterId: "Kinich", rank: 3 }, clauses: [{
    id: "kinich.c3.skill-level", status: "implemented", summary: "悬猎·游骋高狩等级提高3级，最高15级。",
    evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Kinich", rank: 4 }, clauses: [{
    id: "kinich.c4.burst-damage", status: "implemented", summary: "向伟大圣龙致意伤害提高70%。",
    evidence: [source + "#c4"],
    execution: { actionEffects: [{
      activation: "automatic", id: "kinich.constellation.4.hummingbirds_feather.burst_damage_bonus",
      label: "蜂鸟之羽 · C4 向伟大圣龙致意伤害提高70%",
      source: { characterId: "Kinich", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
      value: { kind: "fixed", value: 0.7 }
    }] }
  }, {
    id: "kinich.c4.energy", status: "out_of_scope", summary: "夜魂加持中环绕射击/贯鳞炮恢复5点能量，每2.8秒最多一次。",
    evidence: [source + "#c4"], reason: "不推演能量与连续施放，不把恢复能量换算成充能效率或单次伤害。"
  }] },
  { source: { characterId: "Kinich", rank: 5 }, clauses: [{
    id: "kinich.c5.burst-level", status: "implemented", summary: "向伟大圣龙致意等级提高3级，最高15级。",
    evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Kinich", rank: 6 }, clauses: [{
    id: "kinich.c6.cannon-bounce", status: "implemented",
    summary: "贯鳞炮命中后的弹跳为700%攻击草伤，继承适用的C1、C2与焰灵的契约。",
    evidence: [source + "#c6",
      "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/sheets/src/Characters/Kinich/index.tsx",
      "用户确认保留本次炮击与一次弹跳合计；弹跳不沿用主炮倍率，不把最终伤害直接乘比例。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "kinich.constellation.6.auspicious_beast_shape.scalespiker_cannon.bounce",
      label: "瑞兽之形 · C6 迴猎贯鳞炮弹跳（700%攻击力草元素伤害）",
      source: { characterId: "Kinich", kind: "character", minimumSourceConstellation: 6 },
      target: "additionalDamageEvent", targetFilter: { actionIds: [cannon], recipientSourceRelation: "source" },
      value: { canCrit: true, coefficient: { kind: "fixed", value: 7 },
        inheritedActionEffectIds: [
          "kinich.constellation.1.parrots_beak.scalespiker_cannon.crit_damage", firstCannonBonus,
          "kinich.passive.flame_spirit_pact.hunters_experience.one_stack.attack_additive_damage",
          "kinich.passive.flame_spirit_pact.hunters_experience.two_stacks.attack_additive_damage"
        ],
        element: "dendro", expectedTriggerProbability: 1, kind: "additional_damage_event",
        reactionPolicy: "none", scalingStat: "attack", talentSlot: "skill" }
    }] }
  }] }
]

export const kinichConstellationProjection = projectCombatConstellations(kinichConstellations)
