export const linneaSkillActionIds = {
  enhancedHammer: "linnea.skill.lumi.enhanced_hammer.lunar_crystallize",
  millionTonHammer: "linnea.skill.lumi.million_ton_hammer.lunar_crystallize"
} as const

export const linneaConstellation4DefenseEffectIds = {
  onField: "linnea.constellation.4.lunar_cage_chord.active_linnea.defense_percent",
  self: "linnea.constellation.4.lunar_cage_chord.linnea.defense_percent"
} as const

export const linneaConstellation4DefenseSnapshotEffectIds = Object.values(linneaConstellation4DefenseEffectIds)
