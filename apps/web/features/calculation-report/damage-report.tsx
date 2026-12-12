import { WeaponComparisonRow } from "./weapon-comparison-row"
import { ArtifactComparisonReport, ComparisonLoading } from "./artifact-comparison-report"
import type { EquipmentComparisonState } from "../calculation-workspace/use-equipment-comparisons"
import type { AnalysisResponse, CatalogResponse, CharacterBuild } from "@gscombat/contracts"
import type { WeaponRequestState } from "../calculation-workspace/use-incremental-analysis"

import { ArtifactIcon } from "../../components/ui/visual-icons"
import { artifactSlotLabels as slotLabels, artifactStatLabels as statLabels } from "../../lib/formatting/artifacts"
import {
  formatDamage,
  formatMarginalPercent,
  formatNumber,
  formatPercent
} from "../../lib/formatting/numbers"
import { toDisplayStatValue } from "../../lib/formatting/stats"
import { TraceFormula } from "./damage-trace-formula"
import { groupTraceEvents } from "./trace-groups"
import { getRotationEventElementSummary, getRotationTraceStage, RotationTraceFormula } from "./rotation-trace-formula"
import {
  actionEffectTargetLabels,
  formatAppliedActionEffect,
  formatAppliedScenarioBuff,
  formatScalingTerms,
  moonsignLabels,
  NeutralReactionFormula,
  resonanceLabels,
  traceStageMeta,
  type CatalogPrimaryAction,
  type DamageTraceEntry,
  type PipelineStage,
  type RotationTraceEntry
} from "./trace-shared"

function rotationTraceUsesMastery(entry: RotationTraceEntry): boolean {
  return (
    entry.kind === "amplifying_reaction" ||
    entry.kind === "additive_reaction" ||
    entry.kind === "transformative_reaction" ||
    entry.kind === "stellar_swirl_participant_aggregation" ||
    (entry.kind === "special_reaction" && entry.formula.kind === "special_reaction_damage_bonus")
  )
}

function rotationTraceUsesCrit(entry: RotationTraceEntry): boolean {
  return (
    entry.kind === "expected_crit" ||
    entry.kind === "stellar_swirl_participant_aggregation" ||
    (entry.kind === "special_reaction" && entry.formula.kind === "expected_crit")
  )
}

function damageTraceUsesMastery(entry: DamageTraceEntry): boolean {
  return (
    entry.formula.kind === "amplifying_reaction" ||
    entry.formula.kind === "additive_reaction" ||
    entry.formula.kind === "transformative_reaction" ||
    entry.formula.kind === "special_reaction_damage_bonus"
  )
}

/** Keeps the no-reaction mastery disclosure after base damage and before the crit/resistance stages. */
function insertNeutralReactionStep<T>(entries: readonly T[], stageOf: (entry: T) => PipelineStage): readonly (T | null)[] {
  const index = entries.findIndex((entry) => ["crit", "defense", "resistance", "hit_count"].includes(stageOf(entry)))
  const insertionIndex = index < 0 ? entries.length : index
  return [...entries.slice(0, insertionIndex), null, ...entries.slice(insertionIndex)]
}

function NeutralReactionTraceStep({
  label,
  stats,
  stepNumber
}: {
  readonly label: string
  readonly stats: AnalysisResponse["evaluation"]["stats"]
  readonly stepNumber: number
}) {
  return (
    <div aria-label={label} className="traceStep" data-stage="neutral_reaction">
      <div className="traceStage"><span>{String(stepNumber).padStart(2, "0")}</span><div><strong>{traceStageMeta.neutral_reaction.label}</strong><small>{traceStageMeta.neutral_reaction.hint}</small></div></div>
      <NeutralReactionFormula stats={stats} />
    </div>
  )
}

function ArtifactRawValueReport({ build, catalog }: { readonly build: CharacterBuild; readonly catalog: CatalogResponse }) {
  const artifactDescription =
    build.artifacts.length === 0
      ? "当前角色未装备圣遗物，不参与圣遗物属性或套装效果计算"
      : `当前 ${build.artifacts.length} 件圣遗物参与计算的主词条与副词条`

  return (
    <article className="wideReport rawArtifactReport">
      <div className="cardTitle">
        <span>ARTIFACT INPUT</span>
        <strong>圣遗物原始值输入</strong>
        <small>{artifactDescription}</small>
      </div>
      <div className="rawArtifactRows">
        {build.artifacts.length === 0 ? (
          <p className="emptyArtifactState">当前配置没有已装备的圣遗物。</p>
        ) : (
          build.artifacts.map((artifact) => (
            <div key={artifact.id}>
              <ArtifactIcon label={catalog.artifactSets.find((set) => set.setId === artifact.setId)?.label ?? artifact.setId} setId={artifact.setId} slot={artifact.slot} />
              <span className="rawArtifactIdentity"><strong>{slotLabels[artifact.slot]}</strong><small>{catalog.artifactSets.find((set) => set.setId === artifact.setId)?.label ?? artifact.setId}</small></span>
              <span>{statLabels[artifact.mainStat.stat]} {toDisplayStatValue(artifact.mainStat.stat, artifact.mainStat.value).toFixed(1)}</span>
              <small>{artifact.substats.map((substat) => `${statLabels[substat.stat]} ${toDisplayStatValue(substat.stat, substat.value).toFixed(1)}`).join(" · ") || "无副词条"}</small>
            </div>
          ))
        )}
      </div>
    </article>
  )
}

export function OrderedDamageReport({
  equipment,
  analysis,
  weaponStates = {},
  build,
  catalog,
  onWeaponRefinementChange,
  targetAction
}: {
  readonly analysis: AnalysisResponse
  readonly equipment?: EquipmentComparisonState | undefined
  readonly weaponStates?: Readonly<Record<string, WeaponRequestState>> | undefined
  readonly build: CharacterBuild
  readonly catalog: CatalogResponse
  readonly onWeaponRefinementChange: (weaponId: string, refinement: number, choices?: Record<string, string>) => void
  readonly targetAction: CatalogPrimaryAction | undefined
}) {
  const rotationTraceEvents = analysis.evaluation.rotation.events.filter((event) => event.trace.length > 0)
  const usesRotationTrace = analysis.evaluation.formulaAuthority === "rotation_events" && rotationTraceEvents.length > 0
  const tracePresentation = targetAction?.tracePresentation
  const focusedTraceEvents = tracePresentation
    ? rotationTraceEvents.filter((event) => event.id.endsWith(`.${tracePresentation.focusEventId}`))
    : rotationTraceEvents
  const displayedRotationTraceEvents = groupTraceEvents(focusedTraceEvents.length > 0 ? focusedTraceEvents : rotationTraceEvents)
  const indexedRotationEntries = displayedRotationTraceEvents.flatMap(({ trace }, eventIndex) =>
    trace.map((entry, entryIndex) => ({ entry, entryIndex, eventIndex }))
  )
  const firstRotationMasteryEntry = indexedRotationEntries.find(({ entry }) => rotationTraceUsesMastery(entry))
  const firstRotationCritEntry = indexedRotationEntries.find(({ entry }) => rotationTraceUsesCrit(entry))
  const firstDamageMasteryEntryIndex = analysis.evaluation.result.trace.findIndex(damageTraceUsesMastery)
  const firstDamageCritEntryIndex = analysis.evaluation.result.trace.findIndex(
    (entry) => entry.formula.kind === "expected_crit"
  )
  const hasMasteryTrace = usesRotationTrace
    ? firstRotationMasteryEntry !== undefined
    : firstDamageMasteryEntryIndex >= 0
  const resolvedTraceLegendStages: readonly PipelineStage[] = usesRotationTrace
    ? [...new Set(displayedRotationTraceEvents.flatMap(({ trace }) => trace.map(getRotationTraceStage)))]
    : analysis.evaluation.result.trace.map((entry) => entry.stage)
  const traceLegendStages: readonly PipelineStage[] = hasMasteryTrace
    ? resolvedTraceLegendStages
    : insertNeutralReactionStep(resolvedTraceLegendStages, (stage) => stage).map((stage) => stage ?? "neutral_reaction")
  const indexedDamageEntries = analysis.evaluation.result.trace.map((entry, entryIndex) => ({ entry, entryIndex }))
  const displayedDamageEntries = hasMasteryTrace
    ? indexedDamageEntries
    : insertNeutralReactionStep(indexedDamageEntries, ({ entry }) => entry.stage)

  return (
    <div className="orderedReport">
      <article className="damageHero">
        <div className="metricLabel">指标期望结果</div>
        <div className="teamStateStrip" aria-label="队伍共鸣与月兆状态">
          {analysis.evaluation.teamState.activeResonanceIds.map((id) => <span key={id}>{resonanceLabels[id]}</span>)}
          {analysis.evaluation.teamState.hexereiSecretRite ? <span>魔导秘仪</span> : null}
          <span>{moonsignLabels[analysis.evaluation.teamState.moonsign.level]}</span>
        </div>
        <strong>{formatDamage(analysis.evaluation.rotation.dpr)}</strong>
        <span>{targetAction?.label ?? "目标技能"} · 当前配置 C{build.constellation} · 动作总暴击期望</span>
        <div className="damageSplit">
          <div><small>不暴击</small><b>{formatDamage(analysis.evaluation.rotation.events.reduce((total, event) => total + event.nonCritDamage, 0))}</b></div>
          <div><small>暴击</small><b>{formatDamage(analysis.evaluation.rotation.events.reduce((total, event) => total + event.critDamage, 0))}</b></div>
        </div>
      </article>

      <article className="resolvedStats">
        <div className="cardTitle"><span>RESOLVED</span><strong>结算面板</strong></div>
        <dl>
          <div><dt>基础攻击</dt><dd>{formatNumber(analysis.evaluation.stats.baseAttack)}</dd></div>
          <div><dt>最终攻击</dt><dd>{formatNumber(analysis.evaluation.stats.effectiveAttack)}</dd></div>
          <div><dt>攻击力%</dt><dd>{(analysis.evaluation.stats.attackPercent * 100).toFixed(1)}%</dd></div>
          <div><dt>固定攻击</dt><dd>{formatNumber(analysis.evaluation.stats.flatAttack)}</dd></div>
          <div><dt>暴击率</dt><dd>{(analysis.evaluation.stats.critRate * 100).toFixed(1)}%</dd></div>
          <div><dt>暴击伤害</dt><dd>{(analysis.evaluation.stats.critDamage * 100).toFixed(1)}%</dd></div>
          <div><dt>伤害加成</dt><dd>{(analysis.evaluation.stats.damageBonus * 100).toFixed(1)}%</dd></div>
          <div><dt>元素精通</dt><dd>{formatNumber(analysis.evaluation.stats.elementalMastery)}</dd></div>
          <div><dt>元素充能</dt><dd>{(analysis.evaluation.stats.energyRecharge * 100).toFixed(1)}%</dd></div>
          {analysis.evaluation.stats.resistanceReduction > 0 ? <div><dt>抗性降低</dt><dd>{formatPercent(analysis.evaluation.stats.resistanceReduction)}</dd></div> : null}
          <div><dt>倍率</dt><dd>{analysis.evaluation.stats.talentMultiplier === null ? formatScalingTerms(analysis.evaluation.stats.scalingTerms ?? []) : `${(analysis.evaluation.stats.talentMultiplier * 100).toFixed(1)}%`}</dd></div>
        </dl>
      </article>

      <article className="wideReport traceReport">
        <div className="cardTitle"><span>DAMAGE PIPELINE</span><strong>结算轨迹</strong><small>{tracePresentation ? `总结果：${tracePresentation.totalLabel}；轨迹展示：${tracePresentation.focusLabel}` : "从基础伤害到反应、抗性与命中段数"}</small></div>
        <div className="traceLegend" aria-label="伤害乘区颜色图例">
          {traceLegendStages.map((stage) => <span className={`traceLegendItem traceLegendItem--${stage}`} key={stage}><i aria-hidden="true" />{traceStageMeta[stage].label}</span>)}
        </div>
        <div className="traceSteps">
          {usesRotationTrace
            ? displayedRotationTraceEvents.map(({ event, trace, startHit, endHit, endTime }, eventIndex) => {
                const hitLabel = startHit === endHit ? `第 ${startHit} 段` : `第 ${startHit}–${endHit} 段`
                const timeLabel = event.time === endTime ? `${event.time.toFixed(2)}s` : `${event.time.toFixed(2)}–${endTime.toFixed(2)}s`
                const eventAnalysis = { ...analysis, evaluation: {
                  ...analysis.evaluation,
                  appliedEffects: analysis.evaluation.appliedEffects.filter(effect =>
                    (effect.target !== "baseDamageFlat" && effect.target !== "specialReactionFlatDamageAddition") ||
                    event.appliedEffectIds.includes(effect.id)),
                  ...(event.statContributions ? {
                    stats: { ...analysis.evaluation.stats, statContributions: event.statContributions }
                  } : {})
                } }
                const entries = trace.map((entry, entryIndex) => ({ entry, entryIndex }))
                const displayedEntries = !hasMasteryTrace && eventIndex === 0
                  ? insertNeutralReactionStep(entries, ({ entry }) => getRotationTraceStage(entry))
                  : entries
                return (
                <section className="traceEvent" key={event.id}>
                  <div className="traceEventTitle">
                    <strong>{tracePresentation && focusedTraceEvents.length ? tracePresentation.focusLabel : hitLabel}</strong>
                    <small>{getRotationEventElementSummary(event)} · {timeLabel}</small>
                  </div>
                  {displayedEntries.map((item, stepIndex) => {
                    if (item === null) return <NeutralReactionTraceStep key="neutral_reaction" label={`${event.id} 反应区结算公式`} stats={analysis.evaluation.stats} stepNumber={stepIndex + 1} />
                    const { entry, entryIndex: index } = item
                    const stage = getRotationTraceStage(entry)
                    const previousStage = getRotationTraceStage(trace[index - 1] ?? entry)
                    const showMasterySources =
                      firstRotationMasteryEntry?.eventIndex === eventIndex &&
                      firstRotationMasteryEntry.entryIndex === index
                    const showCritSources =
                      firstRotationCritEntry?.eventIndex === eventIndex && firstRotationCritEntry.entryIndex === index
                    const stepNumber = stepIndex + 1
                    return <div aria-label={`${event.id} ${traceStageMeta[stage].label}结算公式`} className="traceStep" data-stage={stage} key={`${event.id}-${index}-${entry.kind}`}><div className="traceStage"><span>{String(stepNumber).padStart(2, "0")}</span><div><strong>{traceStageMeta[stage].label}</strong><small>{traceStageMeta[stage].hint}</small></div></div><RotationTraceFormula analysis={eventAnalysis} entry={entry} previousStage={previousStage} showCritSources={showCritSources} showMasterySources={showMasterySources} targetAction={targetAction} /></div>
                  })}
                </section>
                )
              })
            : displayedDamageEntries.map((item, stepIndex) => {
                if (item === null) return <NeutralReactionTraceStep key="neutral_reaction" label="反应区结算公式" stats={analysis.evaluation.stats} stepNumber={stepIndex + 1} />
                const { entry, entryIndex: index } = item
                return <div aria-label={`${traceStageMeta[entry.stage].label}结算公式`} className="traceStep" data-stage={entry.stage} key={`${entry.stage}-${index}`}><div className="traceStage"><span>{String(stepIndex + 1).padStart(2, "0")}</span><div><strong>{traceStageMeta[entry.stage].label}</strong><small>{traceStageMeta[entry.stage].hint}</small></div></div><TraceFormula effects={analysis.evaluation.appliedEffects} entry={entry} previousStage={analysis.evaluation.result.trace[index - 1]?.stage ?? entry.stage} showCritSources={index === firstDamageCritEntryIndex} showMasterySources={index === firstDamageMasteryEntryIndex} stats={analysis.evaluation.stats} /></div>
              })}
        </div>
        <div className="buffStrip">
          {analysis.evaluation.appliedBuffs.map((buff) => <span key={`${buff.sourceId}-${buff.stat}`}>{buff.label} {formatAppliedScenarioBuff(buff)}</span>)}
          {analysis.evaluation.appliedEffects.map((effect) => <span key={effect.id}>{effect.label} · {actionEffectTargetLabels[effect.target]} {formatAppliedActionEffect(effect)}</span>)}
        </div>
      </article>

      <article className="wideReport effectiveReport">
        <div className="cardTitle"><span>EFFECTIVE ROLLS</span><strong>圣遗物有效词条</strong><small>按当前词条边际收益加权</small></div>
        <div className="effectiveTotal"><strong>{analysis.analysis.totalEffectiveRolls.toFixed(1)}</strong><span>总有效词条</span></div>
        <div className="artifactScores">{analysis.analysis.effectiveArtifacts.map((artifact) => <div key={artifact.artifactId}><span>{slotLabels[artifact.slot]}</span><strong>{formatNumber(artifact.effectiveRolls)}</strong></div>)}</div>
      </article>

      <ArtifactRawValueReport build={build} catalog={catalog} />

      <article className="wideReport substatReport">
        <div className="cardTitle"><span>ONE AVERAGE ROLL</span><strong>词条增加的边际收益</strong><small>副词条增加一个五星平均档 · 对应伤害加成增加 5%</small></div>
        <div className="gainBars">{analysis.analysis.marginalSubstats.map((result) => <div className="gainBar" key={result.stat}><span>{result.label}</span><div><i style={{ width: `${Math.max(result.weight * 100, 1)}%` }} /></div><b>{formatMarginalPercent(result.gainRatio)}</b></div>)}</div>
        {analysis.analysis.progressionGains.length > 0 ? <><div className="gainGroupTitle">角色成长</div><div className="gainBars">{analysis.analysis.progressionGains.map((result) => <div className="gainBar" key={result.id}><span>{result.label}</span><div><i style={{ width: `${Math.max(result.weight * 100, 1)}%` }} /></div><b>{formatMarginalPercent(result.gainRatio)}</b></div>)}</div></> : null}
      </article>

      <article className="wideReport weaponReport">
        <div className="cardTitle"><span>WEAPON SWAP</span><strong>更换武器收益</strong><small>每把武器可独立选择精炼等级，并重新解析装备效果</small></div>
        {equipment ? <ComparisonLoading state={equipment.weaponLoad} retry={equipment.retryWeapons} /> : null}
        <div className="weaponRows">{analysis.analysis.weapons.map((weapon, index) =>
          <WeaponComparisonRow key={weapon.weaponId} weapon={weapon} index={index}
            state={weaponStates[weapon.weaponId]} onChange={onWeaponRefinementChange} />
        )}</div>
      </article>
      {equipment ? <ArtifactComparisonReport equipment={equipment} catalog={catalog} /> : null}
    </div>
  )
}
