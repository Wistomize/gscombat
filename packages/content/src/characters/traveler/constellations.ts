import { projectCombatConstellations } from "../../combat/constellations.js"
import { travelerAnemoConstellations } from "./constellations/anemo.js"
import { travelerGeoConstellations } from "./constellations/geo.js"
import { travelerElectroConstellations } from "./constellations/electro.js"
import { travelerDendroConstellations } from "./constellations/dendro.js"
import { travelerHydroConstellations } from "./constellations/hydro.js"
import { travelerPyroConstellations } from "./constellations/pyro.js"
import { travelerCryoConstellations } from "./constellations/cryo.js"

/** Each mutually exclusive element owns six ranks; aggregation introduces no extra execution semantics. */
export const travelerConstellations = [
  ...travelerAnemoConstellations, ...travelerGeoConstellations, ...travelerElectroConstellations,
  ...travelerDendroConstellations, ...travelerHydroConstellations, ...travelerPyroConstellations,
  ...travelerCryoConstellations
]

export const travelerConstellationProjection = projectCombatConstellations(travelerConstellations)
