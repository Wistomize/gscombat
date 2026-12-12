import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/yaemiko.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_YaeMiko_gen.json"
const sakura = "yae_miko.skill.yakan_evocation.sesshou_sakura.level_three_bolt"
const sakuraPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  explanation: "默认三座杀生樱已布置、相互连接且仍在场；C2起按肆阶准备200精通，八重退场不清除。"
}
const ownSuperconductPreparation: CombatEffectLifecycle = {
  kind: "any_of", alternatives: [
    ...(["superconduct", "stellar_superconduct"] as const).map(reactionFamily => ({
      kind: "conditional" as const, preparation: "qualified" as const, retention: "retain_on_exit" as const,
      trigger: { event: "capability" as const, sourceFieldPresence: "any" as const,
        capability: { kind: "reaction_trigger" as const, reactionFamily, provider: "source" as const, recipient: "source" as const } },
      explanation: "仅八重本人具有超导或星超导触发能力时，默认此前已触发、10秒窗口已准备；不能借用另一位队友的触发资格。"
    })),
    { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event: "capability", sourceFieldPresence: "any", capability: {
        kind: "special_reaction_damage", specialReactions: ["stellar_superconduct"], provider: "source", recipient: "source"
      } }, explanation: "八重本人具备合法星超导伤害能力时，默认已造成该伤害、10秒窗口已准备。" }
  ]
}

/** Owns base and upgraded ranks; source trigger qualification never changes the actual foreground. */
export const yaeMikoConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "YaeMiko", rank: 1 }, clauses: [
    { id: "yae_miko.c1.tenko-energy", summary: "每次引发天狐霆雷为八重自己恢复8点元素能量。",
      status: "out_of_scope", evidence: [`${source}#c1`, upgraded],
      reason: "只算选定单次伤害，不模拟爆发回能与循环；不会将8点能量转换为直接伤害。" },
    { id: "yae_miko.c1.superconduct-party-bonus", sourceSection: "upgraded",
      summary: "本人触发超导／星超导或造成星超导伤害后，全队雷伤与星超导伤害提高50%，持续10秒。",
      status: "implemented", evidence: [upgraded, "用户确认按本人合法触发能力自动准备，不以队友能力替代。"],
      execution: { actionEffects: [
        { activation: "automatic", lifecycle: ownSuperconductPreparation,
          id: "yae_miko.constellation.1.electro_damage_bonus",
          label: "野狐供真篇 · C1 本人超导／星超导触发后全队雷伤提高50%（10秒）",
          source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 1 },
          target: "damageBonus", targetFilter: { elements: ["electro"] }, value: { kind: "fixed", value: 0.5 } },
        { activation: "automatic", lifecycle: ownSuperconductPreparation,
          id: "yae_miko.constellation.1.stellar_superconduct_damage_bonus",
          label: "野狐供真篇 · C1 本人超导／星超导触发后全队星超导伤害提高50%（10秒）",
          source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 1 },
          target: "specialReactionDamageBonus", targetFilter: { specialReactionKinds: ["stellar_superconduct"] },
          value: { kind: "fixed", value: 0.5 } }
      ] }
    }
  ] },
  { source: { characterId: "YaeMiko", rank: 2 }, clauses: [
    { id: "yae_miko.c2.sakura-rank", summary: "杀生樱初始贰阶、最高肆阶；三座相连的现有核心指标自动使用肆阶倍率。",
      status: "implemented", evidence: [`${source}#c2`, "skill[3]/skill[2]各等级均为1.25；保留三座杀生樱指标和原自动参数。"],
      execution: { references: [sakura, `${sakura}.aggravate`].map(actionId => ({ kind: "scenario_parameter" as const,
        actionId, parameterId: "c2-sesshou-sakura-rank-four", field: "rangeBySourceConstellation" as const, index: 0 })) } },
    { id: "yae_miko.c2.sakura-range", summary: "杀生樱攻击范围提高60%。",
      status: "out_of_scope", evidence: [`${source}#c2`], reason: "不模拟距离、布置次序或多目标覆盖，不放大单次落雷伤害。" },
    { id: "yae_miko.c2.self-and-foreground-mastery", sourceSection: "upgraded",
      summary: "杀生樱在场时按位阶给本人及当前场上角色60／90／120／200精通；默认三座肆阶为200。",
      status: "implemented", evidence: [upgraded, "用户确认三座已布置；本人及真实前台各200，本人前台不重复。"],
      execution: { actionEffects: [
        { activation: "automatic", lifecycle: sakuraPreparation, id: "yae_miko.constellation.2.self.elemental_mastery",
          label: "望月吼哕声 · C2 肆阶杀生樱（八重神子元素精通提高200点）",
          source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 2 }, target: "elementalMastery",
          targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 200 } },
        { activation: "automatic", lifecycle: sakuraPreparation, requiresRecipientOnField: true,
          id: "yae_miko.constellation.2.active_character.elemental_mastery",
          label: "望月吼哕声 · C2 肆阶杀生樱（真实前台队友元素精通提高200点）",
          source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 2 }, target: "elementalMastery",
          targetFilter: { recipientSourceRelation: "not_source" }, value: { kind: "fixed", value: 200 } }
      ] }
    }
  ] },
  { source: { characterId: "YaeMiko", rank: 3 }, clauses: [{ id: "yae_miko.c3.skill-level",
    summary: "野干役咒·杀生樱等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "YaeMiko", rank: 4 }, clauses: [
    { id: "yae_miko.c4.sakura-hit-party-electro", summary: "杀生樱落雷命中后，全队获得20%雷伤，持续5秒。",
      status: "implemented", evidence: [`${source}#c4`, "用户确认落雷命中后的窗口自动准备。"],
      execution: { actionEffects: [{ activation: "automatic",
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "capability", sourceFieldPresence: "any", capability: {
            kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"], elements: ["electro"], sustained: true
          } }, explanation: "默认三座杀生樱此前已命中、5秒窗口已准备；全队前后台均获得20%雷伤。" },
        id: "yae_miko.constellation.4.sakura_channeling.after_sesshou_sakura_hit.electro_damage_bonus",
        label: "绯樱引雷章 · C4 杀生樱落雷命中后的5秒内（队伍雷元素伤害加成20%）",
        source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 4 },
        target: "damageBonus", targetFilter: { elements: ["electro"] }, value: { kind: "fixed", value: 0.2 }
      }] } },
    { id: "yae_miko.c4.burst-damage", sourceSection: "upgraded", summary: "八重神子自己的元素爆发伤害提高100%。",
      status: "implemented", evidence: [upgraded], execution: { actionEffects: [{
        activation: "automatic", id: "yae_miko.constellation.4.sakura_channeling.burst_damage_bonus",
        label: "绯樱引雷章 · 升级C4 本人元素爆发伤害提高100%",
        source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 4 },
        target: "damageBonus", targetFilter: { recipientSourceRelation: "source", talentSlots: ["burst"] },
        value: { kind: "fixed", value: 1 }
      }] } },
    { id: "yae_miko.c4.sakura-energy", sourceSection: "upgraded", summary: "杀生樱命中为八重恢复8点能量，每5秒至多一次。",
      status: "out_of_scope", evidence: [upgraded], reason: "不模拟回能及爆发循环，不将恢复能量折算单次伤害。" }
  ] },
  { source: { characterId: "YaeMiko", rank: 5 }, clauses: [{ id: "yae_miko.c5.burst-level",
    summary: "大密法·天狐显真等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "YaeMiko", rank: 6 }, clauses: [
    { id: "yae_miko.c6.sakura-defense-ignore", summary: "杀生樱攻击无视敌人60%防御力；不扩展至普通攻击、爆发或独立天赋星伤。",
      status: "implemented", evidence: [`${source}#c6`], execution: { actionEffects: [{ activation: "automatic",
        id: "yae_miko.constellation.6.sesshou_sakura.level_three.enemy_defense_ignore",
        label: "大杀生咒禁 · C6 杀生樱落雷无视60%防御力",
        source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 6 }, target: "enemyDefenseIgnore",
        targetFilter: { actionIds: [sakura, `${sakura}.aggravate`, "yae_miko.skill.yakan_evocation.sesshou_sakura.level_one_bolt"],
          recipientSourceRelation: "source" }, value: { kind: "fixed", value: 0.6 }
      }] } },
    { id: "yae_miko.c6.stellar-superconduct-crit-damage", sourceSection: "upgraded",
      summary: "八重自己造成的星超导伤害暴击伤害提高200%。", status: "implemented", evidence: [upgraded],
      execution: { actionEffects: [{ activation: "automatic", id: "yae_miko.constellation.6.self.stellar_superconduct.crit_damage",
        label: "大杀生咒禁 · C6 八重神子造成的星超导反应暴击伤害提高200%",
        source: { characterId: "YaeMiko", kind: "character", minimumSourceConstellation: 6 }, target: "critDamage",
        targetFilter: { recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct"] },
        value: { kind: "fixed", value: 2 }
      }] } }
  ] }
]

export const yaeMikoConstellationProjection = projectCombatConstellations(yaeMikoConstellations)
