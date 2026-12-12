import type { CharacterBuild, ConstellationWarnings } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { getCharacterConstellationCoverage } from "./constellations.js"

/** Projects only the current build's unlocked gaps, using the same inventory as the on-demand details. */
export function getCurrentCharacterConstellationWarnings(
  gameData: GameDataRepository,
  build: CharacterBuild
): ConstellationWarnings {
  const warnings: ConstellationWarnings = {
    buildId: build.buildId, characterId: build.characterId, constellation: build.constellation,
    ...(build.variant ? { travelerElement: build.variant.element } : {}), clauses: []
  }
  if (build.constellation === 0) return warnings
  const coverage = getCharacterConstellationCoverage(gameData, build.characterId, build.variant?.element)
  if (!coverage) {
    for (let rank = 1; rank <= build.constellation; rank++) warnings.clauses.push({
      id: `${build.characterId}.${build.variant?.element ?? "base"}.constellation.${rank}.missing-coverage`,
      rank, status: "unreviewed", summary: "该阶命座尚未登记完整计算覆盖。"
    })
    return warnings
  }
  for (const entry of coverage.entries) {
    if (entry.rank > build.constellation || entry.source?.unlockable === false) continue
    for (const clause of entry.clauses) {
      if (clause.status !== "unimplemented" && clause.status !== "unreviewed") continue
      warnings.clauses.push({ id: clause.id, rank: entry.rank, status: clause.status, summary: clause.summary,
        ...(clause.reason ? { reason: clause.reason } : {}) })
    }
    for (const section of entry.unreviewedSections) warnings.clauses.push({
      id: `${entry.id}.${section}.unreviewed`, rank: entry.rank, status: "unreviewed",
      summary: `${section === "base" ? "普通" : "升级"}命座条款尚未完整审阅。`
    })
    if (!entry.source) warnings.clauses.push({ id: `${entry.id}.missing-source`, rank: entry.rank, status: "unreviewed",
      summary: "当前固定数据缺少该阶命座原文，不能确认完整覆盖。" })
  }
  return warnings
}
