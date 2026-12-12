import { writeFileSync } from "node:fs"
import { parseArgs } from "node:util"
import { GameDataRepository, DEFAULT_GAME_DATA_PATH } from "@gscombat/game-data"
import { createConstellationCoverageReport } from "../dist/audit/constellations.js"

const { values } = parseArgs({ options: { json: { type: "boolean" }, output: { type: "string" } }, allowPositionals: false })
const gameData = new GameDataRepository(DEFAULT_GAME_DATA_PATH)
try {
  const report = createConstellationCoverageReport(gameData)
  const groups = Map.groupBy(report.entries, (entry) => `${entry.characterId}${entry.travelerElement ? `.${entry.travelerElement}` : ""}`)
  const labels = { unreviewed: "待审阅", incomplete: "待补齐", accounted_for: "条款已交代", unavailable: "不可解锁" }
  const lines = ["# 命座机制覆盖盘账（生成文件）", "",
    "由自有固定 SQLite 与 Content 声明生成，不以原文数量或现有效果数量代替完整实现。", "",
    "重新生成：先构建 game-data/content/analyzer，再运行 `pnpm --filter @gscombat/analyzer audit:constellations --output <本文件路径>`。", "",
    `普通原文：${report.sourceCount} 条；升级原文：${report.supplementCount} 条；角色/元素形态：${report.characterFormCount}；结构问题：${report.issues.length}。`, "",
    `六阶状态：${Object.entries(report.statusCounts).map(([status, count]) => `${labels[status]} ${count}`).join("；")}。`, "",
    "“条款已交代”包括明确范围外的条款，不代表所有游戏机制均参与当前指标。待审阅不等于没有任何已执行效果。", "",
    "| 角色/元素形态 | C1 | C2 | C3 | C4 | C5 | C6 |", "|---|---|---|---|---|---|---|"]
  for (const [form, entries] of groups) lines.push(`| ${form} | ${entries.map((entry) => labels[entry.status]).join(" | ")} |`)
  lines.push("", "## 已拆条款中的待处理项", "")
  for (const entry of report.entries) for (const clause of entry.clauses) {
    if (clause.status === "unimplemented" || clause.status === "unreviewed") {
      lines.push(`- **${entry.id} / ${clause.id}**：${clause.summary}。${clause.reason}`)
    }
  }
  lines.push("", "## 结构问题", "", ...(report.issues.length ? report.issues.map((issue) =>
    `- ${issue.characterId} [${issue.code}] ${issue.message}`) : ["无。此结论不代表原文已全部审阅。"]), "")
  const rendered = values.json ? `${JSON.stringify(report, null, 2)}\n` : lines.join("\n")
  if (values.output) writeFileSync(values.output, rendered)
  else process.stdout.write(rendered)
  if (report.issues.length > 0) process.exitCode = 1
} finally {
  gameData.close()
}
