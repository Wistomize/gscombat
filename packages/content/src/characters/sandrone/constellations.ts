import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import { whileSourceOnField } from "../../combat/capabilities.js"
import { sandroneActionIds, sandroneC6ClusterBeamActionIds } from "./preparation.js"

export { sandroneC6ClusterBeamActionIds } from "./preparation.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/sandrone.json"

/** Cumulative ranks own the approved preparation; uncertain timing/category evidence remains explicit. */
export const sandroneConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Sandrone", rank: 1 }, clauses: [
    { id: "sandrone.c1.decoding-power-accumulation",
      summary: "解算模式下，法洁欧的解算功率提升速度降低50%。", status: "out_of_scope",
      evidence: [`${source}#c1`],
      reason: "功率增长速度影响解算持续时间与射线次数，不改变当前一次射线或爆发自身倍率；不据此推算循环伤害。" },
    { id: "sandrone.c1.decoding-party-stellar-damage",
      summary: "解算模式下，队伍所有角色造成的星烁反应伤害提升30%。", status: "implemented",
      evidence: [`${source}#c1`, "自有SQLite Sandrone/constellation1[0]=0.3。",
        "用户批准本人真实前台默认维持解算，本人E/Q除外；模式退出时点缺直接证据，此为产品准备口径而非实测。"],
      execution: { actionEffects: [{
        activation: "automatic",
        id: "sandrone.constellation.1.decoding.stellar_reaction_damage_bonus",
        lifecycle: whileSourceOnField("来源真实前台默认解算；本人E/Q由动作排除，后台或未知前台不准备，全队前后台均可受益。"),
        label: "鎏金未凋，夕暮已远 · C1 解算模式下队伍星烁反应伤害提升30%",
        source: { characterId: "Sandrone", kind: "character", minimumSourceConstellation: 1 },
        target: "specialReactionDamageBonus",
        targetFilter: { specialReactionKinds: ["stellar_superconduct", "stellar_swirl"],
          excludedActionIds: [sandroneActionIds.prism, sandroneActionIds.stellarPrism, sandroneActionIds.burst] },
        value: { kind: "fixed", value: 0.3 }
      }] } }
  ] },
  { source: { characterId: "Sandrone", rank: 2 }, clauses: [
    { id: "sandrone.c2.radiance-condensation-ray-crit-damage",
      summary: "辉映·星烁的重击冷凝射线暴击伤害提升40%。", status: "implemented",
      evidence: [`${source}#c2`, "自有SQLite Sandrone/constellation2[0]=0.4。"],
      execution: { actionEffects: [{
        activation: "automatic",
        lifecycle: whileSourceOnField("本人前台辉映冷凝射线，事件以实际队伍能力校验辉映；仅射线受益，不传给Q或C6独立集束。"),
        id: "sandrone.constellation.2.condensation_ray.crit_damage",
        label: "回望镜中，时岁翩然 · C2 辉映冷凝射线暴击伤害提升40%",
        source: { characterId: "Sandrone", kind: "character", minimumSourceConstellation: 2 },
        target: "critDamage",
        targetFilter: {
          actionIds: ["sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"],
          recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true
        },
        value: { kind: "fixed", value: 0.4 }
      }] } },
    { id: "sandrone.c2.decoding-ray-crit-damage-stacks",
      summary: "每次发射冷凝射线使本次解算模式的所有冷凝射线再获得20%暴伤，最多3层。", status: "implemented",
      evidence: [`${source}#c2`, "自有SQLite Sandrone/constellation2[1]=0.2；原文上限3层；用户确认本次解算内默认满三层。"],
      execution: { actionEffects: [{
        activation: "automatic",
        lifecycle: whileSourceOnField("本人前台辉映冷凝射线，事件以实际队伍能力校验辉映；仅射线受益，不传给Q或C6独立集束。"),
        id: "sandrone.constellation.2.condensation_ray.maximum_stacks.crit_damage",
        label: "回望镜中，时岁翩然 · C2 冷凝射线满3层额外暴击伤害（20%×3）",
        source: { characterId: "Sandrone", kind: "character", minimumSourceConstellation: 2 },
        target: "critDamage",
        targetFilter: {
          actionIds: ["sandrone.normal.charged_attack.condensation_ray.stellar_superconduct"],
          recipientSourceRelation: "source", specialReactionKinds: ["stellar_superconduct"], directSpecialReactionOnly: true
        },
        value: { kind: "fixed", value: 0.2 * 3 }
      }] } }
  ] },
  { source: { characterId: "Sandrone", rank: 3 }, clauses: [{ id: "sandrone.c3.normal-level",
    summary: "普通攻击事象数式·自明演绎等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "normal", value: 3 }] }
  }] },
  { source: { characterId: "Sandrone", rank: 4 }, clauses: [{ id: "sandrone.c4.coordinated-prism-cannon",
    summary: "本人星超导/星扩散命中后，额外协同攻击造成125%/187.5%攻击力的对应星反应冰伤，每4秒至多一次。",
    status: "out_of_scope", evidence: [`${source}#c4`, "自有SQLite Sandrone/constellation4=[1.25,4,1.875]；用户明确保持射线单次命中，C4协同伤害不合并。"],
    reason: "遵循已确认的单次射线边界，不把另一次有独立冷却的协同伤害合入射线；本批不新增该伤害指标。"
  }] },
  { source: { characterId: "Sandrone", rank: 5 }, clauses: [{ id: "sandrone.c5.burst-level",
    summary: "事象数式·万理证毕等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Sandrone", rank: 6 }, clauses: [
    { id: "sandrone.c6.ordinary-condensed-cluster-beam",
      summary: "解算模式第三次射线触发四段各100%攻击力的独立普通冰伤。", status: "implemented",
      evidence: [`${source}#c6`, "自有SQLite Sandrone/constellation6[0]。",
        "用户确认第三次射线已准备，保留四段合计；原文未明示伤害类别，按固定GO参考实现视为独立命座伤害，不宣称实测。",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Sandrone/index.tsx"],
      execution: { references: [
        { kind: "event", actionId: sandroneC6ClusterBeamActionIds.ordinary, eventId: "condensed-cluster-beam-ordinary-four-hits" },
        { kind: "scenario_parameter", actionId: sandroneC6ClusterBeamActionIds.ordinary,
          parameterId: "c6-condensed-cluster-beam-ready", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: sandroneC6ClusterBeamActionIds.ordinary }
      ] } },
    { id: "sandrone.c6.stellar-superconduct-condensed-cluster-beam",
      summary: "辉映·星超导时，第三次射线触发四段各80%攻击力的独立星超导冰伤。", status: "implemented",
      evidence: [`${source}#c6`, "自有SQLite Sandrone/constellation6[1]。",
        "用户确认第三次射线已准备，保留四段合计；原文未明示伤害类别，按固定GO参考实现视为独立命座伤害，不宣称实测。",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Sandrone/index.tsx"],
      execution: { references: [
        { kind: "event", actionId: sandroneC6ClusterBeamActionIds.stellarSuperconduct, eventId: "condensed-cluster-beam-stellar-superconduct-four-hits" },
        { kind: "scenario_parameter", actionId: sandroneC6ClusterBeamActionIds.stellarSuperconduct,
          parameterId: "c6-condensed-cluster-beam-ready", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: sandroneC6ClusterBeamActionIds.stellarSuperconduct }
      ] } },
    { id: "sandrone.c6.stellar-swirl-condensed-cluster-beam",
      summary: "仅辉映·星扩散时，第三次射线触发四段各120%攻击力的独立星扩散冰伤。", status: "implemented",
      evidence: [`${source}#c6`, "自有SQLite Sandrone/constellation6[3]。",
        "用户确认第三次射线已准备，保留四段合计；原文未明示伤害类别，按固定GO参考实现视为独立命座伤害，不宣称实测。",
        "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Sandrone/index.tsx"],
      execution: { references: [
        { kind: "event", actionId: sandroneC6ClusterBeamActionIds.stellarSwirl, eventId: "condensed-cluster-beam-stellar-swirl-four-hits" },
        { kind: "scenario_parameter", actionId: sandroneC6ClusterBeamActionIds.stellarSwirl,
          parameterId: "c6-condensed-cluster-beam-ready", field: "rangeBySourceConstellation", index: 0 },
        { kind: "metric", metricId: sandroneC6ClusterBeamActionIds.stellarSwirl }
      ] } },
    { id: "sandrone.c6.own-stellar-reaction-elevation",
      summary: "桑多涅本人造成的所有星烁反应伤害擢升20%。", status: "implemented",
      evidence: [`${source}#c6`, "自有SQLite Sandrone/constellation6[2]=0.2；保持本人星反应擢升区，不分享给队友。"],
      execution: { actionEffects: [{
        activation: "maximum_reachable",
        id: "sandrone.constellation.6.narcissus_awaking.stellar_reaction_elevation",
        label: "水仙梦醒，且望晨光 · C6 桑多涅造成的所有星烁反应伤害擢升20%",
        source: { characterId: "Sandrone", kind: "character", minimumSourceConstellation: 6 },
        target: "specialReactionElevation",
        targetFilter: {
          recipientSourceRelation: "source",
          specialReactionKinds: ["stellar_superconduct", "stellar_swirl"]
        },
        value: { kind: "fixed", value: 0.2 }
      }] } }
  ] }
]

export const sandroneConstellationProjection = projectCombatConstellations(sandroneConstellations)
