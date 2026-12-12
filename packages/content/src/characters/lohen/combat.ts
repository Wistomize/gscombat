import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage, CombatActionEffect } from "../../combat/types.js"

import { lohenDefinition } from "./definition.js"
import { lohenConstellations, lohenConstellationProjection } from "./constellations.js"
import { lohenActions, lohenBladeActionId, lohenBurstActionId, lohenSkillActionId } from "./actions.js"
import { lohenCryoTeammatePreparation } from "./preparation.js"

export const lohenCombatCoverage: CharacterCombatCoverage = {
  constellations: lohenConstellations,
  capabilities: [
    declareSkillCastCapability("lohen", 18),
    ...declareWeaponHitCapabilities(lohenDefinition),
    declareHitCapability("lohen.kit.skill_burst_hits", "已维护战技/爆发命中机制", ["skill", "burst"], ["cryo"], false, "on_field"),
    declareHitCapability("lohen.kit.masterful_attacks", "奇谋中的冰元素普/重/下落命中", ["normal", "charged", "plunge"],
      ["cryo"], true, "on_field"),
  ],
  actions: lohenActions,
  characterId: "Lohen",
  teamTalentLevelBonuses: [{ id: "lohen.passive.high_spirits.skill_level", label: "兴尽且去来 · 乘兴期间本人战技等级＋1",
    source: { characterId: "Lohen" }, talentSlot: "skill", value: 1, recipientSourceRelation: "source" }],
  actionEffects: [
    ...([false, true] as const).map((other): CombatActionEffect => ({
      id: `lohen.passive.a_masterly_jest.${other ? "reacting_teammate" : "self"}.attack`,
      label: `戏言的杰作 · 合格队友冰反应后${other ? "该队友" : "洛恩"}攻击力提高15%`,
      activation: "automatic" as const, source: { kind: "character" as const, characterId: "Lohen", minimumSourceAscension: 4 },
      lifecycle: lohenCryoTeammatePreparation(other ? "recipient" : "party"),
      target: "attackPercent" as const, targetFilter: { recipientSourceRelation: other ? "not_source" as const : "source" as const },
      value: { kind: "talent_parameter" as const, parameter: { id: other ? "reacting-teammate-attack" : "self-attack",
        groupId: "passive2", parameterIndex: other ? 0 : 1, source: "talent" as const, talentSlot: "passive" as const } }
    })),
    {
      activation: "maximum_reachable",
      condition: { kind: "hexerei_secret_rite" },
      id: "lohen.locked_passive.unhealing_thorn.high_will_to_win.normal_charged_damage_bonus",
      label: "魔女的前夜礼·不愈之刺 · 争胜不低于50%后普通攻击与重击伤害提升",
      source: { characterId: "Lohen", kind: "character" },
      target: "damageBonus",
      targetFilter: { attackKinds: ["normal", "charged"], recipientSourceRelation: "source" },
      value: { kind: "fixed", value: 0.4 }
    },
    ...lohenConstellationProjection.actionEffects
  ],
  metrics: [
    {
      actionId: lohenSkillActionId,
      characterId: "Lohen",
      id: lohenSkillActionId,
      kind: "damage",
      label: "镂骨彻心 / 四段合计（无反应）",
      sourceActionId: lohenSkillActionId,
      status: "verified",
      target: "enemy"
    },
    {
      actionId: lohenBurstActionId, sourceActionId: lohenBurstActionId, id: lohenBurstActionId, characterId: "Lohen",
      kind: "damage", label: "裁罚遂成 / 奇谋状态下六段合计（无反应）", status: "verified", target: "enemy"
    },
    {
      actionId: lohenBladeActionId, sourceActionId: lohenBladeActionId, id: lohenBladeActionId, characterId: "Lohen",
      kind: "damage", label: "破邪之刃 / 独立冰伤单次命中", status: "verified", target: "enemy", minimumSourceConstellation: 2
    }
  ],
  detail:
    "默认本人前台、奇谋已准备。镂骨彻心四段与裁罚遂成六段分别合计；争胜C0默认100、C1起300，可手动降低，C4的Q自动满300。C6免消耗不取消倍率，175%暴伤只用于两项本体、不用于独立C2。兴尽且去来默认已准备，本人E＋1与C3累计、不改保存等级。C2独立500%攻击冰伤不属于E/Q，其他队友200精通默认先前触发且8秒窗口仍在。A4只给实际能触发冰相关反应的其他队友本人及洛恩15%攻击，增益退场保留。资源积攒、回能、持续时间及循环不折算伤害；C6欢悦与额外施放机会对装备叠层的影响尚未计入。历史单段ID兼容为新的四段指标。",
  label: lohenDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: lohenConstellationProjection.talentLevelConstellationBonuses
}
