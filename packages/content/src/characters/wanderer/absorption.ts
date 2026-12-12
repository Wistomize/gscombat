import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import { whileSourceOnField } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

export const wandererWindfavoredNormal = "wanderer.skill.hanega_song_of_the_wind.windfavored.normal.first_hit"
export const wandererWindfavoredBurst = "wanderer.burst.kyougen_five_ceremonial_plays.five_hits"
export const wandererAbsorptionPriority = ["pyro", "hydro", "electro", "cryo"] as const
type AbsorbedElement = (typeof wandererAbsorptionPriority)[number]
const elementLabels = { pyro: "火", hydro: "水", electro: "雷", cryo: "冰" } as const

function provided(element: AbsorbedElement, present = true): CombatEffectLifecycle {
  return {
    kind: "conditional", preparation: "qualified", retention: "while_applicable",
    trigger: { event: "capability", sourceFieldPresence: "any",
      capability: { kind: "damage_hit", provider: "party", recipient: "source", elements: [element], present } },
    explanation: `按队伍实际${elementLabels[element]}元素攻击能力准备接触，不模拟敌人附着或接触时序。`
  }
}

function selectedByPriority(element: AbsorbedElement, selected: boolean): CombatEffectLifecycle {
  const higher = wandererAbsorptionPriority.slice(0, wandererAbsorptionPriority.indexOf(element))
  if (selected) {
    return { kind: "all_of", alternatives: [provided(element), ...(higher.length < 2 ? [] : [{
      // At most one higher-priority element may be present; the omitted member may be either present or absent.
      kind: "any_of" as const, alternatives: higher.map(omitted => ({
        kind: "all_of" as const, alternatives: higher.filter(entry => entry !== omitted).map(entry => provided(entry, false))
      }))
    }])] }
  }
  return { kind: "any_of", alternatives: [provided(element, false), ...higher.flatMap((first, index) =>
    higher.slice(index + 1).map(second => ({
      kind: "all_of" as const, alternatives: [provided(first), provided(second)]
    })))] }
}

/** Builds finite absorption declarations; runtime still uses the shared capability/lifecycle pipeline. */
export function declareWandererAbsorption(element: AbsorbedElement, randomExtra = false): CombatActionEffect {
  const numeric = element === "pyro" || element === "cryo"
  return {
    id: `wanderer.${randomExtra ? "constellation.4" : "passive.jade_claimed_flower"}.absorption.${element}`,
    activation: randomExtra ? "active" : "automatic",
    ...(randomExtra ? { selectionMode: "optional" as const,
      exclusivity: { group: "wanderer.c4.extra_absorption", variant: element, autoSelection: "only_eligible_variant" as const } } : {}),
    label: `${randomExtra ? "花月歌浮舟 · C4 手选额外" : "拾玉得花 · A1 自动"}吸收${elementLabels[element]}元素${
      element === "pyro" ? "：攻击力提高30%" : element === "cryo" ? "：暴击率提高20%" : "（续航效果不折算单次伤害）"}`,
    source: { kind: "character", characterId: "Wanderer", minimumSourceAscension: 1,
      ...(randomExtra ? { minimumSourceConstellation: 4 } : {}) },
    lifecycle: { kind: "all_of", alternatives: [
      whileSourceOnField("只给本人优风倾姿及该状态下施放的Q；真实前台未知或本人后台不准备。"),
      selectedByPriority(element, !randomExtra),
      ...(randomExtra ? [{ kind: "any_of" as const, alternatives: wandererAbsorptionPriority.map(entry => provided(entry)) }] : [])
    ] },
    targetFilter: { recipientSourceRelation: "source", actionIds: [wandererWindfavoredNormal, wandererWindfavoredBurst] },
    target: element === "pyro" ? "attackPercent" : element === "cryo" ? "critRate" : "damageBonus",
    value: numeric ? { kind: "talent_parameter", parameter: {
      id: `a1-absorption-${element}`, groupId: "passive1", parameterIndex: element === "pyro" ? 0 : 2,
      source: "talent", talentSlot: "passive"
    } } : { kind: "fixed", value: 0 }
  }
}
