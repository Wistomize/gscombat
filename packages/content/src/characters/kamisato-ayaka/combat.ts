import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kamisatoAyakaConstellations, kamisatoAyakaConstellationProjection } from "./constellations.js"
import { kamisatoAyakaDefinition } from "./definition.js"

export const kamisatoAyakaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "kamisato-ayaka.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "kamisato-ayaka.kit.normal-infusion", label: "霰步后冰元素普攻重击", kind: "normal_attack_infusion", elements: ["cryo"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("kamisato-ayaka", 1),
    ...declareWeaponHitCapabilities(kamisatoAyakaDefinition),
    declareHitCapability("kamisato-ayaka.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "KamisatoAyaka",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "kamisato-art-hyouka-damage",
          id: "kamisato-art-hyouka",
          snapshotChecks: [
            { expectedCoefficient: 2.392, talentLevel: 1 },
            { expectedCoefficient: 4.3056, talentLevel: 10 }
          ]
        }
      ],
      element: kamisatoAyakaDefinition.element,
      evaluator: "declared_direct",
      id: "kamisato_ayaka.skill.kamisato_art_hyouka",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "kamisato-art-hyouka-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "KamisatoAyaka",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "kamisato-art-soumetsu-cutting-damage",
          id: "kamisato-art-soumetsu-cutting",
          snapshotChecks: [
            { expectedCoefficient: 1.123, talentLevel: 1 },
            { expectedCoefficient: 2.0214, talentLevel: 10 }
          ]
        }
      ],
      element: kamisatoAyakaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "kamisato-art-soumetsu-cutting-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      snapshotStats: ["attack", "elementalDamageBonus"],
      statCaptureFieldPresence: "on_field",
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          { at: 0, id: "kamisato-art-soumetsu-cutting", damagePartId: "kamisato-art-soumetsu-cutting", snapshot: "cast" },
          { at: 0, id: "c2-small-frostflake-cutting-one", damagePartId: "kamisato-art-soumetsu-cutting",
            coefficientMultiplier: { kind: "fixed", multiplier: 0.2 },
            minimumSourceConstellation: 2, snapshot: "cast" },
          { at: 0, id: "c2-small-frostflake-cutting-two", damagePartId: "kamisato-art-soumetsu-cutting",
            coefficientMultiplier: { kind: "fixed", multiplier: 0.2 },
            minimumSourceConstellation: 2, snapshot: "cast" }
        ],
        duration: 1
      }
    },
    {
      characterId: "KamisatoAyaka",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "kamisato-art-soumetsu-bloom-damage",
          id: "kamisato-art-soumetsu-bloom",
          snapshotChecks: [
            { expectedCoefficient: 1.6845, talentLevel: 1 },
            { expectedCoefficient: 3.0321, talentLevel: 10 }
          ]
        }
      ],
      element: kamisatoAyakaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "any",
      id: "kamisato_ayaka.burst.kamisato_art_soumetsu.bloom",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "kamisato-art-soumetsu-bloom-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      snapshotStats: ["attack", "elementalDamageBonus"],
      statCaptureFieldPresence: "on_field",
      status: "verified",
      talentSlot: "burst",
      timeline: {
        damageEvents: [
          { at: 0, id: "kamisato-art-soumetsu-bloom", damagePartId: "kamisato-art-soumetsu-bloom", snapshot: "cast" },
          { at: 0, id: "c2-small-frostflake-bloom-one", damagePartId: "kamisato-art-soumetsu-bloom",
            coefficientMultiplier: { kind: "fixed", multiplier: 0.2 },
            minimumSourceConstellation: 2, snapshot: "cast" },
          { at: 0, id: "c2-small-frostflake-bloom-two", damagePartId: "kamisato-art-soumetsu-bloom",
            coefficientMultiplier: { kind: "fixed", multiplier: 0.2 },
            minimumSourceConstellation: 2, snapshot: "cast" }
        ],
        duration: 1
      }
    },
    {
      attackKind: "charged",
      characterId: "KamisatoAyaka",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "charged-attack-damage",
          id: "c6-dance-of-suigetsu-charged-attack-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.55126, talentLevel: 1 },
            { expectedCoefficient: 1.0897, talentLevel: 10 }
          ]
        }
      ],
      element: kamisatoAyakaDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "charged-attack-damage",
          parameterIndex: 5,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      scenarioParameters: [
        {
          allowedValues: [0, 1],
          defaultValue: 0,
          id: "c6-dance-of-suigetsu-charged-attack-current",
          label: "C6 间水月：薄冰舞踏、冰华增伤与霰步冰附魔均已生效",
          maximumValue: 0,
          minimumValue: 0,
          rangeBySourceConstellation: [
            { defaultValue: 1, maximumValue: 1, minimumSourceConstellation: 6, minimumValue: 1 }
          ]
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: {
        damageEvents: [
          {
            at: 0,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-dance-of-suigetsu-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-dance-of-suigetsu-charged-attack-hit",
            id: "c6-dance-of-suigetsu-charged-attack-hit-one",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          },
          {
            at: 0.1,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-dance-of-suigetsu-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-dance-of-suigetsu-charged-attack-hit",
            id: "c6-dance-of-suigetsu-charged-attack-hit-two",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          },
          {
            at: 0.2,
            coefficientMultiplier: {
              kind: "scenario_parameter_lookup",
              parameterId: "c6-dance-of-suigetsu-charged-attack-current",
              values: [
                { multiplier: 0, parameterValue: 0 },
                { multiplier: 1, parameterValue: 1 }
              ]
            },
            damagePartId: "c6-dance-of-suigetsu-charged-attack-hit",
            id: "c6-dance-of-suigetsu-charged-attack-hit-three",
            minimumSourceConstellation: 6,
            snapshot: "hit"
          }
        ],
        duration: 1
      }
    }
  ],
  characterId: "KamisatoAyaka",
  constellations: kamisatoAyakaConstellations,
  actionEffects: [
    ...kamisatoAyakaConstellationProjection.actionEffects,
    {
      activation: "automatic",
      id: "kamisato_ayaka.passive.amatsumi_kunitsumi_sanctification.normal_charged.damage_bonus",
      label: "天罪国罪镇词 · 已施放冰华，普攻与重击伤害提高30%",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        explanation: "默认已施放神里流·冰华，处于6秒增益窗口；仅本人普攻与重击受益，不增加E/Q伤害。"
      },
      source: { characterId: "KamisatoAyaka", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: { attackKinds: ["normal", "charged"], recipientSourceRelation: "source" },
      value: { kind: "talent_parameter", parameter: {
        groupId: "passive1", id: "a1-post-hyouka-normal-charged-damage-bonus", parameterIndex: 0,
        source: "talent", talentSlot: "passive"
      } }
    },
    {
      activation: "automatic",
      id: "kamisato_ayaka.passive.kanten_senmyou_blessing.cryo_damage_bonus",
      label: "寒天宣命祝词 · 霰步寒冰已命中，冰元素伤害提高18%",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "none", sourceFieldPresence: "on_field" },
        explanation: "默认此前神里流·霰步结束时的寒冰已命中敌人，处于10秒冰伤窗口；仅本人受益，退场保留。"
      },
      source: { characterId: "KamisatoAyaka", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { elements: ["cryo"], recipientSourceRelation: "source" },
      value: { kind: "talent_parameter", parameter: {
        groupId: "passive2", id: "a4-senho-cryo-damage-bonus", parameterIndex: 1,
        source: "talent", talentSlot: "passive"
      } }
    }
  ],
  metrics: [
    {
      actionId: "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting",
      characterId: "KamisatoAyaka",
      id: "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting",
      kind: "damage",
      label: "神里流·霜灭 / 单次切割合计（C2含两股小雪关扉，无反应）",
      sourceActionId: "kamisato_ayaka.burst.kamisato_art_soumetsu.cutting",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kamisato_ayaka.burst.kamisato_art_soumetsu.bloom",
      characterId: "KamisatoAyaka",
      id: "kamisato_ayaka.burst.kamisato_art_soumetsu.bloom",
      kind: "damage",
      label: "神里流·霜灭 / 末端绽放合计（C2含两股小雪关扉，无反应）",
      sourceActionId: "kamisato_ayaka.burst.kamisato_art_soumetsu.bloom",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack",
      characterId: "KamisatoAyaka",
      id: "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack",
      kind: "damage",
      minimumSourceConstellation: 6,
      label: "间水月 / C6 薄冰舞踏冰附魔重击三段合计（无反应）",
      sourceActionId: "kamisato_ayaka.constellation.6.dance_of_suigetsu.senho_charged_attack",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "霜灭保留无反应单次切割和末端绽放两个指标；C2起各合计主股与两股命中同一目标的小雪关扉，独立结算。小股只将有效Q等级的自身倍率乘20%，不缩放外部基础加值；C3加级只累计一次，不合计19次切割或整轮伤害。两个Q指标允许本人前台或退场后结算，默认仍为本人前台；只保留已核验的前台施放攻击/元素增伤快照，其他动态前台效果继续按本次真实前台判定，不改写队友或来源身份。突破一后默认已施放冰华，A1给本人普攻/重击30%增伤；突破四后默认霰步寒冰已命中，A4给本人18%冰伤且退场保留，包括独立冰华动作。C4默认敌人此前已被霜灭命中，全队前后台使用30%敌方减防，不回溯本次首次触发命中。C6仍限定本人前台的三段冰附魔重击、薄冰舞踏298%普通增伤，A1/A4各计一次。C1概率命中减冷却按批准范围继续明确未计入。",
  label: kamisatoAyakaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kamisatoAyakaConstellationProjection.talentLevelConstellationBonuses
}
