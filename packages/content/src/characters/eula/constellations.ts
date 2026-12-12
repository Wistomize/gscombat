import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/eula.json"

/** Owns cumulative ranks without changing the existing final-stack damage parameter. */
export const eulaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Eula", rank: 1 }, clauses: [
    { id: "eula.c1.physical-damage-after-grimheart",
      summary: "消耗冷酷之心后，优菈自身物理伤害加成提高30%。",
      status: "implemented", evidence: [`${source}#c1`, "自有SQLite Eula/constellation1[0]；用户确认默认已消耗冷酷之心，增益窗口内退场保留，只给本人。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "eula.constellation.1.tidal_illusion.after_grimheart_consumption.physical_damage_bonus",
        label: "光潮的幻象 · C1 消耗冷酷之心后的物理伤害加成（30%）",
        source: { characterId: "Eula", kind: "character", minimumSourceConstellation: 1 },
        lifecycle: {
          kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
          explanation: "默认此前已长按E消耗冷酷之心，仍处于物伤增益窗口；优菈退场保留，但不分享给其他角色，也不再给消耗后的面板加冷酷之心防御。"
        },
        target: "damageBonus",
        targetFilter: { elements: ["physical"], recipientSourceRelation: "source" },
        value: { kind: "fixed", value: 0.3 }
      }] }
    },
    { id: "eula.c1.buff-duration", summary: "物伤加成持续6秒，每层消耗延长6秒，最多18秒。",
      status: "out_of_scope", evidence: [`${source}#c1`],
      reason: "当前单次伤害只读取增益窗口内快照，不将持续时间折算额外伤害或每层30%。" }
  ] },
  { source: { characterId: "Eula", rank: 2 }, clauses: [{ id: "eula.c2.hold-skill-cooldown",
    summary: "冰潮的涡旋长按冷却缩短至与点按相同，即10秒变为4秒。", status: "implemented",
    evidence: [`${source}#c2`, "自有SQLite Eula/skill[6]=4、skill[7]=10；用户确认保留既有点按4秒，长按另声明同一冷却，机会取最大值而非相加。"],
    execution: { capabilities: [{
      id: "eula.c2.hold-skill-cast", label: "海沫的少女 · 长按E冷却采用点按的4秒",
      kind: "skill_cast", minimumSourceConstellation: 2, recipient: "self", sourceFieldPresence: "any", sustained: false,
      skillCast: { cooldownParameterIndex: 6 }
    }] } }] },
  { source: { characterId: "Eula", rank: 3 }, clauses: [{ id: "eula.c3.burst-level",
    summary: "凝浪之光剑等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Eula", rank: 4 }, clauses: [{ id: "eula.c4.low-enemy-hp-lightfall-damage",
    summary: "光降之剑对命中前生命低于50%的敌人伤害提高25%。", status: "implemented",
    evidence: [`${source}#c4`, "自有SQLite Eula/constellation4[0]；用户确认保留默认关闭的敌人低血手选，同时适用于大剑与A1小剑，不提高Q初始冰伤。",
      "https://library.keqingmains.com/evidence/characters/cryo/eula#c4-the-obstinacy-of-ones-inferiors"],
    execution: { actionEffects: [{
      activation: "active",
      id: "eula.constellation.4.obstinacy_of_ones_inferiors.low_hp_target.lightfall_sword.damage_bonus",
      label: "自卑者的逞强 · C4 目标生命值低于50%（光降之剑伤害提高25%）",
      source: { characterId: "Eula", kind: "character", minimumSourceConstellation: 4 },
      target: "damageBonus",
      targetFilter: {
        actionIds: ["eula.burst.glacial_illumination.lightfall_sword.explosion",
          "eula.passive.roiling_rime.shattered_lightfall_sword.explosion"],
        recipientSourceRelation: "source"
      },
      value: { kind: "fixed", value: 0.25 }
    }] }
  }] },
  { source: { characterId: "Eula", rank: 5 }, clauses: [{ id: "eula.c5.skill-level",
    summary: "冰潮的涡旋等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Eula", rank: 6 }, clauses: [
    { id: "eula.c6.initial-lightfall-stacks", summary: "光降之剑初始获得5层能量，最终实际层数仍不超过30层。",
      status: "implemented", evidence: [`${source}#c6`, "参数表示最终实际层数，包含初始5层，不再额外加5。"],
      execution: { references: [{ kind: "scenario_parameter", actionId: "eula.burst.glacial_illumination.lightfall_sword.explosion",
        parameterId: "lightfall-sword-stack-count", field: "rangeBySourceConstellation", index: 0 }] } },
    { id: "eula.c6.additional-stack-probability", summary: "合法叠层命中有50%概率额外增加1层。",
      status: "out_of_scope", evidence: [`${source}#c6`],
      reason: "用户输入最终实际层数，已包含实际成功的额外叠层；不模拟命中频率或随机过程，不再将层数乘1.5。" }
  ] }
]

export const eulaConstellationProjection = projectCombatConstellations(eulaConstellations)
