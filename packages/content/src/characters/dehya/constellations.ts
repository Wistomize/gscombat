import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/dehya.json"

export const dehyaSanctumActionId = "dehya.skill.molten_inferno.fiery_sanctum.coordinated_attack"

/** Owns cumulative ranks and approved single-hit preparation, without simulating burst duration. */
export const dehyaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Dehya", rank: 1 }, clauses: [{
    id: "dehya.c1.hp-and-same-hit-additions", status: "implemented",
    summary: "迪希雅的生命值上限提升20%；此外，基于生命值上限，迪希雅的以下攻击造成的伤害提高：\n·熔铁流狱伤害提高值：生命值上限的3.6%；\n·炎啸狮子咬伤害提高值：生命值上限的6%。",
    evidence: [source + "#c1"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "dehya.constellation.1.the-brilliant-sun.max_hp_percent",
          label: "皎洁之火铓辉灿漫 · C1 生命值上限提高20%",
          source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 1 },
          target: "hpPercent",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.2 }
        },
        {
          activation: "automatic",
          id: "dehya.constellation.1.the-brilliant-sun.flame_manes_fist.hp_additive_damage",
          label: "皎洁之火铓辉灿漫 · C1 炎啸狮子咬（生命值上限6%同一命中加算）",
          source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 1 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: {
            actionIds: ["dehya.burst.flame_manes_fist"],
            recipientSourceRelation: "source"
          },
          value: {
            coefficient: { kind: "fixed", value: 0.06 },
            kind: "matched_action_additive_damage_term",
            scalingStat: "hp"
          }
        },
        {
          activation: "automatic", id: "dehya.constellation.1.the-brilliant-sun.fiery_sanctum.hp_additive_damage",
          label: "皎洁之火铓辉灿漫 · C1 熔铁流狱（生命值上限3.6%同一命中加算）",
          source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 1 },
          target: "matchedActionAdditiveDamageTerm",
          targetFilter: { actionIds: [dehyaSanctumActionId], recipientSourceRelation: "source" },
          value: { kind: "matched_action_additive_damage_term", scalingStat: "hp",
            coefficient: { kind: "fixed", value: 0.036 } }
        }
      ]
    }
  }] },
  { source: { characterId: "Dehya", rank: 2 }, clauses: [{
    id: "dehya.c2.sanctum-coordinated-damage", status: "implemented",
    summary: "领域内前台受击后，下次净焰剑狱协同伤害提高50%；本次单段默认已准备。",
    evidence: [source + "#c2", "用户确认默认领域受击已准备，只给当前后台协同，不合计持续伤害。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "dehya.constellation.2.fiery_sanctum.damage_bonus",
      label: "净沙利刃明映万乘 · C2 领域受击已准备（本次协同伤害提高50%）",
      source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 2 },
      target: "damageBonus", targetFilter: { actionIds: [dehyaSanctumActionId], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.5 }
    }] }
  }, {
    id: "dehya.c2.duration", status: "out_of_scope", summary: "剑域炽焰重建领域延长6秒。",
    evidence: [source + "#c2"], reason: "持续时间不折算为更多协同命中；当前指标只计算一击。"
  }] },
  { source: { characterId: "Dehya", rank: 3 }, clauses: [{
    id: "dehya.c3.burst-level", status: "implemented",
    summary: "炎啸狮子咬的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c3"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Dehya", rank: 4 }, clauses: [{
    id: "dehya.c4.self-healing-capability", status: "implemented",
    summary: "炽鬃拳/焚落踢命中可自疗，具备本人前台治疗能力；与突破四低血自疗独立。",
    evidence: [source + "#c4"],
    execution: { capabilities: [{ id: "dehya.constellation.4.burst_hit.self_healing",
      label: "C4 炽鬃拳/焚落踢命中自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field",
      minimumSourceConstellation: 4, sustained: false }] }
  }, {
    id: "dehya.c4.healing-amount-and-energy", status: "out_of_scope",
    summary: "命中恢复1.5点能量与2.5%生命上限，每0.2秒最多一次。",
    evidence: [source + "#c4", "用户确认本批不新增独立自疗指标，明确记录未计入。"],
    reason: "不计算实际自疗数值或回能总量，不混入拳伤；治疗能力仍进入装备触发资格。"
  }] },
  { source: { characterId: "Dehya", rank: 5 }, clauses: [{
    id: "dehya.c5.skill-level", status: "implemented",
    summary: "熔铁流狱的技能等级提高3级。\n至多提升至15级。",
    evidence: [source + "#c5"],
    execution: {
      talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
      ]
    }
  }] },
  { source: { characterId: "Dehya", rank: 6 }, clauses: [{
    id: "dehya.c6.burst-hit-crit", status: "implemented",
    summary: "炎啸狮子咬10%暴击；同次状态此前拳伤暴击每次加15%暴伤、最多60%，本次后续拳按满层。",
    evidence: [source + "#c6", "用户确认前台拳伤默认此前已叠满60%暴伤，不合计整轮。"],
    execution: {
      actionEffects: [
        {
          activation: "automatic",
          id: "dehya.constellation.6.the-burning-claws.flame_manes_fist.crit_rate",
          label: "燎燃利爪裂帛斫金 · C6 炎啸狮子咬暴击率提高10%",
          source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 6 },
          target: "critRate", critRateScope: "hit",
          targetFilter: {
            actionIds: ["dehya.burst.flame_manes_fist"],
            recipientSourceRelation: "source"
          },
          value: { kind: "fixed", value: 0.1 }
        },
        {
          activation: "automatic",
          id: "dehya.constellation.6.the-burning-claws.full_stacks.flame_manes_fist.crit_damage",
          label: "燎燃利爪裂帛斫金 · C6 炽鬃拳已暴击4次（炎啸狮子咬暴击伤害提高60%）",
          source: { characterId: "Dehya", kind: "character", minimumSourceConstellation: 6 },
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "clear_on_exit",
            trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
            applicability: { sourceFieldPresence: "on_field" },
            explanation: "用户确认同次炽炎狮子中此前四次拳伤暴击已准备；仅本人前台的后续拳，不推演次数。" },
          target: "critDamage",
          targetFilter: {
            actionIds: ["dehya.burst.flame_manes_fist"],
            recipientSourceRelation: "source"
          },
          value: { kind: "fixed", value: 0.6 }
        }
      ]
    }
  }, {
    id: "dehya.c6.duration", status: "out_of_scope",
    summary: "暴击后每次延长0.5秒，每0.2秒最多一次，总延长最多2秒。", evidence: [source + "#c6"],
    reason: "用户确认不合计整轮拳数，不以持续时间或概率扩展当前一拳伤害。"
  }] }
]

export const dehyaConstellationProjection = projectCombatConstellations(dehyaConstellations)
