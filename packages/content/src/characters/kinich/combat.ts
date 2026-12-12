import { kinichConstellations, kinichConstellationProjection } from "./constellations.js"
import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { kinichDefinition } from "./definition.js"

export const kinichCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "kinich.kit.nightsoul-state", label: "本人夜魂加持状态", kind: "nightsoul_state", recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("kinich", 3),
    ...declareWeaponHitCapabilities(kinichDefinition),
    declareHitCapability("kinich.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["dendro"]),
    { ...declareHitCapability("kinich.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["dendro"], true, "on_field"), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      characterId: "Kinich",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "scalespiker-cannon-damage",
          id: "scalespiker-cannon",
          snapshotChecks: [
            { expectedCoefficient: 6.8744, talentLevel: 1 },
            { expectedCoefficient: 12.37392, talentLevel: 10 }
          ]
        }
      ],
      element: kinichDefinition.element,
      evaluator: "declared_direct",
      id: "kinich.skill.scalespiker_cannon.single_hit",
      fieldPresence: "on_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "scalespiker-cannon-damage",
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
      characterId: "Kinich",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.98986, talentLevel: 1 },
            { expectedCoefficient: 1.9567, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "kinich.normal.auto.first_hit",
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
      characterId: "Kinich",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "hail-to-the-almighty-dragonlord-initial-aoe-damage",
          id: "hail-to-the-almighty-dragonlord-initial-aoe",
          snapshotChecks: [
            { expectedCoefficient: 1.34, talentLevel: 1 },
            { expectedCoefficient: 2.412, talentLevel: 10 }
          ]
        }
      ],
      element: kinichDefinition.element,
      evaluator: "declared_direct",
      id: "kinich.burst.hail_to_the_almighty_dragonlord.initial_aoe",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "hail-to-the-almighty-dragonlord-initial-aoe-damage",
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
      characterId: "Kinich",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "hail-to-the-almighty-dragonlord-dragonlord-breath-damage",
          id: "dragonlord-breath",
          snapshotChecks: [
            { expectedCoefficient: 1.20736, talentLevel: 1 },
            { expectedCoefficient: 2.173248, talentLevel: 10 }
          ]
        }
      ],
      element: kinichDefinition.element,
      evaluator: "declared_direct",
      id: "kinich.burst.hail_to_the_almighty_dragonlord.dragonlord_breath.single_tick",
      fieldPresence: "off_field",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "hail-to-the-almighty-dragonlord-dragonlord-breath-damage",
          parameterIndex: 1,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    }
  ],
  actionEffects: [
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 1, windowSeconds: 15 },
      exclusivity: { group: "kinich-hunters-experience-stacks", variant: "1-stack" },
      id: "kinich.passive.flame_spirit_pact.hunters_experience.one_stack.attack_additive_damage",
      label: "固有天赋 · 焰灵的契约（猎人心得1层，迴猎贯鳞炮攻击力倍率加算320%）",
      source: { characterId: "Kinich", kind: "character", minimumSourceAscension: 4 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["kinich.skill.scalespiker_cannon.single_hit"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 3.2 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "attack"
      }
    },
    {
      activation: "maximum_reachable",
      condition: { kind: "team_nightsoul_burst", minimumTriggers: 2, windowSeconds: 15 },
      exclusivity: { group: "kinich-hunters-experience-stacks", variant: "2-stack" },
      id: "kinich.passive.flame_spirit_pact.hunters_experience.two_stacks.attack_additive_damage",
      label: "固有天赋 · 焰灵的契约（猎人心得2层，迴猎贯鳞炮攻击力倍率加算640%）",
      source: { characterId: "Kinich", kind: "character", minimumSourceAscension: 4 },
      target: "matchedActionAdditiveDamageTerm",
      targetFilter: {
        actionIds: ["kinich.skill.scalespiker_cannon.single_hit"],
        recipientSourceRelation: "source"
      },
      value: {
        coefficient: { kind: "fixed", value: 6.4 },
        kind: "matched_action_additive_damage_term",
        scalingStat: "attack"
      }
    },
    ...kinichConstellationProjection.actionEffects
  ],
  constellations: kinichConstellations,
  characterId: "Kinich",
  metrics: [
    {
      actionId: "kinich.skill.scalespiker_cannon.single_hit",
      characterId: "Kinich",
      id: "kinich.skill.scalespiker_cannon.single_hit",
      kind: "damage",
      label: "悬猎·游骋高狩 / 本轮首发迴猎贯鳞炮（C6含一次弹跳，无反应）",
      sourceActionId: "kinich.skill.scalespiker_cannon.single_hit",
      status: "verified",
      target: "enemy"
    },
    {
      actionId: "kinich.burst.hail_to_the_almighty_dragonlord.dragonlord_breath.single_tick",
      characterId: "Kinich",
      id: "kinich.burst.hail_to_the_almighty_dragonlord.dragonlord_breath.single_tick",
      kind: "damage",
      label: "向伟大圣龙致意 / 龙息单次命中（后台，无反应）",
      sourceActionId: "kinich.burst.hail_to_the_almighty_dragonlord.dragonlord_breath.single_tick",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "本轮首发贯鳞炮为本人前台战技伤害，龙息为后台单跳爆发伤害。A4按队伍可达夜魂迸发准备一或两层猎人心得，每层加入320%最终攻击的同段基础项；C1炮击暴伤100%，C2首炮普通增伤100%并默认此前环绕射击已命中、敌人草抗降低30%。减抗窗口退场保留，全队前后台可用；C4爆发增伤70%。C6在本次炮击后合计一次700%攻击弹跳，继承适用C1/C2/A4，分别计算每段而非按最终伤害比例相乘。C3/C5累计提高E/Q等级；不将回能、移速、范围或射击频率转成单次伤害，不模拟循环。",
  label: kinichDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: kinichConstellationProjection.talentLevelConstellationBonuses
}
