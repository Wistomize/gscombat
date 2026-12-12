import type { CombatConstellationDefinition } from "../../combat/constellations.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/albedo.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Albedo_gen.json"
const fieldTest = "packages/analyzer/test/integration/effects/constellation-support-field-scope.test.ts"

/** Base and upgraded clauses are reviewed separately; independent Fatal Blossoms are not merged into the E metric. */
export const albedoConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Albedo", rank: 1 },
    clauses: [
      { id: "albedo.c1.transient-blossom.energy", summary: "阳华生成的刹那之花绽放时，为阿贝多回复1.2点元素能量。",
        evidence: [`${source}#c1`, `${upgraded}#L156-L163`], status: "out_of_scope",
        reason: "当前单次伤害不模拟能量回复与循环。" },
      {
        id: "albedo.c1.after-skill.defense", sourceSection: "upgraded",
        summary: "施放创生法·拟造阳华后20秒，自身防御力提高50%；退场保留，计入刹那之花与最终防御转化。",
        evidence: [`${upgraded}#L156-L163`, "Albedo/constellation1/1 = 0.5", fieldTest], status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic", id: "albedo.constellation.1.flower_of_eden.defense_percent",
          label: "伊甸之花 · C1 施放元素战技后防御力提高50%",
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
            explanation: "按已施放拟造阳华、处于20秒增益期准备；阿贝多退场不移除自身防御加成" },
          source: { characterId: "Albedo", kind: "character", minimumSourceConstellation: 1 },
          target: "defensePercent", targetFilter: { recipientSourceRelation: "source" },
          value: { kind: "fixed", value: 0.5 }
        }] }
      }
    ]
  },
  {
    source: { characterId: "Albedo", rank: 2 },
    clauses: [
      { id: "albedo.c2.fatal-reckoning.burst", summary: "刹那之花赋予至多4层生灭计数；本人前台施放爆发时默认清除满四层，使初段增加120%最终防御的同段基础伤害。",
        evidence: [`${source}#c2`, "用户确认本人前台满四层，只补既有Q初段，不新增公开指标。"], status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic",
          id: "albedo.constellation.2.fatal_reckoning.burst_initial.base_damage",
          label: "显生之宙 · C2 前台满4层生灭计数，爆发初段增加120%防御力基础伤害",
          requiresSourceOnField: true,
          source: { characterId: "Albedo", kind: "character", minimumSourceConstellation: 2 },
          target: "baseDamageFlat",
          targetFilter: {
            actionIds: ["albedo.burst.rite_of_progeniture_tectonic_tide.initial_hit"],
            recipientSourceRelation: "source"
          },
          value: { kind: "source_final_defense", multiplier: { kind: "fixed", value: 1.2 } }
        }] } },
      { id: "albedo.c2.fatal-reckoning.fatal-blossoms", summary: "爆发清除生灭计数时，每层也使生灭之花增加30%防御力伤害。",
        evidence: [`${source}#c2`], status: "unimplemented",
        reason: "本批不新增生灭之花指标；这部分防御加值未计入，也不合并到元素战技刹那之花。" },
      { id: "albedo.c2.off-field.fatal-blossoms", sourceSection: "upgraded",
        summary: "后台叠满4层时清除计数，生成3朵各300%防御力的生灭之花，视为爆发伤害。",
        evidence: [`${upgraded}#L165-L184`], status: "unimplemented",
        reason: "用户已明确暂不新增生灭之花独立指标；三朵伤害未计入，也不合并到单次刹那之花。" },
      { id: "albedo.c2.off-field.homuncular-nature", sourceSection: "upgraded",
        summary: "后台清除4层生灭计数时，若已解锁瓶中人的天慧，则触发全队125点元素精通提升，持续10秒。",
        evidence: [`${upgraded}#L165-L184`], status: "out_of_scope",
        reason: "125点元素精通的数值与支持指标已由瓶中人的天慧实现；升级C2只新增后台清除计数时的触发路径，当前最大可达单次支持指标不模拟触发时序，也不得重复叠加第二份125点精通。" }
    ]
  },
  {
    source: { characterId: "Albedo", rank: 3 },
    clauses: [{ id: "albedo.c3.skill-level", summary: "创生法·拟造阳华等级提高3级，至多15级。",
      evidence: [`${source}#c3`], status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }]
  },
  {
    source: { characterId: "Albedo", rank: 4 },
    clauses: [
      {
        id: "albedo.c4.solar-isotoma.plunge", summary: "阳华领域内当前场上角色的下落攻击伤害提高30%，不作用于后台伤害。",
        evidence: [`${source}#c4`, `${upgraded}#L193-L201`, fieldTest], status: "implemented",
        execution: { actionEffects: [{ activation: "automatic",
          id: "albedo.constellation.4.descent_of_divinity.plunge_damage_bonus",
          label: "阳华领域内 · C4 神性之陨：下落攻击伤害加成", requiresRecipientOnField: true,
          source: { characterId: "Albedo", kind: "character", minimumSourceConstellation: 4 },
          target: "damageBonus", targetFilter: { attackKinds: ["plunge"] }, value: { kind: "fixed", value: 0.3 }
        }] }
      },
      {
        id: "albedo.c4.quicksilver.jump-plunge", sourceSection: "upgraded",
        summary: "至少两名魔导角色使瑰银可生成时，默认当前场上角色已在瑰银附近跳跃并摧毁瑰银：提高跳跃高度，3秒内下落攻击坠地冲击额外提高30%，命中后0.1秒解除；不增幅空中碰撞段。",
        evidence: [`${upgraded}#L142-L153`, `${upgraded}#L193-L201`, fieldTest], status: "implemented",
        execution: { actionEffects: [{ activation: "automatic", condition: { kind: "hexerei_secret_rite" },
          id: "albedo.constellation.4.descent_of_divinity.quicksilver_plunge_impact_damage_bonus",
          label: "神性之陨 · C4 双魔导瑰银跳跃准备：前台下落攻击坠地冲击额外提高30%",
          requiresRecipientOnField: true,
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "skill_cast", sourceFieldPresence: "on_field" },
            explanation: "魔导秘仪使战技命中可炼成瑰银；默认已完成瑰银附近跳跃且命中处于3秒增益期，不推演跳跃时序" },
          source: { characterId: "Albedo", kind: "character", minimumSourceConstellation: 4 },
          target: "damageBonus", targetFilter: { attackKinds: ["plunge"], plungeImpactOnly: true },
          value: { kind: "fixed", value: 0.3 }
        }] }
      }
    ]
  },
  {
    source: { characterId: "Albedo", rank: 5 },
    clauses: [{ id: "albedo.c5.burst-level", summary: "诞生式·大地之潮等级提高3级，至多15级。",
      evidence: [`${source}#c5`], status: "implemented",
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }]
  },
  {
    source: { characterId: "Albedo", rank: 6 },
    clauses: [
      {
        id: "albedo.c6.protected-active-recipient.damage", summary: "阳华领域内当前场上角色受结晶护盾保护，或领域内存在月笼时，伤害提高17%；不作用于后台伤害。",
        evidence: [`${source}#c6`, `${upgraded}#L210-L218`, fieldTest], status: "implemented",
        execution: { actionEffects: [{ activation: "active",
          id: "albedo.constellation.6.dust_of_purification.solar_isotoma.protected_active_character.damage_bonus",
          label: "无垢之土 · C6 阳华领域内且受结晶护盾保护或领域内存在月笼时伤害提升17%",
          requiresRecipientOnField: true,
          source: { characterId: "Albedo", kind: "character", minimumSourceConstellation: 6 },
          target: "damageBonus", value: { kind: "fixed", value: 0.17 }
        }] }
      },
      { id: "albedo.c6.quicksilver.fatal-blossoms", sourceSection: "upgraded",
        summary: "施放爆发摧毁所有瑰银，视为清除4层生灭计数；随后20秒生灭之花增加250%防御力伤害。",
        evidence: [`${upgraded}#L210-L218`], status: "unimplemented",
        reason: "用户已明确暂不新增生灭之花独立指标；250%防御力只增强生灭之花，当前未计入，也不得套到元素战技的刹那之花。" }
    ]
  }
]
