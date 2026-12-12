import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/razor.json"
const upgradedSource = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Razor_gen.json"
const consumedSigilPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  applicability: { sourceHomework: true },
  explanation: "用户确认默认已消耗雷之印、处于15秒增益期；只要求雷泽本人完成魔女课业，不要求双魔导，退场后保留自身双暴。"
}

/** Owns cumulative ranks, reviewed preparations, and independent optional lightning events. */
export const razorConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Razor", rank: 1 }, clauses: [{ id: "razor.c1.particle-damage-bonus",
    summary: "获取元素晶球或微粒后8秒，自身造成的伤害提高10%。", status: "implemented",
    evidence: [`${source}#c1`, "用户确认默认已拾球并处于增益窗口。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "razor.constellation.1.wolf_instinct.elemental_orb_or_particle.damage_bonus",
      label: "狼性 · C1 获取元素晶球或元素微粒后伤害提高（10%，8秒）",
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "none", sourceFieldPresence: "any" },
        explanation: "默认雷泽已拾取元素晶球或微粒且处于8秒增益期；只提高本人伤害，退场不移除已获得增益。" },
      source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 1 },
      target: "damageBonus",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.1 }
    }] } }] },
  { source: { characterId: "Razor", rank: 2 }, clauses: [{ id: "razor.c2.low-target-hp-critical-rate",
    summary: "攻击生命值低于30%的敌人时，自身暴击率提高10%。", status: "implemented",
    evidence: [`${source}#c2`, "保留默认关闭的低敌血手选；条件暴击只作用于命中，不作为可分享面板。"],
    execution: { actionEffects: [{
      activation: "active",
      id: "razor.constellation.2.suppression.low_hp_target.crit_rate",
      label: "压制 · C2 攻击生命值低于30%的敌人（暴击率提高10%）",
      source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 2 },
      target: "critRate",
      critRateScope: "hit",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.1 }
    }] } }] },
  { source: { characterId: "Razor", rank: 3 }, clauses: [{ id: "razor.c3.burst-level",
    summary: "雷牙等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Razor", rank: 4 }, clauses: [{ id: "razor.c4.press-skill-defense-reduction",
    summary: "利爪与苍雷点按命中后，目标防御降低15%，持续7秒。", status: "implemented",
    evidence: [`${source}#c4`, "用户确认默认点按E已命中，敌方减防供全队前后台使用。"],
    execution: { actionEffects: [{
      activation: "automatic",
      id: "razor.constellation.4.claw_and_thunder_press.enemy_defense_reduction",
      label: "目标减防已生效：利爪与苍雷点按命中后 · C4 防御力降低（15%，7秒；不作用于触发命中）",
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "on_field",
          capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["skill"] } },
        explanation: "默认此前点按E已命中、目标处于7秒减防期；敌方减益供全队前后台伤害使用，不把本次命中当成首次触发。" },
      source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 4 },
      target: "enemyDefenseReduction",
      value: { kind: "fixed", value: 0.15 }
    }] } }] },
  { source: { characterId: "Razor", rank: 5 }, clauses: [{ id: "razor.c5.skill-level",
    summary: "利爪与苍雷等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Razor", rank: 6 }, clauses: [
    { id: "razor.c6.charged-claymore-lightning", summary: "每10秒大剑充能，下一次普通攻击触发独立100%攻击力雷伤。",
      status: "implemented", evidence: [`${source}#c6`, `${upgradedSource}#L195`, "保留既有充能已就绪的手选追加段；不改变独立事件身份或次数。"],
      execution: { actionEffects: [{
        activation: "active",
        id: "razor.constellation.6.lupus_fulguris.charged_claymore.lightning_strike",
        label: "天狼 · C6 大剑充能完毕后的下一次普通攻击（100%攻击力雷元素落雷，10秒充能）",
        source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 6 },
        target: "additionalDamageEvent",
        targetFilter: { attackKinds: ["normal"], recipientSourceRelation: "source" },
        value: {
          canCrit: true,
          coefficient: { kind: "fixed", value: 1 },
          element: "electro",
          expectedTriggerProbability: 1,
          kind: "additional_damage_event",
          reactionPolicy: "none",
          scalingStat: "attack"
        }
      }] } },
    { id: "razor.c6.lightning-electro-sigil", summary: "不在雷牙状态时，落雷命中积攒一个雷之印。",
      status: "unimplemented", evidence: [`${source}#c6`],
      reason: "2026-11-01用户确认保留现有落雷手选，产印/消耗/溢印时序暂不计入；不由已准备双暴推断这一产印过程。" },
    { id: "razor.c6.upgraded-lightning-electro-sigils", sourceSection: "upgraded",
      summary: "升级后，非雷牙状态的落雷命中改为积攒三个雷之印。", status: "unimplemented", evidence: [upgradedSource],
      reason: "2026-11-01用户确认保留现有落雷手选，不模拟落雷后的三个雷之印及溢出时序；本条仍未计入。" },
    { id: "razor.c6.upgraded-skill-electro-sigils", sourceSection: "upgraded",
      summary: "升级后，通过元素战技积攒雷之印时改为积攒三个。", status: "unimplemented", evidence: [upgradedSource],
      reason: "2026-11-01用户确认战技产印及溢出过程暂不计入；保留现有溢印落雷手选，不自动增加本次落雷次数。" },
    { id: "razor.c6.upgraded-consumed-sigil-critical-bonuses", sourceSection: "upgraded",
      summary: "升级后，消耗雷之印后15秒，自身暴击率提高10%、暴击伤害提高50%。",
      status: "implemented", evidence: [upgradedSource, "用户确认默认已消耗雷之印，本人完成课业即可，无需队伍双魔导。"],
      execution: { actionEffects: [
        { activation: "automatic", id: "razor.constellation.6.upgraded.consumed_electro_sigil.crit_rate",
          label: "天狼 · 升级C6 消耗雷之印后15秒（暴击率提高10%）",
          lifecycle: consumedSigilPreparation,
          source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 6 },
          target: "critRate", targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.1 } },
        { activation: "automatic", id: "razor.constellation.6.upgraded.consumed_electro_sigil.crit_damage",
          label: "天狼 · 升级C6 消耗雷之印后15秒（暴击伤害提高50%）",
          lifecycle: consumedSigilPreparation,
          source: { characterId: "Razor", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage", targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.5 } }
      ] } }
  ] }
]

export const razorConstellationProjection = projectCombatConstellations(razorConstellations)
