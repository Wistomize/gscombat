import { prepareWeaponEffect } from "../../combat/weapon-preparation.js"

export const vesnaRadianceRequirement = {
  kind: "reaction_trigger", reactionFamily: "stellar_swirl", provider: "party", recipient: "source"
} as const

export const vesnaFullDisciplineBonus = 0.6

/** Shared by A4 and its C4 extension; neither declaration owns a separate Radiance test. */
export const vesnaRadiance = prepareWeaponEffect(vesnaRadianceRequirement,
  "队伍实际可触发星扩散，默认此前已触发且仍在8秒辉映窗口；直伤不能替代反应触发")
