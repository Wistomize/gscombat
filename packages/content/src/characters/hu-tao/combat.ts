import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { huTaoConstellationProjection, huTaoConstellations } from "./constellations.js"
import { huTaoDefinition } from "./definition.js"

export const huTaoCombatCoverage: CharacterCombatCoverage = {
  constellations: huTaoConstellations,
  capabilities: [
    { id: "hu-tao.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    { id: "hu-tao.kit.healing", label: "元素爆发命中后自疗", kind: "healing", recipient: "self", sourceFieldPresence: "on_field", sustained: false },
    declareSkillCastCapability("hu-tao", 5),
    ...declareWeaponHitCapabilities(huTaoDefinition),
    declareHitCapability("hu-tao.kit.skill_burst_hits", "血梅香与安神秘法命中准备", ["skill", "burst"], ["pyro"]),
    { ...declareHitCapability("hu-tao.kit.sustained_skill_hits", "重击施加血梅香后持续战技伤害", ["skill"], ["pyro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  {
    id: "hu_tao.skill.guide_to_afterlife.hp_loss", label: "蝶引来生 · 施放时消耗自身生命值",
    kind: "hp_loss", recipient: "self", sourceFieldPresence: "on_field", sustained: false
  }],
  actions: [
    {
      characterId: "HuTao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.468864, talentLevel: 1 },
            { expectedCoefficient: 0.836496, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "hu_tao.normal.auto.first_hit",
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
      characterId: "HuTao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "spirit-soother-base-hit-damage",
          id: "spirit-soother-base-hit",
          snapshotChecks: [
            { expectedCoefficient: 3.03272, talentLevel: 1 },
            { expectedCoefficient: 4.93952, talentLevel: 10 }
          ]
        }
      ],
      element: huTaoDefinition.element,
      evaluator: "declared_direct",
      id: "hu_tao.burst.spirit_soother.base_hit",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "spirit-soother-base-hit-damage",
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
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      attackKind: "charged",
      cappedStatToAttackConversion: {
        capRatioParameterId: "paramita-papilio-max-attack-increase",
        capRatioSnapshotChecks: [
          { expectedCoefficient: 4, talentLevel: 1 },
          { expectedCoefficient: 4, talentLevel: 10 }
        ],
        ratioParameterId: "paramita-papilio-attack-increase",
        ratioSnapshotChecks: [
          { expectedCoefficient: 0.03841, talentLevel: 1 },
          { expectedCoefficient: 0.06256, talentLevel: 10 }
        ],
        scalingStat: "hp"
      },
      characterId: "HuTao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "paramita-papilio-charged-attack-multiplier",
          id: "paramita-papilio-charged-attack",
          snapshotChecks: [
            { expectedCoefficient: 1.3596, talentLevel: 1 },
            { expectedCoefficient: 2.42565, talentLevel: 10 }
          ]
        }
      ],
      element: huTaoDefinition.element,
      evaluator: "declared_direct",
      id: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sanguine-rouge-pyro-damage-bonus",
          kind: "flat",
          label: "固有天赋 · 血之灶火",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.33, talentLevel: 1 }],
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "paramita-papilio-charged-attack-multiplier",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "paramita-papilio-attack-increase",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "paramita-papilio-max-attack-increase",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-sanguine-rouge-pyro-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    },
    {
      amplifyingReaction: { bonus: 0, kind: "melt_forward" },
      attackKind: "charged",
      cappedStatToAttackConversion: {
        capRatioParameterId: "paramita-papilio-max-attack-increase",
        capRatioSnapshotChecks: [
          { expectedCoefficient: 4, talentLevel: 1 },
          { expectedCoefficient: 4, talentLevel: 10 }
        ],
        ratioParameterId: "paramita-papilio-attack-increase",
        ratioSnapshotChecks: [
          { expectedCoefficient: 0.03841, talentLevel: 1 },
          { expectedCoefficient: 0.06256, talentLevel: 10 }
        ],
        scalingStat: "hp"
      },
      characterId: "HuTao",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "paramita-papilio-charged-attack-multiplier",
          id: "paramita-papilio-charged-attack",
          snapshotChecks: [
            { expectedCoefficient: 1.3596, talentLevel: 1 },
            { expectedCoefficient: 2.42565, talentLevel: 10 }
          ]
        }
      ],
      element: huTaoDefinition.element,
      evaluator: "declared_direct",
      id: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.cryo_aura_melt",
      intrinsicEffects: [
        {
          coefficientParameterId: "a4-sanguine-rouge-pyro-damage-bonus",
          kind: "flat",
          label: "固有天赋 · 血之灶火",
          minimumSourceAscension: 4,
          snapshotChecks: [{ expectedCoefficient: 0.33, talentLevel: 1 }],
          target: "damageBonus"
        }
      ],
      kind: "damage",
      parameterReferences: [
        {
          groupId: "auto",
          id: "paramita-papilio-charged-attack-multiplier",
          parameterIndex: 7,
          source: "talent",
          talentSlot: "normal"
        },
        {
          groupId: "skill",
          id: "paramita-papilio-attack-increase",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "skill",
          id: "paramita-papilio-max-attack-increase",
          parameterIndex: 6,
          source: "talent",
          talentSlot: "skill"
        },
        {
          groupId: "passive2",
          id: "a4-sanguine-rouge-pyro-damage-bonus",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "passive"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "normal"
    }
  ],
  actionEffects: [
    {
      activation: "automatic",
      id: "hu_tao.passive.flutter_by.after_paramita_papilio.party_crit_rate",
      label: "蝶隐之时 · 彼岸蝶舞结束后的8秒内，其他队友暴击率提高12%",
      lifecycle: {
        kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
        trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
        applicability: { sourceFieldPresence: "off_field" },
        explanation: "用户确认胡桃实际后台时默认彼岸蝶舞已结束且处于8秒增益窗口；其他前后台队友均可受益，胡桃前台或前后台未知时不自动准备。"
      },
      source: { characterId: "HuTao", kind: "character", minimumSourceAscension: 1 },
      target: "critRate",
      targetFilter: { recipientSourceRelation: "not_source" },
      value: { kind: "fixed", value: 0.12 }
    },
    ...huTaoConstellationProjection.actionEffects
  ],
  characterId: "HuTao",
  metrics: [
    {
      actionId: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize",
      characterId: "HuTao",
      id: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize",
      kind: "damage",
      label: "蝶引来生 / 重击·水底蒸发",
      sourceActionId: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.hydro_aura_vaporize",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.cryo_aura_melt",
      characterId: "HuTao",
      id: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.cryo_aura_melt",
      kind: "damage",
      label: "蝶引来生 / 重击·冰底融化",
      sourceActionId: "hu_tao.skill.guide_to_afterlife.paramita_papilio.charged_attack.cryo_aura_melt",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "The selected core action is one Paramita Papilio Pyro charged hit. Its pre-multiplier is auto[7] × [Attack + min(HP × skill[1], base Attack × skill[6])]: auto[7] is 1.3596 at Normal Attack Level 1 and 2.42565 at Level 10; auto[6] is the sixth Normal Attack, not the charged hit. At Skill Levels 1 and 10, skill[1] is 0.03841 and 0.06256; skill[6] is 4.0 at both levels. C3 cumulatively increases the effective Skill Level used by the conversion, while C5 increases the effective Burst Level. Mutually exclusive no-reaction, Hydro-aura Vaporize and Cryo-aura Melt alternatives reuse this exact hit; they do not form a sequence or rotation. At Ascension 4 or above, the existing conventional low-HP Sanguine Rouge state contributes 33% Pyro Damage Bonus exactly once without a current-HP input. At Ascension 1 or above, Flutter By automatically prepares the reviewed post-Paramita Papilio eight-second window only when Hu Tao is actually off field: other teammates, whether on or off field, gain 12% Crit Rate. Hu Tao herself never receives it, and an on-field or unknown source does not prepare it. C4 retains its default-off explicit Blood Blossom defeat snapshot, granting nearby teammates other than Hu Tao 12% Crit Rate for fifteen seconds. C6 retains its separate default-off post-trigger snapshot, granting only Hu Tao 100% Crit Rate for ten seconds; current low HP does not establish the trigger or cooldown history. Per user decision, Blood Blossom and its C2 damage/application are not added as metrics or combined with the charged hit or Burst. C1 stamina, C6 survival/resistance and other timing effects are not converted into single-hit damage. Spirit Soother's baseline hit and an uninfused normal hit remain separate lower-level actions.",
  label: huTaoDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: huTaoConstellationProjection.talentLevelConstellationBonuses
}
