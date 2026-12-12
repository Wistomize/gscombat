import type { CombatConstellationDefinition } from "../../combat/constellations.js"

import { monaC1BackgroundTriggerOptionId, monaC1ReactionEffects, monaC4OmenEffectId, monaOmenEffectId } from "./effects.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/mona.json"
const upgraded = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/dm-localization/assets/locales/chs/char_Mona_gen.json"
const formula = "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/Mona/index.tsx"
const test = "packages/analyzer/test/integration/effects/constellation-mona-effects.test.ts"
const chargedAction = "mona.normal.charged_attack.c6_illusory_torrent_movement"

/** Six-rank ownership separates target Omen, the historical C1 triggerer, and independent automatic charged hits. */
export const monaConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Mona", rank: 1 },
    clauses: [
      { id: "mona.c1.omen.reaction-bonus", summary: "队伍角色命中星异目标后8秒，感电、月感电、蒸发、水元素扩散、月结晶伤害提高15%；沿用星异目标准备，不限制当前伤害角色前后台。",
        evidence: [`${source}#c1`, `${upgraded}#L170-L190`, test], status: "implemented",
        execution: { actionEffects: monaC1ReactionEffects(false) } },
      { id: "mona.c1.freeze-duration", summary: "同一准备条件下，冻结持续时间延长15%。", evidence: [`${source}#c1`],
        status: "out_of_scope", reason: "不改变当前单次伤害；不把持续时间折成伤害倍率或假定敌人冻结。" },
      { id: "mona.c1.off-field-trigger", sourceSection: "upgraded",
        summary: "上述增益由后台角色触发时，伤害提升效果变为原本160%，即15%变为24%；仅由默认关闭的“由后台角色触发”开关决定，不从当前站位反推历史。",
        evidence: [`${upgraded}#L170-L190`, `${formula}#L194-L283`, test], status: "implemented",
        execution: { actionEffects: monaC1ReactionEffects(true), references: [
          { kind: "scenario_effect_option", optionId: monaC1BackgroundTriggerOptionId }
        ] } }
    ]
  },
  {
    source: { characterId: "Mona", rank: 2 },
    clauses: [
      { id: "mona.c2.automatic-charged-attack", summary: "普通攻击命中时20%概率自动重击，每5秒一次。",
        evidence: [`${source}#c2`], status: "out_of_scope",
        reason: "当前重击指标是一次已发生的重击，不混入普攻概率或新增独立自动重击指标。" },
      { id: "mona.c2.burst.guaranteed-charged-attack", sourceSection: "upgraded",
        summary: "爆发后5秒内下一次普通攻击命中必定自动重击，与普通概率触发共用5秒间隔。",
        evidence: [`${upgraded}#L191-L203`], status: "out_of_scope",
        reason: "改变额外重击的触发率与次数，而非当前单次重击倍率；不把自动重击重复加到当前指标。" },
      {
        id: "mona.c2.charged-hit.party-mastery", sourceSection: "upgraded",
        summary: "重击命中后12秒，附近全队（包括自身、后台队友）元素精通提高80，默认按已完成重击准备。",
        evidence: [`${upgraded}#L191-L203`, `${formula}#L284-L293`, test], status: "implemented",
        execution: { actionEffects: [{
          activation: "automatic", id: "mona.constellation.2.lunar_chain.charged_hit.party_elemental_mastery",
          label: "星月的连珠 · C2 重击命中后全队元素精通提高80",
          lifecycle: { kind: "conditional", preparation: "qualified", retention: "retain_on_exit",
            trigger: { event: "capability", sourceFieldPresence: "on_field",
              capability: { kind: "damage_hit", provider: "source", recipient: "source", hitKinds: ["charged"] } },
            explanation: "默认莫娜已重击命中且处于12秒增益期，退场不移除全队精通；不是普攻20%概率的折算" },
          source: { characterId: "Mona", kind: "character", minimumSourceConstellation: 2 },
          target: "elementalMastery", value: { kind: "fixed", value: 80 }
        }] }
      }
    ]
  },
  {
    source: { characterId: "Mona", rank: 3 },
    clauses: [{ id: "mona.c3.burst-level", summary: "星命定轨等级提高3级，至多15级。", evidence: [`${source}#c3`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 3, talentSlot: "burst", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Mona", rank: 4 },
    clauses: [
      { id: "mona.c4.omen.critical-rate", summary: "队伍所有角色攻击星异目标时暴击率提高15%；保留原有显式星异状态开关，不要求受益者前台。",
        evidence: [`${source}#c4`, test], status: "implemented",
        execution: { actionEffects: [{ activation: "active", id: monaC4OmenEffectId,
          label: "灭绝的预言 · C4 目标仍处于星异状态时队伍攻击暴击率 +15%",
          source: { characterId: "Mona", kind: "character", minimumSourceConstellation: 4 },
          target: "critRate", value: { kind: "fixed", value: 0.15 }
        }] } },
      { id: "mona.c4.omen.hexerei-critical-damage", sourceSection: "upgraded",
        summary: "攻击星异目标的魔导角色额外获得15%暴击伤害；复用同一C4星异开关，不要求队伍双魔导，也不授予非魔导角色。",
        evidence: [`${upgraded}#L212-L220`, `${formula}#L294-L307`, test], status: "implemented",
        execution: { actionEffects: [{ activation: "active",
          id: "mona.constellation.4.prophecy_of_oblivion.omen_target.hexerei_crit_damage",
          requiredActiveEffectIds: [monaC4OmenEffectId],
          label: "灭绝的预言 · C4 魔导角色攻击星异目标暴击伤害 +15%",
          source: { characterId: "Mona", kind: "character", minimumSourceConstellation: 4 },
          target: "critDamage", targetFilter: { recipientHexereiRequired: true }, value: { kind: "fixed", value: 0.15 }
        }] } }
    ]
  },
  {
    source: { characterId: "Mona", rank: 5 },
    clauses: [{ id: "mona.c5.skill-level", summary: "水中幻愿等级提高3级，至多15级。", evidence: [`${source}#c5`],
      status: "implemented", execution: { talentLevelConstellationBonuses: [
        { minimumSourceConstellation: 5, talentSlot: "skill", value: 3 }
      ] } }]
  },
  {
    source: { characterId: "Mona", rank: 6 },
    clauses: [
      { id: "mona.c6.prepared-charged-bonus", summary: "虚实流动每秒积累60%下次重击增伤，最多180%、持续8秒；当前指标保持0–3层，C0–C5锁零，C6默认满层。",
        evidence: [`${source}#c6`, test], status: "implemented",
        execution: { references: [{ kind: "scenario_parameter", actionId: chargedAction,
          parameterId: "c6-illusory-torrent-movement-seconds", field: "rangeBySourceConstellation", index: 0 }] } },
      { id: "mona.c6.upgraded-stack-preparation", sourceSection: "upgraded",
        summary: "莫娜在前台处于虚实流动，或附近存在星异敌人时都可每秒积层；同一0–3层准备，不重复增加第二份180%。",
        evidence: [`${upgraded}#L229-L240`], status: "out_of_scope",
        reason: "当前已直接选择准备层数，不模拟获得层数的移动、站场秒表或8秒失效；更新说明但不另建计时系统。" },
      { id: "mona.c6.omen.charged-multiplier", sourceSection: "upgraded",
        summary: "莫娜重击对星异目标造成原本200%伤害；固定来源执行中仅将攻击力×重击倍率基础值翻倍，后加基础区加值不翻倍。",
        evidence: [`${upgraded}#L229-L240`, `${formula}#L309-L332`,
          "https://github.com/frzyc/genshin-optimizer/blob/98aafa1f135f086524b611c7d5b5bfb78d98bb6d/libs/gi/sheets/src/Characters/dataUtil.tsx#L158-L183"],
        status: "implemented", execution: { actionEffects: [{
          activation: "active", requiredActiveEffectIds: [monaOmenEffectId],
          id: "mona.constellation.6.rhetorics_of_calamitas.omen_target.charged_base_damage",
          label: "厄运的修辞 · C6 星异目标重击基础倍率翻倍（额外一份重击倍率×最终攻击，不翻倍外部基础加值）",
          source: { characterId: "Mona", kind: "character", minimumSourceConstellation: 6 },
          target: "baseDamageFlat", targetFilter: { actionIds: [chargedAction], recipientSourceRelation: "source" },
          value: { kind: "source_final_attack", multiplier: { kind: "talent_parameter", parameter: {
            groupId: "auto", id: "charged-attack-damage", parameterIndex: 4, source: "talent", talentSlot: "normal"
          } } }
        }] } }
    ]
  }
]
