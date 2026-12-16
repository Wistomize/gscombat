import type { CombatActionMetadata } from "@gscombat/content"
import type { CharacterBuild } from "@gscombat/contracts"
import { AnalysisInputError } from "./errors.js"

/** A single action's field identity; changing the stat recipient must never change this context. */
export interface FieldContext {
  /** A single party resource snapshot survives source and reaction-contributor changes. */
  readonly partyCurrentNightsoulPoints?: number
  /** Shared enemy snapshot must survive source/recipient stat preparation. */
  readonly targetFrozen?: boolean
  readonly targetIsSlime?: boolean
  readonly arrowHitsWeakPoint?: boolean
  /** Source-owned choices survive recipient/contributor changes without changing the actual foreground. */
  readonly weaponEffectChoices?: Readonly<Record<string, Readonly<Record<string, string>>>>
  readonly actionOwnerBuildId: string
  readonly actionId?: string
  readonly actionOwnerStatCaptureFieldPresence?: "on_field" | "off_field"
  readonly actionOwnerSnapshotStats?: CombatActionMetadata["snapshotStats"]
  /** With no known foreground, damage owners default to off-field; support owners may be unknown. */
  readonly actionOwnerFieldPresence?: "off_field" | "unknown"
  readonly onFieldBuildId: string | null
  /** Shared current-HP ratio of the actual foreground character; omitted legacy contexts default to full HP. */
  readonly onFieldCurrentHpFraction?: number
}

/** Resolves a known active character, or preserves an unknown active teammate for an off-field metric. */
export function resolveFieldContext(
  action: CombatActionMetadata,
  owner: CharacterBuild,
  teammates: readonly CharacterBuild[],
  onFieldBuildId?: string,
  onFieldCurrentHpFraction = 1
): FieldContext {
  const requiredPresence = action.fieldPresence ?? "on_field"
  if (onFieldBuildId !== undefined && ![owner, ...teammates].some((build) => build.buildId === onFieldBuildId)) {
    throw new AnalysisInputError("invalid_field_presence", "前台角色必须是当前队伍成员")
  }
  if (onFieldBuildId !== undefined && (
    (requiredPresence === "off_field" && onFieldBuildId === owner.buildId) ||
    (requiredPresence === "on_field" && onFieldBuildId !== owner.buildId)
  )) {
    throw new AnalysisInputError("invalid_field_presence", "所选前台角色与当前指标的前后台要求冲突")
  }
  return {
    actionOwnerBuildId: owner.buildId, actionId: action.id,
    ...(action.statCaptureFieldPresence ? { actionOwnerStatCaptureFieldPresence: action.statCaptureFieldPresence } : {}),
    ...(action.snapshotStats ? { actionOwnerSnapshotStats: action.snapshotStats } : {}),
    onFieldBuildId: onFieldBuildId ?? (requiredPresence === "off_field" ? null : owner.buildId),
    onFieldCurrentHpFraction
  }
}

/** Preserves support source identity without assuming its presence when the foreground is unspecified. */
export function resolveSupportFieldContext(
  actionOwnerBuildId: string,
  onFieldBuildId?: string,
  onFieldCurrentHpFraction = 1
): FieldContext {
  return {
    actionOwnerBuildId,
    actionOwnerFieldPresence: "unknown",
    onFieldBuildId: onFieldBuildId ?? null,
    onFieldCurrentHpFraction
  }
}

/** Resolves one shared foreground HP ratio, preferring an explicitly described actual recipient. */
export function resolveOnFieldCurrentHpFraction(input: {
  readonly onFieldBuildId?: string
  readonly onFieldCurrentHpFraction?: number
  readonly recipient?: { readonly buildId: string; readonly currentHpFraction?: number }
}): number {
  if (
    input.onFieldBuildId !== undefined &&
    input.recipient?.buildId === input.onFieldBuildId &&
    input.recipient.currentHpFraction !== undefined
  ) {
    return input.recipient.currentHpFraction
  }
  return input.onFieldCurrentHpFraction ?? 1
}

/** Compares a known recipient's HP without changing the inclusive/strict boundary. */
export function meetsHpThreshold(fraction: number, requirement: {
  readonly comparison: "less_than" | "above" | "at_most"
  readonly threshold: number
}): boolean {
  if (requirement.comparison === "less_than") return fraction < requirement.threshold
  return requirement.comparison === "above" ? fraction > requirement.threshold : fraction <= requirement.threshold
}

/** Resolves a participant's actual presence, without promoting unknown teammates to the field. */
export function getBuildFieldPresence(context: FieldContext, buildId: string): "on_field" | "off_field" | "unknown" {
  if (context.onFieldBuildId !== null) return context.onFieldBuildId === buildId ? "on_field" : "off_field"
  return context.actionOwnerBuildId === buildId ? context.actionOwnerFieldPresence ?? "off_field" : "unknown"
}

/** Qualifies one opt-in stat buff without changing actual foreground or lending another owner's snapshot. */
export function canReceiveOnFieldStatEffect(
  context: FieldContext,
  buildId: string,
  snapshotStat?: NonNullable<CombatActionMetadata["snapshotStats"]>[number]
): boolean {
  return getBuildFieldPresence(context, buildId) === "on_field" ||
    (snapshotStat !== undefined && context.actionOwnerBuildId === buildId &&
      context.actionOwnerStatCaptureFieldPresence === "on_field" &&
      context.actionOwnerSnapshotStats?.includes(snapshotStat) === true)
}
