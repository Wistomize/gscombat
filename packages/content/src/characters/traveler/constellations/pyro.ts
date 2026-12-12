import { projectCombatConstellations } from "../../../combat/constellations.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

export const travelerPyroNightsoulActionIds = [
  "traveler.pyro.normal.nightsoul.first_hit",
  "traveler.pyro.normal.nightsoul.first_hit.hydro_aura_vaporize",
  "traveler.pyro.normal.nightsoul.first_hit.cryo_aura_melt"
] as const

export const travelerPyroConstellations = [
  rank("pyro", 1, [{ id: "traveler.pyro.c1.foreground-damage", status: "implemented",
    summary: "两种槛存在时真实前台增伤6%；该前台处于夜魂加持再加9%。",
    execution: { actionEffects: [{
      activation: "maximum_reachable",
      id: "traveler.pyro.constellation.1.starfires_flowing_light.active_character.damage_bonus",
      requiresRecipientOnField: true,
      label: "星火流转 · 火元素旅行者C1（流火剑界持续期间，场上角色伤害提高6%）",
      source: { characterId: "Traveler", kind: "character", minimumSourceConstellation: 1, travelerElement: "pyro" },
      target: "damageBonus", value: { kind: "fixed", value: 0.06 }
    }, {
      activation: "maximum_reachable", condition: { kind: "primary_nightsoul_blessing", required: true },
      id: "traveler.pyro.constellation.1.starfires_flowing_light.nightsoul_active_character.extra_damage_bonus",
      requiresRecipientOnField: true,
      label: "星火流转 · 火元素旅行者C1（场上角色处于夜魂加持，额外伤害提高9%）",
      source: { characterId: "Traveler", kind: "character", minimumSourceConstellation: 1, travelerElement: "pyro" },
      target: "damageBonus", value: { kind: "fixed", value: 0.09 }
    }] }
  }]),
  rank("pyro", 2, [{ id: "traveler.pyro.c2.nightsoul-restoration", status: "out_of_scope",
    summary: "E后12秒内队友火反应恢复14夜魂，每次E至多28。",
    reason: "不模拟夜魂消耗与恢复时序；当前夜魂总值仍用共享场景输入，不擅自额外加28。" }]),
  level("pyro", 3, "skill"),
  rank("pyro", 4, [{ id: "traveler.pyro.c4.pyro-bonus", status: "implemented",
    summary: "Q施放后本人20%火伤，持续9秒；当次Q与后续夜魂普攻均享受。",
    execution: { actionEffects: [{ id: "traveler.pyro.constellation.4.ravaging_flame.follow_up.pyro_damage_bonus",
      activation: "automatic", label: "燎灼的烈火 · 当次Q及后续夜魂普攻火伤提高20%（9秒窗口）",
      source: { kind: "character", characterId: "Traveler", travelerElement: "pyro", minimumSourceConstellation: 4 },
      requiresSourceOnField: true, requiresRecipientOnField: true,
      targetFilter: { recipientSourceRelation: "source",
        actionIds: ["traveler.pyro.burst.scorching_firestrike.hit", ...travelerPyroNightsoulActionIds], elements: ["pyro"] },
      target: "damageBonus", value: { kind: "fixed", value: 0.2 }
    }] }
  }]),
  level("pyro", 5, "burst"),
  rank("pyro", 6, [{ id: "traveler.pyro.c6.nightsoul-attacks", status: "implemented",
    summary: "夜魂期间普攻首段不可覆盖火转化且具夜魂性质，暴伤提高40%；仅本人真实前台，Q不受益。",
    execution: {
      capabilities: [{ id: "traveler.pyro.c6.normal-infusion", label: "永燃的圣火 · 夜魂普攻不可覆盖火转化",
        kind: "normal_attack_infusion", elements: ["pyro"], recipient: "self", sourceFieldPresence: "on_field",
        minimumSourceConstellation: 6, travelerElement: "pyro", sustained: true }],
      actionEffects: [{ id: "traveler.pyro.constellation.6.nightsoul_attacks.crit_damage",
        activation: "automatic", label: "永燃的圣火 · 夜魂普攻暴击伤害提高40%",
        source: { kind: "character", characterId: "Traveler", travelerElement: "pyro", minimumSourceConstellation: 6 },
        requiresSourceOnField: true, requiresRecipientOnField: true,
        targetFilter: { recipientSourceRelation: "source", actionIds: travelerPyroNightsoulActionIds },
        target: "critDamage", value: { kind: "fixed", value: 0.4 } }],
      references: travelerPyroNightsoulActionIds.flatMap(actionId => [
        { kind: "metric" as const, metricId: actionId },
        { kind: "event" as const, actionId, eventId: "nightsoul-first-hit" }
      ])
    }
  }, { id: "traveler.pyro.c6.other-nightsoul-attacks", status: "unimplemented",
    summary: "夜魂期间重击、下落同样不可覆盖火转化，暴伤提高40%。",
    reason: "本批仅新增用户批准的夜魂普攻首段；未新增重击/下落指标，不将其收益混入Q。" }])
]

export const travelerPyroConstellationProjection = projectCombatConstellations(travelerPyroConstellations)
