import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"

import { xianglingDefinition } from "./definition.js"
import { xianglingConstellations, xianglingConstellationProjection } from "./constellations.js"

export const xianglingCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "xiangling.kit.particle-generation", label: "已核验的自身产球准备", kind: "particle_generation", recipient: "party", sourceFieldPresence: "any", sustained: false },
    declareSkillCastCapability("xiangling", 1),
    ...declareWeaponHitCapabilities(xianglingDefinition),
    declareHitCapability("xiangling.kit.skill_burst_hits", "战技/爆发直接命中准备", ["skill","burst"], ["pyro"]),
    { ...declareHitCapability("xiangling.kit.sustained_skill_hits", "可持续造成战技命中", ["skill"], ["pyro"], true), skillHitOpportunities: { withinSeconds: 7, count: 2, minimumSeparationSeconds: 0.3 } },
  ],
  actions: [
    {
      amplifyingReaction: { bonus: 0, kind: "vaporize_reverse" },
      characterId: "Xiangling",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "pyronado-tick-multiplier",
          id: "pyronado-tick",
          snapshotChecks: [
            { expectedCoefficient: 1.12, talentLevel: 1 },
            { expectedCoefficient: 2.016, talentLevel: 10 }
          ]
        }
      ],
      deterministicSnapshotCapabilities: ["after_primary_burst"],
      element: xianglingDefinition.element,
      evaluator: "declared_direct",
      id: "xiangling.burst.pyronado.reverse_vaporize",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "burst",
          id: "pyronado-tick-multiplier",
          parameterIndex: 3,
          source: "talent",
          talentSlot: "burst"
        }
      ],
      scalingStat: "attack",
      status: "verified",
      talentSlot: "burst"
    },
    {
      characterId: "Xiangling",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "guoba-flame-breath-damage",
          id: "guoba-single-flame-breath",
          snapshotChecks: [
            { expectedCoefficient: 1.1128, talentLevel: 1 },
            { expectedCoefficient: 2.00304, talentLevel: 10 }
          ]
        }
      ],
      element: xianglingDefinition.element,
      evaluator: "declared_direct",
      id: "xiangling.skill.guoba.single_flame_breath",
      statCaptureFieldPresence: "on_field",
      snapshotStats: ["attack", "elementalDamageBonus"],
      fieldPresence: "any",
      kind: "damage",
      parameterReferences: [
        {
          groupId: "skill",
          id: "guoba-flame-breath-damage",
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
      characterId: "Xiangling",
      damageKind: "direct",
      damageParts: [
        {
          coefficientParameterId: "normal-attack-first-hit-damage",
          id: "normal-attack-first-hit",
          snapshotChecks: [
            { expectedCoefficient: 0.42054, talentLevel: 1 },
            { expectedCoefficient: 0.8313, talentLevel: 10 }
          ]
        }
      ],
      element: "physical",
      evaluator: "declared_direct",
      id: "xiangling.normal.auto.first_hit",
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
    }
  ],
  actionEffects: [
    {
      activation: "active",
      id: "xiangling.guoba.chili.attack",
      label: "绝云朝天椒（已拾取）",
      selectionMode: "optional",
      lifecycle: {
        kind: "conditional", preparation: "selected", retention: "retain_on_exit",
        trigger: { event: "none", sourceFieldPresence: "any" },
        applicability: { recipientFieldPresence: "on_field" },
        explanation: "用户选择表示本次真实前台在取值前已拾取辣椒，仅该角色获得10%攻击；未知前台不授予，不追溯后台香菱旧旋火轮快照，不模拟历史拾取者。"
      },
      source: { characterId: "Xiangling", kind: "character", minimumSourceAscension: 4 },
      target: "attackPercent",
      value: { kind: "fixed", value: 0.1 }
    },
    ...xianglingConstellationProjection.actionEffects
  ],
  characterId: "Xiangling",
  constellations: xianglingConstellations,
  metrics: [
    {
      actionId: "xiangling.burst.pyronado.reverse_vaporize",
      characterId: "Xiangling",
      id: "xiangling.burst.pyronado.reverse_vaporize",
      kind: "damage",
      label: "旋火轮 / 单次命中 · 水底蒸发",
      sourceActionId: "xiangling.burst.pyronado.reverse_vaporize",
      status: "verified",
      target: "enemy"
    }
  ],
  detail:
    "One Pyronado hit is verified with an explicit Hydro-aura Vaporize assumption, maintained equipment effects, and source-mapped C3/C5 talent levels. One Guoba flame breath is separately verified as a direct Pyro first hit, and one uninfused normal first hit is separately verified as baseline Physical damage. C1 assumes a prior Guoba hit has prepared the six-second enemy Pyro resistance reduction; Guoba's own first hit does not receive its newly applied reduction. C6 assumes the burst window is prepared for on- and off-field party recipients; Guoba uses the reviewed Q-before-E snapshot, while Pyronado and its derived no-reaction variant exclude Xiangling's own C6. A4 chili pickup is default-off and ascension-four-gated: only the known actual foreground is prepared as its recipient before stat capture, never an off-field snapshot owner or an inferred historical picker. C2's separate Implode damage is omitted by explicit user decision, without merging it into an existing action. Recurrence, duration, exact rotation timing and broader reaction sequencing are not simulated.",
  label: xianglingDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: xianglingConstellationProjection.talentLevelConstellationBonuses
}
