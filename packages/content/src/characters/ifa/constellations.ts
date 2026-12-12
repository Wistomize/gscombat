import { projectCombatConstellations, type CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/ifa.json"
export const ifaRescueEffectIds = ["ifa.passive.rescue_essentials.ordinary", "ifa.passive.rescue_essentials.lunar_charged",
  "ifa.passive.rescue_essentials.stellar_swirl"] as const
export const ifaRescuePointBonuses = [{ minimumSourceConstellation: 2, threshold: 60,
  extraPointsPerPoint: 4, maximumPointsBonus: 50 }] as const

/** Owns Rescue Essentials' cumulative conversion and the independent C6 normal-attack event. */
export const ifaConstellations: readonly CombatConstellationDefinition[] = [
  { source: { characterId: "Ifa", rank: 1 }, clauses: [{ id: "ifa.c1.supporting-fire-energy",
    summary: "援护射击命中恢复6能量，每8秒一次。", status: "out_of_scope", evidence: [`${source}#c1`],
    reason: "回能不改变单次射击/治疗，不等价于充能效率，不模拟循环。" }] },
  { source: { characterId: "Ifa", rank: 2 }, clauses: [{ id: "ifa.c2.rescue-essentials-conversion",
    summary: "需解锁A1并处于夜魂加持；队伍当前夜魂超过60的每点额外提供4救援要义，上限从150提高至200。",
    status: "implemented", evidence: [`${source}#c2`, "用户确认共享手填当前夜魂，默认80；C2时为160，不直接假定满200。"],
    execution: { references: ifaRescueEffectIds.map(effectId => ({ kind: "effect_value_bonus", effectId, index: 0 })) } }] },
  { source: { characterId: "Ifa", rank: 3 }, clauses: [{ id: "ifa.c3.skill-level",
    summary: "空天疾护等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c3`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }] },
  { source: { characterId: "Ifa", rank: 4 }, clauses: [
    { id: "ifa.c4.wind-current-duration", summary: "固缚风场持续时间延长至3秒。", status: "out_of_scope",
      evidence: [`${source}#c4`], reason: "牵引持续时间不改变单次伤害或治疗，不折算循环。" },
    { id: "ifa.c4.post-burst-mastery", summary: "施放Q后自身元素精通提高100，持续15秒。", status: "implemented",
      evidence: [`${source}#c4`, "用户确认默认Q后窗口已准备，自身前后台保留。"], execution: { actionEffects: [{
        activation: "automatic", id: "ifa.constellation.4.post_burst.elemental_mastery",
        label: "糜烂应体的置换 · C4 施放元素爆发后元素精通提高100",
        source: { characterId: "Ifa", kind: "character", minimumSourceConstellation: 4 },
        lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
          trigger: { event: "burst_cast", sourceFieldPresence: "on_field" }, explanation: "用户确认默认Q后15秒窗口已准备。" },
        target: "elementalMastery", targetFilter: { recipientSourceRelation: "source" }, value: { kind: "fixed", value: 100 }
      }] } }
  ] },
  { source: { characterId: "Ifa", rank: 5 }, clauses: [{ id: "ifa.c5.burst-level",
    summary: "复合镇静域等级提高3级，最高15级。", status: "implemented", evidence: [`${source}#c5`],
    execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }] },
  { source: { characterId: "Ifa", rank: 6 }, clauses: [
    { id: "ifa.c6.additional-tonicshot", summary: "长按援护射击有50%几率额外发射120%攻击风伤秘药弹，属于普攻伤害。",
      status: "implemented", evidence: [`${source}#c6`, "保留既有长按秘药弹合计范围，独立普攻伤害，不继承战技分类。"],
      execution: { actionEffects: [{ activation: "automatic",
        id: "ifa.constellation.6.promise_of_shelter.held_supporting_fire.additional_remedy_bullet",
        label: "羽结所庇的诺言 · C6 额外秘药弹（50%概率，120%攻击力风伤）", requiresSourceOnField: true,
        source: { characterId: "Ifa", kind: "character", minimumSourceConstellation: 6 }, target: "additionalDamageEvent",
        targetFilter: { actionIds: ["ifa.skill.airborne_disease_prevention.supporting_fire.held_remedy_bullet"],
          attackKinds: ["normal"], recipientSourceRelation: "source" },
        value: { attackKind: "normal", canCrit: true, coefficient: { kind: "fixed", value: 1.2 }, element: "anemo",
          expectedTriggerProbability: 0.5, kind: "additional_damage_event", reactionPolicy: "none", scalingStat: "attack" }
      }] } },
    { id: "ifa.c6.exploration-consumption", summary: "非战斗时夜魂/燃素消耗降低20%。", status: "out_of_scope",
      evidence: [`${source}#c6`], reason: "非战斗探索资源不改变当前战斗指标。" }
  ] }
]

export const ifaConstellationProjection = projectCombatConstellations(ifaConstellations)
