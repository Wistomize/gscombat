import type { Element } from "@gscombat/calculator"
import type { CombatHealingSourceMultiplier, MoonsignLevel } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import type { GameDataRepository } from "@gscombat/game-data"
import { resolveBuildElement } from "../core/build-variant.js"
import { resolveTeamState } from "../scenario/team-state.js"
import { addFormula, applyConditions, constantTerm, modifierTerm } from "./formula.js"
import type { CombatMetricConditionEvaluation, CombatMetricFormulaNode } from "./types.js"

const elementLabels: Readonly<Record<Exclude<Element, "physical">, string>> = {
  pyro: "火", hydro: "水", electro: "雷", cryo: "冰", anemo: "风", geo: "岩", dendro: "草"
}
const moonsignRanks: Readonly<Record<MoonsignLevel, number>> = { none: 0, nascent_gleam: 1, ascendant_gleam: 2 }
const moonsignLabels: Readonly<Record<MoonsignLevel, string>> = { none: "无月兆", nascent_gleam: "初辉", ascendant_gleam: "满辉" }

/** Resolves source multipliers once per support evaluation, preserving party ordering and unlock evidence. */
export function resolveSourceHealingMultipliers(
  entries: readonly CombatHealingSourceMultiplier[],
  source: CharacterBuild,
  teammates: readonly CharacterBuild[],
  gameData: GameDataRepository
): readonly { readonly conditions: readonly CombatMetricConditionEvaluation[]; readonly formula: CombatMetricFormulaNode }[] {
  if (entries.length === 0) return []
  const elements = [source, ...teammates].map(build => resolveBuildElement(build, gameData))
  const moonsign = resolveTeamState(source, teammates, gameData).moonsign.level
  return entries.map(entry => {
    const requirement = entry.condition
    const rankedElements = requirement.priority.map((element, priority) => ({
      element, priority, count: elements.filter(partyElement => partyElement === element).length
    })).filter(candidate => candidate.count > 0).sort((a, b) => b.count - a.count || a.priority - b.priority)
      .map(({ element, count }) => ({ element, count }))
    const index = rankedElements.findIndex(candidate => candidate.element === requirement.element)
    const actualRank = index < 0 ? null : index + 1
    const rankingLabel = rankedElements.map(candidate => `${elementLabels[candidate.element]}${candidate.count}人`).join("→") || "无符合元素"
    const conditions: CombatMetricConditionEvaluation[] = [{ kind: "party_element_rank",
      label: `队伍人数排序：${rankingLabel}；${elementLabels[requirement.element]}元素须为第${requirement.rank}名`,
      element: requirement.element, requiredRank: requirement.rank, actualRank, rankedElements,
      satisfied: actualRank === requirement.rank }]
    if (entry.minimumSourceAscension !== undefined) conditions.push({ kind: "source_ascension",
      label: `${entry.label} · 需要突破${entry.minimumSourceAscension}`,
      actualAscension: source.ascension, minimumAscension: entry.minimumSourceAscension,
      satisfied: source.ascension >= entry.minimumSourceAscension })
    if (entry.minimumSourceConstellation !== undefined) conditions.push({ kind: "source_constellation",
      label: `${entry.label} · 需要C${entry.minimumSourceConstellation}`,
      actualConstellation: source.constellation, minimumConstellation: entry.minimumSourceConstellation,
      satisfied: source.constellation >= entry.minimumSourceConstellation })
    if (entry.minimumMoonsignLevel !== undefined) conditions.push({ kind: "moonsign_level",
      label: `${entry.label} · 需要${moonsignLabels[entry.minimumMoonsignLevel]}（当前${moonsignLabels[moonsign]}）`,
      actualLevel: moonsign, minimumLevel: entry.minimumMoonsignLevel,
      satisfied: moonsignRanks[moonsign] >= moonsignRanks[entry.minimumMoonsignLevel] })
    return { conditions, formula: addFormula(entry.label, [constantTerm("基础倍率", 1),
      applyConditions(modifierTerm("source_modifier", "独立治疗倍率增量（不进入治疗加成池）", entry.value - 1), conditions)]) }
  })
}
