import { projectCombatConstellations } from "../../../combat/constellations.js"
import type { CombatActionEffect } from "../../../combat/types.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

const c6Source = { characterId: "Traveler", kind: "character", minimumSourceConstellation: 6,
  minimumSourceAscension: 1, travelerElement: "dendro" } as const
const lampEffects: readonly CombatActionEffect[] = ([["electro", "雷"], ["hydro", "水"]] as const)
  .flatMap(([element, label]): CombatActionEffect[] => {
    const id = `traveler.dendro.constellation.6.withered_aggregation.${element}_lamp.party_damage_bonus`
    return [{
      activation: "active", id, label: `草灯莲转化元素 · ${label}元素`, source: c6Source,
      exclusivity: { group: "traveler-dendro-c6-lamp-transformation", variant: element,
        autoSelection: "only_eligible_variant" }, selectionMode: "required",
      lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "capability", sourceFieldPresence: "any", capability: {
          kind: "damage_hit", provider: "party", recipient: "source", elements: [element]
        } }, explanation: "默认草灯莲仍在，仅准备水/雷转化；唯一类型自动、多种单选，不从当前伤害元素反推转化。" },
      // The party choice must remain available even when the current action uses another element.
      target: "elementalMastery", value: { kind: "fixed", value: 0 }
    }, {
      activation: "automatic", id: `${id}.prepared`, source: c6Source, requiredActiveEffectIds: [id],
      label: `蕴思的霜草 · C6 草灯莲${label}转化已准备，真实前台${label}元素伤害加成提高12%`,
      requiresRecipientOnField: true, target: "damageBonus", targetFilter: { elements: [element] },
      value: { kind: "fixed", value: 0.12 }
    }]
  })

export const travelerDendroConstellations = [
  rank("dendro", 1, [{ id: "traveler.dendro.c1.energy-restoration", status: "out_of_scope",
    summary: "草缘剑命中恢复3.5能量。", reason: "直接回能不作为充能效率，不改变单次E伤害。" }]),
  rank("dendro", 2, [{ id: "traveler.dendro.c2.lamp-duration", status: "out_of_scope",
    summary: "草灯莲延长3秒。", reason: "不把持续时间换算为单次伤害或完整循环。" }]),
  level("dendro", 3, "skill"),
  rank("dendro", 4, [{ id: "traveler.dendro.c4.radiance-stacks", status: "out_of_scope",
    summary: "解锁A1后，草灯莲转化立即增加5层莲光遍照。",
    reason: "用户确认A1默认已满10层；C4只缩短准备时间，不额外增加30精通或突破上限，不模拟叠层时间。" }]),
  level("dendro", 5, "burst"),
  rank("dendro", 6, [{ id: "traveler.dendro.c6.field-damage-bonus", status: "implemented",
    summary: "突破一后，莲光遍照下的真实前台获得12%草伤；水/雷转化再给予12%对应元素伤害。",
    evidence: ["2026-11-01用户确认：领域默认已准备，仅真实前台；水/雷唯一自动、多种单选；火分支暂不计。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.dendro.constellation.6.withered_aggregation.dendro_damage_bonus",
      label: "蕴思的霜草 · C6 莲光遍照下的真实前台草元素伤害加成提高12%",
      source: c6Source, requiresRecipientOnField: true,
      target: "damageBonus", targetFilter: { elements: ["dendro"] }, value: { kind: "fixed", value: 0.12 }
    }, ...lampEffects] }
  }, { id: "traveler.dendro.c6.pyro-lamp-bonus", status: "unimplemented",
    summary: "草灯莲火转化爆炸前的短窗口可能给予12%火伤。",
    reason: "用户确认暂不计火分支：火转化令草灯莲爆炸消失，不猜接触顺序或短窗口持续时间，不扩大为常驻火伤。" }])
]

export const travelerDendroConstellationProjection = projectCombatConstellations(travelerDendroConstellations)
