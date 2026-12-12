import { projectCombatConstellations } from "../../../combat/constellations.js"
import { travelerConstellation as rank, travelerTalentConstellation as level } from "./source.js"

export const travelerGeoConstellations = [
  rank("geo", 1, [{ id: "traveler.geo.c1.field-critical-rate", status: "implemented",
    summary: "默认岩嶂已准备，仅本次真实前台获得10%暴击率；不推断后台或未知前台的取得历史。",
    evidence: ["2026-11-01用户确认：领域默认已准备，仅真实前台受益，不新增开关；抗打断不折算伤害。"],
    execution: { actionEffects: [{
      activation: "automatic", id: "traveler.geo.constellation.1.invincible_stonewall.foreground.crit_rate",
      label: "巍然的青岩 · C1 岩嶂内真实前台暴击率提高10%",
      source: { characterId: "Traveler", kind: "character", minimumSourceConstellation: 1, travelerElement: "geo" },
      requiresRecipientOnField: true, target: "critRate", value: { kind: "fixed", value: 0.1 }
    }] }
  }, { id: "traveler.geo.c1.interruption-resistance", status: "out_of_scope",
    summary: "岩嶂内角色的抗打断能力提高。", reason: "不把抗打断换成单次伤害或暴击收益。" }]),
  rank("geo", 2, [{ id: "traveler.geo.c2.destroyed-meteorite", status: "unimplemented",
    summary: "荒星被摧毁时额外造成一次等同星陨剑的岩伤。",
    reason: "2026-11-01用户确认暂不新增独立爆炸指标，明确未计入；不直接翻倍当前E。" }]),
  level("geo", 3, "burst"),
  rank("geo", 4, [{ id: "traveler.geo.c4.energy-restoration", status: "out_of_scope",
    summary: "Q震荡波每命中一名敌人恢复5能量，一次最多25。", reason: "直接回能不作为充能效率，也不把敌人数乘入单次伤害。" }]),
  level("geo", 5, "skill"),
  rank("geo", 6, [{ id: "traveler.geo.c6.construct-duration", status: "out_of_scope",
    summary: "Q岩嶂延长5秒、E荒星延长10秒。", reason: "当前只证明岩创造物可准备，不模拟存续时间或持续总伤。" }])
]

export const travelerGeoConstellationProjection = projectCombatConstellations(travelerGeoConstellations)
