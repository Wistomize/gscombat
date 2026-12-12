export const varkaPhecElements = ["cryo", "electro", "hydro", "pyro"] as const
export const varkaPhecPriority = ["pyro", "hydro", "electro", "cryo"] as const
export type VarkaPhecElement = (typeof varkaPhecElements)[number]
export const varkaElementLabels: Readonly<Record<VarkaPhecElement | "anemo", string>> = {
  anemo: "风元素", cryo: "冰元素", electro: "雷元素", hydro: "水元素", pyro: "火元素"
}
export const varkaC1OriginalDamagePercentParameterId = "c1-lyrical-libation-original-damage-percent"
export const varkaA1PartyStateParameterId = "derived-phec-party-state"
export const varkaC4AnemoDamageBonusEffectId = "varka.constellation.4.song_of_freedom.prepared.anemo_damage_bonus"
export const varkaC4DamageBonusEffectIds: Readonly<Record<VarkaPhecElement, string>> = {
  cryo: "varka.constellation.4.song_of_freedom.cryo_swirl.anemo_and_cryo_damage_bonus",
  electro: "varka.constellation.4.song_of_freedom.electro_swirl.anemo_and_electro_damage_bonus",
  hydro: "varka.constellation.4.song_of_freedom.hydro_swirl.anemo_and_hydro_damage_bonus",
  pyro: "varka.constellation.4.song_of_freedom.swirl_triggered.anemo_damage_bonus"
}
export const varkaSpecialActionIds = {
  azureDevour: {
    anemo: "varka.skill.azure_devour.anemo_damage",
    cryo: "varka.skill.azure_devour.corresponding_cryo_damage",
    electro: "varka.skill.azure_devour.corresponding_electro_damage",
    hydro: "varka.skill.azure_devour.corresponding_hydro_damage",
    pyro: "varka.skill.azure_devour.corresponding_pyro_damage"
  },
  fourWindsAscension: {
    anemo: "varka.skill.four_winds_ascension.anemo_damage",
    cryo: "varka.skill.four_winds_ascension.corresponding_cryo_damage",
    electro: "varka.skill.four_winds_ascension.corresponding_electro_damage",
    hydro: "varka.skill.four_winds_ascension.corresponding_hydro_damage",
    pyro: "varka.skill.four_winds_ascension.corresponding_pyro_damage"
  }
} as const
export const varkaSpecialActionIdList = [
  ...Object.values(varkaSpecialActionIds.fourWindsAscension),
  ...Object.values(varkaSpecialActionIds.azureDevour)
]
