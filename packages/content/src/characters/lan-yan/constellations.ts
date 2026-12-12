import { declareSkillCastCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/lanyan.json"

/** Owns cumulative talent levels and cast opportunities without treating shield refresh as extra absorption. */
export const lanYanConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "LanYan", rank: 1 }, clauses: [{ id: "lan-yan.c1.additional-ring",
    summary: "解锁A1且本次E发生元素转化后，额外抛出一枚翦月环。", status: "out_of_scope",
    evidence: [`${source}#c1`], reason: "增加环数，不提高现有初始护盾量或原始单环首击倍率；当前不维护整次多环总伤。" }] },
  { source: { characterId: "LanYan", rank: 2 }, clauses: [{ id: "lan-yan.c2.shield-restoration",
    summary: "护盾存在时真实前台普攻造成伤害可恢复40%盾量，上限为创建时盾量，每2秒最多一次。",
    status: "out_of_scope", evidence: [`${source}#c2`, "用户确认保持初始盾量，不新增盾恢复指标。"],
    reason: "只恢复已损失盾量且不能超上限，不把40%直接乘入初始盾量，不模拟受击及续盾次数。" }] },
  { source: { characterId: "LanYan", rank: 3 }, clauses: [{ id: "lan-yan.c3.skill-level",
    summary: "凤缕随翦舞等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "LanYan", rank: 4 }, clauses: [{ id: "lan-yan.c4.party-elemental-mastery",
    summary: "施放Q后12秒内，附近全队元素精通提高60，包括蓝砚本人。", status: "implemented",
    evidence: [`${source}#c4`, "用户确认默认已施放Q、增益窗口已准备，全队前后台生效。"],
    execution: { actionEffects: [{ activation: "automatic", id: "lan_yan.constellation.4.party_elemental_mastery",
      label: "揽龙鹰兮结血珠 · C4 已施放Q（全队元素精通提高60）",
      source: { characterId: "LanYan", kind: "character", minimumSourceConstellation: 4 },
      lifecycle: { kind: "conditional", applicability: {}, trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
        retention: "retain_on_exit", preparation: "qualified", explanation: "默认Q后12秒增益已准备；包括蓝砚本人，全队前后台均可受益。" },
      target: "elementalMastery", value: { kind: "fixed", value: 60 }
    }] } }] },
  { source: { characterId: "LanYan", rank: 5 }, clauses: [{ id: "lan-yan.c5.burst-level",
    summary: "鹍弦踏月出等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "LanYan", rank: 6 }, clauses: [{ id: "lan-yan.c6.additional-skill-charge",
    summary: "凤缕随翦舞可使用次数增加1次。", status: "implemented", evidence: [`${source}#c6`],
    execution: { capabilities: [
      { ...declareSkillCastCapability("lan-yan.c6", 4, { initialUses: 2 }), minimumSourceConstellation: 6 }
    ] } }] }
]

export const lanYanConstellationProjection = projectCombatConstellations(lanYanConstellations)
