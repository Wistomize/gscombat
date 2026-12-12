import { declareHitCapability, declareSkillCastCapability, declareWeaponHitCapabilities } from "../../combat/capabilities.js"
import type { CharacterCombatCoverage } from "../../combat/types.js"
import { skirkActions } from "./actions.js"
import { skirkConstellationProjection, skirkConstellations } from "./constellations.js"
import { skirkDefinition } from "./definition.js"
import { skirkBurstActionId, skirkC1CrystalBladeActionId, skirkC6RetaliationActionId, skirkNormalActionId } from "./preparation.js"

export const skirkCombatCoverage: CharacterCombatCoverage = {
  capabilities: [
    { id: "skirk.kit.normal-infusion", label: "七相一闪冰元素普攻重击", kind: "normal_attack_infusion", elements: ["cryo"], recipient: "self", sourceFieldPresence: "on_field", sustained: true },
    declareSkillCastCapability("skirk", 14),
    ...declareWeaponHitCapabilities(skirkDefinition),
    declareHitCapability("skirk.kit.skill_burst_hits", "战技/爆发直接命中准备", ["burst"], ["cryo"])
  ],
  actions: skirkActions,
  actionEffects: skirkConstellationProjection.actionEffects,
  characterId: "Skirk",
  constellations: skirkConstellations,
  metrics: [
    { actionId: skirkC1CrystalBladeActionId, characterId: "Skirk", id: skirkC1CrystalBladeActionId, kind: "damage",
      minimumSourceConstellation: 1, label: "湮远 / C1 汲取一枚虚境裂隙的晶刃伤害",
      sourceActionId: skirkC1CrystalBladeActionId, status: "verified", target: "enemy" },
    { actionId: skirkBurstActionId, characterId: "Skirk", id: skirkBurstActionId, kind: "damage",
      label: "极恶技·灭 / 斩击单段（C6追加已准备的三段协同攻击）",
      sourceActionId: skirkBurstActionId, status: "verified", target: "enemy" },
    { actionId: skirkC6RetaliationActionId, characterId: "Skirk", id: skirkC6RetaliationActionId, kind: "damage",
      minimumSourceConstellation: 6, label: "至源 / C6 七相一闪受伤反击三段总伤害",
      sourceActionId: skirkC6RetaliationActionId, status: "verified", target: "enemy" },
    { actionId: skirkNormalActionId, characterId: "Skirk", id: skirkNormalActionId, kind: "damage",
      label: "七相一闪 / 第五段普攻（无反应；C6追加已准备的三段协同攻击）",
      sourceActionId: skirkNormalActionId, status: "verified", target: "enemy" }
  ],
  detail: "万流归寂与C4按其他原生水/冰且具有对应元素攻击能力的队友人数准备0至3层，未突破四不生效。"
    + "理外之理仅在突破一且队伍可触发列举的冰反应时默认汲取三枚裂隙。普通Q单斩将蛇之狡谋加值加入自身攻击倍率后再乘A4；"
    + "有裂隙时C0/C1计12点、C2起计22点，无裂隙时C2起仅计5点、低命未达到50点不产生普通Q伤害。"
    + "七相一闪N5、C1晶刃和C6受伤反击默认本人前台、已施放极恶技·尽，C2提供70%攻击；只有普攻及普攻协同吃凋尽增伤。"
    + "C6协同为独立事件，使用固定180%/750%攻击倍率和适用A4，不继承普通Q资源加值。诸武相授在纯水冰且两元素均存在时为全队E加一级。"
    + "不模拟切人历史、资源消耗循环、持续时间或整轮伤害。",
  label: skirkDefinition.name,
  status: "draft",
  talentLevelConstellationBonuses: skirkConstellationProjection.talentLevelConstellationBonuses,
  teamTalentLevelBonuses: [{
    id: "skirk.passive.mutual_weapons_mentorship.skill_level", label: "诸武相授 · 全队元素战技等级提高1级",
    source: { characterId: "Skirk" }, talentSlot: "skill", value: 1,
    condition: { kind: "team_element_subset", elements: ["hydro", "cryo"], requiredElements: ["hydro", "cryo"] }
  }]
}
