import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { clorindeC6PursuitActionId, clorindeConstellationProjection, clorindeConstellations,
  clorindeNightVigilActionId, clorindePactActionId } from "./constellations.js"
import { clorindeDefinition } from "./definition.js"
import { clorindeDarkShatteringFlameEffect } from "./effects.js"

export const clorindeCombatCoverage: CharacterCombatCoverage = {
  constellations: clorindeConstellations,
  capabilities: [
    { id: "clorinde.kit.normal-infusion", label: "夜巡雷元素普攻", kind: "normal_attack_infusion", elements: ["electro"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    { id: "clorinde.kit.bond-of-life-gain", label: "夜巡普攻获得自身生命之契", kind: "bond_of_life_gain", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    { id: "clorinde.kit.healing", label: "夜巡状态元素战技消除生命之契自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("clorinde", 12),
    { id: "clorinde.kit.bond-of-life-change", label: "夜巡期间反复获得与消耗自身生命之契", kind: "bond_of_life_change", recipient: "self", sustained: true, sourceFieldPresence: "on_field" },
    ...declareWeaponHitCapabilities(clorindeDefinition),
    declareHitCapability("clorinde.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Clorinde",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.540596, talentLevel: 1 },
            { expectedCoefficient: 1.06862, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "clorinde.normal.auto.first_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "normal-attack-first-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "normal"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      characterId: "Clorinde",
      damageKind: "direct",
      damageParts: [
        {
          id: "night-vigil-normal-attack",
          scalingTerms: [{ stat: "attack", coefficientParameterId: "night-vigil-normal-attack-damage", snapshotChecks: [
            { expectedCoefficient: 0.38786, talentLevel: 1 },
            { expectedCoefficient: 0.7667, talentLevel: 10 }
          ] }]
        },
        { id: "c1-nightvigil-shade", scalingTerms: [{ stat: "attack", fixedCoefficient: 0.3 }] }
      ],
      element: clorindeDefinition.element,
      evaluator: "declared_direct",
      fieldPresence: "on_field",
      id: clorindeNightVigilActionId,
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-lawful-remuneration-crit-rate-per-stack",
          kind: "flat",
          label: "固有天赋 · 契令的酬偿",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.1, talentLevel: 1 }],
          target: "critRate",
          valueMultiplier: 2
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "night-vigil-normal-attack-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-lawful-remuneration-crit-rate-per-stack",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "normal",
      timeline: { duration: 1, damageEvents: [
        { at: 0, id: "night-vigil-normal-attack", damagePartId: "night-vigil-normal-attack", snapshot: "hit" },
        { at: 0, id: "c1-nightvigil-shade-first", damagePartId: "c1-nightvigil-shade", snapshot: "hit", minimumSourceConstellation: 1 },
        { at: 0, id: "c1-nightvigil-shade-second", damagePartId: "c1-nightvigil-shade", snapshot: "hit", minimumSourceConstellation: 1 }
      ] }
    },
    {
      characterId: "Clorinde", id: clorindePactActionId, kind: "damage", damageKind: "direct",
      evaluator: "declared_direct", element: "electro", fieldPresence: "on_field", talentSlot: "normal", status: "verified",
      damageParts: [{ id: "impale-the-night-pact", scalingTerms: [{ stat: "attack",
        coefficientParameterId: "impale-the-night-pact-damage", snapshotChecks: [
          { expectedCoefficient: 0.25112, talentLevel: 1 },
          { expectedCoefficient: 0.4964, talentLevel: 10 }
        ] }] },
        { id: "c1-nightvigil-shade", scalingTerms: [{ stat: "attack", fixedCoefficient: 0.3 }] }
      ],
      intrinsicEffects: [{ coefficientParameterId: "a4-lawful-remuneration-crit-rate-per-stack", kind: "flat",
        label: "契令的酬偿 · 夜巡满两层", minimumSourceAscension: 4,
        snapshotChecks: [{ expectedCoefficient: 0.1, talentLevel: 1 }], target: "critRate", valueMultiplier: 2 }],
      parameterReferences: [
        { groupId: "skill", id: "impale-the-night-pact-damage", parameterIndex: 6, source: "talent", talentSlot: "skill" },
        { groupId: "passive2", id: "a4-lawful-remuneration-crit-rate-per-stack", parameterIndex: 2,
          source: "talent", talentSlot: "passive" }
      ],
      timeline: { duration: 1, damageEvents: [
        { at: 0, id: "impale-the-night-pact-first", damagePartId: "impale-the-night-pact", snapshot: "hit" },
        { at: 0, id: "impale-the-night-pact-second", damagePartId: "impale-the-night-pact", snapshot: "hit" },
        { at: 0, id: "impale-the-night-pact-third", damagePartId: "impale-the-night-pact", snapshot: "hit" },
        { at: 0, id: "c1-nightvigil-shade-first", damagePartId: "c1-nightvigil-shade", snapshot: "hit", minimumSourceConstellation: 1 },
        { at: 0, id: "c1-nightvigil-shade-second", damagePartId: "c1-nightvigil-shade", snapshot: "hit", minimumSourceConstellation: 1 }
      ] }
    },
    {
      characterId: "Clorinde",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "last-lightfall-single-hit-damage",
          id: "last-lightfall-single-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.2688, talentLevel: 1 },
            { expectedCoefficient: 2.28384, talentLevel: 10 }
          ]
        }
      ],
      element: "electro",
      evaluator: "declared_direct",
      id: "clorinde.burst.last_lightfall.single_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "last-lightfall-single-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Clorinde", id: clorindeC6PursuitActionId, kind: "damage", damageKind: "direct",
      evaluator: "declared_direct", element: "electro", fieldPresence: "on_field", talentSlot: "normal", status: "verified",
      damageParts: [{ id: "c6-glimbright-shade", scalingTerms: [{ stat: "attack", fixedCoefficient: 2 }] }],
      intrinsicEffects: [{ coefficientParameterId: "a4-lawful-remuneration-crit-rate-per-stack", kind: "flat",
        label: "契令的酬偿 · 夜巡满两层", minimumSourceAscension: 4,
        snapshotChecks: [{ expectedCoefficient: 0.1, talentLevel: 1 }], target: "critRate", valueMultiplier: 2 }],
      parameterReferences: [{ groupId: "passive2", id: "a4-lawful-remuneration-crit-rate-per-stack", parameterIndex: 2,
        source: "talent", talentSlot: "passive" }],
      timeline: { duration: 1, damageEvents: [{ at: 0, id: "c6-glimbright-shade", damagePartId: "c6-glimbright-shade",
        snapshot: "hit", minimumSourceConstellation: 6 }] }
    }
  ],
  actionEffects: [clorindeDarkShatteringFlameEffect(0), ...clorindeConstellationProjection.actionEffects],
  characterId: "Clorinde",
  metrics: [
    {
      actionId: "clorinde.skill.hunter_vigil.night_vigil.normal_attack",
      characterId: "Clorinde",
      id: "clorinde.skill.hunter_vigil.night_vigil.normal_attack",
      kind: "damage",
      label: "狩夜之巡 / 强化驰猎单次射击（C1起含两次协同，无反应）",
      sourceActionId: "clorinde.skill.hunter_vigil.night_vigil.normal_attack",
      status: "verified",
      target: "enemy"
    },
    { actionId: clorindePactActionId, sourceActionId: clorindePactActionId, id: clorindePactActionId,
      characterId: "Clorinde", kind: "damage", label: "狩夜之巡 / 贯夜·契令强化突进（三段，C1起含两次协同，无反应）",
      status: "verified", target: "enemy" },
    { actionId: clorindeC6PursuitActionId, sourceActionId: clorindeC6PursuitActionId, id: clorindeC6PursuitActionId,
      characterId: "Clorinde", kind: "damage", label: "明烛之影 / 贯夜·契令触发单次追击（无反应）",
      minimumSourceConstellation: 6, status: "verified", target: "enemy" }
  ],
  detail:
    "强化驰猎按射击前生命之契不足100%准备，使用skill[1]；贯夜·契令按施放前生命之契至少100%准备，以skill[6]分别结算三段本体后合计。两者C1起均按1.2秒冷却已就绪，额外合计两次固定30%攻击的雷普攻协同，三段突进不重复触发三组C1。两者读取有效E等级，但伤害类别均为普攻，不吃战技专属增伤。C6明烛之影为独立200%攻击雷普攻指标，默认贯夜·契令触发、1秒冷却就绪，不并入射击或突进、不乘六次。突破一且队伍可触发雷元素相关反应时，破夜的明焰默认满三层：A1为min(60%最终攻击,1800)，C2替换为min(90%最终攻击,2700)，分别加入各次雷普攻及Q的基础区。夜巡动作在突破四后按契令的酬偿满两层增加20%暴击，C6再加10%暴击与70%暴伤。C3/C5累计提升E/Q等级，固定命座倍率不随天赋升级。保留普通首段和Q单次命中的内部动作；C4仅按本次Q授予的生命之契比例两倍转为爆发增伤，最高200%，不预存额外生命之契。所有指标不模拟循环或额外目标附着。",
  label: clorindeDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: clorindeConstellationProjection.talentLevelConstellationBonuses
}
