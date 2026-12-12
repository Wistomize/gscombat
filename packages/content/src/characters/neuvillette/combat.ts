import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatDamageEventTemplate, CombatEventCoefficientMultiplier } from "../../combat/types.js"

import { neuvilletteConstellationProjection, neuvilletteConstellations, neuvilletteC6WaterfallActionId,
  neuvilletteChargedActionId, neuvilletteGloryParameterId, neuvilletteC6EventIds } from "./constellations.js"
import { neuvilletteDefinition } from "./definition.js"

const reactionStacks = {
  id: neuvilletteGloryParameterId, label: "反应获得的遗龙之荣层数（不含C1；C1自动＋1，总层数最多3）",
  defaultValue: 3, minimumValue: 0, maximumValue: 3
}
const gloryMultiplier = (hasC1: boolean): CombatEventCoefficientMultiplier => ({
  kind: "scenario_parameter_lookup", parameterId: neuvilletteGloryParameterId,
  values: (hasC1 ? [1.1, 1.25, 1.6, 1.6] : [1, 1.1, 1.25, 1.6])
    .map((multiplier, parameterValue) => ({ multiplier, parameterValue }))
})

const waterfallEvents = (id: string): readonly [CombatDamageEventTemplate, CombatDamageEventTemplate] => [
  { at: 0, id: id + "-without-a1", damagePartId: "wrathful-recompense-waterfall",
    snapshot: "hit", minimumSourceConstellation: 6, maximumSourceAscension: 0 },
  { at: 0, id, damagePartId: "wrathful-recompense-waterfall", snapshot: "hit",
    minimumSourceConstellation: 6, minimumSourceAscension: 1, coefficientMultiplier: gloryMultiplier(true) }
]

export const neuvilletteCombatCoverage: CharacterCombatCoverage = {
  constellations: neuvilletteConstellations,
  capabilities: [
    { id: "neuvillette.kit.healing", label: "吸收源水之滴恢复自身生命", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("neuvillette", 3),
    ...declareWeaponHitCapabilities(neuvilletteDefinition),
    declareHitCapability("neuvillette.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["hydro"]),
  {
    id: "neuvillette.charged.equitable_judgment.hp_loss", label: "重击·衡平推裁 · 持续消耗自身生命值",
    kind: "hp_loss", recipient: "self", sourceFieldPresence: "on_field", sustained: true
  }],
  actions: [
    {
      characterId: "Neuvillette",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "o-tears-i-shall-repay-water-cascade-damage",
          id: "o-tears-i-shall-repay-water-cascade",
          snapshotChecks: [
            { expectedCoefficient: 0.12864, talentLevel: 1 },
            { expectedCoefficient: 0.231552, talentLevel: 10 }
          ]
        }
      ],
      element: neuvilletteDefinition.element,
      evaluator: "declared_direct",
      id: "neuvillette.skill.o_tears_i_shall_repay.water_cascade",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "o-tears-i-shall-repay-water-cascade-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Neuvillette",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "o-tides-i-have-returned-initial-wave-damage",
          id: "o-tides-i-have-returned-initial-wave",
          snapshotChecks: [
            { expectedCoefficient: 0.222578, talentLevel: 1 },
            { expectedCoefficient: 0.400641, talentLevel: 10 }
          ]
        }
      ],
      element: neuvilletteDefinition.element,
      evaluator: "declared_direct",
      id: "neuvillette.burst.o_tides_i_have_returned.initial_wave",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "o-tides-i-have-returned-initial-wave-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "hp",
      status: "verified",
      talentSlot: "burst"
    },
    {
      id: neuvilletteChargedActionId, characterId: "Neuvillette", kind: "damage", status: "verified",
      fieldPresence: "on_field", attackKind: "charged", talentSlot: "normal", element: "hydro",
      damageKind: "direct", evaluator: "declared_direct", scalingStat: "hp",
      parameterReferences: [{
        groupId: "auto", id: "equitable-judgment-continuous-damage", parameterIndex: 4,
        source: "talent", talentSlot: "normal"
      }],
      damageParts: [{
        id: "equitable-judgment-tick", coefficientParameterId: "equitable-judgment-continuous-damage",
        snapshotChecks: [{ expectedCoefficient: 0.073186, talentLevel: 1 }, { expectedCoefficient: 0.14467, talentLevel: 10 }]
      }],
      scenarioParameters: [reactionStacks],
      timeline: { duration: 1, damageEvents: [
        { at: 0, id: "equitable-judgment-without-a1", damagePartId: "equitable-judgment-tick",
          snapshot: "hit", maximumSourceAscension: 0 },
        { at: 0, id: "equitable-judgment-c0-tick", damagePartId: "equitable-judgment-tick", snapshot: "hit",
          minimumSourceAscension: 1, maximumSourceConstellation: 0, coefficientMultiplier: gloryMultiplier(false) },
        { at: 0, id: "equitable-judgment-c1-tick", damagePartId: "equitable-judgment-tick", snapshot: "hit",
          minimumSourceAscension: 1, minimumSourceConstellation: 1, coefficientMultiplier: gloryMultiplier(true) }
      ] }
    },
    {
      id: neuvilletteC6WaterfallActionId, characterId: "Neuvillette", kind: "damage", status: "verified",
      fieldPresence: "on_field", attackKind: "charged", talentSlot: "normal", element: "hydro",
      damageKind: "direct", evaluator: "declared_direct", parameterReferences: [],
      legacyAutomaticEffectIds: ["neuvillette.constellation.6.wrathful_recompense.full_past_draconic_glories.max_hp_damage"],
      damageParts: [{ id: "wrathful-recompense-waterfall", scalingTerms: [{ stat: "hp", fixedCoefficient: 0.1 }] }],
      scenarioParameters: [reactionStacks],
      timeline: { duration: 1, damageEvents: [
        ...waterfallEvents(neuvilletteC6EventIds[0]), ...waterfallEvents(neuvilletteC6EventIds[1])
      ] }
    }
  ],
  actionEffects: [
    { id: "neuvillette.passive.discipline_of_the_supreme_arbitration.hydro_damage_bonus",
      label: "至高仲裁的纪律 · 满生命快照，水元素伤害加成30%", activation: "automatic",
      source: { kind: "character", characterId: "Neuvillette", minimumSourceAscension: 4 },
      target: "damageBonus", targetFilter: { elements: ["hydro"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.3 } },
    ...neuvilletteConstellationProjection.actionEffects
  ],
  characterId: "Neuvillette",
  metrics: [
    {
      actionId: neuvilletteC6WaterfallActionId,
      characterId: "Neuvillette",
      id: neuvilletteC6WaterfallActionId,
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "忿怒的报偿 / C6 一次触发的两道洪流合计",
      sourceActionId: neuvilletteC6WaterfallActionId,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "neuvillette.normal.charged_attack.equitable_judgment.single_tick",
      characterId: "Neuvillette",
      id: "neuvillette.normal.charged_attack.equitable_judgment.single_tick",
      kind: "damage",
      label: "如水从平 / 衡平推裁单次命中",
      sourceActionId: "neuvillette.normal.charged_attack.equitable_judgment.single_tick",
      status: "verified",
      target: "enemy"
    }
  ],
  detail: "衡平推裁按单次命中计算，输入仅表示反应获得的遗龙之荣层数；突破一后C1自动加一层、总层数封顶三层，"
    + "自身倍率为100%/110%/125%/160%，C2按总层数每层14%暴伤、最多42%。未突破一不计A1或C2。"
    + "C6保留历史ID，但只计算一次触发的两道各10%生命洪流，分别继承实际遗龙之荣、C2、重击加成和外部加值；"
    + "不再将三枚水滴换算成六道洪流。C3提高普通攻击天赋等级，不提高C6固定10%倍率；C5提高Q等级。"
    + "突破四后按既有满生命快照给予自身所有水伤30%加成。C4产滴、C6延长时间与抗打断不折算循环伤害。",
  label: neuvilletteDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: neuvilletteConstellationProjection.talentLevelConstellationBonuses
}
