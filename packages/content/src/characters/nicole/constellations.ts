import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect, CombatActionEffectTargetFilter } from "../../combat/types.js"

import {
  nicoleC6OffFieldGuidanceLifecycle,
  nicoleC6TeamResistanceLifecycle,
  nicoleGuidanceAttackEffectIds,
  nicoleOtherOnFieldGuidanceLifecycle,
  nicoleOtherOnFieldResistanceLifecycle,
  nicoleSelfAscendedLifecycle,
  nicoleSelfGuidanceLifecycle
} from "./blessing.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/nicole.json"
const talents =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/talents/nicole.json"
const optimizer =
  "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Nicole/index.tsx"
const test = "packages/analyzer/test/integration/nicole-constellations.test.ts"

const elements = ["anemo", "cryo", "dendro", "electro", "geo", "hydro", "pyro"] as const
const elementLabels = {
  anemo: "风",
  cryo: "冰",
  dendro: "草",
  electro: "雷",
  geo: "岩",
  hydro: "水",
  pyro: "火"
} as const

const c1ArcaneProjection: CombatActionEffect = {
  activation: "automatic",
  id: "nicole.constellation.1.foreseen_destiny.arcane_projection.active_character_attack_addition",
  label: "「不要惧怕，蒙眷爱的人之子呀」· C1 实际前台角色600%攻击力奥迹造影",
  requiresRecipientOnField: true,
  source: { characterId: "Nicole", kind: "character", minimumSourceConstellation: 1 },
  target: "additionalDamageEvent",
  value: {
    canCrit: true,
    coefficient: { kind: "fixed", value: 0 },
    element: "recipient_native",
    expectedTriggerProbability: 1,
    kind: "additional_damage_event",
    reactionPolicy: "none",
    recipientFinalAttackFlatDamageMultiplier: { kind: "fixed", value: 6 },
    scalingStat: "attack",
    sourceAttackSnapshot: "after_share"
  }
}

const c2GraceFlatAttack: CombatActionEffect = {
  activation: "maximum_reachable",
  id: nicoleGuidanceAttackEffectIds.c2Grace,
  label: "「我要教导你，指引你应走的路」· C2 虚己之赐额外提升300点攻击力",
  source: { characterId: "Nicole", kind: "character", minimumSourceConstellation: 2 },
  statResolutionStage: "post_source_attack_share",
  target: "flatAttack",
  value: { kind: "fixed", value: 300 }
}

function resistanceEffect(input: {
  readonly element: (typeof elements)[number]
  readonly idSuffix: string
  readonly labelSuffix: string
  readonly lifecycle: NonNullable<CombatActionEffect["lifecycle"]>
  readonly minimumSourceAscension: number
  readonly minimumSourceConstellation: number
  readonly priority: number
}): CombatActionEffect {
  return {
    activation: "automatic",
    exclusivity: {
      automaticPriority: input.priority,
      group: `nicole-guidance-${input.element}-resistance-reduction`,
      variant: input.idSuffix
    },
    id: `nicole.constellation.2.guided_path.${input.element}_resistance_reduction.${input.idSuffix}`,
    label: `「我要教导你，指引你应走的路」· ${input.labelSuffix}使敌人${elementLabels[input.element]}元素抗性降低25%`,
    lifecycle: input.lifecycle,
    source: {
      characterId: "Nicole",
      kind: "character",
      minimumSourceAscension: input.minimumSourceAscension,
      minimumSourceConstellation: input.minimumSourceConstellation
    },
    target: "enemyResistanceReduction",
    targetFilter: { elements: [input.element] },
    value: { kind: "fixed", value: 0.25 }
  }
}

const c2OnFieldResistanceEffects = elements.map((element) => resistanceEffect({
  element,
  idSuffix: "a1_other_on_field",
  labelSuffix: `实际前台其他${elementLabels[element]}元素角色持有圣祝之引`,
  lifecycle: nicoleOtherOnFieldResistanceLifecycle(element),
  minimumSourceAscension: 1,
  minimumSourceConstellation: 2,
  priority: 1
}))

const c2SelfPyroResistanceEffect = resistanceEffect({
  element: "pyro",
  idSuffix: "a4_nicole_self",
  labelSuffix: "尼可自身持有圣祝之引",
  lifecycle: nicoleSelfAscendedLifecycle,
  minimumSourceAscension: 4,
  minimumSourceConstellation: 2,
  priority: 2
})

const c6PartyResistanceEffects = elements.map((element) => resistanceEffect({
  element,
  idSuffix: "c6_persistent_party",
  labelSuffix: `C6队伍内${elementLabels[element]}元素角色持有永久圣祝之引`,
  lifecycle: nicoleC6TeamResistanceLifecycle(element),
  minimumSourceAscension: 4,
  minimumSourceConstellation: 6,
  priority: 3
}))

const c4ActionFamilies: readonly {
  readonly id: string
  readonly label: string
  readonly filter: Pick<CombatActionEffectTargetFilter, "attackKinds" | "talentSlots">
}[] = [
  {
    filter: { attackKinds: ["normal", "charged", "plunge"] },
    id: "weapon_attacks",
    label: "普通攻击、重击或下落攻击"
  },
  {
    filter: { talentSlots: ["skill", "burst"] },
    id: "skill_or_burst",
    label: "元素战技或元素爆发"
  }
]

function c4GuidingBlessingEffects(input: {
  readonly idSuffix: string
  readonly labelSuffix: string
  readonly lifecycle: NonNullable<CombatActionEffect["lifecycle"]>
  readonly minimumSourceAscension: number
  readonly minimumSourceConstellation: number
  readonly recipientSourceRelation: "not_source" | "source"
}): readonly CombatActionEffect[] {
  return c4ActionFamilies.map((family) => ({
    activation: "automatic",
    hitQuota: { count: 8, groupId: "nicole.c4.guiding-blessing" },
    exclusivity: {
      automaticPriority: 1,
      group: `nicole-c4-guiding-blessing-${input.idSuffix}`,
      variant: family.id
    },
    id: `nicole.constellation.4.guiding_blessing.${input.idSuffix}.${family.id}.base_damage_flat`,
    label: `「向左或向右，无论你行往何方」· ${input.labelSuffix}${family.label}增加尼可70%最终攻击力基础伤害`,
    lifecycle: input.lifecycle,
    source: {
      characterId: "Nicole",
      kind: "character",
      minimumSourceAscension: input.minimumSourceAscension,
      minimumSourceConstellation: input.minimumSourceConstellation
    },
    target: "baseDamageFlat",
    targetFilter: { ...family.filter, recipientSourceRelation: input.recipientSourceRelation },
    value: {
      kind: "source_final_attack",
      multiplier: { kind: "fixed", value: 0.7 },
      sourceAttackSnapshot: "after_share"
    }
  }))
}

const c4OnFieldEffects = c4GuidingBlessingEffects({
  idSuffix: "a1_other_on_field",
  labelSuffix: "实际前台其他圣祝角色的",
  lifecycle: nicoleOtherOnFieldGuidanceLifecycle,
  minimumSourceAscension: 1,
  minimumSourceConstellation: 4,
  recipientSourceRelation: "not_source"
})

const c4SelfEffects = c4GuidingBlessingEffects({
  idSuffix: "a4_nicole_self",
  labelSuffix: "尼可自身的",
  lifecycle: nicoleSelfGuidanceLifecycle,
  minimumSourceAscension: 4,
  minimumSourceConstellation: 4,
  recipientSourceRelation: "source"
})

const c6OffFieldGuidingBlessingEffects = c4GuidingBlessingEffects({
  idSuffix: "c6_off_field_teammate",
  labelSuffix: "C6后台其他圣祝角色的",
  lifecycle: nicoleC6OffFieldGuidanceLifecycle,
  minimumSourceAscension: 4,
  minimumSourceConstellation: 6,
  recipientSourceRelation: "not_source"
})

const c6OffFieldGuidanceFlatAttack: CombatActionEffect = {
  activation: "automatic",
  id: nicoleGuidanceAttackEffectIds.c6OffFieldTeammate,
  label: "「这便是正确的道路，莫要彷徨」· C6 后台其他角色保留圣祝之引的300点攻击力",
  lifecycle: nicoleC6OffFieldGuidanceLifecycle,
  source: {
    characterId: "Nicole",
    kind: "character",
    minimumSourceAscension: 4,
    minimumSourceConstellation: 6
  },
  statResolutionStage: "post_source_attack_share",
  target: "flatAttack",
  targetFilter: { recipientSourceRelation: "not_source" },
  value: { kind: "fixed", value: 300 }
}

function c6DefenseIgnoreEffect(input: {
  readonly idSuffix: string
  readonly labelSuffix: string
  readonly lifecycle: NonNullable<CombatActionEffect["lifecycle"]>
  readonly minimumSourceAscension: number
  readonly recipientSourceRelation: "not_source" | "source"
}): CombatActionEffect {
  return {
    activation: "automatic",
    id: input.idSuffix === "a1_other_on_field"
      ? "nicole.constellation.6.correct_path.divine_blessing.enemy_defense_ignore"
      : `nicole.constellation.6.correct_path.divine_blessing.enemy_defense_ignore.${input.idSuffix}`,
    label: `「这便是正确的道路，莫要彷徨」· ${input.labelSuffix}无视敌人40%防御力`,
    lifecycle: input.lifecycle,
    source: {
      characterId: "Nicole",
      kind: "character",
      minimumSourceAscension: input.minimumSourceAscension,
      minimumSourceConstellation: 6
    },
    target: "enemyDefenseIgnore",
    targetFilter: { recipientSourceRelation: input.recipientSourceRelation },
    value: { kind: "fixed", value: 0.4 }
  }
}

const c6DefenseIgnoreEffects: readonly CombatActionEffect[] = [
  c6DefenseIgnoreEffect({
    idSuffix: "a1_other_on_field",
    labelSuffix: "实际前台其他圣祝角色",
    lifecycle: nicoleOtherOnFieldGuidanceLifecycle,
    minimumSourceAscension: 1,
    recipientSourceRelation: "not_source"
  }),
  c6DefenseIgnoreEffect({
    idSuffix: "a4_nicole_self",
    labelSuffix: "尼可自身圣祝状态",
    lifecycle: nicoleSelfGuidanceLifecycle,
    minimumSourceAscension: 4,
    recipientSourceRelation: "source"
  }),
  c6DefenseIgnoreEffect({
    idSuffix: "c6_off_field_teammate",
    labelSuffix: "C6后台其他圣祝角色",
    lifecycle: nicoleC6OffFieldGuidanceLifecycle,
    minimumSourceAscension: 4,
    recipientSourceRelation: "not_source"
  })
]

/** Owns Nicole's six ranks while retaining the unresolved cross-action C4 quota as an explicit gap. */
export const nicoleConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Nicole", rank: 1 },
    clauses: [
      {
        id: "nicole.c1.foreground-arcane-projection",
        summary: "自己的实际当前场上角色攻击命中时，追加一次相当于该角色600%最终攻击力的固有元素奥迹造影伤害。",
        evidence: [`${source}#c1`, optimizer, test],
        status: "implemented",
        execution: { actionEffects: [c1ArcaneProjection] }
      },
      {
        id: "nicole.c1.trigger-cooldown",
        summary: "特殊奥迹造影每6秒至多触发一次。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "当前只计算一次已触发的独立追加事件，不由6秒冷却推导轮转次数。"
      }
    ]
  },
  {
    source: { characterId: "Nicole", rank: 2 },
    clauses: [
      {
        id: "nicole.c2.grace-flat-attack",
        summary: "虚己之赐额外提升300点攻击力，不计入基础天赋比例的攻击力加成上限，也不要求先升变为圣祝之引。",
        evidence: [`${source}#c2`, optimizer, test],
        status: "implemented",
        execution: { actionEffects: [c2GraceFlatAttack] }
      },
      {
        id: "nicole.c2.guidance-native-element-resistance-reduction",
        summary: "每名圣祝角色按自身固有元素使敌人对应元素抗性降低25%；同元素来源只取一份。",
        evidence: [`${source}#c2`, optimizer, test],
        status: "implemented",
        execution: {
          actionEffects: [...c2OnFieldResistanceEffects, c2SelfPyroResistanceEffect]
        }
      },
      {
        id: "nicole.c2.nearby-active-shield",
        summary: "尼可施放元素战技时，也会为附近的当前场上角色赋予炽光护盾。",
        evidence: [`${source}#c2`],
        status: "out_of_scope",
        reason: "固定原文不足以把可能的联机其他场上角色护盾拆成当前单人队伍中的第二面护盾；现有C0护盾不会因此降到C2。"
      }
    ]
  },
  {
    source: { characterId: "Nicole", rank: 3 },
    clauses: [{
      id: "nicole.c3.skill-level",
      summary: "圣言默示·未现之光技能等级提高3级，至多15级。",
      evidence: [`${source}#c3`, test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Nicole", rank: 4 },
    clauses: [
      {
        id: "nicole.c4.guiding-blessing-single-hit",
        summary: "先导之佑使普攻、重击、下落、战技或爆发的普通基础区增加尼可70%分享后最终攻击力；每名受益者的所有类别共用当前指标的8次额度。",
        evidence: [`${source}#c4`, optimizer, test],
        status: "implemented",
        execution: { actionEffects: [...c4OnFieldEffects, ...c4SelfEffects] }
      },
      {
        id: "nicole.c4.guiding-blessing-quota",
        summary: "先导之佑跨动作持续20秒，每名角色每16秒至多重新获得一次；多目标按命中人数消耗。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "2026-10-29用户批准只在当前单目标指标内消耗完整8次，已由同阶加值及C6投影共享额度；不模拟跨动作刷新、历史消耗或多目标。"
      },
      {
        id: "nicole.c4.direct-special-reaction-boundary",
        summary: "固定公式只证明五类普通动作伤害加值，不把该70%攻击力项注入直接月曜或星烁反应。",
        evidence: [`${source}#c4`, optimizer],
        status: "out_of_scope",
        reason: "缺少直接特殊反应沿用普通动作基础区的机制证据；本轮不伪造特殊反应乘区。"
      }
    ]
  },
  {
    source: { characterId: "Nicole", rank: 5 },
    clauses: [{
      id: "nicole.c5.burst-level",
      summary: "圣言默示·天路历程技能等级提高3级，至多15级。",
      evidence: [`${source}#c5`, test],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Nicole", rank: 6 },
    clauses: [
      {
        id: "nicole.c6.party-guidance-retention",
        summary: "尼可自身升变后，全队虚己之赐一同升变且不再因退场还原；累计保留A1、C2与C4的对应数值。",
        evidence: [`${source}#c6`, talents, optimizer, test],
        status: "implemented",
        execution: {
          actionEffects: [
            c6OffFieldGuidanceFlatAttack,
            ...c6PartyResistanceEffects,
            ...c6OffFieldGuidingBlessingEffects
          ]
        }
      },
      {
        id: "nicole.c6.guidance-defense-ignore",
        summary: "持有圣祝之引的角色造成伤害时无视敌人40%防御力；实际前台、自身与C6保留的后台队友均按真实身份求值。",
        evidence: [`${source}#c6`, test],
        status: "implemented",
        execution: { actionEffects: c6DefenseIgnoreEffects }
      }
    ]
  }
]

export const nicoleConstellationProjection = projectCombatConstellations(nicoleConstellations)
