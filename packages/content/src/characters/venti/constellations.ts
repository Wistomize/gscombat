import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/venti.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Venti_gen.json"
const test = "packages/analyzer/test/integration/effects/constellation-anemo-support.test.ts"
const burstHitEffectId = "venti.windriders.c6.anemo_resistance_shred"

const afterSkillOrBurst: CombatEffectLifecycle = {
  kind: "any_of",
  alternatives: (["skill_cast", "burst_cast"] as const).flatMap((event) => [
    {
      kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event, sourceFieldPresence: "on_field" },
      applicability: { recipientSourceRelation: "source" },
      explanation: "温迪已施放高天之歌或风神之诗；温迪本人的25%风伤不因退场消失"
    },
    {
      kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
      trigger: { event, sourceFieldPresence: "on_field" },
      applicability: { recipientSourceRelation: "not_source", recipientFieldPresence: "on_field" },
      explanation: "温迪已施放高天之歌或风神之诗；其他受益者必须是实际当前场上角色"
    }
  ])
}

const skillResistanceEffects: readonly CombatActionEffect[] = (["anemo", "physical"] as const).map((element) => ({
  activation: "active",
  id: `venti.skyward_sonnet.c2.${element}_resistance_shred`,
  label: `高天之歌命中后 · C2 ${element === "anemo" ? "风元素" : "物理"}抗性降低24%（10秒，升级效果）`,
  source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 2 },
  target: "enemyResistanceReduction",
  targetFilter: { elements: [element] },
  value: { kind: "fixed", value: 0.24 }
}))

const absorbedResistanceEffects: readonly CombatActionEffect[] = ([
  { element: "cryo", label: "冰" }, { element: "electro", label: "雷" },
  { element: "hydro", label: "水" }, { element: "pyro", label: "火" }
] as const).map(({ element, label }) => ({
  activation: "active",
  id: `venti.windriders.c6.${element}_resistance_shred`,
  label: `风神之诗的暴风之眼造成伤害后 · C6 ${label}元素转化抗性降低（10秒）`,
  source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 6 },
  target: "enemyResistanceReduction",
  exclusivity: { group: "venti-windriders-c6-absorbed-element", variant: element },
  targetFilter: { elements: [element] },
  value: { kind: "fixed", value: 0.2 }
}))

/** Normal and upgraded descriptions share their canonical rank; superseded rules never stack twice. */
export const ventiConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Venti", rank: 1 }, clauses: [
    {
      id: "venti.c1.aimed-shot-split-arrows", summary: "瞄准射击额外发射两枚各造成原本33%伤害的分裂箭。",
      evidence: [`${source}#c1`], status: "out_of_scope",
      reason: "当前发布的是E点按与Q暴风之眼一跳，不是瞄准射击；独立箭不合并进E/Q，不新增箭伤指标。"
    },
    {
      id: "venti.c1.hurricane-tracking-arrows", sourceSection: "upgraded",
      summary: "飓风箭额外发射两枚各造成原本20%伤害的追踪箭，每0.25秒至多触发一次。",
      evidence: [upgradedSource], status: "out_of_scope",
      reason: "没有发布飓风箭指标；不将两枚独立箭合并进E/Q一跳，也不模拟触发频率。"
    }
  ] },
  { source: { characterId: "Venti", rank: 2 }, clauses: [
    {
      id: "venti.c2.legacy-resistance-reduction",
      summary: "普通描述为E命中风/物抗降低12%，击飞落地前额外降低12%。",
      evidence: [`${source}#c2`, upgradedSource], status: "out_of_scope",
      reason: "现行升级原文明示替换为24%风/物减抗，不再叠加旧基础12%或击飞12%。"
    },
    {
      id: "venti.c2.upgraded-resistance-reduction", sourceSection: "upgraded",
      summary: "高天之歌命中后敌人的风元素和物理抗性降低24%，持续10秒；沿用原目标命中选项。",
      evidence: [upgradedSource, test], status: "implemented", execution: { actionEffects: skillResistanceEffects }
    },
    {
      id: "venti.c2.winds-advent-original-damage", sourceSection: "upgraded",
      summary: "Q后获得风起之时，或飓风箭命中有25%概率获得；下一次点按E造成原本300%伤害。按Q后已准备：技能倍率×3，不是普通增伤，不将外部羽毛等基础加值一起×3。",
      evidence: [upgradedSource, test, "用户2026-10-22确认按Q后首次强化E已准备；15秒持续与使用后移除不建循环。",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Venti/index.tsx#L357-L373",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/dataUtil.tsx#L165-L190",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/wr/src/formula.ts#L381-L449"],
      status: "implemented",
      execution: {
        actionEffects: [{
          activation: "maximum_reachable", actionParameterId: "winds-advent-prepared",
          id: "venti.constellation.2.winds_advent.press_original_damage_multiplier",
          label: "眷恋的泠风 · C2 风起之时已准备，高天之歌点按造成原本300%伤害（技能倍率×3）",
          source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 2 },
          target: "actionParameter",
          targetFilter: { actionIds: ["venti.skill.skyward_sonnet.press"], recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 1 }
        }],
        references: [{ kind: "scenario_parameter", actionId: "venti.skill.skyward_sonnet.press",
          parameterId: "winds-advent-prepared", field: "minimumSourceConstellationByValue", index: 0 }]
      }
    },
    {
      id: "venti.c2.skill-cooldown-reset", sourceSection: "upgraded",
      summary: "施放风神之诗刷新高天之歌冷却时间。",
      evidence: [upgradedSource,
        "用户2026-11-11确认默认E→Q→E已准备，仅用于装备施放机会；不合计多次E伤害。",
        "packages/analyzer/test/integration/analysis/constellation-equipment-observation.test.ts"],
      status: "implemented",
      execution: { capabilities: [{ id: "venti.c2.skill-reset",
        label: "眷恋的泠风 · C2 已准备E→Q→E", kind: "skill_reset", minimumSourceConstellation: 2,
        recipient: "self", sourceFieldPresence: "any", sustained: false }] }
    }
  ] },
  { source: { characterId: "Venti", rank: 3 }, clauses: [{
    id: "venti.c3.burst-level", summary: "风神之诗等级提高3级，至多15级。",
    evidence: [`${source}#c3`, test], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Venti", rank: 4 }, clauses: [
    {
      id: "venti.c4.legacy-particle-pickup", summary: "普通描述为拾取元素晶球或微粒后，自身获得25%风伤10秒。",
      evidence: [`${source}#c4`, upgradedSource], status: "out_of_scope",
      reason: "升级描述已将触发替换为施放E或Q并扩展受益者；不另外保留旧25%造成重复叠加。"
    },
    {
      id: "venti.c4.self-or-on-field-anemo-bonus", sourceSection: "upgraded",
      summary: "施放E或Q后温迪本人及当前场上其他角色获得25%风伤10秒；温迪自身后台也受益，其他后台角色不受益。",
      evidence: [upgradedSource, test], status: "implemented",
      execution: { actionEffects: [{
        activation: "automatic",
        id: "venti.constellation.4.hurricane_of_freedom.anemo_damage_bonus",
        label: "自由的凛风 · C4 施放E或Q后，温迪本人和其他当前场上角色获得25%风元素伤害加成",
        lifecycle: afterSkillOrBurst,
        source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 4 },
        target: "damageBonus", targetFilter: { elements: ["anemo"] }, value: { kind: "fixed", value: 0.25 }
      }] }
    }
  ] },
  { source: { characterId: "Venti", rank: 5 }, clauses: [{
    id: "venti.c5.skill-level", summary: "高天之歌等级提高3级，至多15级。",
    evidence: [`${source}#c5`, test], status: "implemented",
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Venti", rank: 6 }, clauses: [
    {
      id: "venti.c6.burst-target-anemo-resistance",
      summary: "受到风神之诗伤害的敌人风抗降低20%；保留目标已受Q命中的选项，前后台伤害均可利用减抗。",
      evidence: [`${source}#c6`, test], status: "implemented",
      execution: { actionEffects: [{
        activation: "active", id: burstHitEffectId,
        label: "风神之诗的暴风之眼造成伤害后 · C6 风元素抗性降低（10秒）",
        source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 6 },
        target: "enemyResistanceReduction", targetFilter: { elements: ["anemo"] }, value: { kind: "fixed", value: 0.2 }
      }] }
    },
    {
      id: "venti.c6.absorbed-element-resistance",
      summary: "风神之诗发生元素转化时，受影响敌人对应元素抗性降低20%；四种转化互斥。",
      evidence: [`${source}#c6`, test], status: "implemented", execution: { actionEffects: absorbedResistanceEffects }
    },
    {
      id: "venti.c6.self-critical-damage", sourceSection: "upgraded",
      summary: "温迪对上述已受Q命中的敌人造成伤害额外获得100%暴伤；只给温迪本人，复用同一Q命中目标选项。",
      evidence: [upgradedSource, test], status: "implemented",
      execution: { actionEffects: [{
        activation: "active", requiredActiveEffectIds: [burstHitEffectId],
        id: "venti.windriders.c6.self_critical_damage",
        label: "抗争的暴风 · C6 温迪对受风神之诗伤害的目标获得100%暴击伤害",
        source: { characterId: "Venti", kind: "character", minimumSourceConstellation: 6 },
        target: "critDamage", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 1 }
      }] }
    }
  ] }
]
