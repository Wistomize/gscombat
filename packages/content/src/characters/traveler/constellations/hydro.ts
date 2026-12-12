import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

export const travelerHydroConstellations = [
  rank("hydro", 1, [{ id: "traveler.hydro.c1.drop-energy", status: "out_of_scope",
    summary: "解锁A1后拾取源水之滴恢复2能量。", reason: "直接回能不转为充能效率，不提高点按E单次伤害。" }]),
  rank("hydro", 2, [{ id: "traveler.hydro.c2.bubble-duration", status: "out_of_scope",
    summary: "浮水泡沫移速降低30%，持续延长3秒。", reason: "不模拟路径、多次命中或持续总伤。" }]),
  level("hydro", 3, "skill"),
  rank("hydro", 4, [{ id: "traveler.hydro.c4.casting-shield", status: "unimplemented",
    summary: "E施放期间自身护盾为10%生命上限，对水伤250%吸收；露滴命中每2秒可补满或重建。",
    reason: "2026-11-01用户确认暂不新增此临时自身盾指标，明确未计入；不能把它当可换人保留的队伍盾，也不累加刷新盾量。" }]),
  level("hydro", 5, "burst"),
  rank("hydro", 6, [{ id: "traveler.hydro.c6.drop-healing", status: "unimplemented",
    summary: "拾取源水之滴还治疗附近生命百分比最低的队员，其自身生命上限的6%。",
    reason: "2026-11-01用户确认暂不新增独立治疗指标，明确未计入；受治疗角色生命不能替换为旅行者自身生命，最低生命受益者也不能猜测。" }])
]
