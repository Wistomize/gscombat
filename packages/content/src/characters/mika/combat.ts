import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { mikaConstellationProjection, mikaConstellations } from "./constellations.js"
import { mikaDefinition } from "./definition.js"

export const mikaCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "mika.kit.healing", label: "元素爆发施放时治疗全队", kind: "healing", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("mika", 5),
    ...mikaConstellationProjection.capabilities,
    ...declareWeaponHitCapabilities(mikaDefinition),
    declareHitCapability("mika.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill"], ["cryo"]),
  ],
  actions: [
    {
      characterId: "Mika",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "star-frost-swirl-flowfrost-arrow-damage",
          id: "star-frost-swirl-flowfrost-arrow-damage",
          snapshotChecks: [
            { expectedCoefficient: 0.672, talentLevel: 1 },
            { expectedCoefficient: 1.2096, talentLevel: 10 }
          ]
        }
      ],
      element: mikaDefinition.element,
      evaluator: "declared_direct",
      id: "mika.skill.star_frost_swirl.flowfrost_arrow",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "star-frost-swirl-flowfrost-arrow-damage",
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
      characterId: "Mika",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "star-frost-swirl-rimestar-flare-damage",
          id: "star-frost-swirl-rimestar-flare",
          snapshotChecks: [
            { expectedCoefficient: 0.84, talentLevel: 1 },
            { expectedCoefficient: 1.512, talentLevel: 10 }
          ]
        }
      ],
      element: mikaDefinition.element,
      evaluator: "declared_direct",
      id: "mika.skill.star_frost_swirl.rimestar_flare",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "star-frost-swirl-rimestar-flare-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "skill"
    },
    {
      characterId: "Mika",
      element: mikaDefinition.element,
      id: "mika.burst.skyfeather_song.cast_healing",
      kind: "support",
      parameterReferences: [
        {
          groupId: "burst",
          id: "skyfeather-song-cast-healing-flat",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        {
          groupId: "burst",
          id: "skyfeather-song-cast-healing-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Mika",
      element: mikaDefinition.element,
      id: "mika.skill.star_frost_swirl.spiritwind",
      kind: "support",
      parameterReferences: [
        {
          groupId: "skill",
          id: "star-frost-swirl-spiritwind-normal-attack-speed-bonus",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        }
      ],
      status: "verified",
      talentSlot: "skill"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "mika.passive.suppressive_barrage.maximum_detector_stacks.physical_damage_bonus",
      requiresRecipientOnField: true,
      label: "速射牵制 · 灵风侦明已准备3层（物理伤害提高30%）",
      source: { characterId: "Mika", kind: "character", minimumSourceAscension: 1 },
      target: "damageBonus",
      targetFilter: { elements: ["physical"] },
      value: { kind: "fixed", value: 0.3 }
    },
    {
      activation: "automatic",
      id: "mika.passive.topographical_mapping.extra_detector_stack.physical_damage_bonus",
      requiresRecipientOnField: true,
      label: "地貌测绘 · 侦明上限额外1层（物理伤害提高10%）",
      source: { characterId: "Mika", kind: "character", minimumSourceAscension: 4 },
      target: "damageBonus",
      targetFilter: { elements: ["physical"] },
      value: { kind: "fixed", value: 0.1 }
    },
    ...mikaConstellationProjection.actionEffects
  ],
  characterId: "Mika",
  constellations: mikaConstellations,
  metrics: [
    {
      characterId: "Mika",
      flatParameter: {
        reference: {
          groupId: "burst",
          id: "skyfeather-song-cast-healing-flat",
          parameterIndex: 0,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 1172.0355, talentLevel: 1 },
          { expectedValue: 2578.6736, talentLevel: 10 }
        ]
      },
      id: "mika.burst.skyfeather_song.cast_healing",
      includeHealingBonus: true,
      kind: "healing",
      label: "苍翎的颂愿 / 施放单名队员治疗量",
      percentageParameter: {
        reference: {
          groupId: "burst",
          id: "skyfeather-song-cast-healing-hp-ratio",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        },
        snapshotChecks: [
          { expectedValue: 0.12168, talentLevel: 1 },
          { expectedValue: 0.219024, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        { kind: "recipient_in_source_area", label: "受治疗角色为施放时的附近队伍成员" }
      ],
      scalingStat: "hp",
      sourceActionId: "mika.burst.skyfeather_song.cast_healing",
      status: "verified",
      target: "friendly_recipient"
    },
    {
      characterId: "Mika",
      id: "mika.skill.star_frost_swirl.spiritwind.attack_speed_bonus",
      kind: "scalar",
      label: "星霜的流旋 / 灵风状态下普通攻击速度提升",
      ratioParameter: {
        reference: {
          groupId: "skill",
          id: "star-frost-swirl-spiritwind-normal-attack-speed-bonus",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "skill"
        },
        snapshotChecks: [
          { expectedValue: 0.13, talentLevel: 1 },
          { expectedValue: 0.22, talentLevel: 10 }
        ]
      },
      recipientRequirements: [
        {
          kind: "recipient_in_source_area",
          label: "受益角色为星霜的流旋命中时获得灵风状态的附近队伍成员"
        }
      ],
      semantic: "attack_speed_bonus",
      sourceActionId: "mika.skill.star_frost_swirl.spiritwind",
      status: "verified",
      target: "friendly_recipient",
      unit: "ratio"
    }
  ],
  detail:
    "保留苍翎的颂愿施放治疗和灵风攻速两个指标。默认E灵风已准备、侦明达到已解锁上限：突破一3层、突破四4层，C6在突破一后再加1层，每层10%物伤；C6另提供60%物理暴伤。只给真实前台的物理伤害，不给后台或未知前台，不改变治疗或攻速数值。旧三个显式效果ID仍可接收，但与自动准备不重复。未模拟多目标叠层过程、持续时间或循环。",
  label: mikaDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: mikaConstellationProjection.talentLevelConstellationBonuses
}
