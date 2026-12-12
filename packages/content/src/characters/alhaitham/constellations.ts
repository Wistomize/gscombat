import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"
import type { CombatActionEffect } from "../../combat/types.js"
import type { CombatEffectLifecycle } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/alhaitham.json"
const mirrorCounts = [0, 1, 2, 3] as const
export const alhaithamConsumedMirrorChoiceIds = mirrorCounts.map(count =>
  `alhaitham.constellation.4.burst_consumed_mirrors.${count}`)
const burstPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  explanation: "默认此前Q已施放且仍在15秒窗口，同一次耗镜选择同时决定本人草伤和其他队友精通；退场保留。"
}
const defaultMirrorPreparation: CombatEffectLifecycle = {
  ...burstPreparation, kind: "conditional", preparation: "qualified_or_selected",
  defaultCapability: { kind: "skill_cast", provider: "source", recipient: "source" },
  manualAlternatives: alhaithamConsumedMirrorChoiceIds.slice(1)
}
const mirrorChoices: readonly CombatActionEffect[] = mirrorCounts.map(count => ({
  activation: "active", selectionMode: "optional", id: alhaithamConsumedMirrorChoiceIds[count]!,
  label: `义贯 · C4 Q消耗琢光镜：${count}枚${count === 0 ? "（默认）" : ""}`,
  source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 4 },
  exclusivity: { group: "alhaitham.burst.consumed_mirrors", variant: String(count) },
  lifecycle: count === 0 ? defaultMirrorPreparation : { ...burstPreparation, kind: "conditional", preparation: "selected" },
  // One zero-valued choice marker is shared by every recipient; it is not another damage formula.
  target: "elementalMastery", value: { kind: "fixed", value: 0 }
}))
const partyMasteryEffects: readonly CombatActionEffect[] = mirrorCounts.filter(count => count > 0).map(count => ({
  activation: "automatic", id: `alhaitham.constellation.4.consumed_${count}_mirrors.party_mastery`,
  label: `义贯 · C4 Q消耗${count}枚琢光镜：其他队友精通提高${count * 30}点`,
  source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 4 },
  lifecycle: burstPreparation, requiredActiveEffectIds: [alhaithamConsumedMirrorChoiceIds[count]!],
  target: "elementalMastery", targetFilter: { recipientSourceRelation: "not_source" },
  value: { kind: "fixed", value: count * 30 }
}))
const ownDendroEffects: readonly CombatActionEffect[] = mirrorCounts.filter(count => count < 3).map(count => ({
  activation: "automatic",
  id: count === 0 ? "alhaitham.constellation.4.elucidation.burst_generated_three_mirrors.dendro_damage_bonus"
    : `alhaitham.constellation.4.consumed_${count}_mirrors.dendro_damage_bonus`,
  label: count === 0 ? "义贯 · C4 施放元素爆发产生3枚琢光镜（草元素伤害加成30%）"
    : `义贯 · C4 Q消耗${count}枚、产生${3 - count}枚琢光镜（草伤提高${(3 - count) * 10}%）`,
  source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 4 },
  // Default preparation is not a persisted active selection; its numeric effect shares the same default rule.
  lifecycle: count === 0 ? defaultMirrorPreparation : burstPreparation,
  ...(count === 0 ? {} : { requiredActiveEffectIds: [alhaithamConsumedMirrorChoiceIds[count]!] }),
  exclusivity: { group: "alhaitham.burst.consumed_mirrors", variant: String(count) },
  target: "damageBonus", targetFilter: { elements: ["dendro"], recipientSourceRelation: "source" },
  value: { kind: "fixed", value: (3 - count) / 10 }
}))
const c6MirrorReplacement: readonly CombatActionEffect[] = mirrorCounts.filter(count => count > 0).map(count => ({
  activation: "automatic", id: `alhaitham.constellation.6.consumed_${count}_mirrors.c4_dendro_restoration`,
  label: `正理 · C6 Q固定产生3枚琢光镜：补回C4草伤${count * 10}%`,
  source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 6 },
  lifecycle: burstPreparation, requiredActiveEffectIds: [alhaithamConsumedMirrorChoiceIds[count]!],
  target: "damageBonus", targetFilter: { elements: ["dendro"], recipientSourceRelation: "source" },
  value: { kind: "fixed", value: count / 10 }
}))
const producedMirrorPreparation: CombatEffectLifecycle = {
  kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
  trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
  explanation: "用户确认此前产镜已叠满C2、C6已满镜再次产镜，当前仍在各自增益窗口；本人受益且退场保留，不推算循环。"
}

/** Owns cumulative ranks and one team-stable consumed-mirror choice. */
export const alhaithamConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Alhaitham", rank: 1 }, clauses: [{
    id: "alhaitham.c1.projection-skill-cooldown", status: "unimplemented",
    summary: "琢光镜投影命中使战技冷却减少1.2秒，每秒最多触发一次。", evidence: [source + "#c1"],
    reason: "用户确认暂不计入依赖实际投影命中频率的减冷却；不猜测次数，不伪装为已实现装备施放机会。"
  }] },
  { source: { characterId: "Alhaitham", rank: 2 }, clauses: [{
    id: "alhaitham.c2.debate-elemental-mastery", status: "implemented",
    summary: "每产生一枚琢光镜获得50精通，持续8秒、最多4层、各层独立计时，超过上限仍可触发。",
    evidence: [source + "#c2", "用户确认默认满四层200精通，退场保留当前窗口。"],
    execution: { actionEffects: [{
      activation: "automatic", lifecycle: producedMirrorPreparation,
      id: "alhaitham.constellation.2.debate.max_stacks.elemental_mastery",
      label: "辩章 · C2 琢光镜产生效果叠满4层（元素精通提高200点）",
      source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 2 },
      target: "elementalMastery",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 200 }
    }] }
  }] },
  { source: { characterId: "Alhaitham", rank: 3 }, clauses: [{
    id: "alhaitham.c3.skill-level", status: "implemented",
    summary: "共相·理式摹写等级提高3级，最高15级。", evidence: [source + "#c3"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] }
  }] },
  { source: { characterId: "Alhaitham", rank: 4 }, clauses: [
    { id: "alhaitham.c4.consumed-mirrors-party-mastery", status: "implemented",
      summary: "Q每消耗一枚琢光镜，其他队友获得30精通，持续15秒；再次Q清除旧增益。",
      evidence: [source + "#c4", "用户确认单一耗镜数0至3、默认0；每消耗一枚给其他队友30精通。"],
      execution: { actionEffects: [...mirrorChoices, ...partyMasteryEffects] } },
    { id: "alhaitham.c4.generated-mirrors-self-dendro", status: "implemented",
      summary: "Q每产生一枚琢光镜，本人获得10%草伤，持续15秒；再次Q清除旧增益。",
      evidence: [source + "#c4", "用户确认C4/C5产生3减消耗枚；C6固定三枚，不能独立选择两类加成。"],
      execution: { actionEffects: ownDendroEffects } }
  ] },
  { source: { characterId: "Alhaitham", rank: 5 }, clauses: [{
    id: "alhaitham.c5.burst-level", status: "implemented",
    summary: "殊境·显象缚结等级提高3级，最高15级。", evidence: [source + "#c5"],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] }
  }] },
  { source: { characterId: "Alhaitham", rank: 6 }, clauses: [
    { id: "alhaitham.c6.burst-generates-three-mirrors", status: "implemented",
      summary: "Q两秒后固定产生三枚琢光镜，不受消耗数量影响。", evidence: [source + "#c6"],
      execution: { actionEffects: c6MirrorReplacement } },
    { id: "alhaitham.c6.excess-mirror-crit", status: "implemented",
      summary: "已有三枚琢光镜时再次产生，获得10%暴击率和70%暴伤，持续6秒，再次触发延长6秒。",
      evidence: [source + "#c6", "用户确认满镜再次产镜自动准备，两项共用来源资格，不再分别手选。"],
      execution: { actionEffects: [
        {
          activation: "automatic", lifecycle: producedMirrorPreparation,
          id: "alhaitham.constellation.6.structuration.excess_mirror.crit_rate",
          label: "正理 · C6 琢光镜已达上限时再次产生琢光镜（暴击率提升10%）",
          source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 6 },
          target: "critRate",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.1 }
        },
        {
          activation: "automatic", lifecycle: producedMirrorPreparation,
          id: "alhaitham.constellation.6.structuration.excess_mirror.crit_damage",
          label: "正理 · C6 琢光镜已达上限时再次产生琢光镜（暴击伤害提升70%）",
          source: { characterId: "Alhaitham", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage",
          targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.7 }
        }
      ] } }
  ] }
]

export const alhaithamConstellationProjection = projectCombatConstellations(alhaithamConstellations)
