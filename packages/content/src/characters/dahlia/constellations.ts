import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/dahlia.json"
export const dahliaFavorPrepared: CombatEffectLifecycle = { kind: "conditional", preparation: "qualified",
  retention: "retain_on_exit", trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  explanation: "默认西风之眷已准备；塔利雅退场不撤销，受益者仍须是真实前台。" }
export const dahliaC6AttackSpeedEffectId = "dahlia.constellation.6.favonian_favor.attack_speed"

/** Keeps shield strength on its recipient and C6 speed separate from the capped A4 contribution. */
export const dahliaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Dahlia", rank: 1 }, clauses: [{ id: "dahlia.c1.benediction-energy",
    summary: "每获得一层祝颂恢复2.5能量。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "回能不等于充能效率；不改变单次护盾与攻速指标。" }] },
  { source: { characterId: "Dahlia", rank: 2 }, clauses: [{ id: "dahlia.c2.renewed-shield-strength",
    summary: "消耗祝颂重新唤出圣眷护盾后，受盾者护盾强效提高25%，持续12秒。", status: "implemented",
    evidence: [`${source}#c2`, "用户确认默认已重新生成护盾，仅真实前台受益，不叠加多面盾量。"], execution: { actionEffects: [{
      activation: "automatic", id: "dahlia.constellation.2.renewed_shield.strength", lifecycle: dahliaFavorPrepared,
      label: "眷怜启应 · C2 祝颂重新唤盾，前台护盾强效提高25%", requiresRecipientOnField: true,
      source: { characterId: "Dahlia", kind: "character", minimumSourceConstellation: 2 },
      target: "shieldStrength", value: { kind: "fixed", value: 0.25 }
    }] } }] },
  { source: { characterId: "Dahlia", rank: 3 }, clauses: [{ id: "dahlia.c3.burst-level",
    summary: "纯耀的祷咏等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Dahlia", rank: 4 }, clauses: [{ id: "dahlia.c4.favor-duration",
    summary: "西风之眷持续时间延长3秒。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "持续时间不改变所选单次护盾和攻速；不合计后续重新生成的护盾。" }] },
  { source: { characterId: "Dahlia", rank: 5 }, clauses: [{ id: "dahlia.c5.skill-level",
    summary: "圣浸的礼典等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Dahlia", rank: 6 }, clauses: [
    { id: "dahlia.c6.foreground-attack-speed", summary: "西风之眷期间当前场上角色额外提高10%攻速。", status: "implemented",
      evidence: [`${source}#c6`, "用户确认和A4合为完整攻速指标，A4先封顶再加C6。"], execution: { actionEffects: [{
        activation: "automatic", id: dahliaC6AttackSpeedEffectId, label: "愿一切欢睦陪伴你 · C6 额外攻击速度10%",
        lifecycle: dahliaFavorPrepared, requiresRecipientOnField: true,
        source: { characterId: "Dahlia", kind: "character", minimumSourceConstellation: 6 },
        target: "attackSpeedBonus", value: { kind: "fixed", value: 0.1 }
      }] } },
    { id: "dahlia.c6.revival", summary: "西风之眷前台角色倒下时复苏并恢复100%生命，每15分钟一次。",
      status: "out_of_scope", evidence: [`${source}#c6`, "沿用既有单次护盾/攻速指标边界。"],
      reason: "复活是倒下后的独立存活机制，不与护盾或攻速相加，不虚构常规单跳治疗。" }
  ] }
]

export const dahliaConstellationProjection = projectCombatConstellations(dahliaConstellations)
