import { varesaConstellations, varesaConstellationProjection, varesaFieryKickActionId,
  varesaHighPlungeActionId, varesaVolcanoActionId } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { varesaDefinition } from "./definition.js"

export const varesaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    declareSkillCastCapability("varesa", 4, {"initialUses":2}),
    { id: "varesa.kit.plunge-access", label: "战技腾跃后进行下落攻击", kind: "plunge_access", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    ...declareWeaponHitCapabilities(varesaDefinition),
    declareHitCapability("varesa.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["electro"]),
  ],
  actions: [
    {
      characterId: "Varesa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.467784, talentLevel: 1 },
            { expectedCoefficient: 0.842011, talentLevel: 10 }
          ]
        }
      ],
      element: varesaDefinition.element,
      evaluator: "declared_direct",
      id: "varesa.normal.auto.first_hit",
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
      characterId: "Varesa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "riding-the-night-rainbow-rush-damage",
          id: "riding-the-night-rainbow-tap-rush",
          snapshotChecks: [
            { expectedCoefficient: 0.7448, talentLevel: 1 },
            { expectedCoefficient: 1.34064, talentLevel: 10 }
          ]
        }
      ],
      element: varesaDefinition.element,
      evaluator: "declared_direct",
      id: "varesa.skill.riding_the_night_rainbow.tap_rush",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "riding-the-night-rainbow-rush-damage",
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
      characterId: "Varesa",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "guardian-of-the-sacred-mountain-kick-damage",
          id: "guardian-of-the-sacred-mountain-kick",
          snapshotChecks: [
            { expectedCoefficient: 3.4512, talentLevel: 1 },
            { expectedCoefficient: 6.21216, talentLevel: 10 }
          ]
        }
      ],
      element: varesaDefinition.element,
      evaluator: "declared_direct",
      id: "varesa.burst.guardian_of_the_sacred_mountain.kick",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "guardian-of-the-sacred-mountain-kick-damage",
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
      attackKind: "plunge",
      plungeImpactDamagePartIds: ["fiery-passion-high-plunge-with-follow-up-strike"],
      characterId: "Varesa",
      damageKind: "direct",
      damageParts: [
        {
          id: "fiery-passion-high-plunge-with-follow-up-strike",
          scalingTerms: [
            {
              coefficientParameterId: "fiery-passion-high-plunge-impact-damage",
              snapshotChecks: [
                { expectedCoefficient: 2.794334, talentLevel: 1 },
                { expectedCoefficient: 5.523683, talentLevel: 10 }
              ],
              stat: "attack"
            },
            {
              coefficientParameterId: "rainbow-upon-the-burning-mountain-fiery-passion-impact-bonus",
              minimumSourceAscension: 1,
              snapshotChecks: [{ expectedCoefficient: 1.8, talentLevel: 1 }],
              stat: "attack"
            }
          ]
        }
      ],
      element: varesaDefinition.element,
      evaluator: "declared_direct",
      id: varesaHighPlungeActionId,
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "fiery-passion-high-plunge-impact-damage",
          parameterIndex: 15,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "passive1",
          id: "rainbow-upon-the-burning-mountain-fiery-passion-impact-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      status: "verified",
      talentSlot: "plunge"
    },
    {
      characterId: "Varesa", damageKind: "direct", element: "electro", evaluator: "declared_direct",
      id: varesaFieryKickActionId, kind: "damage", status: "verified", fieldPresence: "on_field",
      talentSlot: "burst", scalingStat: "attack",
      parameterReferences: [{ id: "fiery-passion-kick-damage", groupId: "burst", parameterIndex: 1,
        source: "talent", talentSlot: "burst" }],
      damageParts: [{ id: "fiery-passion-kick", coefficientParameterId: "fiery-passion-kick-damage",
        snapshotChecks: [{ expectedCoefficient: 5.752, talentLevel: 1 }, { expectedCoefficient: 10.3536, talentLevel: 10 }] }]
    },
    {
      characterId: "Varesa", damageKind: "direct", element: "electro", evaluator: "declared_direct",
      id: varesaVolcanoActionId, kind: "damage", status: "verified", fieldPresence: "on_field",
      talentSlot: "plunge", attackKind: "plunge", plungeImpactDamagePartIds: ["apex-drive-volcano-impact"],
      parameterReferences: [{ id: "apex-drive-volcano-damage", groupId: "burst", parameterIndex: 4,
        source: "talent", talentSlot: "burst" },
      { id: "c1-volcano-rainbow-plunge", groupId: "passive1", parameterIndex: 1, source: "talent", talentSlot: "passive" }],
      damageParts: [{ id: "apex-drive-volcano-impact", scalingTerms: [{
        coefficientParameterId: "apex-drive-volcano-damage", stat: "attack",
        snapshotChecks: [{ expectedCoefficient: 4.0264, talentLevel: 1 }, { expectedCoefficient: 7.24752, talentLevel: 10 }]
      }, {
        coefficientParameterId: "c1-volcano-rainbow-plunge", stat: "attack",
        minimumSourceAscension: 1, minimumSourceConstellation: 1,
        snapshotChecks: [{ expectedCoefficient: 1.8, talentLevel: 1 }]
      }] }]
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1, windowSeconds: 12 },
      exclusivity: { group: "varesa-the-hero-twice-returned-stacks", variant: "1-stack" },
      id: "varesa.passive.the_hero_twice_returned.after_nightsoul_burst.one_stack.attack_percent",
      label: "固有天赋 · 英雄，二度归来！（夜魂迸发1层，攻击力提高35%）",
      source: { characterId: "Varesa", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.35 }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 2, windowSeconds: 12 },
      exclusivity: { group: "varesa-the-hero-twice-returned-stacks", variant: "2-stack" },
      id: "varesa.passive.the_hero_twice_returned.after_nightsoul_burst.two_stacks.attack_percent",
      label: "固有天赋 · 英雄，二度归来！（夜魂迸发2层，攻击力提高70%）",
      source: { characterId: "Varesa", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      targetFilter: { recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.7 }
    },
    ...varesaConstellationProjection.actionEffects
  ],
  constellations: varesaConstellations,
  characterId: "Varesa",
  metrics: [
    {
      actionId: "varesa.normal.fiery_passion.high_plunge.follow_up_strike",
      characterId: "Varesa",
      id: "varesa.normal.fiery_passion.high_plunge.follow_up_strike",
      kind: "damage",
      label: "炽热激情 / 高空下落冲击 + 连势，三重腾跃！（无反应）",
      sourceActionId: "varesa.normal.fiery_passion.high_plunge.follow_up_strike",
      status: "verified",
      target: "enemy"
    },
    { actionId: varesaFieryKickActionId, sourceActionId: varesaFieryKickActionId, id: varesaFieryKickActionId,
      characterId: "Varesa", kind: "damage", status: "verified", target: "enemy",
      label: "闪烈降临！ / 炽热激情飞踢（单次，无反应）" },
    { actionId: varesaVolcanoActionId, sourceActionId: varesaVolcanoActionId, id: varesaVolcanoActionId,
      characterId: "Varesa", kind: "damage", status: "verified", target: "enemy",
      label: "极限驱动 / 大火山崩落（单次下落，无反应）" }
  ],
  detail:
    "三项单次指标分别为炽热激情高空下落、炽热激情Q飞踢与极限驱动大火山崩落。高空下落读有效普攻auto[15]，突破一后同段加虹色坠击180%攻击；飞踢读有效Q burst[1]；大火山读有效Q burst[4]但属于下落伤害，C1且突破一后同段加虹色坠击180%攻击。C4高空下落按此前普通Q已准备加入min(500%最终攻击,20000)，两种强化Q则只获得100%增伤，不叠加两条C4。C6下落/Q双暴自动生效且不要求极限驱动；C3提高Q、C5提高普攻，不能混用。A4按队伍可达夜魂迸发叠层、每层35%攻击，最多两层。前台状态由动作明确；不合计循环、回能、移动资源或额外目标伤害。",
  label: varesaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: varesaConstellationProjection.talentLevelConstellationBonuses
}
