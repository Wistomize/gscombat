import { projectCombatConstellations, type CombatConstellationDefinition, type CombatConstellationRank } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

export const gravityInterferenceActionIds = {
  lunarBloom: "columbina.skill.eternal_tides.gravity_interference.lunar_bloom",
  lunarCharged: "columbina.skill.eternal_tides.gravity_interference.lunar_charged",
  lunarCrystallize: "columbina.skill.eternal_tides.gravity_interference.lunar_crystallize"
} as const

export const lunarReactionKinds = ["lunar_bloom", "lunar_charged", "lunar_crystallize"] as const
export const columbinaShieldMetricId = "columbina.constellation.1.rain_sea_shield"
export const columbinaShieldCapabilityId = "columbina.constellation.1.rain_sea_shield.prepared"
export const columbinaGravityBranchEffectIds = {
  lunar_charged: "columbina.constellation.1.gravity_branch.lunar_charged",
  lunar_bloom: "columbina.constellation.1.gravity_branch.lunar_bloom",
  lunar_crystallize: "columbina.constellation.1.gravity_branch.lunar_crystallize"
} as const

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/columbina.json"
const formulaSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Columbina/index.tsx"

function preparedLunarReaction(kind: typeof lunarReactionKinds[number]): CombatEffectLifecycle {
  return {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "capability", sourceFieldPresence: "any", capability: {
      kind: "reaction_trigger", reactionFamily: "lunar", specialReactions: [kind], provider: "party", recipient: "source"
    } },
    explanation: "按队伍可触发的月曜反应默认完成准备；不按当前指标的反应或伤害元素推断实际前台与最多引力分支。"
  }
}

const gravityBranchEffects: readonly CombatActionEffect[] = lunarReactionKinds.map(kind => ({
  activation: "active",
  condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
  exclusivity: { group: "columbina.gravity_interference.primary_lunar_reaction", variant: kind,
    autoSelection: "only_eligible_variant" },
  id: columbinaGravityBranchEffectIds[kind],
  label: `引力干涉主要月反应 · ${kind === "lunar_charged" ? "月感电" : kind === "lunar_bloom" ? "月绽放" : "月结晶"}`,
  lifecycle: preparedLunarReaction(kind),
  selectionMode: "required",
  source: { characterId: "Columbina", kind: "character", minimumSourceConstellation: 1 },
  // A zero-valued state marker is owned by C1 and reused by its shield and the C2 stat branch; it grants no stat itself.
  target: "elementalMastery",
  value: { kind: "fixed", value: 0 }
}))

function elevationClause(rank: CombatConstellationRank, value: number) {
  return {
    id: `columbina.c${rank}.party-lunar-elevation`,
    summary: `队伍中附近所有角色的月曜反应伤害擢升${(value * 100).toFixed(1)}%，与已解锁的其他命座累计相加。`,
    evidence: [`${source}#c${rank}`, formulaSource],
    status: "implemented" as const,
    execution: {
      actionEffects: [{
        activation: "maximum_reachable" as const,
        id: `columbina.constellation.${rank}.party_lunar_reaction_elevation`,
        label: `哥伦比娅 C${rank} · 全队月曜反应伤害擢升${(value * 100).toFixed(1)}%`,
        source: { characterId: "Columbina", kind: "character" as const, minimumSourceConstellation: rank },
        target: "specialReactionElevation" as const,
        targetFilter: { specialReactionKinds: lunarReactionKinds },
        value: { kind: "fixed" as const, value }
      }]
    }
  }
}

const radiantMoonHpEffect: CombatActionEffect = {
  activation: "automatic",
  id: "columbina.constellation.2.illumine_the_night.gravity_interference.radiant_moon.hp_percent",
  label: "为夜增辉，与君遥伴 · C2 引力干涉触发后的皎辉（生命值上限提高40%，8秒）",
  source: { characterId: "Columbina", kind: "character", minimumSourceConstellation: 2 },
  target: "hpPercent",
  targetFilter: { recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.4 }
}

const c2ForegroundEffects: readonly CombatActionEffect[] = [
  { kind: "lunar_charged" as const, id: "flat_attack", target: "flatAttack" as const, ratio: 0.01, label: "攻击力" },
  { kind: "lunar_bloom" as const, id: "elemental_mastery", target: "elementalMastery" as const, ratio: 0.0035, label: "元素精通" },
  { kind: "lunar_crystallize" as const, id: "defense_flat", target: "defenseFlat" as const, ratio: 0.01, label: "防御力" }
].map(({ kind, id, target, ratio, label }) => ({
  activation: "automatic",
  condition: { kind: "moonsign_level", minimum: "ascendant_gleam" },
  id: `columbina.constellation.2.radiant_moon.${kind}.${id}`,
  label: `为夜增辉，与君遥伴 · C2 满辉皎辉为实际前台增加${label}（哥伦比娅生命上限的${ratio * 100}%）`,
  requiredActiveEffectIds: [columbinaGravityBranchEffectIds[kind]],
  requiresRecipientOnField: true,
  source: { characterId: "Columbina", kind: "character", minimumSourceConstellation: 2 },
  target,
  value: { kind: "final_hp", multiplier: { kind: "fixed", value: ratio } }
}))

const c4FlatDamageEffects: readonly CombatActionEffect[] = [
  { actionId: gravityInterferenceActionIds.lunarCharged, multiplier: 0.125, reactionKind: "lunar_charged" as const },
  { actionId: gravityInterferenceActionIds.lunarBloom, multiplier: 0.025, reactionKind: "lunar_bloom" as const },
  { actionId: gravityInterferenceActionIds.lunarCrystallize, multiplier: 0.125, reactionKind: "lunar_crystallize" as const }
].map(({ actionId, multiplier, reactionKind }) => ({
  activation: "maximum_reachable",
  id: `columbina.constellation.4.gravity_interference.${reactionKind}.flat_damage_addition`,
  label: `C4 引力干涉·${reactionKind === "lunar_charged" ? "月感电" : reactionKind === "lunar_bloom" ? "月绽放" : "月结晶"}固定伤害增加`,
  source: { characterId: "Columbina", kind: "character", minimumSourceConstellation: 4 },
  target: "specialReactionFlatDamageAddition",
  targetFilter: { actionIds: [actionId], recipientSourceRelation: "source", specialReactionKinds: [reactionKind] },
  value: { kind: "final_hp", multiplier: { kind: "fixed", value: multiplier } }
}))

const c6CritDamageEffects: readonly CombatActionEffect[] = [
  ...[
    { kind: "lunar_charged" as const, element: "electro" as const, label: "雷元素" },
    { kind: "lunar_bloom" as const, element: "dendro" as const, label: "草元素" },
    { kind: "lunar_crystallize" as const, element: "geo" as const, label: "岩元素" }
  ].map(({ kind, element, label }) => ({
    activation: "automatic" as const,
    id: `columbina.constellation.6.gravity_interference.${element}.crit_damage`,
    label: `夜昏且暗，且随月光 · C6 月之领域反应准备后全队${label}伤害暴击伤害提高80%`,
    lifecycle: preparedLunarReaction(kind),
    source: { characterId: "Columbina", kind: "character" as const, minimumSourceConstellation: 6 },
    target: "critDamage" as const,
    targetFilter: { elements: [element] },
    value: { kind: "fixed" as const, value: 0.8 }
  })),
  {
    activation: "automatic",
    id: "columbina.constellation.6.follow_the_moon.lunar_reaction_hydro.crit_damage",
    label: "夜昏且暗，且随月光 · C6 月之领域内含水元素的月曜反应后（水元素伤害暴击伤害提高80%，8秒）",
    lifecycle: { kind: "any_of", alternatives: lunarReactionKinds.map(preparedLunarReaction) },
    source: { characterId: "Columbina", kind: "character", minimumSourceConstellation: 6 },
    target: "critDamage",
    targetFilter: { elements: ["hydro"] },
    value: { kind: "fixed", value: 0.8 }
  }
]

/** Owns cumulative ranks without merging an extra trigger or a whole rotation into one Gravity Interference. */
export const columbinaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Columbina", rank: 1 },
    clauses: [
      {
        id: "columbina.c1.immediate-interference-trigger",
        summary: "施放万古潮汐时立即触发一次等同于引力干涉的效果，每15秒至多一次。",
        evidence: [`${source}#c1`, "用户已确定三个指标均为引力干涉本身；施放E带来的额外触发不改变所选单次伤害。"],
        status: "out_of_scope",
        reason: "不把一次E初段、立即引力干涉与之后的引力干涉合并成循环；现有三个指标仍可表示这次引力干涉的数值。"
      },
      {
        id: "columbina.c1.full-moonsign-energy-and-interruption-resistance",
        summary: "满辉时按最多引力反应分支：月感电恢复当前场上角色6点能量；月绽放提高其抗打断能力8秒。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "回能及抗打断不改变已有单次引力干涉数值，不把它们转换为充能效率或伤害倍率。"
      },
      {
        id: "columbina.c1.party-shield-preparation",
        summary: "雨海护盾还会为实际前台角色提供受护盾保护资格，影响依赖护盾的队伍、武器及圣遗物效果。",
        evidence: [`${source}#c1`, "用户确认：从C1起，多种月反应可达时手选主要月反应，统一用于全队计算；唯一可达时自动准备。"],
        status: "implemented",
        execution: {
          actionEffects: gravityBranchEffects,
          capabilities: [{ id: columbinaShieldCapabilityId, label: "满辉月结晶引力干涉的雨海护盾保护实际前台",
            kind: "shield", recipient: "on_field", sourceFieldPresence: "any", sustained: true,
            minimumSourceConstellation: 1, requiredActiveEffectIds: [columbinaGravityBranchEffectIds.lunar_crystallize],
            requiredTeamReaction: "lunar", requiredTeamSpecialReactions: ["lunar_crystallize"] }]
        }
      },
      {
        id: "columbina.c1.full-moonsign-shield",
        summary: "满辉且最多引力来自月结晶时生成12%哥伦比娅生命上限的雨海护盾，水伤吸收倍率250%，持续8秒。",
        evidence: [`${source}#c1`, formulaSource],
        status: "implemented",
        execution: {
          references: [{ kind: "metric", metricId: columbinaShieldMetricId }]
        }
      },
      elevationClause(1, 0.015)
    ]
  },
  {
    source: { characterId: "Columbina", rank: 2 },
    clauses: [
      {
        id: "columbina.c2.gravity-accumulation-speed",
        summary: "引力值积攒速度提高34%。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "只影响触发频率，不能把34%变成所选单次伤害倍率。"
      },
      {
        id: "columbina.c2.radiant-moon-own-hp",
        summary: "触发引力干涉后获得8秒皎辉，哥伦比娅生命上限提高40%。",
        evidence: [`${source}#c2`, formulaSource],
        status: "implemented",
        execution: { actionEffects: [radiantMoonHpEffect] }
      },
      {
        id: "columbina.c2.full-moonsign-foreground-stat",
        summary: "满辉皎辉期间按最多引力反应：当前场上角色获得1%哥伦比娅生命的攻击、0.35%生命的精通或1%生命的防御。",
        evidence: [`${source}#c2`, formulaSource],
        status: "implemented",
        execution: { actionEffects: c2ForegroundEffects }
      },
      elevationClause(2, 0.07)
    ]
  },
  {
    source: { characterId: "Columbina", rank: 3 },
    clauses: [
      {
        id: "columbina.c3.skill-level",
        summary: "万古潮汐的技能等级提高3级，最高15级；三个引力干涉指标均读取提升后的E等级。",
        evidence: [`${source}#c3`, formulaSource],
        status: "implemented",
        execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
      },
      elevationClause(3, 0.015)
    ]
  },
  {
    source: { characterId: "Columbina", rank: 4 },
    clauses: [
      {
        id: "columbina.c4.interference-post-reaction-addition",
        summary: "引力干涉月感电/月绽放/月结晶分别增加12.5%/2.5%/12.5%自身最终生命的后置固定伤害；月绽放每颗均计算。",
        evidence: [`${source}#c4`, formulaSource, "沿用已核验的精通与反应增伤之后固定加值乘区，不放进最前面的基础伤害区。"],
        status: "implemented",
        execution: { actionEffects: c4FlatDamageEffects }
      },
      {
        id: "columbina.c4.energy-and-cooldown",
        summary: "触发引力干涉时回复4点能量，C4回能及固定伤害提升每15秒至多触发一次。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "保留既有单次满效果准备，不把15秒冷却或回能换算成循环伤害与充能效率。"
      },
      elevationClause(4, 0.015)
    ]
  },
  {
    source: { characterId: "Columbina", rank: 5 },
    clauses: [
      {
        id: "columbina.c5.burst-level",
        summary: "她的乡愁的技能等级提高3级，最高15级；月之领域反应增伤读取提升后Q等级。",
        evidence: [`${source}#c5`, formulaSource],
        status: "implemented",
        execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
      },
      elevationClause(5, 0.015)
    ]
  },
  {
    source: { characterId: "Columbina", rank: 6 },
    clauses: [
      {
        id: "columbina.c6.party-reacted-element-crit-damage",
        summary: "月之领域内触发月曜反应后8秒，全队对应参与反应元素的伤害暴伤提高80%；同元素不能叠加，前后台均可受益。",
        evidence: [`${source}#c6`, formulaSource],
        status: "implemented",
        execution: { actionEffects: c6CritDamageEffects }
      },
      elevationClause(6, 0.07)
    ]
  }
]

export const columbinaConstellationProjection = projectCombatConstellations(columbinaConstellations)
