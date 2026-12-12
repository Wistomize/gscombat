import type { CombatCapability } from "../../combat/capabilities.js"
import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import { qiqiRadiancePreparation } from "./effects.js"

const source =
  "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/qiqi.json"
const upgradedSource =
  "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Qiqi_gen.json"
const upgradedFormulaSource =
  "https://github.com/frzyc/genshin-optimizer/blob/f8912283ab92237ea349fe5aadd5019a3d4b1f41/libs/gi/wr/src/reaction/special.ts#L26-L118"
const c4HealingMetricId =
  "qiqi.constellation.4.divine_suppression.radiance.lowest_hp_party_healing"
const c6BaseDamageEffectId =
  "qiqi.constellation.6.profound_mystery.stellar_superconduct_base_damage"

const c2RadianceAttack: CombatActionEffect = {
  activation: "automatic",
  id: "qiqi.constellation.2.radiance.attack_percent",
  label: "冰寒蚀骨 · C2 辉映期间七七自身攻击力提高50%",
  lifecycle: qiqiRadiancePreparation,
  source: { characterId: "Qiqi", kind: "character", minimumSourceConstellation: 2 },
  target: "attackPercent",
  targetFilter: { recipientSourceRelation: "source" },
  value: { kind: "fixed", value: 0.5 }
}

const c4ExtraHealing: CombatCapability = {
  id: "qiqi.constellation.4.divine-suppression.radiance.lowest-hp-party-healing",
  kind: "healing",
  label: "天威压众 · 触发度厄真符治疗时额外治疗附近生命比例最低角色",
  minimumSourceConstellation: 4,
  recipient: "party",
  sourceFieldPresence: "any",
  sustained: false,
  triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "source" }
}

const c6StellarReactionBaseDamage: CombatActionEffect = {
  activation: "automatic",
  lifecycle: {
    kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
    trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
    explanation: "七七Q已施放、洞玄四次额度已准备，退场保留；C6原文不要求辉映。"
  },
  // Preserve the published ID; the effect supports both direct Stellar kinds.
  id: c6BaseDamageEffectId,
  label: "起死回骸 · C6 洞玄（Q后4次：其他前台角色直伤星反应后置加算七七攻击力的600%）",
  requiresRecipientOnField: true,
  source: { characterId: "Qiqi", kind: "character", minimumSourceConstellation: 6 },
  target: "specialReactionFlatDamageAddition",
  specialReactionFlatDamageHitLimit: 4,
  targetFilter: {
    directSpecialReactionOnly: true,
    recipientSourceRelation: "not_source",
    specialReactionKinds: ["stellar_superconduct", "stellar_swirl"]
  },
  value: {
    kind: "source_final_attack",
    multiplier: { kind: "fixed", value: 6 },
    sourceAttackSnapshotEffectIds: [c2RadianceAttack.id]
  }
}

/** Owns Qiqi's normal and upgraded constellations, including the reviewed four-hit Dongxuan preparation. */
export const qiqiConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Qiqi", rank: 1 },
    clauses: [
      {
        id: "qiqi.c1.herald-hit-energy",
        summary: "寒病鬼差命中度厄真符标记的敌人时，为七七恢复2点元素能量。",
        evidence: [`${source}#c1`],
        status: "out_of_scope",
        reason: "元素能量恢复与触发间隔改变循环资源，不改变当前单次治疗或特殊反应伤害。"
      },
      {
        id: "qiqi.c1.radiance-herald-hit-energy",
        sourceSection: "upgraded",
        summary: "辉映下寒病鬼差攻击与协同攻击命中时额外恢复6点能量，每6秒至多一次。",
        evidence: [`${upgradedSource}#c1`],
        status: "out_of_scope",
        reason: "额外回能与六秒频率不改变当前单次治疗或特殊反应伤害，不能换算为充能效率。"
      }
    ]
  },
  {
    source: { characterId: "Qiqi", rank: 2 },
    clauses: [
      {
        id: "qiqi.c2.cryo-affected-normal-charged-damage",
        summary: "对受冰元素影响的敌人，七七普通攻击与重击伤害提高15%。",
        evidence: [`${source}#c2`],
        status: "unimplemented",
        reason: "用户确认本批不新增普通攻击/重击伤害指标，这份对冰附着目标的15%增伤明确未计入；不得加到现有辅助或星伤，也不影响已实现的辉映C2攻击与C6洞玄。"
      },
      {
        id: "qiqi.c2.radiance-self-attack",
        sourceSection: "upgraded",
        summary: "辉映·星烁状态下，七七攻击力提高50%。",
        evidence: [`${upgradedSource}#c2`, "2026-10-26热修：两类辉映共用队伍资格，星超导优先；同一攻击效果进入本人输出、治疗来源和洞玄来源快照。"],
        status: "implemented",
        execution: { actionEffects: [c2RadianceAttack] }
      }
    ]
  },
  {
    source: { characterId: "Qiqi", rank: 3 },
    clauses: [{
      id: "qiqi.c3.burst-level",
      summary: "仙法·救苦度厄技能等级提高3级，最高15级。",
      evidence: [`${source}#c3`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Qiqi", rank: 4 },
    clauses: [
      {
        id: "qiqi.c4.talisman-target-attack-reduction",
        summary: "被度厄真符标记的目标攻击力下降20%。",
        evidence: [`${source}#c4`],
        status: "out_of_scope",
        reason: "敌方攻击力与承伤不进入当前单次输出或治疗指标，不伪造成减抗或伤害加成。"
      },
      {
        id: "qiqi.c4.radiance-extra-healing-capability",
        sourceSection: "upgraded",
        summary: "由真实前台触发度厄真符治疗时，额外治疗附近生命比例最低的角色；不要求辉映状态。",
        evidence: [
          `${upgradedSource}#c4`,
          "升级原文constellation4.upgradedDescription只要求触发度厄真符治疗，没有辉映门槛；沿用真实前台伤害命中准备，不把C2攻击的辉映条件扩给C4治疗。"
        ],
        status: "implemented",
        execution: { capabilities: [c4ExtraHealing] }
      },
      {
        id: "qiqi.c4.radiance-extra-healing-value",
        sourceSection: "upgraded",
        summary: "额外单次回复量为七七最终攻击力的180%。",
        evidence: [`${upgradedSource}#c4`, "用户确认独立单名受益者治疗指标。"],
        status: "implemented",
        execution: { references: [{ kind: "metric", metricId: c4HealingMetricId }] }
      }
    ]
  },
  {
    source: { characterId: "Qiqi", rank: 5 },
    clauses: [{
      id: "qiqi.c5.skill-level",
      summary: "仙法·寒病鬼差技能等级提高3级，最高15级。",
      evidence: [`${source}#c5`, "共享天赋等级修正。"],
      status: "implemented",
      execution: {
        talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }]
      }
    }]
  },
  {
    source: { characterId: "Qiqi", rank: 6 },
    clauses: [
      {
        id: "qiqi.c6.revival",
        summary: "施放仙法·救苦度厄时复苏附近所有倒下角色，并恢复至50%生命；每15分钟一次。",
        evidence: [`${source}#c6`],
        status: "out_of_scope",
        reason: "复苏不是对存活受益者的一次治疗量；不将其伪装成寒病鬼差治疗或C4额外治疗。"
      },
      {
        id: "qiqi.c6.radiance-foreground-stellar-base-damage",
        sourceSection: "upgraded",
        summary: "Q后洞玄默认准备4次，除七七外的真实前台队友通过技能或天赋直接造成星超导/星扩散时，每次后置增加七七最终攻击力的600%，同一指标最多4次。",
        evidence: [
          `${upgradedSource}#c6`,
          upgradedFormulaSource,
          "Genshin Optimizer固定提交f8912283将洞玄stellar_dmgInc作为Fpost：在精通与反应增伤之后相加，再进入暴击、擢升与抗性；不受普通增伤、大权区或基础伤害加成放大。",
          "共享specialReactionFlatDamageHitLimit按已声明事件及命中消耗4次，跨额度的聚合多击拆段；加权反应与后台受益者不消耗也不受益。",
          "2026-10-29用户确认：升级原文没有辉映限制，移除额外门槛；C2来源攻击仍独立校验辉映。"
        ],
        status: "implemented",
        execution: { actionEffects: [c6StellarReactionBaseDamage] }
      },
      {
        id: "qiqi.c6.radiance-profound-mystery-quota",
        sourceSection: "upgraded",
        summary: "洞玄持续12秒、重新施放Q刷新；跨核心动作的既往消耗和刷新时点不由单次指标推演。",
        evidence: [`${upgradedSource}#c6`],
        status: "out_of_scope",
        reason: "当前指标内的4次额度已经由同阶后置加值声明实现；按用户批准的Q已准备快照开始，不模拟之前动作的消耗、12秒轮转或再次施放Q的刷新，不把单次结算扩成循环。"
      }
    ]
  }
]

export const qiqiConstellationProjection = projectCombatConstellations(qiqiConstellations)
