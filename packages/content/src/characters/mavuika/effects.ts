import type { CombatEffectLifecycle } from "../../combat/capabilities.js"
import type { CombatActionEffect } from "../../combat/types.js"

export const MAVUIKA_FULL_FIGHTING_SPIRIT = 200
export const MAVUIKA_KIONGOZI_DAMAGE_BONUS_PER_POINT = 0.002
export const mavuikaSunfellSliceActionIds = [
  "mavuika.burst.hour_of_burning_skies.sunfell_slice.hydro_aura_vaporize",
  "mavuika.burst.hour_of_burning_skies.sunfell_slice.cryo_aura_melt"
] as const
export const mavuikaUnpreparedActionIds = [
  "mavuika.normal.auto.first_hit",
  "mavuika.skill.the_named_moment.initial_hit"
] as const

/** The post-Burst effect survives Mavuika's exit, but never promotes an off-field recipient. */
export const mavuikaKiongoziPreparation: CombatEffectLifecycle = {
  kind: "conditional",
  preparation: "qualified",
  retention: "retain_on_exit",
  trigger: { event: "burst_cast", sourceFieldPresence: "on_field" },
  applicability: { recipientFieldPresence: "on_field" },
  explanation: "已按满战意施放燔天之时准备；玛薇卡退场后增益保留，仅当前场上角色受益，不模拟时间衰减"
}

/** Sunfell Slice retains its action-owned 100–200 Fighting Spirit input; other recipients use the approved full snapshot. */
export const mavuikaKiongoziEffects: readonly CombatActionEffect[] = [{
  activation: "automatic",
  id: "mavuika.passive.kiongozi.after_burst.on_field_damage_bonus",
  label: "固有天赋 · 基扬戈兹（满战意，当前场上角色伤害提升40%）",
  lifecycle: mavuikaKiongoziPreparation,
  source: { characterId: "Mavuika", kind: "character", minimumSourceAscension: 4 },
  target: "damageBonus",
  targetFilter: { excludedActionIds: mavuikaSunfellSliceActionIds },
  value: { kind: "fixed", value: MAVUIKA_FULL_FIGHTING_SPIRIT * MAVUIKA_KIONGOZI_DAMAGE_BONUS_PER_POINT }
}]
