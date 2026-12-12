import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/illuga.json"

const c4Defense: CombatActionEffect = {
  activation: "maximum_reachable",
  id: "illuga.constellation.4.active_character.defense",
  requiresRecipientOnField: true,
  label: "逐日之狼 · C4 魇夜的莺歌期间当前场上角色防御力提高200点",
  source: { characterId: "Illuga", kind: "character", minimumSourceConstellation: 4 },
  target: "defenseFlat",
  value: { kind: "fixed", value: 200 }
}

const c6OathEffects: readonly CombatActionEffect[] = [
  {
    activation: "maximum_reachable",
    id: "illuga.constellation.6.lightkeepers_oath.geo.extra_crit_rate",
    label: "魇夜之莺 · C6 执灯之誓额外岩元素伤害暴击率提高5%",
    source: { characterId: "Illuga", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
    target: "critRate",
    targetFilter: { elements: ["geo"], recipientSourceRelation: "not_source" },
    value: { kind: "fixed", value: 0.05 }
  },
  {
    activation: "maximum_reachable",
    id: "illuga.constellation.6.lightkeepers_oath.geo.extra_crit_damage",
    label: "魇夜之莺 · C6 执灯之誓额外岩元素伤害暴击伤害提高20%",
    source: { characterId: "Illuga", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
    target: "critDamage",
    targetFilter: { elements: ["geo"], recipientSourceRelation: "not_source" },
    value: { kind: "fixed", value: 0.2 }
  },
  {
    activation: "maximum_reachable",
    condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
    id: "illuga.constellation.6.lightkeepers_oath.full_moonsign.extra_elemental_mastery",
    label: "魇夜之莺 · C6 满辉执灯之誓额外元素精通提高30点",
    source: { characterId: "Illuga", kind: "character", minimumSourceAscension: 1, minimumSourceConstellation: 6 },
    target: "elementalMastery",
    targetFilter: { recipientSourceRelation: "not_source" },
    value: { kind: "fixed", value: 30 }
  }
]

/** Owns Illuga's six ranks without converting Song consumption or energy restoration into rotation damage. */
export const illugaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Illuga", rank: 1 },
    clauses: [{
      id: "illuga.c1.foreground-geo-reaction-energy",
      summary: "叶洛亚在场上触发岩元素相关反应后，自身恢复12点元素能量，每15秒至多一次。",
      evidence: [`${source}#c1`],
      status: "out_of_scope",
      reason: "固定回能属于循环资源，不改变当前单次伤害或辅助加值，也不等同于元素充能效率。"
    }]
  },
  {
    source: { characterId: "Illuga", rank: 2 },
    clauses: [{
      id: "illuga.c2.seven-song-stacks-extra-burst-hit",
      summary: "魇夜的莺歌期间每消耗7层夜莺之歌，阿咚造成400%叶洛亚最终精通加200%最终防御的独立岩元素爆发伤害。",
      evidence: [`${source}#c2`, "用户于2026-10-23确认不新增独立指标，明确记录未计入。"],
      status: "out_of_scope",
      reason: "按用户确认不纳入此独立命座伤害，不混入原有爆发施放伤害，也不以层数推导循环总伤。"
    }]
  },
  {
    source: { characterId: "Illuga", rank: 3 },
    clauses: [{
      id: "illuga.c3.burst-level",
      summary: "鉴照无影技能等级提高3级，最高15级，累计进入爆发施放伤害与夜莺之歌加值。",
      evidence: [`${source}#c3`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Illuga", rank: 4 },
    clauses: [{
      id: "illuga.c4.actual-foreground-defense",
      summary: "魇夜的莺歌期间，队伍中附近的当前场上角色提高200点防御，包括当前在场的叶洛亚本人。",
      evidence: [`${source}#c4`, "真实前台由共享FieldContext判定，后台或未知前台不获得这项固定防御。"],
      status: "implemented",
      execution: { actionEffects: [c4Defense] }
    }]
  },
  {
    source: { characterId: "Illuga", rank: 5 },
    clauses: [{
      id: "illuga.c5.skill-level",
      summary: "衔莺破晓技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Illuga", rank: 6 },
    clauses: [
      {
        id: "illuga.c6.upgraded-oath-geo-crit",
        summary: "解锁铸灯者的盟约后，其他队友的执灯之誓岩伤双暴总值强化至10%暴击率和30%暴击伤害。",
        evidence: [`${source}#c6`, "保留A1的5%/10%，C6只追加5%/20%，且两者均要求突破一。"],
        status: "implemented",
        execution: { actionEffects: c6OathEffects.slice(0, 2) }
      },
      {
        id: "illuga.c6.upgraded-full-moonsign-oath-mastery",
        summary: "解锁铸灯者的盟约且月兆满辉时，其他队友的执灯之誓精通总值强化至80点。",
        evidence: [`${source}#c6`, "保留A1的50精通，C6只追加30；该20秒队友增益并非前台限定，但不授予叶洛亚本人。"],
        status: "implemented",
        execution: { actionEffects: c6OathEffects.slice(2) }
      }
    ]
  }
]

export const illugaConstellationProjection = projectCombatConstellations(illugaConstellations)
