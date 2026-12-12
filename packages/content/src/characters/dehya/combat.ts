import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { dehyaDefinition } from "./definition.js"
import { dehyaConstellations, dehyaConstellationProjection, dehyaSanctumActionId } from "./constellations.js"

export const dehyaCombatCoverage: CharacterCombatCoverage = {
  constellations: dehyaConstellations,
  capabilities: [
    ...dehyaConstellationProjection.capabilities,
    { id: "dehya.kit.weapon-healing-qualification", label: "崇诚之真生命过低时自疗", kind: "healing", recipient: "self", sourceFieldPresence: "any", sustained: false, minimumSourceAscension: 4 },
    declareSkillCastCapability("dehya", 7, {"castsPerUse":2}),
    ...declareWeaponHitCapabilities(dehyaDefinition),
    declareHitCapability("dehya.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
    { ...declareHitCapability("dehya.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  {
    id: "dehya.skill.redmanes_blood.damage_taken", label: "赤鬃之血 · 持续承担伤害",
    kind: "damage_taken", recipient: "self", sourceFieldPresence: "any", sustained: true
  }],
  actions: [
    {
      characterId: "Dehya",
      damageKind: "direct",
      damageParts: [
        {
          id: "flame-manes-fist",
          scalingTerms: [
            {
              coefficientParameterId: "flame-manes-fist-attack",
              snapshotChecks: [
                { expectedCoefficient: 0.987, talentLevel: 1 },
                { expectedCoefficient: 1.7766, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "flame-manes-fist-hp",
              snapshotChecks: [
                { expectedCoefficient: 0.01692, talentLevel: 1 },
                { expectedCoefficient: 0.030456, talentLevel: 10 }
              ],
              stat: "hp"
            }
          ]
        }
      ],
      element: dehyaDefinition.element,
      evaluator: "declared_direct",
      id: "dehya.burst.flame_manes_fist",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "flame-manes-fist-attack",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "flame-manes-fist-hp",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Dehya", damageKind: "direct", element: "pyro", evaluator: "declared_direct",
      fieldPresence: "off_field", id: dehyaSanctumActionId, kind: "damage", talentSlot: "skill", status: "verified",
      statCaptureFieldPresence: "on_field", snapshotStats: ["attack", "elementalDamageBonus"],
      damageParts: [{ id: "fiery-sanctum", scalingTerms: [
        { coefficientParameterId: "fiery-sanctum-attack", stat: "attack",
          snapshotChecks: [{ expectedCoefficient: 0.602, talentLevel: 1 }, { expectedCoefficient: 1.0836, talentLevel: 10 }] },
        { coefficientParameterId: "fiery-sanctum-hp", stat: "hp",
          snapshotChecks: [{ expectedCoefficient: 0.01032, talentLevel: 1 }, { expectedCoefficient: 0.018576, talentLevel: 10 }] }
      ] }],
      parameterReferences: [
        { groupId: "skill", id: "fiery-sanctum-attack", parameterIndex: 2, source: "talent", talentSlot: "skill" },
        { groupId: "skill", id: "fiery-sanctum-hp", parameterIndex: 3, source: "talent", talentSlot: "skill" }
      ]
    }
  ],
  actionEffects: dehyaConstellationProjection.actionEffects,
  characterId: "Dehya",
  metrics: [
    {
      actionId: "dehya.burst.flame_manes_fist",
      characterId: "Dehya",
      id: "dehya.burst.flame_manes_fist",
      kind: "damage",
      label: "炎啸狮子咬 / 炽鬃之拳单次命中（无反应）",
      sourceActionId: "dehya.burst.flame_manes_fist",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: dehyaSanctumActionId, characterId: "Dehya", id: dehyaSanctumActionId, kind: "damage",
      label: "净焰剑狱 / 协同攻击单次伤害（后台，无反应）", sourceActionId: dehyaSanctumActionId,
      status: "verified", target: "enemy"
    }
  ],
  detail:
    "Two single-hit metrics: on-field Flame-Mane's Fist reads burst[0]/[1], while off-field Fiery Sanctum reads skill[2]/[3] using current off-field stats, not reconstructed foreground cast snapshots. C1 adds 20% Max HP to both, plus 6% Max HP to the fist or 3.6% to the coordinated hit in the same base stage. C2 assumes the approved prior field attack has prepared 50% ordinary damage bonus for the coordinated hit only. C6 prepares 10% hit crit and the approved four-prior-crits 60% crit damage for one subsequent foreground fist, never the skill. C3 raises Q and C5 raises E cumulatively. C4 exposes self-healing capability without adding a healing metric, per user scope. No duration-derived hit count, healing amount, Incineration Drive or full rotation is inferred.",
  label: dehyaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: dehyaConstellationProjection.talentLevelConstellationBonuses
}
