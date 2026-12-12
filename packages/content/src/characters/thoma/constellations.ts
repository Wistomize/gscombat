import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/thoma.json"

/** Owns Thoma's cumulative talent levels and party damage buff without folding refreshes into initial shield HP. */
export const thomaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Thoma", rank: 1 }, clauses: [{ id: "thoma.c1.shielded-teammate-cooldown-reduction",
    summary: "受烈烧佑命护盾保护的其他角色受击时，托马E/Q冷却各减少3秒，每20秒一次。", status: "unimplemented",
    evidence: [`${source}#c1`, "用户于2026-10-23确认：暂不计入，记录缺项。"],
    reason: "用户确认暂不计入：不默认其他受盾队友受击，不将每20秒一次的减3秒冷却纳入装备叠层施放机会。与其他减冷却联用可能影响叠层，保留明确缺项，不以永久冷却倍率替代。" }] },
  { source: { characterId: "Thoma", rank: 2 }, clauses: [{ id: "thoma.c2.burst-duration",
    summary: "炽火大铠持续时间延长3秒。", status: "out_of_scope", evidence: [`${source}#c2`],
    reason: "不改变单次初始盾量或单段倍率；不据持续时间合计盾的刷新次数。" }] },
  { source: { characterId: "Thoma", rank: 3 }, clauses: [{ id: "thoma.c3.skill-level",
    summary: "烈烧佑命之侍护等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Thoma", rank: 4 }, clauses: [{ id: "thoma.c4.energy-refund",
    summary: "施放真红炽火之大铠后恢复15能量。", status: "out_of_scope", evidence: [`${source}#c4`],
    reason: "回能不等价于充能效率，不改变所选单次盾量或伤害；不模拟循环。" }] },
  { source: { characterId: "Thoma", rank: 5 }, clauses: [{ id: "thoma.c5.burst-level",
    summary: "真红炽火之大铠等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Thoma", rank: 6 }, clauses: [{ id: "thoma.c6.party-normal-charged-plunge-bonus",
    summary: "获取或刷新烈烧佑命护盾后，全队普攻/重击/下落伤害提高15%，持续6秒。", status: "implemented",
    evidence: [`${source}#c6`, "用户确认默认护盾刷新和增益已准备，全队前后台受益。"], execution: { actionEffects: [{
      activation: "automatic", id: "thoma.constellation.6.burning_heart.normal_charged_plunge_damage_bonus",
      label: "炽烧的至心 · C6 烈烧佑命护盾刷新后，普攻/重击/下落伤害提高15%",
      source: { characterId: "Thoma", kind: "character", minimumSourceConstellation: 6 },
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "默认获取/刷新烈烧佑命护盾后的6秒窗口已准备；全队前后台均可受益。" },
      target: "damageBonus", targetFilter: { attackKinds: ["normal", "charged", "plunge"] },
      value: { kind: "fixed", value: 0.15 }
    }] } }] }
]

export const thomaConstellationProjection = projectCombatConstellations(thomaConstellations)
