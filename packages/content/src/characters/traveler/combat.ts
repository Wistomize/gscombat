import type { CharacterCombatCoverage } from "../../combat/types.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import { travelerDefinition } from "./definition.js"

import { travelerCryoCombatCoverage } from "./cryo-combat.js"
import { travelerPyroNightsoulActions, travelerPyroNightsoulMetrics } from "./pyro-combat.js"
import { travelerConstellations, travelerConstellationProjection } from "./constellations.js"
import { travelerAnemoConstellationProjection } from "./constellations/anemo.js"
import { travelerGeoConstellationProjection } from "./constellations/geo.js"
import { travelerElectroConstellationProjection } from "./constellations/electro.js"
import { travelerDendroConstellationProjection } from "./constellations/dendro.js"
import { travelerPyroConstellationProjection } from "./constellations/pyro.js"

export const travelerCombatCoverage: CharacterCombatCoverage = {
  constellations: travelerConstellations,
  capabilities: [
    ...travelerConstellationProjection.capabilities,
    { ...declareSkillCastCapability("traveler.electro.passive.thunderflash", 5, { cooldownReductionSeconds: 3 }),
      label: "转瞬的迅雷 · 其他真实前台拾齐两枚勾玉，雷影剑固定减冷却3秒",
      minimumSourceAscension: 1, sourceFieldPresence: "off_field", onFieldSourceRelation: "not_source",
      travelerElement: "electro" },
    { id: "traveler.geo.kit.geo-construct", label: "岩潮叠嶂/荒星可生成岩创造物", kind: "geo_construct",
      recipient: "party", sourceFieldPresence: "any", sustained: false, travelerElement: "geo" },
    ...(["anemo", "geo", "electro", "dendro"] as const).map((travelerElement) => ({
      id: `traveler.${travelerElement}.kit.particle-generation`, label: "已核验的旅行者产球准备",
      kind: "particle_generation" as const, recipient: "party" as const, sourceFieldPresence: "any" as const,
      sustained: false, travelerElement
    })),
    { id: "traveler.cryo.passive.reaction-conversion", label: "星耀祝礼·幻变冰镜：队伍星烁转换", kind: "reaction_conversion",
      recipient: "party", sourceFieldPresence: "any", sustained: true, travelerElement: "cryo", specialReactions: ["stellar_superconduct", "stellar_swirl"] },
    { id: "traveler.cryo.kit.stellar-damage", label: "冰元素旅行者辉映特殊重击与爆发", kind: "special_reaction_damage",
      recipient: "self", sourceFieldPresence: "on_field", sustained: true, travelerElement: "cryo", specialReactions: ["stellar_superconduct"], requiredTeamReaction: "stellar_superconduct" },
    ...(["anemo", "geo", "electro", "dendro", "hydro", "pyro", "cryo"] as const).map((element) => ({
      ...declareSkillCastCapability(`traveler.${element}`, { anemo: 4, geo: 2, electro: 5, dendro: 1, hydro: 7, pyro: 4, cryo: 2 }[element]),
      travelerElement: element
    })),
    ...declareWeaponHitCapabilities(travelerDefinition), ...(["anemo", "geo", "electro", "dendro", "hydro", "pyro", "cryo"] as const).map((element) => ({
    ...declareHitCapability(`traveler.${element}.skill_burst_hits`, "当前元素旅行者的战技/爆发命中准备", ["skill", "burst"], [element]),
    travelerElement: element
  }))],
  actions: [
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "palm-vortex-initial-gust-damage",
          id: "palm-vortex-initial-gust",
          snapshotChecks: [
            { expectedCoefficient: 1.76, talentLevel: 1 },
            { expectedCoefficient: 3.168, talentLevel: 10 }
          ]
        }
      ],
      element: "anemo",
      evaluator: "declared_direct",
      id: "traveler.anemo.skill.palm_vortex.initial_gust",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "palm-vortex-initial-gust-damage",
          parameterIndex: 2,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      travelerElement: "anemo"
    },
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "starfell-sword-explosion-damage",
          id: "starfell-sword-explosion",
          snapshotChecks: [
            { expectedCoefficient: 2.48, talentLevel: 1 },
            { expectedCoefficient: 4.464, talentLevel: 10 }
          ]
        }
      ],
      element: "geo",
      evaluator: "declared_direct",
      id: "traveler.geo.skill.starfell_sword.explosion",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "starfell-sword-explosion-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      travelerElement: "geo"
    },
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "bellowing-thunder-cast-hit-damage",
          id: "bellowing-thunder-cast-hit",
          snapshotChecks: [
            { expectedCoefficient: 1.144, talentLevel: 1 },
            { expectedCoefficient: 2.0592, talentLevel: 10 }
          ]
        }
      ],
      element: "electro",
      evaluator: "declared_direct",
      id: "traveler.electro.burst.bellowing_thunder.cast_hit",
      preparationAtSnapshot: { energyNotFull: false },
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "bellowing-thunder-cast-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst",
      travelerElement: "electro"
    },
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "razorgrass-blade-damage",
          id: "razorgrass-blade",
          snapshotChecks: [
            { expectedCoefficient: 2.304, talentLevel: 1 },
            { expectedCoefficient: 4.1472, talentLevel: 10 }
          ]
        }
      ],
      element: "dendro",
      evaluator: "declared_direct",
      id: "traveler.dendro.skill.razorgrass_blade",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-razorgrass-blade-damage-bonus-per-elemental-mastery",
          kind: "source_stat",
          label: "固有天赋 · 繁庑的丛草",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.0015, talentLevel: 1 }],
          sourceStat: "elementalMastery",
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "razorgrass-blade-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-razorgrass-blade-damage-bonus-per-elemental-mastery",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      travelerElement: "dendro"
    },
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "aquacrest-saber-press-torrential-surge-damage",
          id: "aquacrest-saber-press-torrential-surge",
          snapshotChecks: [
            { expectedCoefficient: 1.8928, talentLevel: 1 },
            { expectedCoefficient: 3.40704, talentLevel: 10 }
          ]
        }
      ],
      element: "hydro",
      evaluator: "declared_direct",
      id: "traveler.hydro.skill.aquacrest_saber.press.torrential_surge",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "aquacrest-saber-press-torrential-surge-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill",
      travelerElement: "hydro"
    },
    {
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "scorching-firestrike-hit-damage",
          id: "scorching-firestrike-hit",
          snapshotChecks: [
            { expectedCoefficient: 4.272, talentLevel: 1 },
            { expectedCoefficient: 7.6896, talentLevel: 10 }
          ]
        }
      ],
      element: "pyro",
      evaluator: "declared_direct",
      id: "traveler.pyro.burst.scorching_firestrike.hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "scorching-firestrike-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst",
      travelerElement: "pyro"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "scorching-firestrike-hit-damage",
          id: "scorching-firestrike-hit",
          snapshotChecks: [
            { expectedCoefficient: 4.272, talentLevel: 1 },
            { expectedCoefficient: 7.6896, talentLevel: 10 }
          ]
        }
      ],
      element: "pyro",
      evaluator: "declared_direct",
      id: "traveler.pyro.burst.scorching_firestrike.hit.hydro_aura_vaporize",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "scorching-firestrike-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst",
      travelerElement: "pyro"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      characterId: "Traveler",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "scorching-firestrike-hit-damage",
          id: "scorching-firestrike-hit",
          snapshotChecks: [
            { expectedCoefficient: 4.272, talentLevel: 1 },
            { expectedCoefficient: 7.6896, talentLevel: 10 }
          ]
        }
      ],
      element: "pyro",
      evaluator: "declared_direct",
      id: "traveler.pyro.burst.scorching_firestrike.hit.cryo_aura_melt",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "scorching-firestrike-hit-damage",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst",
      travelerElement: "pyro"
    },
    ...travelerCryoCombatCoverage.actions,
    ...travelerPyroNightsoulActions
  ],
  actionEffects: [
    {
      activation: "automatic", id: "traveler.dendro.passive.verdant_overgrowth.foreground.elemental_mastery",
      label: "蔓生的埜草 · 莲光遍照默认已满10层，真实前台元素精通提高60点",
      source: { kind: "character", characterId: "Traveler", travelerElement: "dendro", minimumSourceAscension: 1 },
      requiresRecipientOnField: true, target: "elementalMastery", value: { kind: "fixed", value: 60 }
    },
    ...travelerAnemoConstellationProjection.actionEffects,
    ...travelerGeoConstellationProjection.actionEffects,
    ...travelerElectroConstellationProjection.actionEffects,
    ...travelerPyroConstellationProjection.actionEffects,
    ...travelerDendroConstellationProjection.actionEffects,
    ...(travelerCryoCombatCoverage.actionEffects ?? [])
  ],
  characterId: "Traveler",
  metrics: [
    {
      actionId: "traveler.anemo.skill.palm_vortex.initial_gust",
      characterId: "Traveler",
      id: "traveler.anemo.skill.palm_vortex.initial_gust",
      kind: "damage",
      label: "风涡剑 / 初始爆风",
      sourceActionId: "traveler.anemo.skill.palm_vortex.initial_gust",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.geo.skill.starfell_sword.explosion",
      characterId: "Traveler",
      id: "traveler.geo.skill.starfell_sword.explosion",
      kind: "damage",
      label: "星陨剑 / 爆炸",
      sourceActionId: "traveler.geo.skill.starfell_sword.explosion",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.electro.burst.bellowing_thunder.cast_hit",
      characterId: "Traveler",
      id: "traveler.electro.burst.bellowing_thunder.cast_hit",
      kind: "damage",
      label: "雷轰电转 / 施放命中",
      sourceActionId: "traveler.electro.burst.bellowing_thunder.cast_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.dendro.skill.razorgrass_blade",
      characterId: "Traveler",
      id: "traveler.dendro.skill.razorgrass_blade",
      kind: "damage",
      label: "草缘剑",
      sourceActionId: "traveler.dendro.skill.razorgrass_blade",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.hydro.skill.aquacrest_saber.press.torrential_surge",
      characterId: "Traveler",
      id: "traveler.hydro.skill.aquacrest_saber.press.torrential_surge",
      kind: "damage",
      label: "水纹剑 / 点按喷发激流",
      sourceActionId: "traveler.hydro.skill.aquacrest_saber.press.torrential_surge",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.pyro.burst.scorching_firestrike.hit.hydro_aura_vaporize",
      characterId: "Traveler",
      id: "traveler.pyro.burst.scorching_firestrike.hit.hydro_aura_vaporize",
      kind: "damage",
      label: "灼火燎原 / 水底蒸发",
      sourceActionId: "traveler.pyro.burst.scorching_firestrike.hit.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "traveler.pyro.burst.scorching_firestrike.hit.cryo_aura_melt",
      characterId: "Traveler",
      id: "traveler.pyro.burst.scorching_firestrike.hit.cryo_aura_melt",
      kind: "damage",
      label: "灼火燎原 / 冰底融化",
      sourceActionId: "traveler.pyro.burst.scorching_firestrike.hit.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    },
    ...(travelerCryoCombatCoverage.metrics ?? []),
    ...travelerPyroNightsoulMetrics
  ],
  detail:
    "旅行者的七种元素形态互斥；动作和角色效果都按当前构筑的元素变体筛选，并从对应性别天赋表解析参数。冰元素形态提供辉映·星超导特殊重击与聚冰成锋指标，后者按寒辉0～7层三段、8层五段独立结算后合计。火元素旅行者可进入夜魂加持，但不会增加队伍夜魂迸发人数；C6仅解锁本人真实前台的不可覆盖夜魂火普攻首段及蒸发/融化结果，40%暴伤不加给Q。火元素C1在流火剑界持续期间自动为场上角色提供6%伤害加成；若计算对象可进入夜魂加持，再追加9%。不模拟循环、持续命中次数、资源恢复和时序。",
  label: "旅行者",
  status: "draft",
  talentLevelConstellationBonuses: travelerConstellationProjection.talentLevelConstellationBonuses
}
