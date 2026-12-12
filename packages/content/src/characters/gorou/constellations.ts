import type { CombatConstellationDefinition } from "../../combat/constellations.js"
import { declareSkillCastCapability } from "../../combat/capabilities.js"

const source = "https://github.com/theBowja/genshin-db/blob/49a6544a6c6ae36089cb42fa591fc46f01de8bcf/src/data/ChineseSimplified/constellations/gorou.json"

/** Keeps the existing selected field snapshots; team Geo count is independent of the recipient's native element. */
export const gorouConstellations: readonly CombatConstellationDefinition[] = [
  {
    source: { characterId: "Gorou", rank: 1 },
    clauses: [
      { id: "gorou.c1.skill-cooldown", summary: "自身领域内其他当前场上角色造成岩伤后，战技冷却减少2秒；本次装备准备窗口计一次。",
        status: "implemented", evidence: [`${source}#c1`, "用户确认领域默认准备，仅其他已知真实前台本人具有岩伤能力时返还一次。"],
        execution: { capabilities: [{
          ...declareSkillCastCapability("gorou.c1", 4, { cooldownReductionSeconds: 2, cooldownReductionUses: 1 }),
          label: "C1 · 其他真实前台岩伤队友触发一次2秒冷却返还",
          minimumSourceConstellation: 1, sourceFieldPresence: "off_field", onFieldSourceRelation: "not_source",
          triggerCapability: { kind: "damage_hit", provider: "on_field", recipient: "source", elements: ["geo"],
            excludeSourceProvider: true }
        }] } },
      { id: "gorou.c1.repeated-refunds", summary: "该冷却返还每10秒至多触发一次。",
        status: "out_of_scope", evidence: [`${source}#c1`],
        reason: "按用户决定仅准备一次返还，不推演后续每10秒再次触发或把施放机会合成伤害。" }
    ]
  },
  {
    source: { characterId: "Gorou", rank: 2 },
    clauses: [{ id: "gorou.c2.generals-glory-duration", summary: "大将威仪期间，附近前台拾取结晶片或触发月结晶使持续时间延长1秒，每0.1秒至多一次，最多延长3秒。",
      status: "out_of_scope", evidence: [`${source}#c2`],
      reason: "延长持续时间不改变当前单次领域数值，不模拟持续时间和拾取时序。" }]
  },
  {
    source: { characterId: "Gorou", rank: 3 },
    clauses: [{ id: "gorou.c3.skill-level", summary: "犬坂吠吠方圆阵等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c3`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 3, talentSlot: "skill", value: 3 }] } }]
  },
  {
    source: { characterId: "Gorou", rank: 4 },
    clauses: [
      { id: "gorou.c4.healing-capability", summary: "大将威仪处于难破或摧碎时，可持续治疗领域内的当前场上角色。",
        status: "implemented", evidence: [`${source}#c4`],
        execution: { capabilities: [{ id: "gorou.c4.healing", label: "四命大将威仪两岩状态治疗前台",
          kind: "healing", recipient: "on_field", sourceFieldPresence: "any", sustained: true,
          minimumSourceConstellation: 4, minimumPartyElementCount: { elements: ["geo"], count: 2 } }] } },
      { id: "gorou.c4.healing-value", summary: "每1.5秒治疗前台，单跳回复五郎自身防御力的50%。",
        status: "implemented", evidence: [`${source}#c4`, "用户确认独立单跳治疗，不合并领域防御指标。"],
        execution: { references: [{ kind: "metric", metricId: "gorou.constellation.4.general_glory.single_healing" }] } }
    ]
  },
  {
    source: { characterId: "Gorou", rank: 5 },
    clauses: [{ id: "gorou.c5.burst-level", summary: "兽牙逐突形胜战法等级提高3级，最高15级。",
      status: "implemented", evidence: [`${source}#c5`],
      execution: { talentLevelConstellationBonuses: [{ minimumSourceConstellation: 5, talentSlot: "burst", value: 3 }] } }]
  },
  {
    source: { characterId: "Gorou", rank: 6 },
    clauses: [{ id: "gorou.c6.party-geo-crit-damage", summary: "E或Q后12秒，按施放时一/二/至少三岩档位，使附近全队岩伤暴伤提高10%/20%/40%；不叠加，以后生效的为准。",
      status: "implemented", evidence: [`${source}#c6`,
        "保留已选中的领域准备快照；只按队伍岩元素人数决定互斥档位，不更改前后台或自动准备默认。"],
      execution: { actionEffects: [
        {
          activation: "active",
          condition: { kind: "team_element_count", elements: ["geo"], minimum: 1, maximum: 1 },
          exclusivity: { group: "gorou-c6-field-level", variant: "one-geo" },
          id: "gorou.constellation.6.valorous_hound.one_geo.crit_damage",
          label: "犬勇·忠如山 · C6 坚牢（1名岩元素角色，岩元素伤害暴击伤害提高10%，12秒）",
          source: { characterId: "Gorou", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage", targetFilter: { elements: ["geo"] }, value: { kind: "fixed", value: 0.1 }
        },
        {
          activation: "active",
          condition: { kind: "team_element_count", elements: ["geo"], minimum: 2, maximum: 2 },
          exclusivity: { group: "gorou-c6-field-level", variant: "two-geo" },
          id: "gorou.constellation.6.valorous_hound.two_geo.crit_damage",
          label: "犬勇·忠如山 · C6 难破（2名岩元素角色，岩元素伤害暴击伤害提高20%，12秒）",
          source: { characterId: "Gorou", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage", targetFilter: { elements: ["geo"] }, value: { kind: "fixed", value: 0.2 }
        },
        {
          activation: "active",
          condition: { kind: "team_element_count", elements: ["geo"], minimum: 3 },
          exclusivity: { group: "gorou-c6-field-level", variant: "three-or-more-geo" },
          id: "gorou.constellation.6.valorous_hound.three_or_more_geo.crit_damage",
          label: "犬勇·忠如山 · C6 摧碎（3名及以上岩元素角色，岩元素伤害暴击伤害提高40%，12秒）",
          source: { characterId: "Gorou", kind: "character", minimumSourceConstellation: 6 },
          target: "critDamage", targetFilter: { elements: ["geo"] }, value: { kind: "fixed", value: 0.4 }
        }
      ] } }]
  }
]
