import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatActionEffect, CombatActionMetadata } from "../../combat/types.js"
import { vesnaConstellations, vesnaConstellationProjection } from "./constellations.js"
import { vesnaDefinition } from "./definition.js"
import { vesnaFullDisciplineBonus, vesnaRadiance, vesnaRadianceRequirement } from "./preparation.js"
import { vesnaTranspositionAction, vesnaTranspositionId } from "./transposition.js"

const skillId = "vesna.skill.soaring_blade.highest_tier.stellar_swirl"
const burstId = "vesna.burst.spirit_blades.stellar_swirl"
const actions: readonly CombatActionMetadata[] = [
  {
    id: skillId, characterId: "Vesna", kind: "damage", status: "verified", fieldPresence: "on_field",
    element: "anemo", talentSlot: "skill", damageKind: "direct", evaluator: "declared_direct",
    scalingStat: "attack",
    // A single logical snapshot, not measured animation timing or a rotation DPS estimate.
    timeline: { duration: 1, damageEvents: [
      { id: "sword-1", damagePartId: "sword-1", at: 0, snapshot: "hit", specialReaction: { kind: "stellar_swirl" },
        triggerCapability: vesnaRadianceRequirement },
      ...["sword-2", "sword-3", "sword-4", "ending"].map(id => ({ id, damagePartId: id,
        at: 0, snapshot: "hit" as const, specialReaction: { kind: "stellar_swirl" as const },
        triggerCapability: vesnaRadianceRequirement }))
    ] },
    tracePresentation: { focusEventId: "ending", focusLabel: "三阶灵剑最终段星扩散", totalLabel: "四段灵剑＋最终段合计" },
    parameterReferences: [
      { id: "sword", groupId: "skill", parameterIndex: 6, source: "talent", talentSlot: "skill" },
      { id: "ending", groupId: "skill", parameterIndex: 8, source: "talent", talentSlot: "skill" }
    ],
    damageParts: [
      ...[1, 2, 3, 4].map(index => ({ id: `sword-${index}`, coefficientParameterId: "sword",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 0.448 }, { talentLevel: 10, expectedCoefficient: 0.8064 }] })),
      { id: "ending", coefficientParameterId: "ending",
        snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 1.568 }, { talentLevel: 10, expectedCoefficient: 2.8224 }] }
    ]
  },
  {
    id: burstId, characterId: "Vesna", kind: "damage", status: "verified", fieldPresence: "on_field",
    element: "anemo", talentSlot: "burst", damageKind: "direct", evaluator: "declared_direct",
    scalingStat: "attack",
    timeline: { duration: 1, damageEvents: [{ id: "burst-sword", damagePartId: "burst-sword", at: 0,
      snapshot: "hit", triggerCapability: vesnaRadianceRequirement, specialReaction: { kind: "stellar_swirl" } }] },
    parameterReferences: [{ id: "burst-sword", groupId: "burst", parameterIndex: 1, source: "talent", talentSlot: "burst" }],
    damageParts: [{ id: "burst-sword", coefficientParameterId: "burst-sword",
      snapshotChecks: [{ talentLevel: 1, expectedCoefficient: 2.632 }, { talentLevel: 10, expectedCoefficient: 4.7376 }] }]
  },
  vesnaTranspositionAction
]
export const vesnaCombatCoverage: CharacterCombatCoverage = {
  characterId: "Vesna", label: "薇斯纳", status: "verified",
  constellations: vesnaConstellations,
  detail: "7.1：辉映灵剑三阶四段＋最终段、Q灵剑；C6变移另列本体＋灵剑＋风翎合计。按本人前台列装、满六层整肃准备；辉映由实际反应能力判断，变移灵剑无辉映时为普通风伤。",
  capabilities: [
    ...declareWeaponHitCapabilities(vesnaDefinition),
    declareSkillCastCapability("vesna", 12, { castsPerUse: 6, nonDamagingInitialUses: 0 }),
    ...vesnaConstellationProjection.capabilities,
    declareHitCapability("vesna.skill.hits", "翔风剑和灵剑持续命中", ["skill"], ["anemo"], true),
    declareHitCapability("vesna.burst.hit", "爆发灵剑命中", ["burst"], ["anemo"]),
    { id: "vesna.stellar-conversion", label: "星耀祝礼：冰扩散转星扩散", kind: "reaction_conversion",
      recipient: "party", sourceFieldPresence: "any", sustained: true, specialReactions: ["stellar_swirl"] },
    { id: "vesna.stellar-damage", label: "辉映灵剑星扩散伤害", kind: "special_reaction_damage",
      recipient: "self", sourceFieldPresence: "on_field", sustained: true,
      specialReactions: ["stellar_swirl"], requiredTeamReaction: "stellar_swirl" }
  ],
  actions,
  metrics: actions.map(action => ({ id: action.id, actionId: action.id, sourceActionId: action.id,
    characterId: "Vesna", kind: "damage", status: "verified", target: "enemy",
    ...(action.id === vesnaTranspositionId ? { minimumSourceConstellation: 6 } : {}),
    label: action.id === skillId ? "翔风剑三阶 / 灵剑星扩散伤害（四段＋最终段）"
      : action.id === burstId ? "致礼·献予女皇陛下 / 灵剑星扩散伤害" : "翔风剑·变移 / 本体＋灵剑＋风翎合计（列装）" })),
  talentLevelConstellationBonuses: vesnaConstellationProjection.talentLevelConstellationBonuses,
  actionEffects: [
    {
      id: "vesna.passive.base-damage", label: "星耀祝礼·散华序饰 · 攻击力提升队伍星扩散基础伤害",
      activation: "automatic", source: { kind: "character", characterId: "Vesna" },
      target: "specialReactionBaseDamageBonus", targetFilter: { specialReactionKinds: ["stellar_swirl"] },
      value: { kind: "source_final_attack", multiplier: { kind: "fixed", value: 0.00007 }, maximumValue: { kind: "fixed", value: 0.14 } }
    },
    {
      id: "vesna.passive.six-stacks", label: "仪典·春之行列 · 六层整肃，灵剑原本伤害提升60%",
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceAscension: 1 },
      requiresSourceOnField: true, target: "specialReactionBaseDamageMultiplier",
      targetFilter: { recipientSourceRelation: "source", actionIds: [skillId, burstId] },
      value: { kind: "fixed", value: vesnaFullDisciplineBonus }
    },
    ...[1, 2, 3, 4].flatMap(count => [false, true].map((other): CombatActionEffect => ({
      id: `vesna.passive.composition.${count}.${other}`, label: `理典·冬之凯风 · ${count}名${other ? "其他元素：精通" : "风／冰元素：攻击力"}`,
      activation: "automatic", source: { kind: "character", characterId: "Vesna", minimumSourceAscension: 4 },
      lifecycle: vesnaRadiance, condition: { kind: "team_element_count", elements: other ? ["pyro", "hydro", "electro", "geo", "dendro"] : ["cryo", "anemo"],
        minimum: count, maximum: count },
      target: other ? "elementalMastery" : "attackPercent", targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: count * (other ? 25 : 0.06) }
    }))),
    // Preserve the original trace ordering across ownership migration.
    ...vesnaConstellationProjection.actionEffects.filter(effect => effect.source.kind === "character" && effect.source.minimumSourceConstellation === 4),
    ...vesnaConstellationProjection.actionEffects.filter(effect => effect.source.kind !== "character" || effect.source.minimumSourceConstellation !== 4)
  ]
}
